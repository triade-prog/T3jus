// Calculadora da Reforma Tributária (FI-26): o cenário normalizado e as contas comuns aos
// regimes (receita por período, despesas, ISS, base do serviço, débito e créditos de IBS/CBS).
// Fórmulas do plano, seção 4.3 (conferidas contra o cenário de referência).

import type { Memoria } from "./reforma_memoria.ts";
import {
  ESCALA, aplicar, centavos, citarIss, dividir, lerTaxa, maior, multiplicarTaxas, reais, taxaPercentual, type Periodo, type Regras,
} from "./reforma_regras.ts";
import {
  ErroReforma, REDUCOES_FORNECEDOR, type CenarioReforma, type EscolhaSimples, type ReducaoFornecedor, type RegimeReforma, type TipoFornecedor,
} from "./reforma_tipos.ts";

export interface GrupoDespesa {
  tipo: TipoFornecedor;
  reducao: ReducaoFornecedor;
  creditavel: bigint;
  pisCofins2026: boolean;
  descricoes: string[];
  valor: bigint;
}

export interface Cenario {
  /** Receita de serviço + extraordinárias (sem juros e multa). */
  receita: bigint;
  juros: bigint;
  rbt12: bigint;
  rbt12Origem: "FINANCEIRO" | "INFORMADO" | "RECEITA_DO_ANO";
  folhaAnual: bigint;
  proLaboreAnual: bigint;
  profissionais: bigint;
  compras: bigint;
  grupos: GrupoDespesa[];
  parcelaPj: bigint;
  reducao127: boolean;
  acrescimo: boolean;
  semClassificacao: bigint;
  entrada: CenarioReforma;
}

function inteiroNaoNegativo(n: number, campo: string): bigint {
  if (!Number.isSafeInteger(n) || n < 0) throw new ErroReforma("VALOR_INVALIDO", `${campo} precisa ser inteiro e não negativo`, { campo });
  return BigInt(n);
}

function fracao(v: CenarioReforma["parcelaPj"], campo: string): bigint {
  const f = lerTaxa(v, campo);
  if (f < 0n || f > ESCALA) throw new ErroReforma("VALOR_INVALIDO", `${campo} precisa estar entre 0 e 1`, { campo });
  return f;
}

export function normalizar(e: CenarioReforma): Cenario {
  const servico = inteiroNaoNegativo(e.receitaServicoCentavos, "receitaServicoCentavos");
  const extra = inteiroNaoNegativo(e.receitaExtraordinariaCentavos, "receitaExtraordinariaCentavos");
  const juros = inteiroNaoNegativo(e.jurosMultaCentavos, "jurosMultaCentavos");
  const receita = servico + extra;
  const grupos = new Map<string, GrupoDespesa>();
  let compras = 0n;
  let semClassificacao = 0n;
  for (const d of e.despesas) {
    const valor = inteiroNaoNegativo(d.valorAnualCentavos, `despesa ${d.descricao}`);
    if (!REDUCOES_FORNECEDOR.includes(d.reducao)) throw new ErroReforma("VALOR_INVALIDO", `Redução inválida em ${d.descricao}`, { campo: d.descricao });
    const creditavel = fracao(d.creditavel, `creditável de ${d.descricao}`);
    const chave = `${d.tipo}|${d.reducao}|${creditavel}|${d.pisCofins2026}`;
    const g = grupos.get(chave) ?? { tipo: d.tipo, reducao: d.reducao, creditavel, pisCofins2026: d.pisCofins2026, descricoes: [], valor: 0n };
    g.descricoes.push(d.descricao);
    g.valor += valor;
    grupos.set(chave, g);
    compras += valor;
    if (d.tipo === "SEM_CLASSIFICACAO") semClassificacao += valor;
  }
  const decl = e.art127;
  return {
    receita,
    juros,
    rbt12: e.rbt12 ? inteiroNaoNegativo(e.rbt12.valorCentavos, "rbt12") : receita,
    rbt12Origem: e.rbt12 ? e.rbt12.origem : "RECEITA_DO_ANO",
    folhaAnual: inteiroNaoNegativo(e.folhaMensalCentavos, "folhaMensalCentavos") * 12n,
    proLaboreAnual: inteiroNaoNegativo(e.proLaboreMensalCentavos, "proLaboreMensalCentavos") * 12n,
    profissionais: inteiroNaoNegativo(e.socios, "socios") + inteiroNaoNegativo(e.advogadosNaoSocios, "advogadosNaoSocios"),
    compras,
    grupos: [...grupos.values()],
    parcelaPj: fracao(e.parcelaPj, "parcelaPj"),
    reducao127: decl !== null && decl.condicoes.length === 5 && decl.condicoes.every((c) => c === true),
    acrescimo: e.acrescimoPresuncao ?? true,
    semClassificacao,
    entrada: e,
  };
}

export interface Contexto {
  ano: number;
  cen: Cenario;
  regras: Regras;
  mem: Memoria;
}

/** Parte de um valor que se refere aos meses de..ate e que cabe em ini..fim (as partes somam o total). */
export function fatia(valor: bigint, ini: number, fim: number, de = 1, ate = 12): bigint {
  const n = BigInt(ate - de + 1);
  return dividir(valor * BigInt(fim - de + 1), n) - dividir(valor * BigInt(ini - de), n);
}

/**
 * Base × taxa com a vigência da chave: um período, uma linha; vários (mudança no meio do ano),
 * uma linha por período com a base proporcional aos meses e a linha do total.
 */
export function aplicarPorVigencia(
  ctx: Contexto,
  l: { rotulo: string; base: bigint; nomeBase: string; chave: string; de?: number; ate?: number },
): bigint {
  const de = l.de ?? 1;
  const ate = l.ate ?? 12;
  const periodos = ctx.regras.periodos(ctx.ano, [l.chave], de, ate);
  let total = 0n;
  for (const p of periodos) {
    const lido = ctx.regras.exigir(l.chave, ctx.ano, p.mesIni);
    const base = periodos.length === 1 ? l.base : fatia(l.base, p.mesIni, p.mesFim, de, ate);
    total += ctx.mem.dinheiro({
      rotulo: l.rotulo,
      formula: `${l.nomeBase} × ${l.chave}`,
      valores: [`${l.nomeBase} = ${reais(base)}`, `${l.chave} = ${taxaPercentual(lido.valor)}`],
      periodo: periodos.length === 1 && de === 1 && ate === 12 ? null : nomeDe(p, de, ate),
      parametros: [ctx.regras.citar(lido)],
    }, aplicar(base, lido.valor));
  }
  if (periodos.length > 1) {
    ctx.mem.dinheiro({ rotulo: `${l.rotulo}, total`, formula: "soma dos períodos", periodo: nomeDe({ mesIni: de, mesFim: ate }, 1, 12) }, total);
  }
  return total;
}

export function nomeDe(p: { mesIni: number; mesFim: number }, de: number, ate: number): string | null {
  if (p.mesIni === 1 && p.mesFim === 12 && de === 1 && ate === 12) return null;
  const meses = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  return p.mesIni === p.mesFim ? meses[p.mesIni - 1]! : `${meses[p.mesIni - 1]} a ${meses[p.mesFim - 1]}`;
}

export interface Despesas {
  compras: bigint;
  folha: bigint;
  proLabore: bigint;
  fgts: bigint;
  total: bigint;
}

/** Despesas do resultado: compras, folha, pró-labore e FGTS (iguais em todos os regimes). */
export function despesasDoAno(ctx: Contexto): Despesas {
  const { cen, mem } = ctx;
  const compras = mem.dinheiro({
    rotulo: "Compras e serviços do ano",
    formula: "soma das despesas classificadas",
    valores: cen.grupos.map((g) => `${g.descricoes.join(", ")} = ${reais(g.valor)}`),
  }, cen.compras);
  const folha = mem.dinheiro({ rotulo: "Folha do ano", formula: "folha mensal × 12", valores: [`folha mensal = ${reais(cen.folhaAnual / 12n)}`] }, cen.folhaAnual);
  const proLabore = mem.dinheiro({ rotulo: "Pró-labore do ano", formula: "pró-labore mensal × 12", valores: [`pró-labore mensal = ${reais(cen.proLaboreAnual / 12n)}`] }, cen.proLaboreAnual);
  const fgts = aplicarPorVigencia(ctx, { rotulo: "FGTS", base: folha, nomeBase: "folha", chave: "fgts" });
  const total = mem.dinheiro({
    rotulo: "Despesas do ano",
    formula: "compras + folha + pró-labore + FGTS",
    valores: [reais(compras), reais(folha), reais(proLabore), reais(fgts)],
  }, compras + folha + proLabore + fgts);
  return { compras, folha, proLabore, fgts, total };
}

/** As chaves que mudam a conta de consumo (IBS/CBS ou PIS/Cofins) e o ISS. */
export const CHAVES_CONSUMO = [
  "cbs", "ibs", "reducao_127_fator", "iss_mantido", "fornecedor_simples_credito", "ibscbs_referencia_plena",
  "pis_cofins_cumulativo", "pis_cofins_nao_cumulativo",
] as const;

export interface IssDoPeriodo {
  /** ISS fixo do período (centavos). */
  fixo: bigint;
  /** Alíquota sobre a base do serviço. */
  aliquota: bigint;
}

/** ISS municipal no regime regular: fixo por profissional ou percentual, vezes a parte mantida. */
export function issRegular(ctx: Contexto, p: Periodo): IssDoPeriodo {
  const { regras, ano, mem, cen } = ctx;
  const r = regras.issNoMes(ano, p.mesIni);
  const mantido = regras.exigir("iss_mantido", ano, p.mesIni);
  const origem = r.origem === "INFORMADO" ? "informado pelo escritório" : `${r.nome}, IBGE ${r.codigoIbge ?? "-"}`;
  if (r.modalidade === "PERCENTUAL") {
    if (r.aliquota === null || r.aliquota === undefined) throw new ErroReforma("ISS_FALTANDO", `Falta a alíquota do ISS de ${r.nome}`);
    const aliq = lerTaxa(r.aliquota, "aliquota do ISS");
    const a = mem.taxa({
      rotulo: "Alíquota do ISS no ano",
      formula: "alíquota do município × iss_mantido",
      valores: [`alíquota (${origem}) = ${taxaPercentual(aliq)}`, `iss_mantido = ${taxaPercentual(mantido.valor)}`],
      periodo: p.nome,
      parametros: [citarIss(r, aliq.toString()), regras.citar(mantido)],
    }, multiplicarTaxas(aliq, mantido.valor));
    return { fixo: 0n, aliquota: a };
  }
  let porProfissional: bigint;
  if (r.valorAnualProfissionalCentavos !== null && r.valorAnualProfissionalCentavos !== undefined) {
    porProfissional = mem.dinheiro({
      rotulo: "ISS fixo anual por profissional",
      formula: "valor anual do município",
      valores: [origem],
      periodo: p.nome,
      parametros: [citarIss(r, String(r.valorAnualProfissionalCentavos))],
    }, centavos(r.valorAnualProfissionalCentavos, "ISS anual por profissional"));
  } else {
    if (!r.ufmReais || !r.ufmPorMes) throw new ErroReforma("ISS_FALTANDO", `Falta a UFM do ISS fixo de ${r.nome}`);
    const ufm = lerTaxa(r.ufmReais, "UFM");
    porProfissional = mem.dinheiro({
      rotulo: "ISS fixo anual por profissional",
      formula: "UFM × quantidade de UFM por mês × 12",
      valores: [`UFM = R$ ${r.ufmReais.replace(".", ",")}`, `UFM por mês = ${r.ufmPorMes}`, origem],
      periodo: p.nome,
      parametros: [citarIss(r, `${r.ufmPorMes} UFM de R$ ${r.ufmReais}`)],
    }, dividir(ufm * BigInt(r.ufmPorMes) * 12n * 100n, ESCALA));
  }
  let anual = mem.dinheiro({
    rotulo: "ISS fixo do ano",
    formula: "ISS por profissional × profissionais habilitados (sócios e advogados não sócios)",
    valores: [reais(porProfissional), `profissionais = ${cen.profissionais}`],
    periodo: p.nome,
  }, porProfissional * cen.profissionais);
  if (mantido.valor !== ESCALA) {
    anual = mem.dinheiro({
      rotulo: "ISS fixo mantido na transição",
      formula: "ISS fixo do ano × iss_mantido",
      valores: [reais(anual), `iss_mantido = ${taxaPercentual(mantido.valor)}`],
      periodo: p.nome,
      parametros: [regras.citar(mantido)],
    }, aplicar(anual, mantido.valor));
  }
  const fixo = p.meses === 12 ? anual : mem.dinheiro({
    rotulo: "ISS fixo do período",
    formula: "ISS fixo do ano × meses / 12",
    valores: [reais(anual), `meses = ${p.meses}`],
    periodo: p.nome,
  }, fatia(anual, p.mesIni, p.mesFim));
  return { fixo, aliquota: 0n };
}

export interface ConsumoPeriodo {
  /** Receita sem IBS/CBS (a base do serviço); sem reforma no período, igual à receita. */
  base: bigint;
  iss: bigint;
  debito: bigint;
  debitoJuros: bigint;
  creditos: bigint;
  /** Alíquota cheia (CBS + IBS) e a aplicada (com a redução, se declarada). */
  cheia: bigint;
  aplicada: bigint;
}

/** Alíquota cheia (CBS + IBS do ano) e a aplicada ao escritório (com a redução do art. 127). */
export function aliquotasDoPeriodo(ctx: Contexto, mes: number, periodo: string | null, registrar = true): { cheia: bigint; aplicada: bigint } {
  const { regras, ano, mem, cen } = ctx;
  const cbs = regras.exigir("cbs", ano, mes);
  const ibs = regras.exigir("ibs", ano, mes);
  const cheia = cbs.valor + ibs.valor;
  if (registrar) {
    mem.taxa({
      rotulo: "IBS + CBS do ano",
      formula: "cbs + ibs",
      valores: [`cbs = ${taxaPercentual(cbs.valor)}`, `ibs = ${taxaPercentual(ibs.valor)}`],
      periodo,
      parametros: [regras.citar(cbs), regras.citar(ibs)],
    }, cheia);
  }
  if (!cen.reducao127) {
    if (registrar) mem.texto({ rotulo: "Redução do art. 127 da LC 214/2025", formula: "as cinco condições declaradas", periodo }, "não aplicada: falta declarar as cinco condições");
    return { cheia, aplicada: cheia };
  }
  const fator = regras.exigir("reducao_127_fator", ano, mes);
  const aplicada = multiplicarTaxas(cheia, fator.valor);
  if (registrar) {
    mem.taxa({
      rotulo: "Alíquota combinada (t), redução aplicada por declaração do escritório",
      formula: "(cbs + ibs) × reducao_127_fator",
      valores: [`cbs + ibs = ${taxaPercentual(cheia)}`, `reducao_127_fator = ${taxaPercentual(fator.valor)}`],
      periodo,
      parametros: [regras.citar(fator)],
    }, aplicada);
  }
  return { cheia, aplicada };
}

/**
 * IBS/CBS de um período com reforma (preço mantido, repasse zero):
 * B = (F + t·ISSfixo) / (1 + t·(1 − aISS)); débito = (B − ISS) × t; créditos de compras.
 */
export function blocoIbsCbs(
  ctx: Contexto,
  p: Periodo,
  receita: bigint,
  juros: bigint,
  iss: IssDoPeriodo,
  comprasDe: (g: GrupoDespesa) => bigint,
): ConsumoPeriodo {
  const { mem } = ctx;
  const { cheia, aplicada: t } = aliquotasDoPeriodo(ctx, p.mesIni, p.nome);
  let base: bigint;
  const semDebito = (ESCALA - iss.aliquota) * receita <= iss.fixo * ESCALA;
  if (semDebito) {
    base = mem.dinheiro({
      rotulo: "Base do serviço",
      formula: "receita (sem débito: o ISS fixo alcança a receita)",
      valores: [`F = ${reais(receita)}`, `ISS fixo = ${reais(iss.fixo)}`],
      periodo: p.nome,
    }, receita);
  } else {
    const num = receita * ESCALA * ESCALA + t * iss.fixo * ESCALA;
    const den = ESCALA * ESCALA + t * (ESCALA - iss.aliquota);
    base = mem.dinheiro({
      rotulo: "Base do serviço (preço mantido)",
      formula: "B = (F + t × ISS fixo) / (1 + t × (1 − alíquota do ISS))",
      valores: [`F = ${reais(receita)}`, `t = ${taxaPercentual(t)}`, `ISS fixo = ${reais(iss.fixo)}`, `alíquota do ISS = ${taxaPercentual(iss.aliquota)}`],
      periodo: p.nome,
    }, dividir(num, den));
  }
  let valorIss = iss.fixo;
  if (iss.aliquota > 0n) {
    valorIss = mem.dinheiro({
      rotulo: "ISS",
      formula: "B × alíquota do ISS + ISS fixo",
      valores: [`B = ${reais(base)}`, `alíquota = ${taxaPercentual(iss.aliquota)}`, `ISS fixo = ${reais(iss.fixo)}`],
      periodo: p.nome,
    }, aplicar(base, iss.aliquota) + iss.fixo);
  } else if (iss.fixo > 0n) {
    mem.dinheiro({ rotulo: "ISS", formula: "ISS fixo", periodo: p.nome }, iss.fixo);
  }
  const debito = semDebito ? 0n : mem.dinheiro({
    rotulo: "Débito de IBS/CBS",
    formula: "(B − ISS) × t",
    valores: [`B − ISS = ${reais(base - valorIss)}`, `t = ${taxaPercentual(t)}`],
    periodo: p.nome,
  }, aplicar(base - valorIss, t));
  let debitoJuros = 0n;
  if (juros > 0n) {
    const baseJuros = dividir(juros * ESCALA, ESCALA + t);
    debitoJuros = mem.dinheiro({
      rotulo: "Débito de IBS/CBS sobre juros e multa recebidos",
      formula: "juros − juros / (1 + t)",
      valores: [`juros e multa = ${reais(juros)}`, `t = ${taxaPercentual(t)}`],
      periodo: p.nome,
    }, juros - baseJuros);
  }
  const creditos = creditosDeCompras(ctx, p, cheia, comprasDe);
  return { base, iss: valorIss, debito, debitoJuros, creditos, cheia, aplicada: t };
}

const TEXTO_TIPO: Record<TipoFornecedor, string> = {
  REGULAR: "fornecedor regular",
  SIMPLES: "fornecedor do Simples",
  NAO_CONTRIBUINTE: "não contribuinte",
  SEM_CLASSIFICACAO: "sem classificação (tratado como não contribuinte)",
};

/**
 * Créditos das compras, por grupo de fornecedores iguais (tipo, redução e creditável):
 * regular v·τ/(1+τ)·creditável, com τ = (cbs + ibs) × (1 − redução); Simples v·4%·τ/τ pleno·creditável
 * (hipótese da ferramenta, sem norma); não contribuinte e sem classificação, zero.
 */
function creditosDeCompras(ctx: Contexto, p: Periodo, cheia: bigint, comprasDe: (g: GrupoDespesa) => bigint): bigint {
  const { regras, ano, mem, cen } = ctx;
  let total = 0n;
  const valores: string[] = [];
  for (const g of cen.grupos) {
    const v = comprasDe(g);
    if (v === 0n) continue;
    const nome = `${g.descricoes.join(", ")} (${TEXTO_TIPO[g.tipo]}${g.reducao ? `, redução de ${g.reducao}%` : ""})`;
    let c = 0n;
    if (g.tipo === "REGULAR") {
      const tau = multiplicarTaxas(cheia, ESCALA - BigInt(g.reducao) * 1_000_000n);
      c = mem.dinheiro({
        rotulo: `Crédito: ${nome}`,
        formula: "v × τ / (1 + τ) × creditável",
        valores: [`v = ${reais(v)}`, `τ = ${taxaPercentual(tau)}`, `creditável = ${taxaPercentual(g.creditavel)}`],
        periodo: p.nome,
      }, dividir(v * tau * g.creditavel, (ESCALA + tau) * ESCALA));
    } else if (g.tipo === "SIMPLES") {
      const pct = regras.exigir("fornecedor_simples_credito", ano, p.mesIni);
      const pleno = regras.exigir("ibscbs_referencia_plena", ano, p.mesIni);
      c = mem.dinheiro({
        rotulo: `Crédito: ${nome}`,
        formula: "v × fornecedor_simples_credito × (cbs + ibs) / ibscbs_referencia_plena × creditável (premissa da ferramenta, sem norma)",
        valores: [`v = ${reais(v)}`, `fornecedor_simples_credito = ${taxaPercentual(pct.valor)}`, `cbs + ibs = ${taxaPercentual(cheia)}`, `ibscbs_referencia_plena = ${taxaPercentual(pleno.valor)}`, `creditável = ${taxaPercentual(g.creditavel)}`],
        periodo: p.nome,
        parametros: [regras.citar(pct), regras.citar(pleno)],
      }, dividir(v * pct.valor * cheia * g.creditavel, pleno.valor * ESCALA * ESCALA));
    }
    total += c;
    valores.push(`${nome}: ${reais(c)}`);
  }
  return mem.dinheiro({ rotulo: "Créditos de compras", formula: "soma dos créditos por fornecedor", valores, periodo: p.nome }, total);
}

/** Compras de cada grupo no período (as partes dos períodos somam o ano). */
export function comprasNoPeriodo(p: Periodo): (g: GrupoDespesa) => bigint {
  return (g) => fatia(g.valor, p.mesIni, p.mesFim);
}

export interface ConsumoAno {
  base: bigint;
  iss: bigint;
  debito: bigint;
  debitoJuros: bigint;
  creditos: bigint;
  liquido: bigint;
  saldo: bigint;
  pisCofinsDebito: bigint;
  pisCofinsCredito: bigint;
  pisCofins: bigint;
  jurosLiquidos: bigint;
  /** Débito de IBS/CBS do serviço, que vira crédito do cliente PJ; nulo sem reforma no ano. */
  creditoGerado: bigint | null;
}

/**
 * Consumo no regime regular (Presumido e Real), período a período: IBS/CBS onde há CBS vigente;
 * PIS/Cofins onde não há (a base de 2026: a CBS e o IBS de teste são compensados).
 */
export function consumoRegular(ctx: Contexto, naoCumulativo: boolean): ConsumoAno {
  const { regras, ano, mem, cen } = ctx;
  const r: ConsumoAno = {
    base: 0n, iss: 0n, debito: 0n, debitoJuros: 0n, creditos: 0n, liquido: 0n, saldo: 0n,
    pisCofinsDebito: 0n, pisCofinsCredito: 0n, pisCofins: 0n, jurosLiquidos: 0n, creditoGerado: null,
  };
  for (const p of regras.periodos(ano, CHAVES_CONSUMO, 1, 12, true)) {
    const receita = fatia(cen.receita, p.mesIni, p.mesFim);
    const juros = fatia(cen.juros, p.mesIni, p.mesFim);
    const iss = issRegular(ctx, p);
    if (regras.temReforma(ano, p.mesIni)) {
      const b = blocoIbsCbs(ctx, p, receita, juros, iss, comprasNoPeriodo(p));
      r.base += b.base;
      r.iss += b.iss;
      r.debito += b.debito;
      r.debitoJuros += b.debitoJuros;
      r.creditos += b.creditos;
      r.jurosLiquidos += juros - b.debitoJuros;
      r.creditoGerado = (r.creditoGerado ?? 0n) + b.debito;
      continue;
    }
    const chave = naoCumulativo ? "pis_cofins_nao_cumulativo" : "pis_cofins_cumulativo";
    const pc = regras.ler(chave, ano, p.mesIni);
    if (!pc) {
      const mes = `${String(p.mesIni).padStart(2, "0")}/${ano}`;
      throw new ErroReforma("PARAMETRO_FALTANDO", `Falta o parâmetro cbs (CBS do ano) em ${mes}, ou, antes da reforma, ${chave}`, { chave: "cbs", ano, mes: p.mesIni });
    }
    mem.texto({
      rotulo: "IBS/CBS",
      formula: "sem CBS vigente no período",
      periodo: p.nome,
    }, "sem IBS/CBS a pagar: vale a regra de antes (PIS/Cofins), e a CBS e o IBS de teste de 2026 são compensados");
    r.base += mem.dinheiro({ rotulo: "Receita do serviço", formula: "receita recebida (sem IBS/CBS)", periodo: p.nome }, receita);
    r.iss += mem.dinheiro({
      rotulo: "ISS",
      formula: "receita × alíquota do ISS + ISS fixo",
      valores: [`receita = ${reais(receita)}`, `alíquota = ${taxaPercentual(iss.aliquota)}`, `ISS fixo = ${reais(iss.fixo)}`],
      periodo: p.nome,
    }, aplicar(receita, iss.aliquota) + iss.fixo);
    r.pisCofinsDebito += mem.dinheiro({
      rotulo: naoCumulativo ? "PIS/Cofins não cumulativo, débito" : "PIS/Cofins cumulativo",
      formula: `receita × ${chave}`,
      valores: [`receita = ${reais(receita)}`, `${chave} = ${taxaPercentual(pc.valor)}`],
      periodo: p.nome,
      parametros: [regras.citar(pc)],
    }, aplicar(receita, pc.valor));
    if (naoCumulativo) {
      let credito = 0n;
      const valores: string[] = [];
      for (const g of cen.grupos.filter((x) => x.pisCofins2026)) {
        const v = fatia(g.valor, p.mesIni, p.mesFim);
        const c = aplicar(v, pc.valor);
        credito += c;
        valores.push(`${g.descricoes.join(", ")}: ${reais(v)} × ${taxaPercentual(pc.valor)} = ${reais(c)}`);
      }
      r.pisCofinsCredito += mem.dinheiro({
        rotulo: "PIS/Cofins não cumulativo, créditos das compras marcadas",
        formula: "soma de compra × pis_cofins_nao_cumulativo (cada grupo arredondado)",
        valores,
        periodo: p.nome,
        parametros: [regras.citar(pc)],
      }, credito);
    }
    if (juros > 0n) mem.texto({ rotulo: "Juros e multa", formula: "premissa da v1", periodo: p.nome }, "fora da base do PIS/Cofins");
    r.jurosLiquidos += juros;
  }
  if (r.creditoGerado !== null) {
    const total = r.debito + r.debitoJuros;
    r.liquido = mem.dinheiro({
      rotulo: "IBS/CBS líquido",
      formula: "débitos − créditos (nunca negativo)",
      valores: [`débitos = ${reais(total)}`, `créditos = ${reais(r.creditos)}`],
    }, maior(0n, total - r.creditos));
    if (r.creditos > total) {
      r.saldo = mem.dinheiro({ rotulo: "Saldo credor de IBS/CBS", formula: "créditos − débitos", valores: [`créditos = ${reais(r.creditos)}`, `débitos = ${reais(total)}`] }, r.creditos - total);
    }
  }
  if (r.pisCofinsDebito > 0n || r.pisCofinsCredito > 0n) {
    r.pisCofins = mem.dinheiro({
      rotulo: "PIS/Cofins a pagar",
      formula: "débito − créditos (nunca negativo)",
      valores: [`débito = ${reais(r.pisCofinsDebito)}`, `créditos = ${reais(r.pisCofinsCredito)}`],
    }, maior(0n, r.pisCofinsDebito - r.pisCofinsCredito));
  }
  return r;
}

/** O que cada regime devolve antes de virar `ResultadoRegime` (em centavos BigInt). */
export interface RegimeInterno {
  id: string;
  regime: RegimeReforma;
  rotulo: string;
  semestres: { s1: EscolhaSimples; s2: EscolhaSimples } | null;
  elegivel: boolean;
  motivo: string | null;
  bases: Record<string, bigint>;
  debitos: Record<string, bigint>;
  creditos: Record<string, bigint>;
  tributos: { chave: string; rotulo: string; valor: bigint }[];
  saldo: bigint;
  creditoGerado: bigint | null;
  mem: Memoria;
}
