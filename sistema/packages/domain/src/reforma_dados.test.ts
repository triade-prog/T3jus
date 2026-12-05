// Calculadora da Reforma Tributária, os dados no servidor (F3.208; FI-26): a leitura do banco vira a
// entrada do motor. Com o Financeiro e a classificação do cenário de referência, o resultado é o
// mesmo do motor rodando o cenário direto.
import { describe, expect, it } from "vitest";
import { calcular } from "./reforma.ts";
import {
  calcularReforma, classificacaoReformaSchema, CLASSIFICACAO_PADRAO, despesasReforma, montarEntradaReforma, removerClassificacaoReformaSchema,
  salvarCenarioReformaSchema, type CenarioInformado, type ClassificacaoReforma, type FinanceiroReforma, type LeituraReforma,
} from "./reforma_dados.ts";
import { CENARIO_REFERENCIA, ISS_PORTO_ALEGRE, PARAMETROS_TESTE } from "./reforma_teste_parametros.ts";

const ano = (reais: number) => reais * 100 * 12;

const FIN: FinanceiroReforma = {
  periodo: { de: "2025-12-01", ate: "2026-11-30" },
  receitaServico: 144_000_000,
  multaJuros: 0,
  mesesComDado: 12,
  meses: [],
  receitaPj: 93_600_000,
  parcelaPj: "0.65000000",
  despesas: [
    { categoria: "ALUGUEL", valor: ano(7000 + 1800), contas: 24, semFornecedor: 0, fornecedores: [
      { chave: "imobiliaria guaiba", nome: "Imobiliária Guaíba", valor: ano(7000) },
      { chave: "condominio ed guaiba", nome: "Condomínio Ed. Guaíba", valor: ano(1800) },
    ] },
    { categoria: "FORNECEDORES", valor: ano(900 + 600 + 1500 + 400 + 300 + 500 + 2200 + 1200), contas: 96, semFornecedor: ano(900 + 600 + 1500 + 400 + 300 + 500), fornecedores: [
      { chave: "contabil agil", nome: "Contábil Ágil", valor: ano(2200) },
      { chave: "limpeza boa", nome: "Limpeza Boa", valor: ano(1200) },
    ] },
    { categoria: "TAXAS", valor: 0, contas: 0, semFornecedor: 0, fornecedores: [] },
    { categoria: "OUTRAS", valor: ano(3000 + 1100), contas: 24, semFornecedor: 0, fornecedores: [
      { chave: "ciee", nome: "CIEE", valor: ano(3000) },
      { chave: "oab rs", nome: "OAB/RS", valor: ano(1100) },
    ] },
  ],
  folhaAnual: 25_200_000,
  folhaMensal: 2_100_000,
  proLaboreAnual: 14_400_000,
  proLaboreMensal: 1_200_000,
  pessoas: { socios: 2, advogadosNaoSocios: 2, empregados: 2 },
  municipioSugerido: { codigoIbge: "4314902", uf: "RS", nome: "Porto Alegre", temIss: true },
};

const forn = (chave: string, tipo: ClassificacaoReforma["tipo"]): ClassificacaoReforma => ({
  nivel: "FORNECEDOR", chave, tipo, reducao: 0, creditavel: tipo === "NAO_CONTRIBUINTE" ? "0" : "1", pisCofins2026: false, versao: 1,
});
const CLASSIFICACOES: ClassificacaoReforma[] = [
  forn("condominio ed guaiba", "NAO_CONTRIBUINTE"), forn("contabil agil", "SIMPLES"), forn("limpeza boa", "SIMPLES"),
  forn("ciee", "NAO_CONTRIBUINTE"), forn("oab rs", "NAO_CONTRIBUINTE"),
];

const CENARIO: CenarioInformado = {
  versao: 3, regimeAtual: "SIMPLES_UNIFICADO", simples2027S1: "UNIFICADO", municipioIbge: "4314902", iss: null,
  socios: null, advogadosNaoSocios: null, empregados: null, folhaMensal: null, proLaboreMensal: null, parcelaPj: null, rbt12: null,
  receitaExtraordinaria: 0, acrescimoPresuncao: true, confirmados: ["RECEITA", "RBT12", "DESPESAS", "FOLHA", "PRO_LABORE", "PESSOAS"],
  art127: { condicoes: [true, true, true, true, true], declaradoPor: { id: "p1", nome: "Marina Ribeiro" }, declaradoEm: "2026-12-02T10:14:00-03:00" },
  aviso: null, atualizadoPor: null, atualizadoEm: "2026-12-02T10:14:00-03:00",
};

const LEITURA: LeituraReforma = {
  hoje: "2026-12-05",
  financeiro: FIN,
  cenario: CENARIO,
  classificacoes: CLASSIFICACOES,
  municipio: FIN.municipioSugerido,
  parametros: { ...PARAMETROS_TESTE, publicadaEm: "2026-12-04" },
  iss: [ISS_PORTO_ALEGRE],
};

describe("FI-26: a leitura do Financeiro vira a entrada do motor", () => {
  it("FI-26: com o cenário de referência, o resultado de 2027 é o do motor rodando o cenário direto", () => {
    const r = calcularReforma(LEITURA);
    expect(r.pendencias).toEqual([]);
    expect(r.erro).toBeNull();
    expect(r.resultado).toHaveLength(8);
    const direto = calcular({ ...CENARIO_REFERENCIA, simplesSemestres: { 2027: { s1: "UNIFICADO" } } }, PARAMETROS_TESTE, 2027);
    const de = r.resultado!.find((a) => a.ano === 2027)!;
    const resumo = (x: typeof de) => x.regimes.map((g) => [g.id, g.totalTributos.centavos, g.resultado.centavos, g.creditoPj100?.centavos ?? null]);
    expect(resumo(de)).toEqual(resumo(direto));
    expect(de.melhor).toBe("SIMPLES_UNIFICADO");
    expect(de.rbt12.origem).toBe("FINANCEIRO");
    expect(de.reducao127).toEqual({ aplicada: true, declaradoPor: "Marina Ribeiro", declaradoEm: "2026-12-02T10:14:00-03:00" });
    // A referência (plano, 5.1): Presumido de 2027 com R$ 324.078 de tributos.
    expect(Math.round(de.regimes.find((g) => g.id === "PRESUMIDO")!.totalTributos.centavos / 100)).toBe(324078);
  });

  it("FI-26: devolve só a versão dos parâmetros, os padrões e a falta de conferência", () => {
    const r = calcularReforma(LEITURA);
    expect(r.parametros).toEqual({ versaoId: "teste-referencia", publicadaEm: "2026-12-04" });
    expect(r.padroes).toBe(CLASSIFICACAO_PADRAO);
    expect(r.faltaConfirmar).toEqual(["PARCELA_PJ"]);
    expect(r.origens).toEqual({ rbt12: "FINANCEIRO", pessoas: "FINANCEIRO", folha: "FINANCEIRO", proLabore: "FINANCEIRO", parcelaPj: "FINANCEIRO", iss: "PARAMETRO" });
  });

  it("FI-26: o fornecedor detalhado sai da categoria; o resto segue o padrão da categoria", () => {
    const d = despesasReforma(FIN, CLASSIFICACOES);
    expect(d.find((x) => x.descricao === "Aluguel")).toEqual({ descricao: "Aluguel", valorAnualCentavos: ano(7000), tipo: "REGULAR", reducao: 70, creditavel: "1", pisCofins2026: true });
    expect(d.find((x) => x.descricao === "Condomínio Ed. Guaíba")?.tipo).toBe("NAO_CONTRIBUINTE");
    expect(d.find((x) => x.descricao === "Outras")).toBeUndefined();
    expect(d.reduce((s, x) => s + x.valorAnualCentavos, 0)).toBe(FIN.despesas.reduce((s, x) => s + x.valor, 0));
    const semDetalhe = despesasReforma(FIN, [{ nivel: "CATEGORIA", chave: "OUTRAS", tipo: "SEM_CLASSIFICACAO", reducao: 0, creditavel: "0", pisCofins2026: false, versao: 1 }]);
    expect(semDetalhe.find((x) => x.descricao === "Outras")?.tipo).toBe("SEM_CLASSIFICACAO");
  });

  it("FI-26: o número informado pela sócia vale no lugar da sugestão", () => {
    const m = montarEntradaReforma({ ...LEITURA, cenario: { ...CENARIO, folhaMensal: 2_200_000, socios: 3, parcelaPj: "0.5", rbt12: 150_000_000 } });
    expect(m.entrada?.folhaMensalCentavos).toBe(2_200_000);
    expect([m.entrada?.socios, m.entrada?.advogadosNaoSocios]).toEqual([3, 2]);
    expect(m.entrada?.parcelaPj).toBe("0.5");
    expect(m.entrada?.rbt12).toEqual({ valorCentavos: 150_000_000, origem: "INFORMADO" });
    expect(m.origens.pessoas).toBe("INFORMADO");
  });

  it("FI-26: sem regime, sem ISS e com menos de 12 meses, o motor não roda e a tela pede cada um", () => {
    const r = calcularReforma({ ...LEITURA, cenario: null, iss: [], financeiro: { ...FIN, mesesComDado: 7 } });
    expect(r.pendencias).toEqual(["REGIME", "ISS", "RBT12"]);
    expect(r.resultado).toBeNull();
    expect(r.faltaConfirmar).toHaveLength(7);
  });

  it("FI-26: o município sem parâmetro usa o ISS informado pelo escritório, marcado como premissa", () => {
    const m = montarEntradaReforma({
      ...LEITURA, iss: [], municipio: { codigoIbge: "4205407", uf: "SC", nome: "Florianópolis", temIss: false },
      cenario: { ...CENARIO, iss: { modalidade: "PERCENTUAL", anualProfissional: null, aliquota: "0.02" } },
    });
    expect(m.origens.iss).toBe("INFORMADO");
    expect(m.entrada?.iss).toEqual([expect.objectContaining({ origem: "INFORMADO", nome: "Florianópolis", modalidade: "PERCENTUAL", aliquota: "0.02", valeDe: "2026-01-01", situacao: "PREMISSA" })]);
    const r = calcularReforma({ ...LEITURA, iss: [], cenario: { ...CENARIO, iss: { modalidade: "PERCENTUAL", anualProfissional: null, aliquota: "0.02" } } });
    expect(r.erro).toBeNull();
  });

  it("FI-26: o erro do motor volta como dado, com o código", () => {
    const r = calcularReforma({ ...LEITURA, parametros: { versaoId: "x", publicadaEm: "2026-12-04", itens: [] } });
    expect(r.resultado).toBeNull();
    expect(r.erro?.codigo).toBe("PARAMETRO_FALTANDO");
  });

  it("FI-26: sem receita, a parcela PJ vira zero e o cálculo segue", () => {
    const vazio: FinanceiroReforma = { ...FIN, receitaServico: 0, receitaPj: 0, parcelaPj: null, mesesComDado: 0 };
    const r = calcularReforma({ ...LEITURA, financeiro: vazio, cenario: { ...CENARIO, rbt12: 0 } });
    expect(r.erro).toBeNull();
    expect(r.resultado?.[0]?.regimes[0]?.carga).toBeNull();
  });
});

describe("FI-26: os corpos das rotas", () => {
  it("FI-26: o cenário aceita nulos e recusa a distribuição de lucros (some do corpo)", () => {
    const ok = salvarCenarioReformaSchema.safeParse({ versao: 0, regimeAtual: "PRESUMIDO", parcelaPj: "0.65", art127: [true, true, true, true, false], distribuicaoMensal: 5000 });
    expect(ok.success).toBe(true);
    expect(ok.data && "distribuicaoMensal" in ok.data).toBe(false);
    expect(salvarCenarioReformaSchema.safeParse({ versao: 0, parcelaPj: "1.5" }).success).toBe(false);
    expect(salvarCenarioReformaSchema.safeParse({ versao: 0, art127: [true] }).success).toBe(false);
    expect(salvarCenarioReformaSchema.safeParse({ versao: 0, confirmados: ["LUCROS"] }).success).toBe(false);
  });

  it("FI-26: a classificação só aceita as reduções de 0, 30, 60 e 70%", () => {
    const base = { nivel: "CATEGORIA", chave: "ALUGUEL", tipo: "REGULAR", creditavel: "1", pisCofins2026: true, versao: 0 };
    expect(classificacaoReformaSchema.safeParse({ ...base, reducao: 70 }).success).toBe(true);
    expect(classificacaoReformaSchema.safeParse({ ...base, reducao: 50 }).success).toBe(false);
    expect(removerClassificacaoReformaSchema.safeParse({ nivel: "FORNECEDOR", chave: "x", versao: 0 }).success).toBe(false);
  });
});
