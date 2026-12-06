import { describe, expect, it } from "vitest";
import { formatar } from "./dinheiro.ts";
import { calcular, calcularSerie, formatarPercentual, type CenarioReforma, type ResultadoAnoReforma, type ResultadoRegime } from "./reforma.ts";
import { fatia } from "./reforma_base.ts";
import { aplicar, lerTaxa } from "./reforma_regras.ts";
import { CENARIO_REFERENCIA, ISS_PORTO_ALEGRE, PARAMETROS_TESTE, PARAMETROS_TESTE_ITENS } from "./reforma_teste_parametros.ts";
import { ErroReforma, type DespesaReforma, type ParametrosReforma } from "./reforma_tipos.ts";

const REF = CENARIO_REFERENCIA;
const P = PARAMETROS_TESTE;

function reg(res: ResultadoAnoReforma, id: string): ResultadoRegime {
  const r = res.regimes.find((x) => x.id === id);
  if (!r) throw new Error(`sem o regime ${id}`);
  return r;
}

function linha(r: { memoria: ResultadoRegime["memoria"] } | ResultadoRegime["memoria"], rotulo: string, periodo?: string | null) {
  const linhas = Array.isArray(r) ? r : r.memoria;
  const l = linhas.find((x) => x.rotulo === rotulo && (periodo === undefined || x.periodo === periodo));
  if (!l) throw new Error(`sem a linha "${rotulo}"`);
  return l;
}

function centavosDe(l: ReturnType<typeof linha>): number {
  if (l.resultado.tipo !== "DINHEIRO") throw new Error(`a linha "${l.rotulo}" não é dinheiro`);
  return l.resultado.valor.centavos;
}

/** Valor em centavos perto do esperado em reais, com a tolerância em centavos. */
function perto(centavos: number, reais: number, tolerancia: number) {
  expect(Math.abs(centavos - Math.round(reais * 100))).toBeLessThanOrEqual(tolerancia);
}

const UM_REAL = 100;
const CINCO_CENTAVOS = 5;

const ano2027 = calcular(REF, P, 2027);
const ano2033 = calcular(REF, P, 2033);

const cenario = (mudar: Partial<CenarioReforma>): CenarioReforma => ({ ...REF, ...mudar });
const despesa = (d: Partial<DespesaReforma>): DespesaReforma => ({
  descricao: "Compra", valorAnualCentavos: 10_000_000, tipo: "REGULAR", reducao: 0, creditavel: "1", pisCofins2026: false, ...d,
});
const semParametro = (chave: string): ParametrosReforma => ({ versaoId: "x", itens: PARAMETROS_TESTE_ITENS.filter((i) => i.chave !== chave) });

describe("FI-26: cenário de referência em 2027 (cards com tolerância de R$ 1)", () => {
  // Cards da referência: tributos 2026 e 2027, resultado, carga, margem e crédito PJ por R$ 100.
  const CARDS: [string, number, number, number, string, string, number][] = [
    ["SIMPLES_UNIFICADO", 243_540, 243_540, 534_300, "16,9%", "37,1%", 258],
    ["SIMPLES_HIBRIDO", 243_540, 290_227, 487_613, "20,2%", "33,9%", 702],
    ["PRESUMIDO", 291_717, 324_078, 453_762, "22,5%", "31,5%", 728],
    ["REAL", 395_852, 374_320, 403_520, "26,0%", "28,0%", 728],
  ];
  for (const [id, t2026, t2027, resultado, carga, margem, credito] of CARDS) {
    it(`FI-26: ${id} 2027 bate com a referência`, () => {
      const r = reg(ano2027, id);
      perto(r.totalTributos.centavos, t2027, UM_REAL);
      perto(r.resultado.centavos, resultado, UM_REAL);
      expect(formatarPercentual(r.carga!, 1)).toBe(carga);
      expect(formatarPercentual(r.margem!, 1)).toBe(margem);
      // Crédito por R$ 100 com 2 casas: meio para cima. A referência também arredonda, não trunca:
      // o Presumido e o Real dão 7,2785, e ela mostra 7,28 (truncado seria 7,27). Fechado no F3.211.
      expect(r.creditoPj100?.centavos).toBe(credito);
      expect(r.elegivel).toBe(true);
      // O Real de 2026 diverge da referência de propósito (F3.211): ver o teste do Lucro Real de 2026.
      if (id !== "REAL") perto(r.tributos2026.centavos, t2026, UM_REAL);
    });
  }

  it("FI-26: o maior resultado de 2027 é o Simples unificado, e todos os valores saem em Dinheiro", () => {
    expect(ano2027.melhor).toBe("SIMPLES_UNIFICADO");
    expect(ano2027.versaoMotor).toMatch(/^reforma-/);
    expect(ano2027.versaoParametros).toBe("teste-referencia");
    const u = reg(ano2027, "SIMPLES_UNIFICADO");
    expect(formatar(u.totalTributos)).toBe("R$ 243.540,00");
    expect(ano2027.aliquotas).toMatchObject({ cbs: "0.11200000", ibs: "0.00100000", combinada: "0.07910000", issMantido: "1.00000000", variaNoAno: false });
  });
});

describe("FI-26: linhas internas da memória de 2027 (tolerância de R$ 0,05)", () => {
  it("FI-26: despesas de R$ 662.160 em todos os regimes", () => {
    perto(centavosDe(linha(ano2027.memoriaComum, "Despesas do ano")), 662_160, CINCO_CENTAVOS);
    for (const r of ano2027.regimes) perto(r.despesas.centavos, 662_160, CINCO_CENTAVOS);
  });

  it("FI-26: unificado com DAS de R$ 161.820 e CPP de R$ 81.720", () => {
    const u = reg(ano2027, "SIMPLES_UNIFICADO");
    perto(u.tributos.find((t) => t.chave === "das")!.valor.centavos, 161_820, CINCO_CENTAVOS);
    perto(u.tributos.find((t) => t.chave === "cpp")!.valor.centavos, 81_720, CINCO_CENTAVOS);
    expect(linha(u, "Alíquota efetiva do Simples (Anexo IV, faixa 4)", "jan a jun").resultado).toEqual({ tipo: "TAXA", valor: "0.11237500" });
  });

  it("FI-26: híbrido com base de R$ 1.338.856,79 e DAS pago de R$ 115.849,60", () => {
    const h = reg(ano2027, "SIMPLES_HIBRIDO");
    perto(h.bases.servico!.centavos, 1_338_856.79, CINCO_CENTAVOS);
    perto(h.tributos.find((t) => t.chave === "das")!.valor.centavos, 115_849.6, CINCO_CENTAVOS);
    expect(linha(h, "ISS no DAS (parte da alíquota efetiva)", "jan a jun").resultado).toEqual({ tipo: "TAXA", valor: "0.04495000" });
    expect(linha(h, "Alíquota do DAS no híbrido (sem PIS/Cofins)", "jan a jun").resultado).toEqual({ tipo: "TAXA", valor: "0.08652875" });
  });

  it("FI-26: Presumido e Real com base de R$ 1.335.189,31, ISS de R$ 10.149,04, créditos de R$ 8.485,93 e IBS/CBS líquido de R$ 96.324,75", () => {
    for (const id of ["PRESUMIDO", "REAL"]) {
      const r = reg(ano2027, id);
      perto(centavosDe(linha(r, "Base do serviço (preço mantido)")), 1_335_189.31, CINCO_CENTAVOS);
      perto(centavosDe(linha(r, "ISS")), 10_149.04, CINCO_CENTAVOS);
      perto(centavosDe(linha(r, "Créditos de compras")), 8_485.93, CINCO_CENTAVOS);
      // FI-26: divergência intencional de 1 centavo (F3.211). A referência guarda a conta sem arredondar
      // e só arredonda na tela: débito 104.810,6857 − créditos 8.485,9327 = 96.324,7530 → R$ 96.324,75.
      // A política do plano (4.4, PT-09) arredonda cada linha da memória, meio para cima, e soma as
      // linhas arredondadas: 104.810,69 − 8.485,93 = R$ 96.324,76, que a pessoa confere na memória.
      perto(centavosDe(linha(r, "IBS/CBS líquido")), 96_324.75, CINCO_CENTAVOS);
      expect(linha(r, "ISS fixo anual por profissional").resultado).toMatchObject({ valor: { centavos: 253_726 } });
    }
  });

  it("FI-26: lucro do Real de R$ 575.030,21", () => {
    perto(centavosDe(linha(reg(ano2027, "REAL"), "Lucro Real apurado")), 575_030.21, CINCO_CENTAVOS);
  });

  it("FI-26: cada linha com parâmetro cita a chave, a vigência, a fonte na norma e a situação", () => {
    const l = linha(reg(ano2027, "PRESUMIDO"), "Alíquota combinada (t), redução aplicada por declaração do escritório");
    expect(l.resultado).toEqual({ tipo: "TAXA", valor: "0.07910000" });
    expect(l.parametros[0]).toMatchObject({ chave: "reducao_127_fator", valor: "0.70000000", valeDe: "2026-01-01", valeAte: null, situacao: "PREMISSA" });
    expect(l.parametros[0]!.fonte.norma).toBe("LC 214/2025");
    const cbs = linha(reg(ano2027, "PRESUMIDO"), "IBS + CBS do ano").parametros.find((x) => x.chave === "cbs")!;
    expect(cbs).toMatchObject({ valeDe: "2027-01-01", valeAte: "2028-12-31" });
    for (const r of ano2027.regimes) {
      for (const x of r.memoria) for (const c of x.parametros) expect(c.fonte.norma.length).toBeGreaterThan(0);
    }
    expect(linha(reg(ano2027, "PRESUMIDO"), "Crédito: Contabilidade, Limpeza (fornecedor do Simples)").formula).toMatch(/premissa da ferramenta/);
  });
});

describe("FI-26: cenário de referência em 2033 e a base de 2026", () => {
  const T2033: [string, number][] = [["SIMPLES_UNIFICADO", 243_540], ["SIMPLES_HIBRIDO", 360_921], ["PRESUMIDO", 431_536], ["REAL", 455_662]];
  for (const [id, valor] of T2033) {
    it(`FI-26: ${id} 2033 com tributos de R$ ${valor}`, () => {
      perto(reg(ano2033, id).totalTributos.centavos, valor, UM_REAL);
    });
  }

  it("FI-26: 2026 é a base: Presumido de R$ 291.717 e Simples unificado e híbrido iguais, com R$ 243.540", () => {
    const b = calcular(REF, P, 2026);
    perto(reg(b, "PRESUMIDO").totalTributos.centavos, 291_717, UM_REAL);
    expect(reg(b, "SIMPLES_HIBRIDO").totalTributos).toEqual(reg(b, "SIMPLES_UNIFICADO").totalTributos);
    perto(reg(b, "SIMPLES_UNIFICADO").totalTributos.centavos, 243_540, UM_REAL);
    expect(b.aliquotas.cbs).toBeNull();
    expect(reg(b, "PRESUMIDO").tributos.map((t) => t.chave)).toContain("pis_cofins");
    expect(reg(b, "PRESUMIDO").creditoPj100).toBeNull();
    expect(linha(reg(b, "SIMPLES_HIBRIDO"), "Simples híbrido", "jan a jun").resultado).toEqual({ tipo: "TEXTO", valor: "sem IBS/CBS por fora: igual ao unificado" });
  });

  it("FI-26: Lucro Real de 2026 segue a lei (R$ 390.452,61), divergência intencional da referência (R$ 395.852)", () => {
    const real2026 = (c: CenarioReforma) => reg(calcular(c, P, 2026), "REAL");
    const r = real2026(REF);
    // A conta do motor, com PIS/Cofins não cumulativo de 9,25% e crédito nas compras marcadas
    // (R$ 134.400 × 9,25% = R$ 12.432): o crédito reduz o custo das compras uma vez só.
    expect(centavosDe(linha(r, "PIS/Cofins não cumulativo, créditos das compras marcadas"))).toBe(1_243_200);
    expect(centavosDe(linha(r, "Lucro Real apurado"))).toBe(55_058_696);
    expect(r.tributos2026.centavos).toBe(39_045_261);
    // A referência dá R$ 395.852. A única conta encontrada que chega lá (R$ 395.851,65) faz duas coisas
    // que a lei não faz: (1) deduz do lucro o PIS/Cofins líquido E as compras sem o crédito, contando o
    // crédito duas vezes; o crédito só serve para deduzir a contribuição devida e não é receita (Lei
    // 10.833/2003, art. 3º, § 10), então entra uma vez; (2) só dá crédito ao aluguel e à energia (os
    // incisos IV e III do art. 3º), ignorando a marcação das outras compras. O motor segue a lei e a
    // marcação do escritório. A conta abaixo reconstrói a referência com o próprio motor.
    const soAluguelEnergia = cenario({ despesas: REF.despesas.map((d) => ({ ...d, pisCofins2026: d.descricao === "Aluguel PJ" || d.descricao === "Energia" })) });
    const ae = real2026(soAluguelEnergia);
    const credito = centavosDe(linha(ae, "PIS/Cofins não cumulativo, créditos das compras marcadas"));
    expect(credito).toBe(876_900);
    // Crédito contado de novo no lucro: + IRPJ 15% + adicional 10% + CSLL 9% sobre ele.
    perto(ae.tributos2026.centavos + Number(aplicar(BigInt(credito), lerTaxa("0.34"))), 395_852, UM_REAL);
  });

  it("FI-26: a variação frente a 2026 é a diferença dos tributos no mesmo regime", () => {
    const p = reg(ano2027, "PRESUMIDO");
    expect(p.variacao2026.centavos).toBe(p.totalTributos.centavos - p.tributos2026.centavos);
    perto(p.variacao2026.centavos, 324_078 - 291_717, UM_REAL);
  });
});

describe("FI-26: receita e RBT12", () => {
  it("FI-26: receita zero calcula sem divisão por zero", () => {
    const r = calcular(cenario({ receitaServicoCentavos: 0, rbt12: { valorCentavos: 0, origem: "INFORMADO" } }), P, 2027);
    const u = reg(r, "SIMPLES_UNIFICADO");
    expect(u.tributos.find((t) => t.chave === "das")!.valor.centavos).toBe(0);
    expect(u.carga).toBeNull();
    expect(u.creditoPj100).toBeNull();
    expect(linha(u, "Alíquota efetiva do Simples", "jan a jun").formula).toMatch(/RBT12 zero/);
    const p = reg(r, "PRESUMIDO");
    expect(p.tributos.find((t) => t.chave === "iss")!.valor.centavos).toBe(1_014_904);
    expect(p.debitos.ibsCbs!.centavos).toBe(0);
    expect(reg(r, "REAL").bases.lucro!.centavos).toBeLessThan(0);
    expect(reg(r, "REAL").tributos.find((t) => t.chave === "irpj")!.valor.centavos).toBe(0);
  });

  it("FI-26: RBT12 vazio usa a receita do ano, com a origem dita", () => {
    const r = calcular(cenario({ rbt12: null }), P, 2027);
    expect(r.rbt12).toEqual({ valor: { centavos: 144_000_000, moeda: "BRL" }, origem: "RECEITA_DO_ANO" });
    perto(reg(r, "SIMPLES_UNIFICADO").totalTributos.centavos, 243_540, 0);
    expect(linha(reg(r, "SIMPLES_UNIFICADO"), "RBT12").formula).toMatch(/não informado/);
  });

  it("FI-26: RBT12 informado muda a faixa e a alíquota efetiva", () => {
    const r = calcular(cenario({ rbt12: { valorCentavos: 200_000_000, origem: "INFORMADO" } }), P, 2027);
    const u = reg(r, "SIMPLES_UNIFICADO");
    expect(linha(u, "Alíquota efetiva do Simples (Anexo IV, faixa 5)", "jan a jun").resultado).toEqual({ tipo: "TAXA", valor: "0.12811000" });
    expect(u.tributos.find((t) => t.chave === "das")!.valor.centavos).toBe(18_447_840);
  });

  it("FI-26: juros e multa ficam fora do RBT12 e da presunção, e entram no IBS/CBS e inteiros no IRPJ/CSLL", () => {
    const r = calcular(cenario({ jurosMultaCentavos: 1_000_000, rbt12: null }), P, 2027);
    expect(r.rbt12.valor.centavos).toBe(144_000_000);
    const p = reg(r, "PRESUMIDO");
    expect(p.receita.centavos).toBe(145_000_000);
    expect(p.debitos.ibsCbsJuros!.centavos).toBe(73_302);
    expect(centavosDe(linha(p, "Receita do serviço para a presunção"))).toBe(133_518_931);
    expect(p.bases.irpj!.centavos).toBe(42_726_058 + 1_000_000 - 73_302);
    expect(reg(r, "SIMPLES_UNIFICADO").tributos.find((t) => t.chave === "das")!.valor.centavos).toBe(16_182_000);
    expect(reg(r, "SIMPLES_HIBRIDO").debitos.ibsCbsJuros!.centavos).toBeGreaterThan(0);
  });
});

describe("FI-26: limites do Simples e do acréscimo de presunção", () => {
  const comRbt12 = (v: number) => calcular(cenario({ rbt12: { valorCentavos: v, origem: "INFORMADO" } }), P, 2027);

  it("FI-26: sublimite de R$ 3,6 mi: até ele o ISS fica no DAS; um centavo acima, sai do DAS", () => {
    for (const v of [359_999_999, 360_000_000]) {
      const u = reg(comRbt12(v), "SIMPLES_UNIFICADO");
      expect(u.tributos.map((t) => t.chave)).not.toContain("iss");
      expect(u.memoria.some((l) => l.rotulo === "Alíquota efetiva do Simples (Anexo IV, faixa 5)")).toBe(true);
    }
    const acima = comRbt12(360_000_001);
    const u = reg(acima, "SIMPLES_UNIFICADO");
    expect(u.memoria.some((l) => l.rotulo === "Alíquota efetiva do Simples (Anexo IV, faixa 6)")).toBe(true);
    expect(u.tributos.find((t) => t.chave === "iss")!.valor.centavos).toBe(7_200_000);
    expect(reg(acima, "SIMPLES_HIBRIDO").tributos.map((t) => t.chave)).toContain("iss");
  });

  it("FI-26: teto de R$ 4,8 mi: igual é elegível; um centavo acima, fora do Simples com o motivo", () => {
    for (const v of [479_999_999, 480_000_000]) expect(reg(comRbt12(v), "SIMPLES_UNIFICADO").elegivel).toBe(true);
    const fora = comRbt12(480_000_001);
    for (const id of ["SIMPLES_UNIFICADO", "SIMPLES_HIBRIDO"]) {
      expect(reg(fora, id).elegivel).toBe(false);
      expect(reg(fora, id).motivo).toMatch(/teto/);
    }
    expect(fora.melhor).not.toMatch(/^SIMPLES/);
  });

  it("FI-26: acréscimo de presunção só acima de R$ 5 mi (centavo abaixo, igual e acima, em 2026)", () => {
    const presumido2026 = (v: number) => reg(calcular(cenario({ receitaServicoCentavos: v }), P, 2026), "PRESUMIDO");
    for (const v of [499_999_999, 500_000_000]) {
      const p = presumido2026(v);
      expect(p.memoria.some((l) => l.rotulo.startsWith("Parcela acima do limite"))).toBe(false);
      expect(p.bases.irpj!.centavos).toBe(160_000_000);
    }
    const p = presumido2026(500_000_001);
    expect(centavosDe(linha(p, "Parcela acima do limite (IRPJ)"))).toBe(1);
    expect(centavosDe(linha(p, "Parcela acima do limite (CSLL)"))).toBe(1);
  });

  it("FI-26: em 2027, a CSLL acima de R$ 5 mi usa 35,2% em jan e fev e 38,4% de mar a dez; o IRPJ, 38,4% o ano inteiro", () => {
    const p = reg(calcular(cenario({ receitaServicoCentavos: 1_000_000_000, rbt12: { valorCentavos: 1_000_000_000, origem: "INFORMADO" } }), P, 2027), "PRESUMIDO");
    const b = BigInt(p.bases.servico!.centavos);
    const acima = b - 500_000_000n;
    const csllJanFev = linha(p, "Base presumida acima do limite (CSLL)", "jan a fev");
    const csllMarDez = linha(p, "Base presumida acima do limite (CSLL)", "mar a dez");
    expect(csllJanFev.valores).toContain("presunção com acréscimo = 35,2%");
    expect(csllMarDez.valores).toContain("presunção com acréscimo = 38,4%");
    expect(csllMarDez.parametros.find((x) => x.chave === "presuncao_acrescimo_csll")!.valeDe).toBe("2027-03-01");
    const esperadoCsll = aplicar(500_000_000n, lerTaxa("0.32")) + aplicar(fatia(acima, 1, 2), lerTaxa("0.352")) + aplicar(fatia(acima, 3, 12), lerTaxa("0.384"));
    expect(BigInt(p.bases.csll!.centavos)).toBe(esperadoCsll);
    const irpj = linha(p, "Base presumida acima do limite (IRPJ)", null);
    expect(irpj.valores).toContain("presunção com acréscimo = 38,4%");
    expect(BigInt(p.bases.irpj!.centavos)).toBe(aplicar(500_000_000n, lerTaxa("0.32")) + aplicar(acima, lerTaxa("0.384")));
  });

  it("FI-26: sem o acréscimo (opção do escritório), a presunção fica em 32% acima do limite", () => {
    const p = reg(calcular(cenario({ receitaServicoCentavos: 1_000_000_000, acrescimoPresuncao: false }), P, 2027), "PRESUMIDO");
    expect(BigInt(p.bases.irpj!.centavos)).toBe(aplicar(BigInt(p.bases.servico!.centavos), lerTaxa("0.32")));
    expect(linha(p, "Acréscimo da presunção do IRPJ").resultado.tipo).toBe("TEXTO");
  });
});

describe("FI-26: anos da transição", () => {
  const serie = calcularSerie(REF, P);

  it("FI-26: a série vai de 2026 a 2033, com as alíquotas de cada ano", () => {
    expect(serie.map((a) => a.ano)).toEqual([2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033]);
    const comb = Object.fromEntries(serie.map((a) => [a.ano, a.aliquotas.combinada]));
    expect(comb).toMatchObject({ 2026: null, 2027: "0.07910000", 2028: "0.07910000", 2029: "0.09219000", 2032: "0.13146000", 2033: "0.21000000" });
  });

  it("FI-26: 2028 repete 2027; o ISS mantido cai a 90% em 2029, 60% em 2032 e zero em 2033", () => {
    const porAno = (ano: number) => reg(serie.find((a) => a.ano === ano)!, "PRESUMIDO");
    expect(porAno(2028).totalTributos).toEqual(porAno(2027).totalTributos);
    const iss = (ano: number) => porAno(ano).tributos.find((t) => t.chave === "iss")!.valor.centavos;
    expect(iss(2029)).toBe(913_414);
    expect(iss(2032)).toBe(608_942);
    expect(iss(2033)).toBe(0);
    expect(serie.find((a) => a.ano === 2029)!.aliquotas.issMantido).toBe("0.90000000");
  });

  it("FI-26: de 2029 a 2032 a parte do ISS que sai do DAS vira IBS: no híbrido sai do DAS pago; no unificado fica no DAS e gera crédito (premissa, sem cenário da referência)", () => {
    // Sem número da referência para 2029 a 2032 (F3.211 pendente): o teste trava a regra do motor.
    const a2029 = serie.find((a) => a.ano === 2029)!;
    const h = reg(a2029, "SIMPLES_HIBRIDO");
    // IRPJ 2,000275% + CSLL 2,1576% + ISS 4,495% × 90%.
    expect(linha(h, "Alíquota do DAS no híbrido (sem PIS/Cofins)", "jan a jun").resultado).toEqual({ tipo: "TAXA", valor: "0.08203375" });
    expect(linha(h, "ISS no DAS (parte da alíquota efetiva)", "jan a jun").resultado).toEqual({ tipo: "TAXA", valor: "0.04045500" });
    const u = reg(a2029, "SIMPLES_UNIFICADO");
    // DAS cheio; crédito ao cliente = PIS 0,4607375% + Cofins 2,1238875% + ISS 4,495% × 10%.
    expect(u.tributos.find((t) => t.chave === "das")!.valor.centavos).toBe(16_182_000);
    expect(u.creditoPj100?.centavos).toBe(303);
  });

  it("FI-26: ano fora da série é recusado", () => {
    expect(() => calcular(REF, P, 2034)).toThrow(ErroReforma);
    expect(() => calcular(REF, P, 2025)).toThrow(/fora da série/);
  });
});

describe("FI-26: Simples por semestre", () => {
  const comEscolha = (s: { s1?: "UNIFICADO" | "HIBRIDO"; s2?: "UNIFICADO" | "HIBRIDO" }) => calcular(cenario({ simplesSemestres: { 2027: s } }), P, 2027);
  const uu = reg(ano2027, "SIMPLES_UNIFICADO").totalTributos.centavos;
  const hh = reg(ano2027, "SIMPLES_HIBRIDO").totalTributos.centavos;

  it("FI-26: 1º semestre unificado já escolhido: a opção com o 2º híbrido aparece, e o híbrido no ano inteiro deixa de valer", () => {
    const r = comEscolha({ s1: "UNIFICADO" });
    const uh = reg(r, "SIMPLES_UNIFICADO_HIBRIDO");
    expect(uh.semestres).toEqual({ s1: "UNIFICADO", s2: "HIBRIDO" });
    expect(Math.abs(uh.totalTributos.centavos - (uu + hh) / 2)).toBeLessThanOrEqual(CINCO_CENTAVOS);
    expect(reg(r, "SIMPLES_HIBRIDO").elegivel).toBe(false);
    expect(reg(r, "SIMPLES_HIBRIDO").motivo).toMatch(/1º semestre de 2027 já foi escolhido: unificado/);
    expect(reg(r, "SIMPLES_UNIFICADO").elegivel).toBe(true);
  });

  it("FI-26: 1º semestre híbrido já escolhido: a opção inversa (2º unificado) aparece", () => {
    const r = comEscolha({ s1: "HIBRIDO" });
    const hu = reg(r, "SIMPLES_HIBRIDO_UNIFICADO");
    expect(Math.abs(hu.totalTributos.centavos - (uu + hh) / 2)).toBeLessThanOrEqual(CINCO_CENTAVOS);
    expect(reg(r, "SIMPLES_UNIFICADO").elegivel).toBe(false);
    expect(linha(hu, "1º semestre", "1º semestre").resultado).toEqual({ tipo: "TEXTO", valor: "híbrido" });
    expect(linha(hu, "2º semestre", "2º semestre").resultado).toEqual({ tipo: "TEXTO", valor: "unificado" });
  });

  it("FI-26: as 4 combinações de 2027 somam as metades de cada escolha", () => {
    const uh = reg(comEscolha({ s1: "UNIFICADO" }), "SIMPLES_UNIFICADO_HIBRIDO").totalTributos.centavos;
    const hu = reg(comEscolha({ s1: "HIBRIDO" }), "SIMPLES_HIBRIDO_UNIFICADO").totalTributos.centavos;
    expect(Math.abs(uh - hu)).toBeLessThanOrEqual(CINCO_CENTAVOS);
    expect(uu).toBeLessThan(uh);
    expect(uh).toBeLessThan(hh);
    // Os dois semestres decididos e iguais não criam opção a mais.
    expect(comEscolha({ s1: "HIBRIDO", s2: "HIBRIDO" }).regimes.map((x) => x.id)).toEqual(["SIMPLES_UNIFICADO", "SIMPLES_HIBRIDO", "PRESUMIDO", "REAL"]);
  });
});

describe("FI-26: redução do art. 127", () => {
  const semDeclaracao = calcular(cenario({ art127: null }), P, 2027);

  it("FI-26: sem a declaração, a alíquota é cheia e os tributos do regime regular sobem", () => {
    expect(semDeclaracao.aliquotas.combinada).toBe("0.11300000");
    expect(semDeclaracao.reducao127.aplicada).toBe(false);
    for (const id of ["SIMPLES_HIBRIDO", "PRESUMIDO", "REAL"]) {
      expect(reg(semDeclaracao, id).totalTributos.centavos).toBeGreaterThan(reg(ano2027, id).totalTributos.centavos);
    }
    expect(linha(reg(semDeclaracao, "PRESUMIDO"), "Redução do art. 127 da LC 214/2025").resultado.tipo).toBe("TEXTO");
  });

  it("FI-26: uma condição desmarcada desliga a redução", () => {
    const r = calcular(cenario({ art127: { condicoes: [true, true, false, true, true], declaradoPor: "p", declaradoEm: "2026-12-04" } }), P, 2027);
    expect(r.reducao127.aplicada).toBe(false);
    expect(reg(r, "PRESUMIDO").totalTributos).toEqual(reg(semDeclaracao, "PRESUMIDO").totalTributos);
  });

  it("FI-26: a redução nunca vale no DAS do unificado, e a declaração guarda quem e quando", () => {
    expect(reg(semDeclaracao, "SIMPLES_UNIFICADO").totalTributos).toEqual(reg(ano2027, "SIMPLES_UNIFICADO").totalTributos);
    expect(ano2027.reducao127).toEqual({ aplicada: true, declaradoPor: "pessoa-teste", declaradoEm: "2026-12-04T19:00:00-03:00" });
    expect(ano2027.avisos.some((a) => a.includes("não vale no DAS"))).toBe(true);
  });
});

describe("FI-26: ISS do município", () => {
  it("FI-26: ISS percentual fora de Porto Alegre entra na base do serviço", () => {
    const iss = { ...ISS_PORTO_ALEGRE, codigoIbge: "4106902", nome: "Curitiba", modalidade: "PERCENTUAL" as const, ufmReais: null, ufmPorMes: null, aliquota: "0.05" };
    const p = reg(calcular(cenario({ iss: [iss] }), P, 2027), "PRESUMIDO");
    expect(centavosDe(linha(p, "Base do serviço (preço mantido)"))).toBe(133_935_423);
    expect(centavosDe(linha(p, "ISS"))).toBe(6_696_771);
    expect(p.debitos.ibsCbs!.centavos).toBe(10_064_577);
    expect(linha(p, "Alíquota do ISS no ano").parametros[0]!.chave).toBe("iss:4106902");
  });

  it("FI-26: município sem parâmetro usa o ISS informado pelo escritório", () => {
    const iss = { ...ISS_PORTO_ALEGRE, origem: "INFORMADO" as const, codigoIbge: null, nome: "Informado", ufmReais: null, ufmPorMes: null, valorAnualProfissionalCentavos: 100_000 };
    const p = reg(calcular(cenario({ iss: [iss] }), P, 2027), "PRESUMIDO");
    expect(p.tributos.find((t) => t.chave === "iss")!.valor.centavos).toBe(400_000);
    expect(linha(p, "ISS fixo anual por profissional").valores).toContain("informado pelo escritório");
  });

  it("FI-26: sem ISS nenhum, o erro diz o que falta", () => {
    expect(() => calcular(cenario({ iss: [] }), P, 2027)).toThrow(/Falta o ISS do município/);
  });
});

describe("FI-26: fornecedores e créditos", () => {
  const presumidoCom = (despesas: DespesaReforma[], ano = 2027) => reg(calcular(cenario({ despesas }), P, ano), "PRESUMIDO");

  it("FI-26: fornecedor regular com redução e creditável parcial", () => {
    expect(presumidoCom([despesa({ reducao: 60, creditavel: "0.5" })]).creditos.compras!.centavos).toBe(216_227);
  });

  it("FI-26: fornecedor do Simples: 4% ajustado pela alíquota do ano sobre a plena (hipótese)", () => {
    expect(presumidoCom([despesa({ tipo: "SIMPLES" })]).creditos.compras!.centavos).toBe(150_667);
    expect(presumidoCom([despesa({ tipo: "SIMPLES" })], 2033).creditos.compras!.centavos).toBe(400_000);
  });

  it("FI-26: não contribuinte não gera crédito", () => {
    expect(presumidoCom([despesa({ tipo: "NAO_CONTRIBUINTE", creditavel: "0" })]).creditos.compras!.centavos).toBe(0);
  });

  it("FI-26: crédito maior que o débito fica como saldo, e o IBS/CBS a pagar é zero", () => {
    const r = calcular(cenario({ receitaServicoCentavos: 1_000_000, despesas: [despesa({ valorAnualCentavos: 100_000_000 })] }), P, 2027);
    const p = reg(r, "PRESUMIDO");
    expect(p.tributos.find((t) => t.chave === "ibs_cbs")!.valor.centavos).toBe(0);
    expect(p.saldoCredor.centavos).toBe(p.creditos.compras!.centavos - p.debitos.ibsCbs!.centavos);
    expect(p.saldoCredor.centavos).toBeGreaterThan(0);
  });

  it("FI-26: sem classificação até 5% calcula como não contribuinte e mostra o efeito máximo; a emissão segue livre", () => {
    const r = calcular(cenario({ despesas: [despesa({ valorAnualCentavos: 95_000_000 }), despesa({ descricao: "Nova", tipo: "SEM_CLASSIFICACAO", valorAnualCentavos: 5_000_000 })] }), P, 2027);
    expect(r.semClassificacao.fracao).toBe("0.05000000");
    expect(r.semClassificacao.emissaoTravada).toBe(false);
    expect(Object.keys(r.semClassificacao.efeitoMaximo).sort()).toEqual(["PRESUMIDO", "REAL", "SIMPLES_HIBRIDO"]);
    expect(r.semClassificacao.efeitoMaximo.PRESUMIDO!.centavos).toBeGreaterThan(0);
    expect(r.semClassificacao.efeitoMaximo.SIMPLES_HIBRIDO!.centavos).toBeGreaterThan(0);
  });

  it("FI-26: sem classificação acima de 5% trava a emissão", () => {
    const r = calcular(cenario({ despesas: [despesa({ valorAnualCentavos: 94_999_999 }), despesa({ tipo: "SEM_CLASSIFICACAO", valorAnualCentavos: 5_000_001 })] }), P, 2027);
    expect(r.semClassificacao.emissaoTravada).toBe(true);
    expect(ano2027.semClassificacao).toMatchObject({ valor: { centavos: 0 }, emissaoTravada: false, efeitoMaximo: {} });
  });
});

describe("FI-26: pessoas, Lucro Real e parâmetros", () => {
  it("FI-26: folha e pró-labore zero zeram CPP, contribuição patronal e FGTS", () => {
    const r = calcular(cenario({ folhaMensalCentavos: 0, proLaboreMensalCentavos: 0, empregados: 0 }), P, 2027);
    expect(reg(r, "SIMPLES_UNIFICADO").tributos.find((t) => t.chave === "cpp")!.valor.centavos).toBe(0);
    expect(reg(r, "PRESUMIDO").tributos.find((t) => t.chave === "inss_patronal")!.valor.centavos).toBe(0);
    expect(reg(r, "PRESUMIDO").despesas.centavos).toBe(24_600_000);
  });

  it("FI-26: Lucro Real negativo não paga IRPJ nem CSLL e não compensa o prejuízo", () => {
    const r = reg(calcular(cenario({ despesas: [despesa({ valorAnualCentavos: 200_000_000 })] }), P, 2027), "REAL");
    expect(r.bases.lucro!.centavos).toBeLessThan(0);
    for (const k of ["irpj", "irpj_adicional", "csll"]) expect(r.tributos.find((t) => t.chave === k)!.valor.centavos).toBe(0);
    expect(linha(r, "IRPJ e CSLL").resultado).toEqual({ tipo: "TEXTO", valor: "sem IRPJ e CSLL; o prejuízo não é compensado na v1" });
  });

  it("FI-26: parâmetro faltando dá erro claro com a chave e o mês", () => {
    expect(() => calcular(REF, semParametro("csll"), 2027)).toThrow(/Falta o parâmetro csll \(CSLL\) em 01\/2027/);
    // Sem CBS, 2027 cairia na regra de antes, que também não tem PIS/Cofins: o erro aponta a CBS.
    expect(() => calcular(REF, semParametro("cbs"), 2027)).toThrow(/Falta o parâmetro cbs \(CBS do ano\) em 01\/2027/);
  });

  it("FI-26: vigências sobrepostas, fora do mês inteiro ou chave desconhecida são recusadas", () => {
    const com = (extra: ParametrosReforma["itens"][number]) => ({ versaoId: "x", itens: [...PARAMETROS_TESTE_ITENS, extra] });
    const base = PARAMETROS_TESTE_ITENS.find((i) => i.chave === "csll")!;
    expect(() => calcular(REF, com({ ...base, valeDe: "2027-01-01" }), 2027)).toThrow(/sobrepostas/);
    expect(() => calcular(REF, com({ ...base, chave: "fgts", valeDe: "2040-01-15" }), 2027)).toThrow(/dia 1/);
    expect(() => calcular(REF, com({ ...base, chave: "fgts", valeDe: "2040-01-01", valeAte: "2040-02-27" }), 2027)).toThrow(/último dia/);
    expect(() => calcular(REF, com({ ...base, chave: "cbs_errada" }), 2027)).toThrow(/desconhecido/);
  });

  it("FI-26: taxa com mais de 8 casas é recusada, e o percentual da tela arredonda meio para cima", () => {
    expect(() => lerTaxa("0.123456789")).toThrow(ErroReforma);
    expect(lerTaxa("0,0791")).toBe(7_910_000n);
    expect(formatarPercentual("0.16912500")).toBe("16,9%");
    expect(formatarPercentual("0.31550000")).toBe("31,6%");
    expect(formatarPercentual("0.07278500", 2)).toBe("7,28%");
  });
});
