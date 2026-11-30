// Termos de uso e Política de privacidade (F2.4, SC-04): o texto publicado não tem ponto a
// confirmar nem frase condicionada, as âncoras são fixas e as remissões levam a lugares que existem.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { documentosVigencia } from "../config";
import { documento, versaoAtual, versoes } from "./documentos";

describe("SC-04 documentos do T3jus", () => {
  it("SC-04 cada documento tem a versão 1 em vigor, com a data da constante única", () => {
    for (const doc of ["termos", "privacidade"] as const) {
      expect(versoes(doc)).toEqual([1]);
      expect(versaoAtual(doc)).toBe(1);
      expect(documento(doc).vigencia).toBe(documentosVigencia);
    }
  });

  it("SC-04 os Termos têm 18 seções numeradas, o resumo e o registro de mudanças", () => {
    const d = documento("termos");
    expect(d.secoes.filter((s) => s.n).map((s) => s.n)).toEqual(Array.from({ length: 18 }, (_, i) => String(i + 1)));
    expect(d.secoes[0]!.id).toBe("resumo");
    expect(d.secoes.at(-1)!.id).toBe("mudancas");
    expect(d.secoes.find((s) => s.id === "teste-gratis")!.html).toContain('class="tempo"');
  });

  it("SC-04 a Política tem 14 seções numeradas, a primeira é o resumo", () => {
    const d = documento("privacidade");
    expect(d.secoes.filter((s) => s.n)).toHaveLength(14);
    expect(d.secoes[0]!.id).toBe("resumo");
  });

  it("SC-04 nada a confirmar, nenhuma frase condicionada e os dados da empresa no texto", () => {
    for (const doc of ["termos", "privacidade"] as const) {
      const html = documento(doc).secoes.map((s) => s.html).join("");
      expect(html).not.toMatch(/A CONFIRMAR|CONDICIONADO|\{\{|exemplo\.com/i);
      expect(html).toContain("60.814.144/0001-03");
      expect(html).toContain("mailto:contato@t3jus.pro");
    }
    expect(documento("privacidade").secoes.map((s) => s.html).join("")).toContain("mailto:privacidade@t3jus.pro");
  });

  it("SC-04 toda remissão interna leva a uma seção ou item que existe", () => {
    for (const doc of ["termos", "privacidade"] as const) {
      const d = documento(doc);
      const html = d.secoes.map((s) => s.html).join("");
      const ids = new Set([...d.secoes.map((s) => s.id), ...[...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1])]);
      const alvos = [...html.matchAll(/<a [^>]*href="#([^"]+)"/g)].map((m) => m[1]);
      expect(alvos.length).toBeGreaterThan(0);
      for (const a of alvos) expect(ids.has(a), `${doc}: #${a}`).toBe(true);
    }
  });

  it("SC-04 na versão fixa, as remissões ao outro documento levam à versão fixa", () => {
    const fixa = documento("termos", 1, true).secoes.map((s) => s.html).join("");
    expect(fixa).toContain('href="/privacidade/v1#compartilhamento"');
    const atual = documento("termos").secoes.map((s) => s.html).join("");
    expect(atual).toContain('href="/privacidade#compartilhamento"');
  });

  it("SC-04 o arquivo de cada versão tem fim de linha LF, sem CR, e termina em LF (protege o sha-256 do banco, F2.14)", () => {
    for (const doc of ["termos", "privacidade"] as const) {
      const pasta = join(import.meta.dirname, "../documentos", doc);
      for (const nome of readdirSync(pasta).filter((n) => /^v\d+\.md$/.test(n))) {
        const texto = readFileSync(join(pasta, nome), "utf8");
        expect(texto.includes("\r"), `${doc}/${nome}`).toBe(false);
        expect(texto.endsWith("\n"), `${doc}/${nome}`).toBe(true);
      }
    }
  });
});
