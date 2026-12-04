// Calculadora da Reforma Tributária (FI-26): Lucro Presumido. Base de IRPJ e CSLL = presunção
// de 32% da receita do serviço (sem IBS/CBS), com o acréscimo da LC 224/2025 (alterada pela
// LC 239/2026) só sobre a parcela acima do limite, mês a mês pela vigência de cada tributo;
// mais os juros e a multa recebidos, inteiros. ISS, IBS/CBS líquido (ou PIS/Cofins cumulativo
// antes da reforma) e a contribuição patronal sobre folha e pró-labore.

import { aplicarPorVigencia, consumoRegular, fatia, type Contexto, type Despesas, type RegimeInterno } from "./reforma_base.ts";
import { ESCALA, aplicar, maior, multiplicarTaxas, reais, taxaPercentual } from "./reforma_regras.ts";

/** Base presumida de IRPJ ou CSLL sobre a receita do serviço (sem os juros). */
export function basePresumida(ctx: Contexto, tributo: "irpj" | "csll", receita: bigint): bigint {
  const { regras, ano, mem, cen } = ctx;
  const nome = tributo.toUpperCase();
  const doTributo = tributo === "irpj" ? "do IRPJ" : "da CSLL";
  const limite = regras.exigir("presuncao_acrescimo_limite", ano, 1);
  const acima = receita > limite.valor ? receita - limite.valor : 0n;
  if (acima === 0n || !cen.acrescimo) {
    if (acima > 0n) {
      mem.texto({ rotulo: `Acréscimo da presunção ${doTributo}`, formula: "opção do escritório" }, "desligado: a presunção fica em 32% também acima do limite");
    }
    return aplicarPorVigencia(ctx, { rotulo: `Base presumida ${doTributo}`, base: receita, nomeBase: "receita do serviço", chave: "presuncao_servicos" });
  }
  const abaixo = mem.dinheiro({
    rotulo: `Receita até o limite do acréscimo (${nome})`,
    formula: "menor entre a receita e presuncao_acrescimo_limite",
    valores: [`receita = ${reais(receita)}`, `limite = ${reais(limite.valor)}`],
    parametros: [regras.citar(limite)],
  }, receita - acima);
  mem.dinheiro({ rotulo: `Parcela acima do limite (${nome})`, formula: "receita − limite", valores: [reais(receita), reais(limite.valor)] }, acima);
  const b1 = aplicarPorVigencia(ctx, { rotulo: `Base presumida até o limite (${nome})`, base: abaixo, nomeBase: "receita até o limite", chave: "presuncao_servicos" });
  const chaveAcr = `presuncao_acrescimo_${tributo}`;
  const periodos = regras.periodos(ano, ["presuncao_servicos", chaveAcr]);
  let b2 = 0n;
  for (const p of periodos) {
    const pres = regras.exigir("presuncao_servicos", ano, p.mesIni);
    const acr = regras.exigir(chaveAcr, ano, p.mesIni);
    const taxa = multiplicarTaxas(pres.valor, ESCALA + acr.valor);
    const parte = periodos.length === 1 ? acima : fatia(acima, p.mesIni, p.mesFim);
    b2 += mem.dinheiro({
      rotulo: `Base presumida acima do limite (${nome})`,
      formula: `parcela acima × presuncao_servicos × (1 + ${chaveAcr})`,
      valores: [`parcela = ${reais(parte)}${p.nome ? ` (${p.meses} de 12 meses)` : ""}`, `presunção = ${taxaPercentual(pres.valor)}`, `acréscimo = ${taxaPercentual(acr.valor)}`, `presunção com acréscimo = ${taxaPercentual(taxa)}`],
      periodo: p.nome,
      parametros: [regras.citar(pres), regras.citar(acr)],
    }, aplicar(parte, taxa));
  }
  return mem.dinheiro({ rotulo: `Base presumida ${doTributo}`, formula: "até o limite + acima do limite", valores: [reais(b1), reais(b2)] }, b1 + b2);
}

/** IRPJ (com o adicional acima do limite anual) e CSLL sobre as bases dadas. */
export function irpjCsll(ctx: Contexto, baseIrpj: bigint, baseCsll: bigint): { irpj: bigint; adicional: bigint; csll: bigint } {
  const { regras, ano, mem } = ctx;
  const irpj = aplicarPorVigencia(ctx, { rotulo: "IRPJ", base: baseIrpj, nomeBase: "base do IRPJ", chave: "irpj" });
  const limite = regras.exigir("irpj_adicional_limite", ano, 1);
  const excedente = mem.dinheiro({
    rotulo: "Base do adicional do IRPJ",
    formula: "base do IRPJ − irpj_adicional_limite (nunca negativa)",
    valores: [reais(baseIrpj), reais(limite.valor)],
    parametros: [regras.citar(limite)],
  }, maior(0n, baseIrpj - limite.valor));
  const adicional = aplicarPorVigencia(ctx, { rotulo: "Adicional do IRPJ", base: excedente, nomeBase: "base do adicional", chave: "irpj_adicional" });
  const csll = aplicarPorVigencia(ctx, { rotulo: "CSLL", base: baseCsll, nomeBase: "base da CSLL", chave: "csll" });
  return { irpj, adicional, csll };
}

/** Contribuição patronal no regime regular: folha × patronal_folha + pró-labore × cpp. */
export function patronalRegular(ctx: Contexto, d: Despesas): bigint {
  const folha = aplicarPorVigencia(ctx, { rotulo: "Contribuição patronal sobre a folha", base: d.folha, nomeBase: "folha", chave: "patronal_folha" });
  const pl = aplicarPorVigencia(ctx, { rotulo: "Contribuição patronal sobre o pró-labore", base: d.proLabore, nomeBase: "pró-labore", chave: "cpp" });
  return ctx.mem.dinheiro({ rotulo: "INSS patronal", formula: "folha + pró-labore", valores: [reais(folha), reais(pl)] }, folha + pl);
}

export function presumido(ctx: Contexto, d: Despesas): RegimeInterno {
  const { mem } = ctx;
  const c = consumoRegular(ctx, false);
  const receita = mem.dinheiro({ rotulo: "Receita do serviço para a presunção", formula: "base do serviço (sem IBS/CBS e sem juros)", valores: [] }, c.base);
  let baseIrpj = basePresumida(ctx, "irpj", receita);
  let baseCsll = basePresumida(ctx, "csll", receita);
  if (c.jurosLiquidos > 0n) {
    baseIrpj = mem.dinheiro({ rotulo: "Base do IRPJ com juros e multa", formula: "base presumida + juros e multa (sem IBS/CBS), inteiros", valores: [reais(baseIrpj), reais(c.jurosLiquidos)] }, baseIrpj + c.jurosLiquidos);
    baseCsll = mem.dinheiro({ rotulo: "Base da CSLL com juros e multa", formula: "base presumida + juros e multa (sem IBS/CBS), inteiros", valores: [reais(baseCsll), reais(c.jurosLiquidos)] }, baseCsll + c.jurosLiquidos);
  }
  const { irpj, adicional, csll } = irpjCsll(ctx, baseIrpj, baseCsll);
  const patronal = patronalRegular(ctx, d);
  const tributos = [{ chave: "iss", rotulo: "ISS", valor: c.iss }];
  if (c.creditoGerado !== null) tributos.push({ chave: "ibs_cbs", rotulo: "IBS/CBS líquido", valor: c.liquido });
  if (c.pisCofinsDebito > 0n) tributos.push({ chave: "pis_cofins", rotulo: "PIS/Cofins", valor: c.pisCofins });
  tributos.push(
    { chave: "irpj", rotulo: "IRPJ", valor: irpj },
    { chave: "irpj_adicional", rotulo: "Adicional do IRPJ", valor: adicional },
    { chave: "csll", rotulo: "CSLL", valor: csll },
    { chave: "inss_patronal", rotulo: "INSS patronal", valor: patronal },
  );
  return {
    id: "PRESUMIDO",
    regime: "PRESUMIDO",
    rotulo: "Lucro Presumido",
    semestres: null,
    elegivel: true,
    motivo: null,
    bases: { servico: c.base, irpj: baseIrpj, csll: baseCsll },
    debitos: { ibsCbs: c.debito, ibsCbsJuros: c.debitoJuros, pisCofins: c.pisCofinsDebito },
    creditos: { compras: c.creditos },
    tributos,
    saldo: c.saldo,
    creditoGerado: c.creditoGerado,
    mem,
  };
}
