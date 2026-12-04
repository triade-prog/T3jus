// Calculadora da Reforma Tributária (FI-26, F3.206): a entrada do motor. `calcular` devolve um
// ano com os 4 regimes (e as opções do Simples por semestre), a variação frente a 2026, o regime
// de maior resultado e a memória; `calcularSerie` devolve 2026 a 2033. O motor é puro (sem
// banco, relógio ou rede): a api-portal monta as entradas, chama e devolve. A tela, o PDF e a
// emissão usam o mesmo resultado. Plano: docs/design/aprovadas/portal-reforma-tributaria/PLANO.md.

import { dinheiro } from "./dinheiro.ts";
import { CHAVES_CONSUMO, despesasDoAno, normalizar, type Cenario, type Despesas, type RegimeInterno } from "./reforma_base.ts";
import { Memoria } from "./reforma_memoria.ts";
import { presumido } from "./reforma_presumido.ts";
import { real } from "./reforma_real.ts";
import { ESCALA, Regras, aplicar, dividir, lerTaxa, multiplicarTaxas, reais, taxaTexto } from "./reforma_regras.ts";
import { simples } from "./reforma_simples.ts";
import {
  ANO_BASE_REFORMA, ANO_FIM_REFORMA, ErroReforma, VERSAO_MOTOR_REFORMA, type CenarioReforma, type EscolhaSimples, type ParametrosReforma,
  type ResultadoAnoReforma, type ResultadoRegime, type TaxaEntrada,
} from "./reforma_tipos.ts";

export * from "./reforma_tipos.ts";
export { lerTaxa, taxaPercentual, taxaTexto } from "./reforma_regras.ts";

/** Fração da receita sem classificação acima da qual a emissão do PDF fica travada (plano, 2.2). */
export const LIMITE_SEM_CLASSIFICACAO = "0.05";

export const PREMISSAS_REFORMA = [
  "Preço mantido: o escritório absorve o IBS/CBS (repasse zero).",
  "A receita é distribuída igualmente pelos meses do ano.",
  "O recebido é tratado como receita (o Simples apura por competência, a não ser na opção pelo regime de caixa).",
  "A redução de alíquota das compras fica por fornecedor ou categoria, e não por operação.",
  "O RBT12 do Simples é o mesmo em todos os anos e nos dois semestres.",
  "O crédito de compra de fornecedor do Simples é hipótese da ferramenta, sem norma.",
  "Alíquotas de 2027 em diante são premissas até os atos oficiais.",
] as const;

export const AVISOS_REFORMA = [
  "Estimativa dos tributos da sociedade, sem valor de parecer; confira com o contador.",
  "Não inclui os lucros distribuídos nem a retenção de IR sobre dividendos (Lei 15.270/2025).",
  "A redução de 30% do IBS/CBS (art. 127 da LC 214/2025) não vale no DAS do Simples unificado.",
  "O Simples híbrido é escolhido por semestre. O 1º semestre de 2027 já está decidido. O 2º se escolhe em março de 2027.",
] as const;

const OUTRA: Record<EscolhaSimples, EscolhaSimples> = { UNIFICADO: "HIBRIDO", HIBRIDO: "UNIFICADO" };
const NOME: Record<EscolhaSimples, string> = { UNIFICADO: "unificado", HIBRIDO: "híbrido" };

function opcoesSimples(entrada: CenarioReforma, ano: number): { s1: EscolhaSimples; s2: EscolhaSimples; motivo: string | null }[] {
  const dec = entrada.simplesSemestres?.[ano] ?? {};
  const conflito = (s1: EscolhaSimples, s2: EscolhaSimples): string | null => {
    if (dec.s1 && dec.s1 !== s1) return `O 1º semestre de ${ano} já foi escolhido: ${NOME[dec.s1]}`;
    if (dec.s2 && dec.s2 !== s2) return `O 2º semestre de ${ano} já foi escolhido: ${NOME[dec.s2]}`;
    return null;
  };
  const r: { s1: EscolhaSimples; s2: EscolhaSimples; motivo: string | null }[] = [
    { s1: "UNIFICADO", s2: "UNIFICADO", motivo: conflito("UNIFICADO", "UNIFICADO") },
    { s1: "HIBRIDO", s2: "HIBRIDO", motivo: conflito("HIBRIDO", "HIBRIDO") },
  ];
  if (dec.s1 || dec.s2) {
    const s1 = dec.s1 ?? OUTRA[dec.s2!];
    const s2 = dec.s2 ?? OUTRA[dec.s1!];
    if (s1 !== s2) r.push({ s1, s2, motivo: null });
  }
  return r;
}

interface Ano {
  internos: RegimeInterno[];
  despesas: Despesas;
  comum: Memoria;
}

function regimesDoAno(cen: Cenario, regras: Regras, ano: number): Ano {
  const comum = new Memoria("Dados do ano");
  const despesas = despesasDoAno({ ano, cen, regras, mem: comum });
  const internos: RegimeInterno[] = [];
  for (const o of opcoesSimples(cen.entrada, ano)) {
    const secao = o.s1 === o.s2 ? `Simples ${NOME[o.s1]}` : `Simples: 1º semestre ${NOME[o.s1]}, 2º ${NOME[o.s2]}`;
    const r = simples({ ano, cen, regras, mem: new Memoria(secao) }, o.s1, o.s2);
    if (o.motivo && r.elegivel) {
      r.elegivel = false;
      r.motivo = o.motivo;
    }
    internos.push(r);
  }
  internos.push(presumido({ ano, cen, regras, mem: new Memoria("Lucro Presumido") }, despesas));
  internos.push(real({ ano, cen, regras, mem: new Memoria("Lucro Real") }, despesas));
  return { internos, despesas, comum };
}

const total = (r: RegimeInterno) => r.tributos.reduce((s, t) => s + t.valor, 0n);
const resultadoDe = (r: RegimeInterno, cen: Cenario, d: Despesas) => cen.receita + cen.juros - total(r) - d.total;
const d$ = (v: bigint) => dinheiro(Number(v));
const mapa = (o: Record<string, bigint>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, d$(v)]));

function montar(r: RegimeInterno, cen: Cenario, d: Despesas, tributos2026: bigint): ResultadoRegime {
  const { mem } = r;
  const receita = cen.receita + cen.juros;
  const tributos = mem.dinheiro({
    rotulo: "Tributos do ano",
    formula: "soma dos tributos",
    valores: r.tributos.map((t) => `${t.rotulo} = ${reais(t.valor)}`),
  }, total(r));
  const resultado = mem.dinheiro({
    rotulo: "Resultado",
    formula: "receita − tributos − despesas",
    valores: [reais(receita), reais(tributos), reais(d.total)],
  }, receita - tributos - d.total);
  const carga = receita === 0n ? null : mem.taxa({ rotulo: "Carga", formula: "tributos / receita", valores: [reais(tributos), reais(receita)] }, dividir(tributos * ESCALA, receita));
  const margem = receita === 0n ? null : mem.taxa({ rotulo: "Margem", formula: "resultado / receita", valores: [reais(resultado), reais(receita)] }, dividir(resultado * ESCALA, receita));
  let creditoPj100: bigint | null = null;
  if (r.creditoGerado !== null && cen.receita > 0n) {
    creditoPj100 = mem.dinheiro({
      rotulo: "Crédito do cliente PJ a cada R$ 100",
      formula: "crédito gerado / receita do serviço × R$ 100 (meio para cima, em centavos)",
      valores: [reais(r.creditoGerado), reais(cen.receita)],
    }, dividir(r.creditoGerado * 10000n, cen.receita));
  }
  const gerado = r.creditoGerado ?? 0n;
  const clientesPj = aplicar(gerado, cen.parcelaPj);
  return {
    id: r.id,
    regime: r.regime,
    rotulo: r.rotulo,
    semestres: r.semestres,
    elegivel: r.elegivel,
    motivo: r.motivo,
    receita: d$(receita),
    bases: mapa(r.bases),
    debitos: mapa(r.debitos),
    creditos: mapa(r.creditos),
    tributos: r.tributos.map((t) => ({ chave: t.chave, rotulo: t.rotulo, valor: d$(t.valor) })),
    totalTributos: d$(tributos),
    saldoCredor: d$(r.saldo),
    despesas: d$(d.total),
    resultado: d$(resultado),
    carga: carga === null ? null : taxaTexto(carga),
    margem: margem === null ? null : taxaTexto(margem),
    creditoPj100: creditoPj100 === null ? null : d$(creditoPj100),
    creditoClientesPj: d$(clientesPj),
    tributos2026: d$(tributos2026),
    variacao2026: d$(tributos - tributos2026),
    memoria: mem.linhas,
  };
}

/** Calcula um ano (2026 a 2033). Os parâmetros chegam com vigência por data; o ano é lido mês a mês. */
export function calcular(entrada: CenarioReforma, parametros: ParametrosReforma, ano: number): ResultadoAnoReforma {
  if (!Number.isInteger(ano) || ano < ANO_BASE_REFORMA || ano > ANO_FIM_REFORMA) {
    throw new ErroReforma("ANO_INVALIDO", `Ano fora da série: ${ano} (de ${ANO_BASE_REFORMA} a ${ANO_FIM_REFORMA})`, { ano });
  }
  const cen = normalizar(entrada);
  const regras = new Regras(parametros, entrada.iss);
  const doAno = regimesDoAno(cen, regras, ano);
  const base = ano === ANO_BASE_REFORMA ? doAno : regimesDoAno(cen, regras, ANO_BASE_REFORMA);
  const totais2026 = new Map(base.internos.map((r) => [r.id, total(r)]));
  const regimes = doAno.internos.map((r) => montar(r, cen, doAno.despesas, totais2026.get(r.id) ?? totais2026.get("SIMPLES_UNIFICADO")!));

  let melhor: ResultadoRegime | null = null;
  for (const r of regimes) if (r.elegivel && (melhor === null || r.resultado.centavos > melhor.resultado.centavos)) melhor = r;

  const efeitoMaximo: Record<string, ReturnType<typeof d$>> = {};
  if (cen.semClassificacao > 0n) {
    const regular = {
      ...cen,
      grupos: cen.grupos.map((g) => (g.tipo === "SEM_CLASSIFICACAO" ? { ...g, tipo: "REGULAR" as const, reducao: 0 as const, creditavel: ESCALA } : g)),
    };
    const outro = regimesDoAno(regular, regras, ano);
    for (const id of ["SIMPLES_HIBRIDO", "PRESUMIDO", "REAL"]) {
      const a = doAno.internos.find((r) => r.id === id)!;
      const b = outro.internos.find((r) => r.id === id)!;
      efeitoMaximo[id] = d$(resultadoDe(b, regular, outro.despesas) - resultadoDe(a, cen, doAno.despesas));
    }
  }
  const limite = lerTaxa(LIMITE_SEM_CLASSIFICACAO);
  const fracaoSem = cen.compras === 0n ? null : dividir(cen.semClassificacao * ESCALA, cen.compras);

  const temReforma = regras.temReforma(ano, 1);
  let aliquotas: ResultadoAnoReforma["aliquotas"];
  const mantido = regras.exigir("iss_mantido", ano, 1).valor;
  const variaNoAno = regras.periodos(ano, CHAVES_CONSUMO).length > 1;
  if (temReforma) {
    const cbs = regras.exigir("cbs", ano, 1).valor;
    const ibs = regras.exigir("ibs", ano, 1).valor;
    const combinada = cen.reducao127 ? multiplicarTaxas(cbs + ibs, regras.exigir("reducao_127_fator", ano, 1).valor) : cbs + ibs;
    aliquotas = { cbs: taxaTexto(cbs), ibs: taxaTexto(ibs), combinada: taxaTexto(combinada), issMantido: taxaTexto(mantido), variaNoAno };
  } else {
    aliquotas = { cbs: null, ibs: null, combinada: null, issMantido: taxaTexto(mantido), variaNoAno };
  }

  return {
    ano,
    versaoMotor: VERSAO_MOTOR_REFORMA,
    versaoParametros: parametros.versaoId,
    aliquotas,
    reducao127: { aplicada: cen.reducao127, declaradoPor: entrada.art127?.declaradoPor ?? null, declaradoEm: entrada.art127?.declaradoEm ?? null },
    regimes,
    melhor: melhor?.id ?? null,
    semClassificacao: {
      valor: d$(cen.semClassificacao),
      fracao: fracaoSem === null ? null : taxaTexto(fracaoSem),
      emissaoTravada: fracaoSem !== null && fracaoSem > limite,
      efeitoMaximo,
    },
    rbt12: { valor: d$(cen.rbt12), origem: cen.rbt12Origem },
    premissas: [...PREMISSAS_REFORMA],
    avisos: [...AVISOS_REFORMA],
    memoriaComum: doAno.comum.linhas,
  };
}

/** A série de 2026 (base) a 2033, com a mesma entrada e os mesmos parâmetros. */
export function calcularSerie(entrada: CenarioReforma, parametros: ParametrosReforma): ResultadoAnoReforma[] {
  const r: ResultadoAnoReforma[] = [];
  for (let ano = ANO_BASE_REFORMA; ano <= ANO_FIM_REFORMA; ano++) r.push(calcular(entrada, parametros, ano));
  return r;
}

/** Taxa com 8 casas em percentual com `casas` decimais, meio para cima: "0.16912500" → "16,9%". */
export function formatarPercentual(taxa: TaxaEntrada, casas = 1): string {
  const t = lerTaxa(taxa);
  const v = dividir(t, 10n ** BigInt(6 - casas));
  const neg = v < 0n;
  const a = (neg ? -v : v).toString().padStart(casas + 1, "0");
  const inteiro = a.slice(0, a.length - casas);
  const decimais = a.slice(a.length - casas);
  return `${neg ? "-" : ""}${inteiro}${casas > 0 ? `,${decimais}` : ""}%`;
}

