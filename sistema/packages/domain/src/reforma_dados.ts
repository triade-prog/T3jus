// Calculadora da Reforma Tributária, os dados no servidor (F3.208; FI-26). O banco (1222 e 1223)
// devolve os números do Financeiro, o que o escritório informou, a classificação, os parâmetros em
// vigor e o ISS do município (`LeituraReforma`); aqui a leitura vira a entrada do motor
// (`montarEntradaReforma`) e `calcularReforma` devolve a série de 2026 a 2033 com a memória. A
// api-portal chama as duas; o cálculo não grava nada. Plano: PLANO.md, seções 2 e 4.

import { z } from "zod";
import type { PessoaRef } from "./clientes.ts";
import { ErroDominio } from "./erros.ts";
import { calcularSerie } from "./reforma.ts";
import {
  ErroReforma, REDUCOES_FORNECEDOR, VERSAO_MOTOR_REFORMA, type CenarioReforma, type DespesaReforma, type EscolhaSimples, type IssMunicipio, type ParametroReforma,
  type ParametrosReforma, type ReducaoFornecedor, type RegimeReforma, type ResultadoAnoReforma, type TipoFornecedor,
} from "./reforma_tipos.ts";

export const CATEGORIAS_REFORMA = ["ALUGUEL", "FORNECEDORES", "TAXAS", "OUTRAS"] as const;
export type CategoriaReforma = (typeof CATEGORIAS_REFORMA)[number];

/** Os números sugeridos que a sócia confere na tela ("Confirmado"). */
export const CONFIRMACOES_REFORMA = ["RECEITA", "RBT12", "DESPESAS", "FOLHA", "PRO_LABORE", "PESSOAS", "PARCELA_PJ"] as const;
export type ConfirmacaoReforma = (typeof CONFIRMACOES_REFORMA)[number];

export interface ClassificacaoPadrao {
  tipo: TipoFornecedor;
  reducao: ReducaoFornecedor;
  creditavel: string;
  pisCofins2026: boolean;
  /** O que a tela e a memória dizem sobre o padrão. */
  nota: string | null;
}

/**
 * O padrão de cada categoria do A pagar (plano, 2.2): o escritório só ajusta. Taxas bancárias têm
 * regime próprio de crédito (serviço financeiro), que a v1 não calcula: ficam sem crédito.
 */
export const CLASSIFICACAO_PADRAO: Record<CategoriaReforma, ClassificacaoPadrao> = {
  ALUGUEL: { tipo: "REGULAR", reducao: 70, creditavel: "1", pisCofins2026: true, nota: null },
  FORNECEDORES: { tipo: "REGULAR", reducao: 0, creditavel: "1", pisCofins2026: true, nota: null },
  TAXAS: { tipo: "NAO_CONTRIBUINTE", reducao: 0, creditavel: "0", pisCofins2026: false, nota: "Tarifas de banco: regime próprio de crédito, fora desta versão" },
  OUTRAS: { tipo: "REGULAR", reducao: 0, creditavel: "1", pisCofins2026: true, nota: null },
};

// ---------------------------------------------------------------------------------------
// O que o banco devolve (portal_reforma, 1223).

export interface FornecedorReforma {
  chave: string;
  nome: string | null;
  valor: number;
}

export interface DespesaCategoriaReforma {
  categoria: CategoriaReforma;
  valor: number;
  contas: number;
  fornecedores: FornecedorReforma[];
  semFornecedor: number;
}

export interface MunicipioReforma {
  codigoIbge: string;
  uf: string;
  nome: string;
  temIss: boolean;
}

export interface FinanceiroReforma {
  periodo: { de: string; ate: string };
  receitaServico: number;
  multaJuros: number;
  mesesComDado: number;
  meses: { mes: string; receita: number; multaJuros: number }[];
  receitaPj: number;
  /** Fração com 8 casas; nula sem receita. */
  parcelaPj: string | null;
  despesas: DespesaCategoriaReforma[];
  folhaAnual: number;
  folhaMensal: number;
  proLaboreAnual: number;
  proLaboreMensal: number;
  pessoas: { socios: number; advogadosNaoSocios: number; empregados: number };
  municipioSugerido: MunicipioReforma | null;
}

export interface IssInformado {
  modalidade: "FIXO" | "PERCENTUAL";
  /** FIXO: valor anual por profissional, em centavos. */
  anualProfissional: number | null;
  /** PERCENTUAL: alíquota com 8 casas. */
  aliquota: string | null;
}

/** O que o escritório informou (reforma_cenarios). Nulo = usa a sugestão. Sem distribuição de lucros (DC21). */
export interface CenarioInformado {
  versao: number;
  regimeAtual: RegimeReforma | null;
  simples2027S1: EscolhaSimples | null;
  municipioIbge: string | null;
  iss: IssInformado | null;
  socios: number | null;
  advogadosNaoSocios: number | null;
  empregados: number | null;
  folhaMensal: number | null;
  proLaboreMensal: number | null;
  parcelaPj: string | null;
  rbt12: number | null;
  receitaExtraordinaria: number;
  acrescimoPresuncao: boolean;
  confirmados: ConfirmacaoReforma[];
  art127: { condicoes: [boolean, boolean, boolean, boolean, boolean]; declaradoPor: PessoaRef | null; declaradoEm: string | null };
  aviso: { aceitoPor: PessoaRef | null; aceitoEm: string } | null;
  atualizadoPor: PessoaRef | null;
  atualizadoEm: string;
}

export interface ClassificacaoReforma {
  nivel: "CATEGORIA" | "FORNECEDOR";
  chave: string;
  tipo: TipoFornecedor;
  reducao: ReducaoFornecedor;
  creditavel: string;
  pisCofins2026: boolean;
  versao: number;
}

export interface LeituraReforma {
  hoje: string;
  financeiro: FinanceiroReforma;
  cenario: CenarioInformado | null;
  classificacoes: ClassificacaoReforma[];
  municipio: MunicipioReforma | null;
  parametros: (ParametrosReforma & { publicadaEm: string }) | null;
  iss: IssMunicipio[];
}

// ---------------------------------------------------------------------------------------
// A entrada do motor.

export type PendenciaReforma = "REGIME" | "ISS" | "RBT12" | "PARAMETROS";
export type OrigemNumero = "FINANCEIRO" | "INFORMADO";

export interface EntradaMontada {
  entrada: CenarioReforma | null;
  origens: {
    rbt12: OrigemNumero | null;
    pessoas: OrigemNumero;
    folha: OrigemNumero;
    proLabore: OrigemNumero;
    parcelaPj: OrigemNumero;
    iss: "PARAMETRO" | "INFORMADO" | null;
  };
  /** Sem estes dados o motor não roda; a tela pede cada um. */
  pendencias: PendenciaReforma[];
  /** Os números sugeridos que a sócia ainda não conferiu ("falta 1"). */
  faltaConfirmar: ConfirmacaoReforma[];
}

const informado = (v: unknown): OrigemNumero => (v === null || v === undefined ? "FINANCEIRO" : "INFORMADO");

/** As despesas da janela como o motor recebe: o fornecedor detalhado sai da categoria dele. */
export function despesasReforma(fin: FinanceiroReforma, classificacoes: readonly ClassificacaoReforma[]): DespesaReforma[] {
  const por = (nivel: ClassificacaoReforma["nivel"], chave: string) => classificacoes.find((c) => c.nivel === nivel && c.chave === chave);
  const linhas: DespesaReforma[] = [];
  for (const d of fin.despesas) {
    let resto = d.valor;
    for (const f of d.fornecedores) {
      const c = por("FORNECEDOR", f.chave);
      if (!c) continue;
      resto -= f.valor;
      if (f.valor > 0) {
        linhas.push({ descricao: f.nome ?? f.chave, valorAnualCentavos: f.valor, tipo: c.tipo, reducao: c.reducao, creditavel: c.creditavel, pisCofins2026: c.pisCofins2026 });
      }
    }
    const c = por("CATEGORIA", d.categoria) ?? CLASSIFICACAO_PADRAO[d.categoria];
    if (resto > 0) {
      linhas.push({ descricao: ROTULO_CATEGORIA_REFORMA[d.categoria], valorAnualCentavos: resto, tipo: c.tipo, reducao: c.reducao, creditavel: c.creditavel, pisCofins2026: c.pisCofins2026 });
    }
  }
  return linhas;
}

export const ROTULO_CATEGORIA_REFORMA: Record<CategoriaReforma, string> = {
  ALUGUEL: "Aluguel",
  FORNECEDORES: "Fornecedores",
  TAXAS: "Taxas",
  OUTRAS: "Outras",
};

/** O ISS: o do município (parâmetro) ou, sem ele, o que o escritório informou. */
function issReforma(l: LeituraReforma): { iss: IssMunicipio[]; origem: "PARAMETRO" | "INFORMADO" | null } {
  if (l.iss.length > 0) return { iss: l.iss, origem: "PARAMETRO" };
  const i = l.cenario?.iss;
  if (!i) return { iss: [], origem: null };
  return {
    origem: "INFORMADO",
    iss: [{
      origem: "INFORMADO",
      codigoIbge: l.municipio?.codigoIbge ?? null,
      nome: l.municipio?.nome ?? "Município informado pelo escritório",
      modalidade: i.modalidade,
      valorAnualProfissionalCentavos: i.modalidade === "FIXO" ? i.anualProfissional : null,
      aliquota: i.modalidade === "PERCENTUAL" ? i.aliquota : null,
      valeDe: `${ANO_ISS_INFORMADO}-01-01`,
      valeAte: null,
      fonte: { norma: "Informado pelo escritório", artigo: null, link: null },
      situacao: "PREMISSA",
    }],
  };
}

/** O ISS informado vale para toda a série (2026 em diante). */
const ANO_ISS_INFORMADO = 2026;

export function montarEntradaReforma(l: LeituraReforma): EntradaMontada {
  const fin = l.financeiro;
  const cen = l.cenario;
  const pendencias: PendenciaReforma[] = [];
  if (!cen?.regimeAtual) pendencias.push("REGIME");
  const iss = issReforma(l);
  if (iss.origem === null) pendencias.push("ISS");
  let rbt12: CenarioReforma["rbt12"] = null;
  if (cen?.rbt12 !== null && cen?.rbt12 !== undefined) rbt12 = { valorCentavos: cen.rbt12, origem: "INFORMADO" };
  else if (fin.mesesComDado >= 12) rbt12 = { valorCentavos: fin.receitaServico, origem: "FINANCEIRO" };
  else pendencias.push("RBT12");
  if (!l.parametros) pendencias.push("PARAMETROS");

  const confirmados = new Set(cen?.confirmados ?? []);
  const origens: EntradaMontada["origens"] = {
    rbt12: rbt12?.origem ?? null,
    pessoas: cen && (cen.socios !== null || cen.advogadosNaoSocios !== null || cen.empregados !== null) ? "INFORMADO" : "FINANCEIRO",
    folha: informado(cen?.folhaMensal),
    proLabore: informado(cen?.proLaboreMensal),
    parcelaPj: informado(cen?.parcelaPj),
    iss: iss.origem,
  };
  const faltaConfirmar = CONFIRMACOES_REFORMA.filter((c) => !confirmados.has(c));

  if (pendencias.length > 0) return { entrada: null, origens, pendencias, faltaConfirmar };

  const entrada: CenarioReforma = {
    receitaServicoCentavos: fin.receitaServico,
    receitaExtraordinariaCentavos: cen?.receitaExtraordinaria ?? 0,
    jurosMultaCentavos: fin.multaJuros,
    rbt12,
    socios: cen?.socios ?? fin.pessoas.socios,
    advogadosNaoSocios: cen?.advogadosNaoSocios ?? fin.pessoas.advogadosNaoSocios,
    empregados: cen?.empregados ?? fin.pessoas.empregados,
    folhaMensalCentavos: cen?.folhaMensal ?? fin.folhaMensal,
    proLaboreMensalCentavos: cen?.proLaboreMensal ?? fin.proLaboreMensal,
    parcelaPj: cen?.parcelaPj ?? fin.parcelaPj ?? "0",
    despesas: despesasReforma(fin, l.classificacoes),
    iss: iss.iss,
    art127: cen ? { condicoes: cen.art127.condicoes, declaradoPor: cen.art127.declaradoPor?.nome ?? null, declaradoEm: cen.art127.declaradoEm } : null,
    acrescimoPresuncao: cen?.acrescimoPresuncao ?? true,
    regimeAtual: cen!.regimeAtual!,
    ...(cen?.simples2027S1 ? { simplesSemestres: { 2027: { s1: cen.simples2027S1 } } } : {}),
  };
  return { entrada, origens, pendencias, faltaConfirmar };
}

// ---------------------------------------------------------------------------------------
// O que a api-portal devolve em GET /v1/escritorio/financeiro/reforma.

export interface CalculoReforma extends Omit<LeituraReforma, "parametros"> {
  /** A versão dos parâmetros em vigor (os itens vão citados na memória de cada linha). */
  parametros: { versaoId: string; publicadaEm: string } | null;
  padroes: typeof CLASSIFICACAO_PADRAO;
  origens: EntradaMontada["origens"];
  pendencias: PendenciaReforma[];
  faltaConfirmar: ConfirmacaoReforma[];
  /** A série de 2026 a 2033; nula com pendência ou erro. */
  resultado: ResultadoAnoReforma[] | null;
  erro: { codigo: string; mensagem: string; detalhes: Record<string, unknown> | null } | null;
}

/** Monta a entrada e roda o motor. O erro do motor (parâmetro faltando, ISS sem valor) volta como dado, para a tela explicar. */
export function calcularReforma(l: LeituraReforma): CalculoReforma {
  const m = montarEntradaReforma(l);
  let resultado: ResultadoAnoReforma[] | null = null;
  let erro: CalculoReforma["erro"] = null;
  if (m.entrada && l.parametros) {
    try {
      resultado = calcularSerie(m.entrada, { versaoId: l.parametros.versaoId, itens: l.parametros.itens });
    } catch (e) {
      if (!(e instanceof ErroReforma)) throw e;
      erro = { codigo: e.codigo, mensagem: e.message, detalhes: e.detalhes ?? null };
    }
  }
  return {
    hoje: l.hoje,
    financeiro: l.financeiro,
    cenario: l.cenario,
    classificacoes: l.classificacoes,
    municipio: l.municipio,
    iss: l.iss,
    parametros: l.parametros ? { versaoId: l.parametros.versaoId, publicadaEm: l.parametros.publicadaEm } : null,
    padroes: CLASSIFICACAO_PADRAO,
    origens: m.origens,
    pendencias: m.pendencias,
    faltaConfirmar: m.faltaConfirmar,
    resultado,
    erro,
  };
}

// ---------------------------------------------------------------------------------------
// Os corpos das rotas. O banco confere de novo (e devolve os campos juntos).

const centavos = (max: number) => z.number().int().min(0).max(max);
const fracao = z.string().regex(/^[0-9](\.[0-9]{1,8})?$/).refine((v) => Number(v) <= 1);

export const salvarCenarioReformaSchema = z.object({
  versao: z.number().int().min(0),
  regimeAtual: z.enum(["SIMPLES_UNIFICADO", "SIMPLES_HIBRIDO", "PRESUMIDO", "REAL"]).nullable().optional(),
  simples2027S1: z.enum(["UNIFICADO", "HIBRIDO"]).nullable().optional(),
  municipioIbge: z.string().regex(/^[0-9]{7}$/).nullable().optional(),
  iss: z.object({
    modalidade: z.enum(["FIXO", "PERCENTUAL"]),
    anualProfissional: z.number().int().min(1).max(100000000).nullable().optional(),
    aliquota: fracao.nullable().optional(),
  }).nullable().optional(),
  socios: z.number().int().min(0).max(999).nullable().optional(),
  advogadosNaoSocios: z.number().int().min(0).max(999).nullable().optional(),
  empregados: z.number().int().min(0).max(9999).nullable().optional(),
  folhaMensal: centavos(10000000000).nullable().optional(),
  proLaboreMensal: centavos(10000000000).nullable().optional(),
  parcelaPj: fracao.nullable().optional(),
  rbt12: centavos(100000000000).nullable().optional(),
  receitaExtraordinaria: centavos(100000000000).nullable().optional(),
  acrescimoPresuncao: z.boolean().nullable().optional(),
  confirmados: z.array(z.enum(CONFIRMACOES_REFORMA)).max(CONFIRMACOES_REFORMA.length * 2).nullable().optional(),
  art127: z.tuple([z.boolean(), z.boolean(), z.boolean(), z.boolean(), z.boolean()]).nullable().optional(),
});
export type SalvarCenarioReforma = z.infer<typeof salvarCenarioReformaSchema>;

const reducaoSchema = z.number().int().refine((v): v is ReducaoFornecedor => (REDUCOES_FORNECEDOR as readonly number[]).includes(v));

export const classificacaoReformaSchema = z.object({
  nivel: z.enum(["CATEGORIA", "FORNECEDOR"]),
  chave: z.string().min(1).max(120),
  tipo: z.enum(["REGULAR", "SIMPLES", "NAO_CONTRIBUINTE", "SEM_CLASSIFICACAO"]),
  reducao: reducaoSchema,
  creditavel: fracao,
  pisCofins2026: z.boolean(),
  versao: z.number().int().min(0),
});

export const removerClassificacaoReformaSchema = z.object({
  nivel: z.enum(["CATEGORIA", "FORNECEDOR"]),
  chave: z.string().min(1).max(120),
  versao: z.number().int().min(1),
});

export interface SituacaoReforma {
  ligada: boolean;
  podeVer: boolean;
}

// ---------------------------------------------------------------------------------------
// O relatório emitido (F3.210; migration 1224). A api-portal lê portal_reforma, roda o motor aqui
// e manda ao banco o retrato e o resultado; o banco confere a versão dos parâmetros, a versão do
// cenário e a trava dos 5% de novo, e grava. Reabrir lê o retrato guardado: não recalcula.

/** O retrato das entradas que o motor usou, guardado com a emissão. */
export interface RetratoReforma {
  hoje: string;
  financeiro: FinanceiroReforma;
  cenario: CenarioInformado;
  classificacoes: ClassificacaoReforma[];
  municipio: MunicipioReforma | null;
  iss: IssMunicipio[];
  origens: EntradaMontada["origens"];
  /** A entrada do motor, como ele recebeu. */
  entrada: CenarioReforma;
}

/** O corpo de portal_reforma_emitir. */
export interface CorpoEmissaoReforma {
  versaoCenario: number;
  versaoParametros: number;
  versaoMotor: string;
  entradas: RetratoReforma;
  resultado: ResultadoAnoReforma[];
}

/** Por que não dá para emitir agora (a tela explica cada um). */
export type MotivoSemEmissao = "PENDENCIAS" | "ERRO_NO_CALCULO" | "SEM_CLASSIFICACAO";

/**
 * Monta o corpo da emissão a partir da leitura do banco, rodando o motor aqui (nunca com o
 * resultado vindo do navegador). Sem cálculo, com erro do motor ou acima de 5% sem classificação,
 * recusa com VALIDATION_ERROR e o motivo.
 */
export function montarEmissaoReforma(l: LeituraReforma): CorpoEmissaoReforma {
  const m = montarEntradaReforma(l);
  const calculo = calcularReforma(l);
  if (!m.entrada || !l.parametros || !l.cenario || m.pendencias.length > 0) {
    throw new ErroDominio("VALIDATION_ERROR", { motivo: "PENDENCIAS" satisfies MotivoSemEmissao, pendencias: m.pendencias });
  }
  if (!calculo.resultado) throw new ErroDominio("VALIDATION_ERROR", { motivo: "ERRO_NO_CALCULO" satisfies MotivoSemEmissao });
  if (calculo.resultado.some((a) => a.semClassificacao.emissaoTravada)) {
    throw new ErroDominio("VALIDATION_ERROR", { motivo: "SEM_CLASSIFICACAO" satisfies MotivoSemEmissao });
  }
  const versao = Number(l.parametros.versaoId);
  if (!Number.isInteger(versao) || versao < 1) throw new ErroDominio("VALIDATION_ERROR", { motivo: "ERRO_NO_CALCULO" satisfies MotivoSemEmissao });
  return {
    versaoCenario: l.cenario.versao,
    versaoParametros: versao,
    versaoMotor: VERSAO_MOTOR_REFORMA,
    entradas: {
      hoje: l.hoje, financeiro: l.financeiro, cenario: l.cenario, classificacoes: l.classificacoes, municipio: l.municipio, iss: l.iss,
      origens: m.origens, entrada: m.entrada,
    },
    resultado: calculo.resultado,
  };
}

/** Uma emissão na lista (portal_reforma_emissoes). */
export interface EmissaoReformaResumo {
  id: string;
  numero: number;
  emitidoEm: string;
  emitidoPor: PessoaRef | null;
  versaoParametros: { numero: number; publicadaEm: string };
  versaoMotor: string;
  regimeAtual: RegimeReforma | null;
  melhor2027: { id: string; rotulo: string | null } | null;
}

export interface EmissoesReforma {
  /** A versão dos parâmetros em vigor; nula sem parâmetros publicados. */
  versaoAtual: { numero: number; publicadaEm: string } | null;
  emissoes: EmissaoReformaResumo[];
}

/** Uma emissão para reabrir (portal_reforma_emissao): o retrato e o resultado guardados. */
export interface EmissaoReforma extends EmissaoReformaResumo {
  escritorio: { nome: string; razaoSocial: string | null; cnpj: string | null };
  entradas: RetratoReforma;
  art127: { condicoes: [boolean, boolean, boolean, boolean, boolean]; declaradoPor: PessoaRef | null; declaradoEm: string | null };
  despesasTotal: number;
  semClassificacao: number;
  parametros: { versaoId: string; publicadaEm: string; itens: ParametroReforma[] } | null;
  resultado: ResultadoAnoReforma[];
}

/** Há versão de parâmetros mais nova que a da última emissão (a tela avisa). */
export function parametrosMaisNovos(e: EmissoesReforma): { ultima: EmissaoReformaResumo; atual: { numero: number; publicadaEm: string } } | null {
  const ultima = e.emissoes[0];
  if (!ultima || !e.versaoAtual || e.versaoAtual.numero <= ultima.versaoParametros.numero) return null;
  return { ultima, atual: e.versaoAtual };
}
