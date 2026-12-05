// Tela da Reforma tributária (F3.209; FI-26): o que a tela escreve a partir do cálculo do servidor,
// com o cenário de referência (o mesmo do desenho aprovado D46). Os números de 2027 e de 2033 são
// os do desenho; o resto sai da mesma conta.
import { describe, expect, it } from "vitest";
import { calcularReforma, montarEmissaoReforma, type CalculoReforma, type EmissaoReforma, type EmissoesReforma } from "@t3jus/domain";
import { CENARIO, FIN, LEITURA } from "../../../domain/src/reforma_teste_leitura.ts";
import { PARAMETROS_TESTE } from "../../../domain/src/reforma_teste_parametros.ts";
import {
  cartoesDoAno, classeDaCategoria, corpoCenario, itensDoFinanceiro, juntar, lerPercentual, linhaMemoria, naUnidade, notaCartao, opcoesSimples, oQueMuda,
  ordenados, premissaNoAno, quandoBr, reaisInteiros, resumoDoAno, taxaCurta, textoClasse, textoConferir, textoDeclaracao, textoDetalhe, textoIss, textoVariacao,
  avisoParametrosNovos, calculoDaEmissao, linhasParametros, rotaRelatorio, textoDeclaracaoEmissao, textoEmissao, textoErroEmissao, textoVersaoParametros,
} from "./reforma.ts";

const C: CalculoReforma = calcularReforma(LEITURA);
const serie = C.resultado!;
const ano = (n: number) => serie.find((a) => a.ano === n)!;

describe("FI-26: números da calculadora na tela", () => {
  it("FI-26: os cartões mostram reais inteiros, meio para cima, por ano, por mês ou sobre a receita", () => {
    expect(reaisInteiros(53_430_000)).toBe("R$ 534.300");
    expect(reaisInteiros(29_022_686)).toBe("R$ 290.227");
    expect(reaisInteiros(48_761_314)).toBe("R$ 487.613");
    expect(reaisInteiros(-1_613_254)).toBe("-R$ 16.133");
    expect(naUnidade(53_430_000, 144_000_000, "mes")).toBe("R$ 44.525");
    expect(naUnidade(53_430_000, 144_000_000, "receita")).toBe("37,1%");
    expect(naUnidade(53_430_000, 0, "receita")).toBe("—");
    expect(textoVariacao(0)).toBe("Tributos iguais aos de 2026");
    expect(textoVariacao(4_668_686)).toBe("R$ 46.687 a mais de tributos que em 2026");
    expect(textoVariacao(-2_153_200)).toBe("R$ 21.532 a menos de tributos que em 2026");
    expect(taxaCurta("0.11237500")).toBe("11,2375%");
    expect(taxaCurta("0.08000000")).toBe("8%");
  });

  it("FI-26: em 2027, o unificado é o maior e o híbrido do ano inteiro fica só para comparar (o 1º semestre já foi escolhido)", () => {
    const cs = cartoesDoAno(ano(2027), CENARIO);
    expect(cs.map((c) => [c.id, reaisInteiros(c.r.resultado.centavos), c.melhor, c.hoje, c.porSemestre, c.fora])).toEqual([
      ["SIMPLES_UNIFICADO", "R$ 534.300", true, true, false, null],
      ["SIMPLES_HIBRIDO", "R$ 487.613", false, false, true, null],
      ["PRESUMIDO", "R$ 453.762", false, false, false, null],
      ["REAL", "R$ 403.520", false, false, false, null],
    ]);
    expect(notaCartao(cs[0]!, ano(2027), CENARIO)).toBe("A redução de 30% do art. 127 não vale no DAS.");
    expect(notaCartao(cs[1]!, ano(2027), CENARIO)).toBe(
      "Em 2027, o 1º semestre já está decidido (unificado): aqui, o ano inteiro, só para comparar. DAS sem o PIS/Cofins, mais IBS/CBS por fora, com a redução de 30%.");
    expect(notaCartao(cartoesDoAno(ano(2028), CENARIO)[1]!, ano(2028), CENARIO)).toBe("DAS sem o PIS/Cofins, mais IBS/CBS por fora, com a redução de 30%.");
    expect(notaCartao(cs[2]!, ano(2027), CENARIO)).toBeNull();
    expect(ordenados(cs).map((c) => c.id)).toEqual(["SIMPLES_UNIFICADO", "SIMPLES_HIBRIDO", "PRESUMIDO", "REAL"]);
  });

  it("FI-26: o regime fora das regras não ganha o selo e diz o motivo", () => {
    const a = structuredClone(ano(2028));
    const u = a.regimes.find((r) => r.id === "SIMPLES_UNIFICADO")!;
    u.elegivel = false;
    u.motivo = "RBT12 acima do teto do Simples";
    const cs = cartoesDoAno(a, CENARIO);
    expect(cs[0]!.fora).toBe("RBT12 acima do teto do Simples");
    expect(cs.find((c) => c.melhor)!.id).toBe("SIMPLES_HIBRIDO");
    expect(notaCartao(cs[0]!, a, CENARIO)).toBe("Fora deste escritório: RBT12 acima do teto do Simples.");
  });

  it("FI-26: o resumo diz quem deixa mais, até quando e o ponto do crédito do cliente PJ, como no desenho", () => {
    expect(resumoDoAno(serie, 2027, CENARIO)).toEqual({
      titulo: "Na estimativa, o Simples unificado, seu regime hoje, deixa mais para a sociedade",
      frente: "R$ 534.300 de resultado em 2027.",
      frenteResto: "O segundo melhor, o Simples híbrido, deixa R$ 46.687 a menos. O Lucro Presumido, R$ 80.538 a menos.",
      ate: "Continua na frente até 2033",
      ateResto: ", em todos os anos da transição. Em 2033, a distância para o segundo chega a R$ 117.381.",
      pesar: "no unificado, o cliente empresa abate R$ 2,58 a cada R$ 100 pagos; no híbrido e no Presumido, cerca de R$ 7.",
    });
    expect(resumoDoAno(serie, 2033, CENARIO)!.ate).toBe("2033 é o último ano da transição");
  });

  it("FI-26: o resumo avisa o ano em que outro regime passa à frente", () => {
    const s = structuredClone(serie);
    s.find((a) => a.ano === 2031)!.regimes.find((r) => r.id === "PRESUMIDO")!.resultado.centavos = 99_999_999;
    expect(resumoDoAno(s, 2027, CENARIO)!.ate).toBe("Em 2031, o Lucro Presumido passa à frente");
  });

  it("FI-26: o que muda em cada ano da transição, com as alíquotas do ano", () => {
    const m = (n: number) => oQueMuda(serie, n);
    expect(m(2026)).toEqual({ titulo: "Base: as regras de hoje", texto: "PIS/Cofins, ISS e, no Simples, o DAS de sempre", selo: "base" });
    expect(m(2027)).toEqual({ titulo: "CBS 11,20% · IBS 0,10%", texto: "Acaba o PIS/Cofins. ISS inteiro", selo: "premissa" });
    expect(m(2028).texto).toBe("Igual a 2027. ISS inteiro");
    expect(m(2029)).toEqual({ titulo: "CBS 11,30% · IBS 1,87%", texto: "O IBS começa a subir. O ISS cai para 90% do atual", selo: "premissa" });
    expect(m(2030).texto).toBe("ISS cai para 80% do atual");
    expect(m(2032).texto).toBe("ISS cai para 60% do atual");
    expect(m(2033)).toEqual({ titulo: "CBS 11,30% · IBS 18,70%", texto: "IBS e CBS inteiros. Acaba o ISS", selo: "premissa" });
    expect(premissaNoAno(ano(2026))).toBe(false);
  });

  it("FI-26: no Simples, a escolha é por semestre: as opções que dá para escolher", () => {
    expect(opcoesSimples(ano(2027), CENARIO).map((o) => [o.nome, o.nota, reaisInteiros(o.r.resultado.centavos)])).toEqual([
      ["Unificado nos dois semestres", "Como está hoje", "R$ 534.300"],
      ["1º unificado, 2º híbrido", "Tributos R$ 266.883", "R$ 510.957"],
    ]);
    expect(opcoesSimples(ano(2028), CENARIO).map((o) => o.nome)).toEqual(["Unificado nos dois semestres", "Híbrido nos dois semestres"]);
  });

  it("FI-26: a memória sai em quatro colunas, com a fonte e a vigência de cada parâmetro", () => {
    const p = ano(2027).regimes.find((r) => r.id === "PRESUMIDO")!;
    const aliq = linhaMemoria(p.memoria.find((l) => l.rotulo.startsWith("IBS + CBS do ano"))!);
    expect(aliq).toEqual({
      linha: "IBS + CBS do ano", conta: "cbs + ibs · cbs = 11,2%; ibs = 0,1%", valor: "11,3%",
      fonte: "LC 214/2025, arts. 344, 347 e 127 · vale de 01/01/2027 a 31/12/2028 · premissa",
    });
    expect(linhaMemoria(p.memoria.find((l) => l.rotulo === "Tributos do ano")!).valor).toBe("R$ 324.078,40");
    expect(linhaMemoria(p.memoria.find((l) => l.rotulo.startsWith("Crédito do cliente PJ"))!).valor).toBe("R$ 7,28 a cada R$ 100");
    const u = ano(2027).regimes.find((r) => r.id === "SIMPLES_UNIFICADO")!;
    expect(linhaMemoria(u.memoria.find((l) => l.rotulo === "DAS")!).linha).toBe("DAS (jan a jun)");
  });
});

describe("FI-26: dados da calculadora na tela", () => {
  it("FI-26: do Financeiro, cada número com a origem; falta conferir a parcela PJ", () => {
    const i = itensDoFinanceiro(C);
    expect(i.map((x) => [x.rotulo, x.valor, x.conferido])).toEqual([
      ["Receita de serviço, 12 meses", "R$ 1.440.000,00", true],
      ["RBT12 do Simples", "R$ 1.440.000,00", true],
      ["Despesas do escritório", "R$ 20.500,00/mês", true],
      ["Folha", "R$ 21.000,00/mês", true],
      ["Pró-labore", "R$ 12.000,00/mês", true],
      ["Pessoas", "2 sócios · 2 advogados não sócios · 2 empregados", true],
      ["Clientes PJ", "65% do recebido", false],
    ]);
    expect(i[0]!.origem).toBe("Recebido de dez/2025 a nov/2026, 12 meses com dado. Juros e multa ficam à parte: R$ 0,00 no período.");
    expect(i[3]!.origem).toBe("Contas de Pessoal. O FGTS de 8% é calculado.");
    expect(i[5]!.origem).toBe("Inscrições na OAB ativas, contadas por pessoa. Quem é sócio vem da Equipe. Os 4 advogados entram no ISS fixo.");
    expect(textoConferir(1)).toBe("Já entram no cálculo. Confira cada um: falta 1.");
    expect(textoConferir(0)).toBe("Já entram no cálculo. Todos conferidos.");
    expect(textoIss(C)).toBe("ISS fixo por profissional: 35 UFM por mês, R$ 211,44. Fonte: lei municipal.");
  });

  it("FI-26: com menos de 12 meses de dado, o RBT12 fica pedido e a conta não roda", () => {
    const r = calcularReforma({ ...LEITURA, financeiro: { ...FIN, mesesComDado: 7 } });
    const rbt = itensDoFinanceiro(r).find((x) => x.chave === "RBT12")!;
    expect(r.resultado).toBeNull();
    expect(r.pendencias).toEqual(["RBT12"]);
    expect([rbt.valor, rbt.falta, rbt.conferido]).toEqual(["Falta informar", true, false]);
    expect(rbt.origem).toBe("O Financeiro tem 7 meses com dado. Informe a receita bruta dos últimos 12 meses, sem juros e multa.");
  });

  it("FI-26: cada categoria diz como entra e quais fornecedores foram detalhados", () => {
    const linha = (cat: string) => {
      const d = C.financeiro.despesas.find((x) => x.categoria === cat)!;
      const k = classeDaCategoria(C, d);
      return [textoClasse(k.classe, k.nota), textoDetalhe(C, d)];
    };
    expect(linha("ALUGUEL")).toEqual(["Regular · redução de 70%", "1 fornecedor detalhado: Condomínio Ed. Guaíba, não contribuinte"]);
    expect(linha("FORNECEDORES")).toEqual(["Regular · sem redução", "2 fornecedores detalhados: Contábil Ágil e Limpeza Boa, do Simples"]);
    expect(linha("TAXAS")).toEqual(["Tarifas de banco: regra própria de crédito", "Nenhuma conta no período"]);
    expect(linha("OUTRAS")).toEqual(["Regular · sem redução", "2 fornecedores detalhados: CIEE e OAB/RS, não contribuintes"]);
    expect(juntar(["a", "b", "c"])).toBe("a, b e c");
  });

  it("FI-26: salvar manda o cenário inteiro com a versão lida, e o 1º semestre só no Simples", () => {
    const b = corpoCenario(CENARIO, { confirmados: [...CENARIO.confirmados, "PARCELA_PJ"] });
    expect(b).toMatchObject({ versao: 3, regimeAtual: "SIMPLES_UNIFICADO", simples2027S1: "UNIFICADO", municipioIbge: "4314902", art127: [true, true, true, true, true], acrescimoPresuncao: true });
    expect(b.confirmados).toContain("PARCELA_PJ");
    expect(corpoCenario(CENARIO, { regimeAtual: "PRESUMIDO" }).simples2027S1).toBeNull();
    expect(corpoCenario(null, {})).toMatchObject({ versao: 0, regimeAtual: null, art127: [false, false, false, false, false], confirmados: [] });
    expect(lerPercentual("65")).toBe("0.6500");
    expect(lerPercentual("65,5%")).toBe("0.6550");
    expect(lerPercentual("101")).toBeNull();
    expect(lerPercentual("abc")).toBeNull();
  });

  it("FI-26: a declaração do art. 127 diz quem declarou e quando, em Brasília", () => {
    expect(quandoBr("2026-12-02T10:14:00-03:00")).toBe("02/12/2026, às 10h14");
    expect(quandoBr("2026-12-02T13:14:00Z")).toBe("02/12/2026, às 10h14");
    expect(textoDeclaracao(CENARIO)).toEqual({ ok: true, texto: "Declarado por Marina Ribeiro em 02/12/2026, às 10h14." });
    const parcial = { ...CENARIO, art127: { ...CENARIO.art127, condicoes: [true, true, false, true, true] as [boolean, boolean, boolean, boolean, boolean] } };
    expect(textoDeclaracao(parcial)).toEqual({ ok: false, texto: "Falta 1 condição: sem as cinco, a redução não entra no cálculo." });
    expect(textoDeclaracao(null).texto).toBe("Nenhuma condição marcada: a redução não entra no cálculo.");
  });
});

// ---------------------------------------------------------------------------------------
// O relatório emitido (F3.210): a emissão guardada reabre com as mesmas peças, sem recalcular.

const LEITURA_V1 = { ...LEITURA, parametros: { ...PARAMETROS_TESTE, versaoId: "1", publicadaEm: "2026-12-04" } };
const CORPO = montarEmissaoReforma(LEITURA_V1);
const MARINA = { id: "2d9e5b2a-7f3c-4e4d-9a0b-3c4d5e6f7a8b", nome: "Marina Ribeiro" };
const EMISSAO: EmissaoReforma = {
  id: "5a2b8e5d-0c6f-4b70-8d3e-6f7a8b9c0d1e", numero: 3, emitidoEm: "2026-12-05T14:00:00Z", emitidoPor: MARINA,
  versaoParametros: { numero: 1, publicadaEm: "2026-12-04" }, versaoMotor: CORPO.versaoMotor, regimeAtual: "SIMPLES_UNIFICADO",
  melhor2027: { id: "SIMPLES_UNIFICADO", rotulo: "Simples unificado" },
  escritorio: { nome: "Ribeiro & Matos", razaoSocial: "Ribeiro & Matos Sociedade de Advogados", cnpj: "12345678000190" },
  entradas: CORPO.entradas,
  art127: { condicoes: [true, true, true, true, true], declaradoPor: MARINA, declaradoEm: "2026-12-02T13:14:00Z" },
  despesasTotal: 24_600_000, semClassificacao: 0,
  parametros: { versaoId: "1", publicadaEm: "2026-12-04", itens: [...PARAMETROS_TESTE.itens] },
  resultado: CORPO.resultado,
};

describe("FI-26: relatório emitido", () => {
  it("FI-26: a emissão leva o retrato e o resultado do motor, na versão dos parâmetros, sem os parâmetros no retrato", () => {
    expect([CORPO.versaoCenario, CORPO.versaoParametros, CORPO.versaoMotor]).toEqual([LEITURA.cenario!.versao, 1, "reforma-1.0.0"]);
    expect(CORPO.resultado.map((a) => a.ano)).toEqual([2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033]);
    expect(CORPO.resultado.every((a) => a.versaoParametros === "1")).toBe(true);
    expect("parametros" in CORPO.entradas).toBe(false);
    expect(CORPO.entradas.entrada.receitaServicoCentavos).toBe(FIN.receitaServico);
  });

  it("FI-26: acima de 5% sem classificação ou com dado faltando, a emissão não é montada", () => {
    const sem = { nivel: "CATEGORIA" as const, chave: "FORNECEDORES", tipo: "SEM_CLASSIFICACAO" as const, reducao: 0 as const, creditavel: "0", pisCofins2026: false, versao: 1 };
    expect(() => montarEmissaoReforma({ ...LEITURA_V1, classificacoes: [...LEITURA_V1.classificacoes, sem] })).toThrow("VALIDATION_ERROR");
    expect(() => montarEmissaoReforma({ ...LEITURA_V1, cenario: { ...LEITURA_V1.cenario!, regimeAtual: null } })).toThrow("VALIDATION_ERROR");
  });

  it("FI-26: reabrir usa o resultado guardado, igual ao emitido, com as peças da calculadora", () => {
    const c = calculoDaEmissao(EMISSAO);
    expect(c.resultado).toBe(EMISSAO.resultado);
    expect(c.pendencias).toEqual([]);
    expect(c.parametros).toEqual({ versaoId: "1", publicadaEm: "2026-12-04" });
    const cs = cartoesDoAno(c.resultado!.find((a) => a.ano === 2027)!, c.cenario);
    expect(cs.map((k) => reaisInteiros(k.r.resultado.centavos))).toEqual(["R$ 534.300", "R$ 487.613", "R$ 453.762", "R$ 403.520"]);
    expect(itensDoFinanceiro(c)[0]!.valor).toBe("R$ 1.440.000,00");
  });

  it("FI-26: a lista diz quem emitiu, quando (Brasília) e com que parâmetros; a página abre a impressão sozinha só ao emitir", () => {
    expect(textoEmissao(EMISSAO)).toBe("Relatório nº 3, emitido em 05/12/2026, às 11h00, por Marina Ribeiro");
    expect(textoVersaoParametros(EMISSAO.versaoParametros)).toBe("Parâmetros da versão 1, de 04/12/2026.");
    expect(rotaRelatorio(EMISSAO.id)).toBe("/financeiro/reforma-tributaria/relatorios/5a2b8e5d-0c6f-4b70-8d3e-6f7a8b9c0d1e");
    expect(rotaRelatorio(EMISSAO.id, true)).toMatch(/\?imprimir=1$/);
  });

  it("FI-26: avisa quando há versão de parâmetros mais nova que a da última emissão", () => {
    const lista: EmissoesReforma = { versaoAtual: { numero: 1, publicadaEm: "2026-12-04" }, emissoes: [EMISSAO] };
    expect(avisoParametrosNovos(lista)).toBeNull();
    expect(avisoParametrosNovos({ ...lista, emissoes: [] })).toBeNull();
    expect(avisoParametrosNovos({ ...lista, versaoAtual: { numero: 2, publicadaEm: "2026-12-22" } })).toBe(
      "Saiu a versão 2 dos parâmetros, de 22/12/2026. O relatório nº 3, de 05/12/2026, usou a versão 1 e continua igual. "
      + "Os números desta página já usam a versão nova: emita de novo para levar ao seu contador.");
  });

  it("FI-26: a declaração do art. 127 sai como guardada: aplicada por declaração do escritório, ou não aplicada", () => {
    expect(textoDeclaracaoEmissao(EMISSAO)).toEqual({ aplicada: true, texto: "Redução aplicada por declaração do escritório: Marina Ribeiro, em 02/12/2026, às 10h14." });
    expect(textoDeclaracaoEmissao({ ...EMISSAO, art127: { condicoes: [true, false, true, true, true], declaradoPor: null, declaradoEm: null } }).aplicada).toBe(false);
  });

  it("FI-26: os parâmetros saem na ordem do motor, com valor, vigência, situação e fonte", () => {
    const ls = linhasParametros(EMISSAO.parametros!.itens);
    const cbs = ls.find((l) => l.chave === "cbs")!;
    expect(cbs.rotulo).toBe("CBS do ano");
    expect(cbs.valor).toMatch(/%$/);
    expect(cbs.vigencia).toMatch(/^(desde )?\d{2}\/\d{2}\/\d{4}/);
    expect(["premissa", "lei", "oficial"]).toContain(cbs.situacao);
    expect(ls[0]!.chave).toBe("cbs");
    const teto = ls.find((l) => l.chave === "simples_teto")!;
    expect(teto.valor).toBe("R$ 4.800.000,00");
  });

  it("FI-26: por que a emissão não saiu, em palavras", () => {
    expect(textoErroEmissao({ codigo: "VALIDATION_ERROR", detalhes: { motivo: "SEM_CLASSIFICACAO" } })).toMatch(/Mais de 5% das despesas/);
    expect(textoErroEmissao({ codigo: "VALIDATION_ERROR", detalhes: { motivo: "PARAMETROS_MUDARAM" } })).toMatch(/versão nova dos parâmetros/);
    expect(textoErroEmissao({ codigo: "VERSION_CONFLICT" })).toMatch(/Os dados mudaram/);
  });
});
