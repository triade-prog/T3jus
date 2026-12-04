// Calculadora da Reforma Tributária (FI-26, F3.206): os tipos de entrada e saída do motor.
// Plano aprovado em docs/design/aprovadas/portal-reforma-tributaria/PLANO.md (seções 2 a 5).
// O motor é puro: recebe o cenário do escritório, os parâmetros com vigência por data e o ano,
// e devolve os 4 regimes com a memória de cálculo. Nenhuma alíquota fica no código: todas
// chegam em `ParametrosReforma` (a carga real é por migration, F3.207).

import type { Dinheiro } from "./dinheiro.ts";

export const VERSAO_MOTOR_REFORMA = "reforma-1.0.0";

/** Primeiro ano da série (a base de comparação) e o último da transição. */
export const ANO_BASE_REFORMA = 2026;
export const ANO_FIM_REFORMA = 2033;

export type RegimeReforma = "SIMPLES_UNIFICADO" | "SIMPLES_HIBRIDO" | "PRESUMIDO" | "REAL";
export type EscolhaSimples = "UNIFICADO" | "HIBRIDO";
export type SituacaoParametro = "PREMISSA" | "LEI" | "OFICIAL";
export type TipoFornecedor = "REGULAR" | "SIMPLES" | "NAO_CONTRIBUINTE" | "SEM_CLASSIFICACAO";
export const REDUCOES_FORNECEDOR = [0, 30, 60, 70] as const;
export type ReducaoFornecedor = (typeof REDUCOES_FORNECEDOR)[number];

/** Taxa: texto decimal ("0.112", "11.2%" não) ou número; o motor guarda em inteiros de 10⁻⁸. */
export type TaxaEntrada = string | number;

export interface FonteNorma {
  norma: string;
  artigo?: string | null;
  link?: string | null;
}

/** Uma linha de `reforma_parametros`: chave, vigência por data (o fim é inclusivo; nulo = aberta). */
export interface ParametroReforma {
  chave: string;
  valeDe: string;
  valeAte: string | null;
  /** Taxa em fração (0.112 = 11,2%) ou valor em centavos, conforme a chave (CHAVES_REFORMA). */
  valor: TaxaEntrada;
  fonte: FonteNorma;
  situacao: SituacaoParametro;
  observacao?: string | null;
}

export interface ParametrosReforma {
  /** Id da versão em `reforma_parametros_versoes`; vai para a memória e para a emissão. */
  versaoId: string;
  itens: readonly ParametroReforma[];
}

/**
 * ISS do município (de `reforma_iss_municipios`) ou informado pelo escritório. FIXO cobra
 * por profissional habilitado (sócios e advogados não sócios); PERCENTUAL, sobre o preço.
 */
export interface IssMunicipio {
  origem: "PARAMETRO" | "INFORMADO";
  codigoIbge: string | null;
  nome: string;
  modalidade: "FIXO" | "PERCENTUAL";
  /** FIXO por UFM: valor da UFM em reais ("6.0411") e quantidade por mês. */
  ufmReais?: string | null;
  ufmPorMes?: number | null;
  /** FIXO direto: valor anual por profissional, em centavos (no lugar da UFM). */
  valorAnualProfissionalCentavos?: number | null;
  /** PERCENTUAL: alíquota sobre o preço. */
  aliquota?: TaxaEntrada | null;
  /** Simples acima do sublimite: alíquota do ISS fora do DAS. */
  aliquotaSimplesForaDas?: TaxaEntrada | null;
  valeDe: string;
  valeAte: string | null;
  fonte: FonteNorma;
  situacao: SituacaoParametro;
}

export interface DespesaReforma {
  /** Categoria do Financeiro ou fornecedor normalizado. */
  descricao: string;
  valorAnualCentavos: number;
  tipo: TipoFornecedor;
  reducao: ReducaoFornecedor;
  /** Fração creditável (0 a 1). */
  creditavel: TaxaEntrada;
  /** Dá crédito de PIS/Cofins não cumulativo na base de 2026 (só o Real usa). */
  pisCofins2026: boolean;
}

/** As cinco condições cumulativas do art. 127, § 1º, II, da LC 214/2025, declaradas pela sócia dona. */
export interface DeclaracaoArt127 {
  condicoes: readonly [boolean, boolean, boolean, boolean, boolean];
  declaradoPor: string | null;
  declaradoEm: string | null;
}

export interface CenarioReforma {
  /** Receita de serviço recebida nos 12 meses, sem juros e multa. */
  receitaServicoCentavos: number;
  receitaExtraordinariaCentavos: number;
  /** Juros e multa recebidos: fora do RBT12 e da presunção de 32%; dentro do IBS/CBS e, inteiros, do IRPJ/CSLL. */
  jurosMultaCentavos: number;
  /** Nulo = ausente (diferente de zero): usa a receita do ano. */
  rbt12: { valorCentavos: number; origem: "FINANCEIRO" | "INFORMADO" } | null;
  socios: number;
  advogadosNaoSocios: number;
  empregados: number;
  folhaMensalCentavos: number;
  proLaboreMensalCentavos: number;
  /** Fração da receita de clientes que aproveitam o crédito (0 a 1). */
  parcelaPj: TaxaEntrada;
  despesas: readonly DespesaReforma[];
  iss: readonly IssMunicipio[];
  art127: DeclaracaoArt127 | null;
  /** Acréscimo de presunção acima do limite (LC 224/2025, alterada pela LC 239/2026). Ligado por padrão. */
  acrescimoPresuncao?: boolean;
  regimeAtual: RegimeReforma;
  /** Escolhas do Simples já feitas, por ano (ex.: { 2027: { s1: "UNIFICADO" } }). */
  simplesSemestres?: Readonly<Record<number, { s1?: EscolhaSimples; s2?: EscolhaSimples }>>;
}

/** Parâmetro citado numa linha da memória: chave, valor, vigência e fonte. */
export interface ParametroCitado {
  chave: string;
  valor: string;
  valeDe: string;
  valeAte: string | null;
  fonte: FonteNorma;
  situacao: SituacaoParametro;
}

export interface LinhaMemoria {
  secao: string;
  rotulo: string;
  formula: string;
  valores: string[];
  /** Dinheiro (centavos) ou taxa (texto decimal com 8 casas). */
  resultado: { tipo: "DINHEIRO"; valor: Dinheiro } | { tipo: "TAXA"; valor: string } | { tipo: "TEXTO"; valor: string };
  periodo: string | null;
  parametros: ParametroCitado[];
}

export interface TributoReforma {
  chave: string;
  rotulo: string;
  valor: Dinheiro;
}

export interface ResultadoRegime {
  /** UNIFICADO, HIBRIDO, PRESUMIDO, REAL ou SIMPLES_<s1>_<s2> nas opções por semestre. */
  id: string;
  regime: RegimeReforma;
  rotulo: string;
  semestres: { s1: EscolhaSimples; s2: EscolhaSimples } | null;
  elegivel: boolean;
  motivo: string | null;
  receita: Dinheiro;
  bases: Record<string, Dinheiro>;
  debitos: Record<string, Dinheiro>;
  creditos: Record<string, Dinheiro>;
  tributos: TributoReforma[];
  totalTributos: Dinheiro;
  /** Crédito de IBS/CBS maior que o débito no ano: fica como saldo, fora dos tributos. */
  saldoCredor: Dinheiro;
  despesas: Dinheiro;
  resultado: Dinheiro;
  /** Frações com 8 casas ("0.16912500"); nulas com receita zero. */
  carga: string | null;
  margem: string | null;
  /** Crédito que o cliente PJ aproveita a cada R$ 100 pagos (centavos, meio para cima); nulo sem IBS/CBS no ano ou com receita zero. */
  creditoPj100: Dinheiro | null;
  /** Crédito gerado aos clientes PJ no ano (crédito gerado × parcela PJ). */
  creditoClientesPj: Dinheiro;
  tributos2026: Dinheiro;
  variacao2026: Dinheiro;
  memoria: LinhaMemoria[];
}

export interface ResultadoAnoReforma {
  ano: number;
  versaoMotor: string;
  versaoParametros: string;
  aliquotas: { cbs: string | null; ibs: string | null; combinada: string | null; issMantido: string; variaNoAno: boolean };
  reducao127: { aplicada: boolean; declaradoPor: string | null; declaradoEm: string | null };
  regimes: ResultadoRegime[];
  /** Id do regime elegível de maior resultado. */
  melhor: string | null;
  semClassificacao: {
    valor: Dinheiro;
    fracao: string | null;
    emissaoTravada: boolean;
    /** Quanto o resultado melhoraria se o sem classificação fosse todo regular (só quando há valor). */
    efeitoMaximo: Record<string, Dinheiro>;
  };
  rbt12: { valor: Dinheiro; origem: "FINANCEIRO" | "INFORMADO" | "RECEITA_DO_ANO" };
  premissas: string[];
  avisos: string[];
  memoriaComum: LinhaMemoria[];
}

export class ErroReforma extends Error {
  readonly codigo: string;
  readonly detalhes: Record<string, unknown> | undefined;
  constructor(codigo: string, mensagem: string, detalhes?: Record<string, unknown>) {
    super(mensagem);
    this.name = "ErroReforma";
    this.codigo = codigo;
    this.detalhes = detalhes;
  }
}

type TipoChave = "TAXA" | "CENTAVOS";
const t = (rotulo: string) => ({ tipo: "TAXA" as TipoChave, rotulo });
const c = (rotulo: string) => ({ tipo: "CENTAVOS" as TipoChave, rotulo });

function faixasAnexo4(): Record<string, { tipo: TipoChave; rotulo: string }> {
  const r: Record<string, { tipo: TipoChave; rotulo: string }> = {};
  for (let f = 1; f <= FAIXAS_ANEXO_IV; f++) {
    r[`simples_a4_f${f}_limite`] = c(`Anexo IV, faixa ${f}: receita até`);
    r[`simples_a4_f${f}_nominal`] = t(`Anexo IV, faixa ${f}: alíquota nominal`);
    r[`simples_a4_f${f}_deduzir`] = c(`Anexo IV, faixa ${f}: valor a deduzir`);
    for (const tr of TRIBUTOS_PARTILHA) r[`simples_a4_f${f}_${tr}`] = t(`Anexo IV, faixa ${f}: partilha ${tr.toUpperCase()}`);
  }
  return r;
}

export const FAIXAS_ANEXO_IV = 6;
export const TRIBUTOS_PARTILHA = ["irpj", "csll", "cofins", "pis", "iss"] as const;

/**
 * As chaves que o motor lê. A migration de carga (F3.207) usa os mesmos nomes; chave
 * desconhecida é recusada, para um erro de digitação não virar alíquota zero.
 */
export const CHAVES_REFORMA: Record<string, { tipo: TipoChave; rotulo: string }> = {
  cbs: t("CBS do ano"),
  ibs: t("IBS do ano"),
  ibscbs_referencia_plena: t("IBS + CBS de referência depois da transição"),
  reducao_127_fator: t("Fator da redução do art. 127 da LC 214/2025"),
  iss_mantido: t("Parte do ISS mantida na transição"),
  fornecedor_simples_credito: t("Crédito do fornecedor do Simples, na alíquota plena"),
  simples_sublimite: c("Sublimite do Simples"),
  simples_teto: c("Teto do Simples"),
  simples_iss_teto_efetivo: t("ISS efetivo máximo no DAS"),
  ...faixasAnexo4(),
  cpp: t("CPP (contribuição patronal)"),
  rat: t("RAT"),
  patronal_folha: t("Contribuição patronal sobre a folha, no regime regular"),
  fgts: t("FGTS"),
  presuncao_servicos: t("Presunção do lucro de serviços"),
  presuncao_acrescimo_irpj: t("Acréscimo da presunção, IRPJ"),
  presuncao_acrescimo_csll: t("Acréscimo da presunção, CSLL"),
  presuncao_acrescimo_limite: c("Receita a partir da qual vale o acréscimo"),
  irpj: t("IRPJ"),
  irpj_adicional: t("Adicional do IRPJ"),
  irpj_adicional_limite: c("Limite anual do adicional do IRPJ"),
  csll: t("CSLL"),
  pis_cofins_cumulativo: t("PIS/Cofins cumulativo"),
  pis_cofins_nao_cumulativo: t("PIS/Cofins não cumulativo"),
};
