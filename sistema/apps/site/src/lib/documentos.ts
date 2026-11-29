// Termos de uso e Política de privacidade (F2.4, SC-04): lê o texto de cada versão
// (src/documentos/<documento>/v<N>.md) e monta as seções em HTML, como no desenho aprovado
// (docs/design/aprovadas/site-termos). A montagem falha se sobrar "[A CONFIRMAR" ou "[CONDICIONADO"
// em qualquer versão: nenhum ponto a confirmar vai ao ar e nenhuma frase que depende de pendência
// entra sem ela.
import { CONTATO, documentosVigencia } from "../config";

export type Documento = "termos" | "privacidade";

export interface Secao {
  id: string;
  /** Número da seção, ou "" no resumo dos Termos e no registro de mudanças. */
  n: string;
  titulo: string;
  html: string;
}

export interface VersaoDocumento {
  documento: Documento;
  versao: number;
  vigencia: string;
  /** Até quando valeu (só nas versões antigas). */
  ate?: string;
  secoes: Secao[];
  minutos: number;
}

export const TITULO: Record<Documento, string> = { termos: "Termos de uso", privacidade: "Política de privacidade" };
export const OUTRO: Record<Documento, Documento> = { termos: "privacidade", privacidade: "termos" };

const ARQUIVOS = import.meta.glob("../documentos/*/v*.md", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
const EMAILS = [CONTATO, "privacidade@t3jus.pro"];

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const ico = (n: string) => `<svg class="ico" aria-hidden="true"><use href="#i-${n}"/></svg>`;

/** Lê o arquivo: o cabeçalho (documento, versao, vigencia e ate, opcionais) e o corpo, sem o comentário. */
function ler(bruto: string, origem: string) {
  const m = bruto.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${origem}: falta o cabeçalho entre ---`);
  const cab: Record<string, string> = {};
  for (const linha of m[1]!.split("\n")) {
    const [k, ...v] = linha.split(":");
    if (k && v.length) cab[k.trim()] = v.join(":").trim();
  }
  const corpo = m[2]!.replace(/<!--[\s\S]*?-->/g, "");
  for (const proibido of ["[A CONFIRMAR", "[CONDICIONADO", "[a confirmar"]) {
    if (corpo.includes(proibido)) throw new Error(`${origem}: sobrou "${proibido}" no texto. Preencha ou retire a frase antes de publicar.`);
  }
  return { cab, corpo };
}

/** Onde fica cada documento a partir da página aberta: na versão fixa, as remissões levam à versão fixa. */
export function caminho(doc: Documento, fixa: boolean, versao: number) {
  return fixa ? `/${doc}/v${versao}` : `/${doc}`;
}

function inline(texto: string, ctx: { doc: Documento; fixa: boolean; versao: number; secoes: Map<string, string> }) {
  const guarda: string[] = [];
  const g = (h: string) => `\uE000${guarda.push(h) - 1}\uE001`;
  let s = esc(texto);
  // [texto](@documento#ancora): remissão ao outro documento (ou ao mesmo)
  s = s.replace(/\[([^\]]+)\]\(@(termos|privacidade)(#[^)]*)?\)/g, (_, rot: string, d: Documento, ancora = "") =>
    g(`<a href="${caminho(d, ctx.fixa, ctx.versao)}${ancora}">${rot}</a>`));
  s = s.replace(/`([^`]+)`/g, (_, c: string) => {
    const alvo: Record<string, string> = {
      "app.t3jus.pro": "https://app.t3jus.pro",
      "t3jus.pro": "/",
      "t3jus.pro/termos": caminho("termos", ctx.fixa, ctx.versao),
      "t3jus.pro/privacidade": caminho("privacidade", ctx.fixa, ctx.versao),
    };
    // t3jus.pro/precos fica sem link até a página de preços existir (F2.8).
    return g(alvo[c] ? `<a class="end" href="${alvo[c]}">${c}</a>` : `<span class="end">${c}</span>`);
  });
  for (const e of EMAILS) s = s.split(e).join(g(`<a href="mailto:${e}">${e}</a>`));
  s = s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/(seç(?:ão|ões) )(\d+)(?:\.(\d+))?/g, (todo, pre: string, n: string, sub?: string) => {
    if (!ctx.secoes.has(n)) return todo;
    const alvo = sub ? `#${n}.${sub}` : `#${ctx.secoes.get(n)}`;
    return `${pre}<a href="${alvo}">${n}${sub ? "." + sub : ""}</a>`;
  });
  for (let i = 0; i < 2; i++) s = s.replace(/\uE000(\d+)\uE001/g, (_, k: string) => guarda[Number(k)]!);
  if (/\[|\]|\{\{/.test(s.replace(/<[^>]+>/g, ""))) throw new Error(`${ctx.doc}: marcação que sobrou no texto: ${texto}`);
  return s;
}

/** A linha do tempo do teste grátis (Termos, logo depois do 5.1): só repete o texto da seção 5. */
const TEMPO = `<figure class="tempo" aria-labelledby="tempo-leg"><ol>
<li><span class="d" aria-hidden="true">1-7</span><b>Dias 1 a 7</b><span>Usa o Portal inteiro, sem pagar.</span></li>
<li><span class="d" aria-hidden="true">8</span><b>A partir do 8º dia</b><span>Só consulta. Os sócios baixam os dados.</span></li>
<li><span class="d" aria-hidden="true">${ico("cadeado")}</span><b>Acesso fechado</b><span>Dados guardados por 12 meses.</span></li>
<li><span class="d" aria-hidden="true">${ico("x")}</span><b>Fim da guarda</b><span>Os dados são apagados de vez.</span></li>
</ol><p class="volta">${ico("check")}Assinou? O Portal volta a funcionar por inteiro na hora.</p>
<figcaption id="tempo-leg">O teste grátis em imagem. O texto desta seção vale mais do que a imagem.</figcaption></figure>`;

function blocos(id: string, titulo: string, linhas: string[], ctx: Parameters<typeof inline>[1], vigencia: string) {
  const out: string[] = [];
  let lista: string[] = [];
  let tab: string[] = [];
  const fecha = () => {
    if (lista.length) {
      if (id === "resumo") out.push(`<ul>${lista.map((x) => `<li>${ico("check")}<span>${x}</span></li>`).join("")}</ul>`);
      else out.push(`<ul class="marcas${titulo.startsWith("Palavras") ? " definicoes" : ""}">${lista.map((x) => `<li>${x}</li>`).join("")}</ul>`);
      lista = [];
    }
    if (tab.length) {
      const celulas = (l: string) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      const cab = celulas(tab[0]!);
      const registro = id === "mudancas";
      const th = cab.map((c) => `<th scope="col">${c}</th>`).join("") + (registro ? '<th scope="col">Texto</th>' : "");
      const corpo = tab.slice(2).map((l) => {
        const r = celulas(l);
        let tds = r.map((c, i) => {
          const valor = registro && i === 1 ? c.replace("{{vigencia}}", vigencia) : c;
          const cel = registro && i === 0 ? `Versão ${esc(c)}` : inline(valor, ctx);
          return `<td data-r="${cab[i]}">${cel}</td>`;
        }).join("");
        if (registro) tds += `<td data-r="Texto"><a href="/${ctx.doc}/v${r[0]}">Ler a versão ${r[0]}</a></td>`;
        return `<tr>${tds}</tr>`;
      }).join("");
      out.push(`<div class="tab-wrap"><table class="tab"><thead><tr>${th}</tr></thead><tbody>${corpo}</tbody></table></div>`);
      tab = [];
    }
  };
  for (const linha of linhas) {
    const t = linha.trim();
    if (!t) { fecha(); continue; }
    if (t.startsWith("|")) { if (lista.length) fecha(); tab.push(t); continue; }
    if (t.startsWith("- ")) { if (tab.length) fecha(); lista.push(inline(t.slice(2), ctx)); continue; }
    fecha();
    const item = t.match(/^(\d+)\.(\d+)\. (.*)$/);
    if (item) {
      const cid = `${item[1]}.${item[2]}`;
      out.push(`<div class="clausula" id="${cid}"><a class="num" href="#${cid}" aria-label="Item ${cid}, link direto">${cid}</a><p>${inline(item[3]!, ctx)}</p></div>`);
      if (ctx.doc === "termos" && cid === "5.1") out.push(TEMPO);
      continue;
    }
    out.push(`<p>${inline(t, ctx)}</p>`);
  }
  fecha();
  return out.join("");
}

function montar(doc: Documento, versao: number, fixa: boolean): VersaoDocumento {
  const origem = `../documentos/${doc}/v${versao}.md`;
  const bruto = ARQUIVOS[origem];
  if (!bruto) throw new Error(`Não existe ${origem}`);
  const { cab, corpo } = ler(bruto, origem);
  if (cab.documento !== doc || Number(cab.versao) !== versao) throw new Error(`${origem}: o cabeçalho não bate com o arquivo`);
  const vigencia = cab.vigencia || documentosVigencia;
  const brutas: { id: string; n: string; titulo: string; linhas: string[] }[] = [];
  for (const linha of corpo.split("\n")) {
    const m = linha.match(/^## (?:(\d+)\. )?(.+?) \{#([a-z0-9-]+)\}\s*$/);
    if (m) { brutas.push({ n: m[1] ?? "", titulo: m[2]!, id: m[3]!, linhas: [] }); continue; }
    if (linha.startsWith("## ")) throw new Error(`${origem}: seção sem âncora fixa: ${linha}`);
    brutas.at(-1)?.linhas.push(linha);
  }
  const ids = new Set<string>();
  for (const s of brutas) {
    if (ids.has(s.id)) throw new Error(`${origem}: âncora repetida #${s.id}`);
    ids.add(s.id);
  }
  const ctx = { doc, fixa, versao, secoes: new Map(brutas.filter((s) => s.n).map((s) => [s.n, s.id])) };
  const secoes = brutas.map((s) => ({ id: s.id, n: s.n, titulo: s.titulo, html: blocos(s.id, s.titulo, s.linhas, ctx, vigencia) }));
  const palavras = corpo.match(/[\p{L}\p{N}]+/gu)?.length ?? 0;
  return { documento: doc, versao, vigencia, ate: cab.ate, secoes, minutos: Math.max(1, Math.round(palavras / 200)) };
}

/** As versões publicadas de um documento, da mais antiga à mais nova. */
export function versoes(doc: Documento): number[] {
  return Object.keys(ARQUIVOS)
    .map((k) => k.match(new RegExp(`/${doc}/v(\\d+)\\.md$`)))
    .filter((m): m is RegExpMatchArray => Boolean(m))
    .map((m) => Number(m[1]))
    .sort((a, b) => a - b);
}

export const versaoAtual = (doc: Documento) => versoes(doc).at(-1)!;

/** Uma versão do documento. `fixa` diz se a página aberta é o endereço fixo da versão (/termos/v1). */
export function documento(doc: Documento, versao = versaoAtual(doc), fixa = false): VersaoDocumento {
  return montar(doc, versao, fixa);
}
