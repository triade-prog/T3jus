// A conferência do test-db.sh (F2.14, SC-04): o texto publicado dos Termos e da Política bate com a
// versão, a vigência e o sha-256 do banco; um arquivo mudado, uma versão nova sem migration ou uma
// data diferente falham com o que fazer.
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
// @ts-expect-error: script em JavaScript, sem tipos
import { conferirDocumento, conferirDocumentos, dataIso } from "../scripts/conferir-documentos.mjs";

const SITE = join(import.meta.dirname, "../apps/site");
const MIGRATION = readFileSync(join(import.meta.dirname, "../supabase/migrations/1210_aceite_documentos.sql"), "utf8");
const doBanco = (chave: string) => MIGRATION.match(new RegExp(`\\('${chave}', '"?([^"']+)"?'`))![1]!;
const VIGENTES = Object.fromEntries(["termos", "privacidade"].map((d) => [d, {
  versao: Number(doBanco(`${d}_versao`)), vigencia: doBanco(`${d}_vigencia`), sha256: doBanco(`${d}_sha256`),
}]));

function pasta(arquivos: Record<string, string>) {
  const p = mkdtempSync(join(tmpdir(), "t3jus-doc-"));
  for (const [nome, texto] of Object.entries(arquivos)) writeFileSync(join(p, nome), texto);
  return p;
}
const sha = (t: string) => createHash("sha256").update(t).digest("hex");

describe("SC-04 conferência dos Termos e da Política com o banco", () => {
  it("SC-04 a migration 1210 bate com os arquivos do site", () => {
    expect(conferirDocumentos(VIGENTES, SITE)).toEqual([]);
  });

  it("SC-04 a data por extenso vira a data do banco", () => {
    expect(dataIso("1º de dezembro de 2026")).toBe("2026-12-01");
    expect(dataIso("15 de março de 2027")).toBe("2027-03-15");
    expect(dataIso("2027-03-15")).toBe("2027-03-15");
    expect(dataIso("logo mais")).toBeNull();
  });

  it("SC-04 arquivo mudado sem migration falha", () => {
    const texto = "---\ndocumento: termos\nversao: 1\n---\nTexto.\n";
    const p = pasta({ "v1.md": texto });
    const banco = { versao: 1, vigencia: "2026-12-01", sha256: sha(texto) };
    expect(conferirDocumento({ doc: "termos", pasta: p, vigenciaConfig: "1º de dezembro de 2026", banco })).toEqual([]);
    writeFileSync(join(p, "v1.md"), texto.replace("Texto.", "Texto mudado."));
    expect(conferirDocumento({ doc: "termos", pasta: p, vigenciaConfig: "1º de dezembro de 2026", banco })[0]).toMatch(/sha-256 de v1\.md/);
  });

  it("SC-04 versão nova no site sem migration falha", () => {
    const p = pasta({ "v1.md": "---\nversao: 1\n---\n", "v2.md": "---\nversao: 2\nvigencia: 1º de março de 2027\n---\n" });
    const erros = conferirDocumento({ doc: "termos", pasta: p, vigenciaConfig: "1º de dezembro de 2026", banco: { versao: 1, vigencia: "2026-12-01", sha256: "x" } });
    expect(erros[0]).toMatch(/banco está na versão 1 e o site na 2/);
  });

  it("SC-04 a vigência da v2 vem do cabeçalho e precisa bater", () => {
    const v2 = "---\nversao: 2\nvigencia: 1º de março de 2027\n---\n";
    const p = pasta({ "v1.md": "x", "v2.md": v2 });
    const banco = { versao: 2, vigencia: "2027-03-01", sha256: sha(v2) };
    expect(conferirDocumento({ doc: "termos", pasta: p, vigenciaConfig: null, banco })).toEqual([]);
    expect(conferirDocumento({ doc: "termos", pasta: p, vigenciaConfig: null, banco: { ...banco, vigencia: "2027-02-01" } })[0]).toMatch(/vigência/);
  });
});
