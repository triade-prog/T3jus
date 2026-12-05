// Calculadora da Reforma Tributária: a leitura do banco no cenário de referência (o Financeiro,
// a classificação e o que a sócia informou), para os testes do servidor (reforma_dados.test.ts) e
// das telas (packages/ui/src/portal/reforma.test.ts e o e2e tests/e2e/portal-reforma-tributaria).
// Não é a carga 1221: usa o conjunto de teste de reforma_teste_parametros.ts.

import type { CenarioInformado, ClassificacaoReforma, FinanceiroReforma, LeituraReforma } from "./reforma_dados.ts";
import { ISS_PORTO_ALEGRE, PARAMETROS_TESTE } from "./reforma_teste_parametros.ts";

export const ano = (reais: number) => reais * 100 * 12;

export const FIN: FinanceiroReforma = {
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

export const forn = (chave: string, tipo: ClassificacaoReforma["tipo"]): ClassificacaoReforma => ({
  nivel: "FORNECEDOR", chave, tipo, reducao: 0, creditavel: tipo === "NAO_CONTRIBUINTE" ? "0" : "1", pisCofins2026: false, versao: 1,
});
export const CLASSIFICACOES: ClassificacaoReforma[] = [
  forn("condominio ed guaiba", "NAO_CONTRIBUINTE"), forn("contabil agil", "SIMPLES"), forn("limpeza boa", "SIMPLES"),
  forn("ciee", "NAO_CONTRIBUINTE"), forn("oab rs", "NAO_CONTRIBUINTE"),
];

export const CENARIO: CenarioInformado = {
  versao: 3, regimeAtual: "SIMPLES_UNIFICADO", simples2027S1: "UNIFICADO", municipioIbge: "4314902", iss: null,
  socios: null, advogadosNaoSocios: null, empregados: null, folhaMensal: null, proLaboreMensal: null, parcelaPj: null, rbt12: null,
  receitaExtraordinaria: 0, acrescimoPresuncao: true, confirmados: ["RECEITA", "RBT12", "DESPESAS", "FOLHA", "PRO_LABORE", "PESSOAS"],
  art127: { condicoes: [true, true, true, true, true], declaradoPor: { id: "p1", nome: "Marina Ribeiro" }, declaradoEm: "2026-12-02T10:14:00-03:00" },
  aviso: null, atualizadoPor: null, atualizadoEm: "2026-12-02T10:14:00-03:00",
};

export const LEITURA: LeituraReforma = {
  hoje: "2026-12-05",
  financeiro: FIN,
  cenario: CENARIO,
  classificacoes: CLASSIFICACOES,
  municipio: FIN.municipioSugerido,
  parametros: { ...PARAMETROS_TESTE, publicadaEm: "2026-12-04" },
  iss: [ISS_PORTO_ALEGRE],
};
