// Confere que a versão em vigor dos Termos de uso e da Política de privacidade no banco
// (configuracoes, migration 1210; F2.14, SC-04) é a do site: a versão é o maior v<N>.md da pasta,
// a vigência é a do cabeçalho do arquivo (v2 em diante) ou a documentosVigencia do config.ts (v1),
// e o sha-256 do arquivo, byte a byte, é o código guardado em cada aceite.
// Uso: node scripts/conferir-documentos.mjs '<json de documentos_vigentes()>'   (o test-db.sh chama)
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** "1º de dezembro de 2026" ou "2026-12-01" para "2026-12-01"; null se não entender. */
export function dataIso(texto) {
  const t = String(texto ?? "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
  const m = t.match(/^(\d{1,2})º? de ([a-zç]+) de (\d{4})$/i);
  const mes = m ? MESES.indexOf(m[2].toLowerCase()) + 1 : 0;
  if (!m || mes === 0) return null;
  return `${m[3]}-${String(mes).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
}

/** A vigência por extenso do config.ts do site (a da v1). */
export function vigenciaDoConfig(textoConfig) {
  return textoConfig.match(/documentosVigencia\s*=\s*"([^"]+)"/)?.[1] ?? null;
}

/**
 * Os erros de um documento (lista vazia quando tudo bate).
 * @param {{ doc: string, pasta: string, vigenciaConfig: string | null, banco: { versao: unknown, vigencia: unknown, sha256: unknown } }} p
 */
export function conferirDocumento({ doc, pasta, vigenciaConfig, banco }) {
  const erros = [];
  const versoes = readdirSync(pasta).map((n) => n.match(/^v(\d+)\.md$/)?.[1]).filter(Boolean).map(Number).sort((a, b) => a - b);
  const maior = versoes.at(-1);
  if (banco.versao !== maior) {
    erros.push(`${doc}: o banco está na versão ${banco.versao} e o site na ${maior}. Crie a migration com ${doc}_versao, ${doc}_vigencia e ${doc}_sha256 da versão nova.`);
    return erros;
  }
  const bytes = readFileSync(join(pasta, `v${maior}.md`));
  const codigo = createHash("sha256").update(bytes).digest("hex");
  if (codigo !== banco.sha256) {
    erros.push(`${doc}: o sha-256 de v${maior}.md é ${codigo} e o banco guarda ${banco.sha256}. O texto publicado não muda; se mudou, crie a migration com o código novo.`);
  }
  const cabecalho = bytes.toString("utf8").match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? "";
  const vigenciaArquivo = cabecalho.match(/^vigencia:\s*(.+)$/m)?.[1];
  const esperada = dataIso(vigenciaArquivo ?? (maior === 1 ? vigenciaConfig : null));
  if (!esperada || esperada !== banco.vigencia) {
    erros.push(`${doc}: a vigência do site é ${esperada ?? "(sem data)"} e o banco guarda ${banco.vigencia}. Acerte a migration ou o cabeçalho vigencia: do arquivo.`);
  }
  return erros;
}

/** Os erros dos dois documentos, a partir de documentos_vigentes(). */
export function conferirDocumentos(vigentes, raizSite) {
  const vigenciaConfig = vigenciaDoConfig(readFileSync(join(raizSite, "src/config.ts"), "utf8"));
  return ["termos", "privacidade"].flatMap((doc) =>
    vigentes?.[doc] ? conferirDocumento({ doc, pasta: join(raizSite, "src/documentos", doc), vigenciaConfig, banco: vigentes[doc] })
      : [`${doc}: o banco não tem a versão em vigor (documentos_vigentes).`]);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const raizSite = join(dirname(fileURLToPath(import.meta.url)), "../apps/site");
  const erros = conferirDocumentos(JSON.parse(process.argv[2] ?? "{}"), raizSite);
  for (const e of erros) console.error(e);
  if (erros.length) process.exit(1);
  console.log("Termos e Política: versão, vigência e sha-256 do banco batem com o site.");
}
