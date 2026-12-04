// Calculadora da Reforma Tributária (FI-26): o conjunto de parâmetros de TESTE e o cenário de
// referência (MAPEAMENTO-OABRS.md, seção 5). Serve só para o teste de paridade: não é a carga
// da migration 1221 (F3.207), cuja fonte é a norma. Tudo aqui é PREMISSA: as alíquotas de 2027 em
// diante são as que a calculadora de referência usava em 04/12/2026 (CBS 11,20% em 2027-2028,
// 11,30% depois; IBS de 10% a 100% da referência de 18,70%), e as demais conferem com a lei.

import type { CenarioReforma, FonteNorma, IssMunicipio, ParametroReforma, ParametrosReforma } from "./reforma_tipos.ts";

const LC214: FonteNorma = { norma: "LC 214/2025", artigo: "arts. 344, 347 e 127", link: "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm" };
const EC132: FonteNorma = { norma: "EC 132/2023", artigo: "transição do ISS e do IBS", link: "https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc132.htm" };
const LC123: FonteNorma = { norma: "LC 123/2006", artigo: "Anexo IV", link: "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm" };
const LC224: FonteNorma = { norma: "LC 224/2025, alterada pela LC 239/2026", artigo: "art. 4º, § 4º, VII", link: "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp224.htm" };
const PREVIDENCIA: FonteNorma = { norma: "Lei 8.212/1991", artigo: "art. 22" };
const FGTS: FonteNorma = { norma: "Lei 8.036/1990", artigo: "art. 15" };
const IR: FonteNorma = { norma: "Lei 9.249/1995", artigo: "arts. 3º e 15" };
const CSLL: FonteNorma = { norma: "Lei 7.689/1988", artigo: "art. 3º" };
const PISCOFINS: FonteNorma = { norma: "Leis 9.718/1998, 10.637/2002 e 10.833/2003" };
const FERRAMENTA: FonteNorma = { norma: "Premissa da ferramenta (sem norma)" };

const OBS = "Conjunto de teste do cenário de referência; não é a carga 1221.";

function p(chave: string, valor: string | number, valeDe: string, valeAte: string | null, fonte: FonteNorma): ParametroReforma {
  return { chave, valor, valeDe, valeAte, fonte, situacao: "PREMISSA", observacao: OBS };
}

const ANEXO_IV: [string, number, number, string, string, string, string, string][] = [
  ["0.045", 18_000_000, 0, "0.188", "0.152", "0.1767", "0.0383", "0.445"],
  ["0.09", 36_000_000, 810_000, "0.198", "0.152", "0.2055", "0.0445", "0.40"],
  ["0.102", 72_000_000, 1_242_000, "0.208", "0.152", "0.1973", "0.0427", "0.40"],
  ["0.14", 180_000_000, 3_978_000, "0.178", "0.192", "0.189", "0.041", "0.40"],
  ["0.22", 360_000_000, 18_378_000, "0.188", "0.192", "0.1808", "0.0392", "0.40"],
  ["0.33", 480_000_000, 82_800_000, "0.535", "0.215", "0.2055", "0.0445", "0"],
];

const DE = "2026-01-01";

export const PARAMETROS_TESTE_ITENS: ParametroReforma[] = [
  p("cbs", "0.112", "2027-01-01", "2028-12-31", LC214),
  p("cbs", "0.113", "2029-01-01", null, LC214),
  p("ibs", "0.001", "2027-01-01", "2028-12-31", LC214),
  p("ibs", "0.0187", "2029-01-01", "2029-12-31", EC132),
  p("ibs", "0.0374", "2030-01-01", "2030-12-31", EC132),
  p("ibs", "0.0561", "2031-01-01", "2031-12-31", EC132),
  p("ibs", "0.0748", "2032-01-01", "2032-12-31", EC132),
  p("ibs", "0.187", "2033-01-01", null, EC132),
  p("ibscbs_referencia_plena", "0.30", "2027-01-01", null, LC214),
  p("reducao_127_fator", "0.70", DE, null, LC214),
  p("iss_mantido", "1", DE, "2028-12-31", EC132),
  p("iss_mantido", "0.9", "2029-01-01", "2029-12-31", EC132),
  p("iss_mantido", "0.8", "2030-01-01", "2030-12-31", EC132),
  p("iss_mantido", "0.7", "2031-01-01", "2031-12-31", EC132),
  p("iss_mantido", "0.6", "2032-01-01", "2032-12-31", EC132),
  p("iss_mantido", "0", "2033-01-01", null, EC132),
  p("fornecedor_simples_credito", "0.04", "2027-01-01", null, FERRAMENTA),
  p("simples_sublimite", 360_000_000, DE, null, LC123),
  p("simples_teto", 480_000_000, DE, null, LC123),
  p("simples_iss_teto_efetivo", "0.05", DE, null, LC123),
  ...ANEXO_IV.flatMap(([nominal, limite, deduzir, irpj, csll, cofins, pis, iss], i) => {
    const f = `simples_a4_f${i + 1}_`;
    return [
      p(`${f}limite`, limite, DE, null, LC123), p(`${f}nominal`, nominal, DE, null, LC123), p(`${f}deduzir`, deduzir, DE, null, LC123),
      p(`${f}irpj`, irpj, DE, null, LC123), p(`${f}csll`, csll, DE, null, LC123), p(`${f}cofins`, cofins, DE, null, LC123),
      p(`${f}pis`, pis, DE, null, LC123), p(`${f}iss`, iss, DE, null, LC123),
    ];
  }),
  p("cpp", "0.20", DE, null, PREVIDENCIA),
  p("rat", "0.01", DE, null, PREVIDENCIA),
  p("patronal_folha", "0.268", DE, null, PREVIDENCIA),
  p("fgts", "0.08", DE, null, FGTS),
  p("presuncao_servicos", "0.32", DE, null, IR),
  p("presuncao_acrescimo_irpj", "0.10", DE, "2026-12-31", LC224),
  p("presuncao_acrescimo_irpj", "0.20", "2027-01-01", null, LC224),
  p("presuncao_acrescimo_csll", "0", DE, "2026-03-31", LC224),
  p("presuncao_acrescimo_csll", "0.10", "2026-04-01", "2027-02-28", LC224),
  p("presuncao_acrescimo_csll", "0.20", "2027-03-01", null, LC224),
  p("presuncao_acrescimo_limite", 500_000_000, DE, null, LC224),
  p("irpj", "0.15", DE, null, IR),
  p("irpj_adicional", "0.10", DE, null, IR),
  p("irpj_adicional_limite", 24_000_000, DE, null, IR),
  p("csll", "0.09", DE, null, CSLL),
  p("pis_cofins_cumulativo", "0.0365", DE, "2026-12-31", PISCOFINS),
  p("pis_cofins_nao_cumulativo", "0.0925", DE, "2026-12-31", PISCOFINS),
];

export const PARAMETROS_TESTE: ParametrosReforma = { versaoId: "teste-referencia", itens: PARAMETROS_TESTE_ITENS };

export const ISS_PORTO_ALEGRE: IssMunicipio = {
  origem: "PARAMETRO",
  codigoIbge: "4314902",
  nome: "Porto Alegre",
  modalidade: "FIXO",
  ufmReais: "6.0411",
  ufmPorMes: 35,
  aliquota: "0.05",
  aliquotaSimplesForaDas: "0.05",
  valeDe: DE,
  valeAte: null,
  fonte: { norma: "Lei municipal de Porto Alegre (a citar)" },
  situacao: "PREMISSA",
};

const mes = (reais: number) => reais * 100 * 12;

/** O cenário de referência: R$ 120.000/mês, 2 sócios, 2 advogados, 2 empregados, ISS fixo de Porto Alegre. */
export const CENARIO_REFERENCIA: CenarioReforma = {
  receitaServicoCentavos: 144_000_000,
  receitaExtraordinariaCentavos: 0,
  jurosMultaCentavos: 0,
  rbt12: { valorCentavos: 144_000_000, origem: "INFORMADO" },
  socios: 2,
  advogadosNaoSocios: 2,
  empregados: 2,
  folhaMensalCentavos: 2_100_000,
  proLaboreMensalCentavos: 1_200_000,
  parcelaPj: "0.65",
  despesas: [
    { descricao: "Aluguel PJ", valorAnualCentavos: mes(7000), tipo: "REGULAR", reducao: 70, creditavel: "1", pisCofins2026: true },
    { descricao: "Condomínio", valorAnualCentavos: mes(1800), tipo: "NAO_CONTRIBUINTE", reducao: 0, creditavel: "0", pisCofins2026: false },
    { descricao: "Energia", valorAnualCentavos: mes(900), tipo: "REGULAR", reducao: 0, creditavel: "1", pisCofins2026: true },
    { descricao: "Internet e telefonia", valorAnualCentavos: mes(600), tipo: "REGULAR", reducao: 0, creditavel: "1", pisCofins2026: true },
    { descricao: "Software e nuvem", valorAnualCentavos: mes(1500), tipo: "REGULAR", reducao: 0, creditavel: "1", pisCofins2026: true },
    { descricao: "Contabilidade", valorAnualCentavos: mes(2200), tipo: "SIMPLES", reducao: 0, creditavel: "1", pisCofins2026: false },
    { descricao: "Estágio", valorAnualCentavos: mes(3000), tipo: "NAO_CONTRIBUINTE", reducao: 0, creditavel: "0", pisCofins2026: false },
    { descricao: "Material de escritório", valorAnualCentavos: mes(400), tipo: "REGULAR", reducao: 0, creditavel: "1", pisCofins2026: true },
    { descricao: "Limpeza", valorAnualCentavos: mes(1200), tipo: "SIMPLES", reducao: 0, creditavel: "1", pisCofins2026: false },
    { descricao: "Publicações", valorAnualCentavos: mes(300), tipo: "REGULAR", reducao: 0, creditavel: "1", pisCofins2026: true },
    { descricao: "Anuidades", valorAnualCentavos: mes(1100), tipo: "NAO_CONTRIBUINTE", reducao: 0, creditavel: "0", pisCofins2026: false },
    { descricao: "Marketing", valorAnualCentavos: mes(500), tipo: "REGULAR", reducao: 0, creditavel: "1", pisCofins2026: true },
  ],
  iss: [ISS_PORTO_ALEGRE],
  art127: { condicoes: [true, true, true, true, true], declaradoPor: "pessoa-teste", declaradoEm: "2026-12-04T19:00:00-03:00" },
  acrescimoPresuncao: true,
  regimeAtual: "SIMPLES_UNIFICADO",
};
