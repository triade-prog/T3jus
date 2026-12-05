// Peças puras da tela da Reforma tributária no Financeiro (F3.209; FI-26), desenho aprovado em
// docs/design/aprovadas/portal-reforma-tributaria (D46, Carol, 04/12/2026). Os números vêm prontos
// do servidor (o motor de packages/domain roda na api-portal); aqui só se escolhe o que mostrar, se
// arredonda para a tela e se escreve em palavras. Sem "use client": os testes rodam no Node.

import {
  CHAVES_REFORMA, CLASSIFICACAO_PADRAO, formatarPercentual, parametrosMaisNovos, reais, ROTULO_CATEGORIA_REFORMA,
  type CalculoReforma, type EmissaoReforma, type EmissaoReformaResumo, type EmissoesReforma, type ParametroReforma, type CenarioInformado, type ClassificacaoReforma, type ConfirmacaoReforma, type DespesaCategoriaReforma,
  type LinhaMemoria, type RegimeReforma, type ResultadoAnoReforma, type ResultadoRegime, type SalvarCenarioReforma, type TipoFornecedor,
} from "@t3jus/domain";
import { textoDoErro, type ErroApi } from "../api.ts";

export const ROTA_REFORMA = "/financeiro/reforma-tributaria";
export const API_REFORMA = "/v1/escritorio/financeiro/reforma";

/** Os anos da comparação (2026 é a base) e o que abre primeiro. */
export const ANOS_COMPARACAO = [2027, 2028, 2029, 2030, 2031, 2032, 2033] as const;
export const ANO_INICIAL = 2027;

export type Unidade = "ano" | "mes" | "receita";
export const UNIDADES: { u: Unidade; nome: string }[] = [
  { u: "ano", nome: "Por ano" },
  { u: "mes", nome: "Por mês" },
  { u: "receita", nome: "% da receita" },
];

/** Os quatro cartões, na ordem do desenho. */
export const CARTOES: { id: RegimeReforma; sobre: string; nome: string; longo: string }[] = [
  { id: "SIMPLES_UNIFICADO", sobre: "Simples Nacional", nome: "Unificado", longo: "Simples unificado" },
  { id: "SIMPLES_HIBRIDO", sobre: "Simples Nacional", nome: "Híbrido", longo: "Simples híbrido" },
  { id: "PRESUMIDO", sobre: "Lucro", nome: "Presumido", longo: "Lucro Presumido" },
  { id: "REAL", sobre: "Lucro", nome: "Real", longo: "Lucro Real" },
];
const CURTO: Record<RegimeReforma, string> = { SIMPLES_UNIFICADO: "unificado", SIMPLES_HIBRIDO: "híbrido", PRESUMIDO: "Presumido", REAL: "Real" };
export const NOME_REGIME: Record<RegimeReforma, string> = {
  SIMPLES_UNIFICADO: "Simples unificado",
  SIMPLES_HIBRIDO: "Simples híbrido",
  PRESUMIDO: "Lucro Presumido",
  REAL: "Lucro Real",
};

// ------------------------------------------------------------------------- números na tela

/** Centavos em reais inteiros, meio para cima, como nos cartões: 53430000 → "R$ 534.300". */
export function reaisInteiros(centavos: number): string {
  const neg = centavos < 0;
  const a = Math.abs(centavos);
  const r = Math.floor(a / 100) + (a % 100 >= 50 ? 1 : 0);
  return `${neg && r > 0 ? "-" : ""}R$ ${r.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

/** Fração com 8 casas em percentual: "0.16912500" → "16,9%". */
export const pct = (taxa: string | null, casas = 1) => (taxa === null ? "—" : formatarPercentual(taxa, casas));

/** Um valor do cartão na unidade escolhida: por ano, por mês (÷ 12) ou sobre a receita. */
export function naUnidade(centavos: number, receita: number, u: Unidade): string {
  if (u === "mes") return reaisInteiros(Math.round(centavos / 12));
  if (u === "receita") return receita > 0 ? formatarPercentual(((centavos / receita)).toFixed(8), 1) : "—";
  return reaisInteiros(centavos);
}

/** A diferença de tributos frente a 2026, em palavras. */
export function textoVariacao(v: number): string {
  if (Math.abs(v) < 50) return "Tributos iguais aos de 2026";
  return `${reaisInteiros(Math.abs(v))} a ${v > 0 ? "mais" : "menos"} de tributos que em 2026`;
}

const MESES_CURTOS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
/** "2025-12-01" → "dez/2025". */
export const mesAnoCurto = (d: string) => `${MESES_CURTOS[Number(d.slice(5, 7)) - 1]}/${d.slice(0, 4)}`;
/** "2026-12-04" → "04/12/2026". */
export const dataBr = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;

const BRASILIA = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});
/** Um instante em Brasília: "02/12/2026, às 10h14". */
export function quandoBr(instante: string): string {
  const t = Date.parse(instante);
  if (Number.isNaN(t)) return instante;
  const p = Object.fromEntries(BRASILIA.formatToParts(new Date(t)).map((x) => [x.type, x.value]));
  return `${p.day}/${p.month}/${p.year}, às ${p.hour}h${p.minute}`;
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

// ------------------------------------------------------------------------- os cartões do ano

export interface Cartao {
  id: RegimeReforma;
  sobre: string;
  nome: string;
  longo: string;
  r: ResultadoRegime;
  hoje: boolean;
  /** Fora só pela escolha do semestre já feita (o híbrido do ano inteiro em 2027). */
  porSemestre: boolean;
  /** Fora por regra (limite do Simples, por exemplo): o motivo vem do motor. */
  fora: string | null;
  melhor: boolean;
}

/**
 * Os quatro cartões do ano. O de maior resultado ganha o selo; conta quem é elegível ou ficou de
 * fora só porque o 1º semestre já foi escolhido (o cartão mostra o ano inteiro, para comparar).
 */
export function cartoesDoAno(a: ResultadoAnoReforma, cen: CenarioInformado | null): Cartao[] {
  const lista: Cartao[] = [];
  for (const c of CARTOES) {
    const r = a.regimes.find((x) => x.id === c.id);
    if (!r) continue;
    const s1 = a.ano === 2027 ? cen?.simples2027S1 ?? null : null;
    const porSemestre = !r.elegivel && !!r.semestres && !!s1 && r.semestres.s1 !== s1;
    lista.push({ ...c, r, hoje: cen?.regimeAtual === c.id, porSemestre, fora: !r.elegivel && !porSemestre ? r.motivo ?? "Fora das regras deste regime" : null, melhor: false });
  }
  let melhor: Cartao | null = null;
  for (const c of lista) if (!c.fora && (!melhor || c.r.resultado.centavos > melhor.r.resultado.centavos)) melhor = c;
  if (melhor) melhor.melhor = true;
  return lista;
}

/** Os cartões que entram na comparação, do maior resultado ao menor. */
export const ordenados = (cs: Cartao[]) => cs.filter((c) => !c.fora).sort((x, y) => y.r.resultado.centavos - x.r.resultado.centavos);

/** A nota no pé do cartão. */
export function notaCartao(c: Cartao, a: ResultadoAnoReforma, cen: CenarioInformado | null): string | null {
  if (c.fora) return `Fora deste escritório: ${c.fora}.`;
  const partes: string[] = [];
  if (c.porSemestre && cen?.simples2027S1) partes.push(`Em ${a.ano}, o 1º semestre já está decidido (${cen.simples2027S1 === "UNIFICADO" ? "unificado" : "híbrido"}): aqui, o ano inteiro, só para comparar.`);
  if (c.id === "SIMPLES_UNIFICADO") partes.push("A redução de 30% do art. 127 não vale no DAS.");
  if (c.id === "SIMPLES_HIBRIDO") partes.push(`DAS sem o PIS/Cofins, mais IBS/CBS por fora, ${a.reducao127.aplicada ? "com" : "sem"} a redução de 30%.`);
  return partes.length ? partes.join(" ") : null;
}

/** As opções do Simples do ano para a folha "a escolha é por semestre" (as que dá para escolher). */
export function opcoesSimples(a: ResultadoAnoReforma, cen: CenarioInformado | null): { nome: string; nota: string; r: ResultadoRegime }[] {
  return a.regimes.filter((r) => r.semestres && r.elegivel).map((r) => {
    const s = r.semestres!;
    const nome = s.s1 === s.s2 ? `${s.s1 === "UNIFICADO" ? "Unificado" : "Híbrido"} nos dois semestres`
      : `1º ${s.s1 === "UNIFICADO" ? "unificado" : "híbrido"}, 2º ${s.s2 === "UNIFICADO" ? "unificado" : "híbrido"}`;
    const hoje = s.s1 === s.s2 && cen?.regimeAtual === (s.s1 === "UNIFICADO" ? "SIMPLES_UNIFICADO" : "SIMPLES_HIBRIDO");
    return { nome, nota: hoje ? "Como está hoje" : `Tributos ${reaisInteiros(r.totalTributos.centavos)}`, r };
  });
}

// ------------------------------------------------------------------------- em resumo

export interface Resumo {
  titulo: string;
  frente: string;
  frenteResto: string;
  ate: string;
  ateResto: string;
  pesar: string | null;
}

/** "Em resumo": quem deixa mais no ano, se segue na frente até 2033 e o ponto do crédito do cliente PJ. */
export function resumoDoAno(serie: ResultadoAnoReforma[], ano: number, cen: CenarioInformado | null): Resumo | null {
  const a = serie.find((x) => x.ano === ano);
  if (!a) return null;
  const ord = ordenados(cartoesDoAno(a, cen));
  const p = ord[0];
  if (!p) return null;
  const titulo = `Na estimativa, o ${p.longo}${p.hoje ? ", seu regime hoje," : ""} deixa mais para a sociedade`;
  const frente = `${reaisInteiros(p.r.resultado.centavos)} de resultado em ${ano}.`;
  const dif = (c: Cartao) => reaisInteiros(p.r.resultado.centavos - c.r.resultado.centavos);
  const resto: string[] = [];
  if (ord[1]) resto.push(`O segundo melhor, o ${ord[1].longo}, deixa ${dif(ord[1])} a menos.`);
  if (ord[2]) resto.push(`O ${ord[2].longo}, ${dif(ord[2])} a menos.`);

  const depois = serie.filter((x) => x.ano > ano);
  const virada = depois.map((x) => ({ x, o: ordenados(cartoesDoAno(x, cen)) })).find(({ o }) => o[0] && o[0].id !== p.id);
  const ultimo = serie[serie.length - 1]!;
  const oUlt = ordenados(cartoesDoAno(ultimo, cen));
  let ate: string;
  let ateResto: string;
  if (ano === ultimo.ano) {
    ate = `${ano} é o último ano da transição`;
    ateResto = ", com IBS e CBS inteiros.";
  } else if (!virada) {
    ate = `Continua na frente até ${ultimo.ano}`;
    const d = oUlt[0] && oUlt[1] ? reaisInteiros(oUlt[0].r.resultado.centavos - oUlt[1].r.resultado.centavos) : null;
    ateResto = `, em todos os anos da transição.${d ? ` Em ${ultimo.ano}, a distância para o segundo chega a ${d}.` : ""}`;
  } else {
    ate = `Em ${virada.x.ano}, o ${virada.o[0]!.longo} passa à frente`;
    ateResto = `. Veja a transição ano a ano, abaixo.`;
  }

  let pesar: string | null = null;
  const c = (x: Cartao) => x.r.creditoPj100?.centavos ?? null;
  const outros = ord.slice(1, 3).filter((x) => c(x) !== null);
  if (c(p) !== null && outros.length && outros.every((x) => c(x)! - c(p)! >= 100)) {
    const media = outros.reduce((s, x) => s + c(x)!, 0) / outros.length / 100;
    pesar = `no ${CURTO[p.id]}, o cliente empresa abate ${reais(c(p)!)} a cada R$ 100 pagos; ${outros.map((x) => `no ${CURTO[x.id]}`).join(" e ")}, cerca de R$ ${Math.round(media)}.`;
  }
  return { titulo, frente, frenteResto: resto.join(" "), ate, ateResto, pesar };
}

// ------------------------------------------------------------------------- transição

/** O que muda no ano, na coluna da transição. */
export function oQueMuda(serie: ResultadoAnoReforma[], ano: number): { titulo: string; texto: string; selo: "base" | "premissa" | null } {
  const a = serie.find((x) => x.ano === ano)!;
  if (!a.aliquotas.cbs) return { titulo: "Base: as regras de hoje", texto: "PIS/Cofins, ISS e, no Simples, o DAS de sempre", selo: "base" };
  const ant = serie.find((x) => x.ano === ano - 1);
  const titulo = `CBS ${pct(a.aliquotas.cbs, 2)} · IBS ${pct(a.aliquotas.ibs, 2)}`;
  const iss = Number(a.aliquotas.issMantido);
  const textoIss = iss >= 1 ? "ISS inteiro" : iss <= 0 ? "Acaba o ISS" : `ISS cai para ${Math.round(iss * 100)}% do atual`;
  let texto: string;
  if (!ant?.aliquotas.cbs) texto = `Acaba o PIS/Cofins. ${textoIss}`;
  else if (ant.aliquotas.cbs === a.aliquotas.cbs && ant.aliquotas.ibs === a.aliquotas.ibs && ant.aliquotas.issMantido === a.aliquotas.issMantido) texto = `Igual a ${ant.ano}. ${textoIss}`;
  else if (iss <= 0) texto = "IBS e CBS inteiros. Acaba o ISS";
  else if (Number(ant.aliquotas.issMantido) >= 1) texto = `O IBS começa a subir. O ${textoIss}`;
  else texto = textoIss;
  return { titulo, texto, selo: premissaNoAno(a) ? "premissa" : null };
}

/** Se a CBS ou o IBS do ano ainda é premissa (pela situação dos parâmetros citados na memória). */
export function premissaNoAno(a: ResultadoAnoReforma): boolean {
  for (const r of a.regimes) for (const l of r.memoria) for (const p of l.parametros) if ((p.chave === "cbs" || p.chave === "ibs") && p.situacao === "PREMISSA") return true;
  return false;
}

// ------------------------------------------------------------------------- memória

const SITUACAO: Record<string, string> = { PREMISSA: "premissa", LEI: "lei", OFICIAL: "oficial" };

/** Uma linha da memória em quatro colunas: linha, conta, valor e fonte com a vigência. */
export function linhaMemoria(l: LinhaMemoria): { linha: string; conta: string; valor: string; fonte: string } {
  const linha = l.periodo ? `${l.rotulo} (${l.periodo})` : l.rotulo;
  const conta = l.valores.length ? `${l.formula} · ${l.valores.join("; ")}` : l.formula;
  let valor: string;
  if (l.resultado.tipo === "DINHEIRO") {
    const c = l.resultado.valor.centavos;
    valor = /crédito do cliente pj a cada/i.test(l.rotulo) ? `${reais(c)} a cada R$ 100` : c < 0 ? `− ${reais(-c)}` : reais(c);
  } else if (l.resultado.tipo === "TAXA") valor = taxaCurta(l.resultado.valor);
  else valor = l.resultado.valor;
  const fontes: string[] = [];
  for (const p of l.parametros) {
    const norma = [p.fonte.norma, p.fonte.artigo].filter(Boolean).join(", ");
    const vig = p.valeAte ? `vale de ${dataBr(p.valeDe)} a ${dataBr(p.valeAte)}` : `vale desde ${dataBr(p.valeDe)}`;
    const t = `${norma} · ${vig} · ${SITUACAO[p.situacao] ?? p.situacao}`;
    if (!fontes.includes(t)) fontes.push(t);
  }
  return { linha, conta, valor, fonte: fontes.join("; ") || "—" };
}

/** Taxa com até 4 casas, sem zeros sobrando: "0.11237500" → "11,2375%". */
export function taxaCurta(t: string): string {
  const v = formatarPercentual(t, 4);
  return v.replace(/(,\d*?)0+%$/, "$1%").replace(/,%$/, "%");
}

// ------------------------------------------------------------------------- dados do Financeiro

export interface ItemDado {
  chave: ConfirmacaoReforma;
  rotulo: string;
  valor: string;
  origem: string;
  conferido: boolean;
  /** O que se ajusta: um valor em reais, por mês ou não, as pessoas ou o percentual. */
  ajuste: "reais" | "mes" | "pessoas" | "percentual" | null;
  /** Falta para o cálculo rodar (RBT12 sem 12 meses de dado). */
  falta: boolean;
}

/** A folha "Do seu Financeiro": cada número com a origem e se a sócia já conferiu. */
export function itensDoFinanceiro(c: CalculoReforma): ItemDado[] {
  const f = c.financeiro;
  const cen = c.cenario;
  const conf = (k: ConfirmacaoReforma) => !c.faltaConfirmar.includes(k);
  const desp = f.despesas.reduce((s, d) => s + d.valor, 0);
  const rbt12 = cen?.rbt12 ?? (f.mesesComDado >= 12 ? f.receitaServico : null);
  const socios = cen?.socios ?? f.pessoas.socios;
  const adv = cen?.advogadosNaoSocios ?? f.pessoas.advogadosNaoSocios;
  const emp = cen?.empregados ?? f.pessoas.empregados;
  const pj = cen?.parcelaPj ?? f.parcelaPj;
  const fixo = c.iss[0]?.modalidade === "FIXO" || cen?.iss?.modalidade === "FIXO";
  const fgts = fgtsDoAno(c);
  const recebido = f.mesesComDado === 0 ? "Nenhum recebimento nos 12 meses fechados." : `Recebido de ${mesAnoCurto(f.periodo.de)} a ${mesAnoCurto(f.periodo.ate)}, ${plural(f.mesesComDado, "mês com dado", "meses com dado")}.`;
  return [
    { chave: "RECEITA", rotulo: "Receita de serviço, 12 meses", valor: reais(f.receitaServico), conferido: conf("RECEITA"), ajuste: null, falta: false,
      origem: `${recebido} Juros e multa ficam à parte: ${reais(f.multaJuros)} no período.` },
    { chave: "RBT12", rotulo: "RBT12 do Simples", valor: rbt12 === null ? "Falta informar" : reais(rbt12), conferido: rbt12 !== null && conf("RBT12"), ajuste: "reais",
      falta: rbt12 === null,
      origem: cen?.rbt12 !== null && cen?.rbt12 !== undefined ? "Informado por você." : rbt12 === null
        ? `O Financeiro tem ${plural(f.mesesComDado, "mês", "meses")} com dado. Informe a receita bruta dos últimos 12 meses, sem juros e multa.`
        : "Mesma receita, sem juros e multa. Origem: Financeiro." },
    { chave: "DESPESAS", rotulo: "Despesas do escritório", valor: `${reais(Math.round(desp / 12))}/mês`, conferido: conf("DESPESAS"), ajuste: null, falta: false,
      origem: "A pagar, contas pagas de Aluguel, Fornecedores, Taxas e Outras. Ficam fora impostos, custas, despesas de cliente e empréstimos." },
    { chave: "FOLHA", rotulo: "Folha", valor: `${reais(cen?.folhaMensal ?? f.folhaMensal)}/mês`, conferido: conf("FOLHA"), ajuste: "mes", falta: false,
      origem: `${c.origens.folha === "INFORMADO" ? "Informada por você." : "Contas de Pessoal."} ${fgts ? `O FGTS de ${fgts} é calculado.` : "O FGTS é calculado."}` },
    { chave: "PRO_LABORE", rotulo: "Pró-labore", valor: `${reais(cen?.proLaboreMensal ?? f.proLaboreMensal)}/mês`, conferido: conf("PRO_LABORE"), ajuste: "mes", falta: false,
      origem: `${c.origens.proLabore === "INFORMADO" ? "Informado por você." : "Contas de Retiradas."} Só o pró-labore: a distribuição de lucros não é pedida nem guardada.` },
    { chave: "PESSOAS", rotulo: "Pessoas", valor: `${plural(socios, "sócio", "sócios")} · ${plural(adv, "advogado não sócio", "advogados não sócios")} · ${plural(emp, "empregado", "empregados")}`,
      conferido: conf("PESSOAS"), ajuste: "pessoas", falta: false,
      origem: `${c.origens.pessoas === "INFORMADO" ? "Informado por você." : "Inscrições na OAB ativas, contadas por pessoa. Quem é sócio vem da Equipe."}${fixo ? ` Os ${socios + adv} advogados entram no ISS fixo.` : ""}` },
    { chave: "PARCELA_PJ", rotulo: "Clientes PJ", valor: pj === null ? "Sem recebimentos" : `${formatarPercentual(pj, 0)} do recebido`, conferido: conf("PARCELA_PJ"), ajuste: "percentual", falta: false,
      origem: c.origens.parcelaPj === "INFORMADO" ? "Informado por você. Clientes do Simples ou imunes não aproveitam o crédito."
        : "Pelo cadastro dos clientes. Se parte deles for do Simples ou imune, diminua: eles não aproveitam o crédito." },
  ];
}

/** O FGTS do ano, como a memória cita ("8%"); nulo sem cálculo. */
function fgtsDoAno(c: CalculoReforma): string | null {
  const l = c.resultado?.[0]?.memoriaComum.find((x) => x.rotulo === "FGTS");
  const p = l?.parametros.find((x) => x.chave === "fgts");
  return p ? taxaCurta(p.valor) : null;
}

/** "Confira cada um: falta 1." */
export function textoConferir(n: number): string {
  return n === 0 ? "Já entram no cálculo. Todos conferidos." : `Já entram no cálculo. Confira cada um: falta ${n}.`;
}

// ------------------------------------------------------------------------- classificação

export const NOME_TIPO: Record<TipoFornecedor, string> = {
  REGULAR: "Regular",
  SIMPLES: "Fornecedor do Simples",
  NAO_CONTRIBUINTE: "Não contribuinte",
  SEM_CLASSIFICACAO: "Sem classificação",
};
const TIPO_CURTO: Record<TipoFornecedor, string> = {
  REGULAR: "regular",
  SIMPLES: "do Simples",
  NAO_CONTRIBUINTE: "não contribuinte",
  SEM_CLASSIFICACAO: "sem classificação",
};

type Classe = Pick<ClassificacaoReforma, "tipo" | "reducao" | "creditavel" | "pisCofins2026">;

/** A classificação que vale para a categoria: a escolhida ou o padrão. */
export function classeDaCategoria(c: CalculoReforma, d: DespesaCategoriaReforma): { classe: Classe; padrao: boolean; nota: string | null } {
  const x = c.classificacoes.find((k) => k.nivel === "CATEGORIA" && k.chave === d.categoria);
  if (x) return { classe: x, padrao: false, nota: null };
  const p = c.padroes[d.categoria];
  return { classe: p, padrao: true, nota: p.nota };
}

/** "Regular · redução de 70%", ou a nota do padrão das taxas. */
export function textoClasse(k: Classe, nota: string | null): string {
  if (nota && /tarifas de banco/i.test(nota)) return "Tarifas de banco: regra própria de crédito";
  if (k.tipo === "REGULAR") return `Regular · ${k.reducao ? `redução de ${k.reducao}%` : "sem redução"}`;
  if (k.tipo === "SIMPLES") return "Fornecedor do Simples";
  if (k.tipo === "NAO_CONTRIBUINTE") return "Não contribuinte · sem crédito";
  return "Sem classificação · conta sem crédito";
}

/** A linha de baixo: os fornecedores detalhados ou o que tem na categoria. */
export function textoDetalhe(c: CalculoReforma, d: DespesaCategoriaReforma): string {
  const det = d.fornecedores.map((f) => ({ f, k: c.classificacoes.find((x) => x.nivel === "FORNECEDOR" && x.chave === f.chave) })).filter((x) => x.k);
  if (det.length === 0) return d.contas === 0 ? "Nenhuma conta no período" : `${plural(d.contas, "conta", "contas")} no período, todas pelo padrão`;
  const grupos = new Map<TipoFornecedor, string[]>();
  for (const x of det) grupos.set(x.k!.tipo, [...(grupos.get(x.k!.tipo) ?? []), x.f.nome ?? x.f.chave]);
  const partes = [...grupos].map(([t, nomes]) => `${juntar(nomes)}, ${TIPO_CURTO[t]}${t === "NAO_CONTRIBUINTE" && nomes.length > 1 ? "s" : ""}`);
  return `${plural(det.length, "fornecedor detalhado", "fornecedores detalhados")}: ${partes.join("; ")}`;
}

export function juntar(nomes: string[]): string {
  if (nomes.length <= 1) return nomes.join("");
  return `${nomes.slice(0, -1).join(", ")} e ${nomes[nomes.length - 1]}`;
}

/** O creditável que acompanha o tipo (a v1 não pede a fração na tela). */
export const creditavelDoTipo = (t: TipoFornecedor) => (t === "REGULAR" || t === "SIMPLES" ? "1" : "0");

export const nomeCategoria = (d: DespesaCategoriaReforma) => ROTULO_CATEGORIA_REFORMA[d.categoria];

// ------------------------------------------------------------------------- salvar o cenário

/** O cenário inteiro para o PUT (a rota troca tudo), com a mudança por cima. */
export function corpoCenario(cen: CenarioInformado | null, mudanca: Partial<SalvarCenarioReforma>): SalvarCenarioReforma {
  const base: SalvarCenarioReforma = {
    versao: cen?.versao ?? 0,
    regimeAtual: cen?.regimeAtual ?? null,
    simples2027S1: cen?.simples2027S1 ?? null,
    municipioIbge: cen?.municipioIbge ?? null,
    iss: cen?.iss ? { modalidade: cen.iss.modalidade, anualProfissional: cen.iss.anualProfissional, aliquota: cen.iss.aliquota } : null,
    socios: cen?.socios ?? null,
    advogadosNaoSocios: cen?.advogadosNaoSocios ?? null,
    empregados: cen?.empregados ?? null,
    folhaMensal: cen?.folhaMensal ?? null,
    proLaboreMensal: cen?.proLaboreMensal ?? null,
    parcelaPj: cen?.parcelaPj ?? null,
    rbt12: cen?.rbt12 ?? null,
    receitaExtraordinaria: cen?.receitaExtraordinaria ?? 0,
    acrescimoPresuncao: cen?.acrescimoPresuncao ?? true,
    confirmados: [...(cen?.confirmados ?? [])],
    art127: cen ? [...cen.art127.condicoes] : [false, false, false, false, false],
  };
  const r = { ...base, ...mudanca };
  // O 1º semestre de 2027 só existe no Simples (o banco recusa nos outros regimes).
  if (r.regimeAtual !== "SIMPLES_UNIFICADO" && r.regimeAtual !== "SIMPLES_HIBRIDO") r.simples2027S1 = null;
  return r;
}

/** Percentual digitado ("65", "65,5") em fração com até 8 casas; nulo se inválido. */
export function lerPercentual(t: string): string | null {
  const m = /^\s*(\d{1,3})(?:[,.](\d{1,2}))?\s*%?\s*$/.exec(t);
  if (!m) return null;
  const centesimos = Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
  if (centesimos > 10000) return null;
  return (centesimos / 10000).toFixed(4);
}

/** As cinco condições do art. 127, § 1º, II, da LC 214/2025, como a sócia declara. */
export const CONDICOES_127 = [
  "Os sócios são advogados, habilitados e fiscalizados pela OAB.",
  "Nenhuma pessoa jurídica é sócia do escritório.",
  "O escritório não é sócio de outra pessoa jurídica.",
  "O escritório não exerce atividade diferente da advocacia.",
  "O serviço é prestado diretamente pelos sócios, com auxiliares.",
] as const;

/** A linha da declaração no pé das condições. */
export function textoDeclaracao(cen: CenarioInformado | null): { ok: boolean; texto: string } {
  const cond = cen?.art127.condicoes ?? [false, false, false, false, false];
  const marcadas = cond.filter(Boolean).length;
  if (marcadas === 5 && cen?.art127.declaradoPor && cen.art127.declaradoEm) {
    return { ok: true, texto: `Declarado por ${cen.art127.declaradoPor.nome} em ${quandoBr(cen.art127.declaradoEm)}.` };
  }
  if (marcadas === 0) return { ok: false, texto: "Nenhuma condição marcada: a redução não entra no cálculo." };
  return { ok: false, texto: `Falta${5 - marcadas === 1 ? "" : "m"} ${plural(5 - marcadas, "condição", "condições")}: sem as cinco, a redução não entra no cálculo.` };
}

/** O ISS do município na ajuda do campo: "ISS fixo por profissional: 35 UFM por mês, R$ 211,44. Fonte: lei municipal." */
export function textoIss(c: CalculoReforma): string | null {
  const i = c.iss[0];
  if (i) {
    const fonte = /lei municipal/i.test(i.fonte.norma) ? "lei municipal" : i.fonte.norma;
    if (i.modalidade === "FIXO" && i.ufmReais && i.ufmPorMes) {
      const mes = Math.round(Number(i.ufmReais) * i.ufmPorMes * 100);
      return `ISS fixo por profissional: ${i.ufmPorMes} UFM por mês, ${reais(mes)}. Fonte: ${fonte}.`;
    }
    if (i.modalidade === "FIXO" && i.valorAnualProfissionalCentavos) return `ISS fixo por profissional: ${reais(i.valorAnualProfissionalCentavos)} por ano. Fonte: ${fonte}.`;
    if (i.modalidade === "PERCENTUAL" && i.aliquota !== null && i.aliquota !== undefined) return `ISS de ${taxaCurta(String(i.aliquota))} sobre o preço. Fonte: ${fonte}.`;
  }
  return null;
}

/** "Porto Alegre (RS) · IBGE 4314902". */
export const textoMunicipio = (m: { nome: string; uf: string; codigoIbge: string }) => `${m.nome} (${m.uf}) · IBGE ${m.codigoIbge}`;

// ------------------------------------------------------------------------- relatório emitido (F3.210)

/** A página de impressão de uma emissão; com imprimir, abre a impressão do navegador sozinha. */
export const rotaRelatorio = (id: string, imprimir = false) => `${ROTA_REFORMA}/relatorios/${id}${imprimir ? "?imprimir=1" : ""}`;

/** "Relatório nº 3, emitido em 05/12/2026, às 11h00, por Marina Ribeiro". */
export function textoEmissao(e: EmissaoReformaResumo): string {
  return `Relatório nº ${e.numero}, emitido em ${quandoBr(e.emitidoEm)}${e.emitidoPor ? `, por ${e.emitidoPor.nome}` : ""}`;
}

/** "Parâmetros da versão 1, de 04/12/2026." */
export const textoVersaoParametros = (v: { numero: number | string; publicadaEm: string }) => `Parâmetros da versão ${v.numero}, de ${dataBr(v.publicadaEm)}.`;

/** O aviso quando saiu uma versão de parâmetros mais nova que a da última emissão; nulo sem aviso. */
export function avisoParametrosNovos(es: EmissoesReforma): string | null {
  const n = parametrosMaisNovos(es);
  if (!n) return null;
  return `Saiu a versão ${n.atual.numero} dos parâmetros, de ${dataBr(n.atual.publicadaEm)}. O relatório nº ${n.ultima.numero}, de ${dataBr(n.ultima.emitidoEm.slice(0, 10))}, `
    + `usou a versão ${n.ultima.versaoParametros.numero} e continua igual. Os números desta página já usam a versão nova: emita de novo para levar ao seu contador.`;
}

/** Por que a emissão não saiu, em palavras. */
export function textoErroEmissao(erro: ErroApi): string {
  const motivo = erro.detalhes?.motivo;
  if (erro.codigo === "VERSION_CONFLICT") return "Os dados mudaram enquanto você emitia. Carregamos a versão nova: confira e emita de novo.";
  if (motivo === "SEM_CLASSIFICACAO") return "Mais de 5% das despesas estão sem classificação. Classifique em “Despesas e fornecedores” e emita de novo.";
  if (motivo === "PARAMETROS_MUDARAM") return "Saiu uma versão nova dos parâmetros enquanto você emitia. Carregamos os números novos: confira e emita de novo.";
  if (motivo === "PENDENCIAS" || motivo === "CENARIO_INCOMPLETO") return "Falta um dado para comparar os regimes. Complete o que a página pede e emita de novo.";
  if (motivo === "ERRO_NO_CALCULO") return "A conta não fechou com estes dados. Fale com a Equipe T3jus pela Ajuda.";
  if (motivo === "REFORMA_DESLIGADA") return "A calculadora foi desligada. Os relatórios já emitidos continuam guardados.";
  return textoDoErro(erro);
}

/** A emissão no formato da tela, para reaproveitar as peças da calculadora (sem recalcular). */
export function calculoDaEmissao(e: EmissaoReforma): CalculoReforma {
  const r = e.entradas;
  return {
    hoje: r.hoje, financeiro: r.financeiro, cenario: r.cenario, classificacoes: r.classificacoes, municipio: r.municipio, iss: r.iss,
    parametros: { versaoId: String(e.versaoParametros.numero), publicadaEm: e.versaoParametros.publicadaEm },
    padroes: CLASSIFICACAO_PADRAO, origens: r.origens, pendencias: [], faltaConfirmar: [], resultado: e.resultado, erro: null,
  };
}

export interface LinhaParametro {
  chave: string;
  rotulo: string;
  valor: string;
  vigencia: string;
  situacao: string;
  fonte: string;
  link: string | null;
}

/** Os parâmetros da versão guardada, na ordem das chaves do motor, com valor, vigência, situação e fonte. */
export function linhasParametros(itens: readonly ParametroReforma[]): LinhaParametro[] {
  const ordem = Object.keys(CHAVES_REFORMA);
  return [...itens]
    .sort((a, b) => ordem.indexOf(a.chave) - ordem.indexOf(b.chave) || a.valeDe.localeCompare(b.valeDe))
    .map((p) => {
      const tipo = CHAVES_REFORMA[p.chave]?.tipo;
      return {
        chave: p.chave,
        rotulo: CHAVES_REFORMA[p.chave]?.rotulo ?? p.chave,
        valor: tipo === "CENTAVOS" ? reais(Number(p.valor)) : taxaCurta(String(p.valor)),
        vigencia: p.valeAte ? `${dataBr(p.valeDe)} a ${dataBr(p.valeAte)}` : `desde ${dataBr(p.valeDe)}`,
        situacao: SITUACAO[p.situacao] ?? p.situacao,
        fonte: [p.fonte.norma, p.fonte.artigo].filter(Boolean).join(", "),
        link: p.fonte.link ?? null,
      };
    });
}

/** A declaração do art. 127 guardada com a emissão, em palavras. */
export function textoDeclaracaoEmissao(e: EmissaoReforma): { aplicada: boolean; texto: string } {
  const todas = e.art127.condicoes.every(Boolean);
  if (todas && e.art127.declaradoPor && e.art127.declaradoEm) {
    return { aplicada: true, texto: `Redução aplicada por declaração do escritório: ${e.art127.declaradoPor.nome}, em ${quandoBr(e.art127.declaradoEm)}.` };
  }
  return { aplicada: false, texto: "Redução não aplicada: o escritório não declarou as cinco condições." };
}
