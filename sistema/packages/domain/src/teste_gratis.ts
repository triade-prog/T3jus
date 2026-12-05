// Teste grátis de 7 dias (CO-09, DC12). As regras estão no banco (1160, 1161 e 1162); aqui ficam
// os nomes que as telas mostram, os esquemas do que as telas enviam e os filtros da carteira do
// Console. Desenho aprovado em docs/design/aprovadas/teste-gratis (Carol, 27/11/2026, D42). Os
// esquemas só conferem o formato: as datas, os motivos e os campos são conferidos no banco, que
// devolve os campos juntos.

import { z } from "zod";

/** A situação, como o banco calcula (teste_situacao); no Portal, o repetido é AGUARDANDO_LIBERACAO. */
export const SITUACOES_TESTE = {
  PREVISTO: "Teste previsto",
  EM_TESTE: "Em teste",
  ACABOU: "Teste acabou",
  ASSINADO: "Assinado",
  DISPENSADO: "Teste dispensado",
  REPETIDO: "Teste repetido",
  SEM_TESTE: "Sem teste grátis",
  AGUARDANDO_LIBERACAO: "Liberando o acesso",
} as const;
export type SituacaoTeste = keyof typeof SITUACOES_TESTE;

/** "Como o escritório confirmou", a lista fixa do desenho (decisão 6). */
export const COMO_CONFIRMOU = {
  PORTAL: "Pediu no Portal (Quero assinar)",
  EMAIL: "Por e-mail",
  WHATSAPP: "Por WhatsApp",
  REUNIAO_OU_LIGACAO: "Em reunião ou ligação",
  OUTRO: "Outro",
} as const;
export type ComoConfirmou = keyof typeof COMO_CONFIRMOU;

/** Os filtros da carteira, ao lado de "Fatura em atraso" (desenho, decisão 5). */
export const FILTROS_TESTE = { EM_TESTE: "Em teste", ACABOU: "Teste acabou", QUER_ASSINAR: "Quer assinar" } as const;
export type FiltroTeste = keyof typeof FILTROS_TESTE;
export const filtroTesteSchema = z.enum(["EM_TESTE", "ACABOU", "QUER_ASSINAR"]);

/** O teste de um escritório na carteira, como `console_carteira_teste` devolve. */
export interface TesteCarteira {
  situacao: SituacaoTeste;
  inicio: string | null;
  fim: string | null;
  totalDias: number | null;
  diaAtual: number | null;
  prorrogado: boolean | null;
  soConsultaDesde: string | null;
  querAssinarEm: string | null;
}

/** Pediu "Quero assinar" e ainda não foi confirmado (no teste ou depois do fim). */
export function querAssinar(t: TesteCarteira | null): boolean {
  return !!t && t.querAssinarEm !== null && (t.situacao === "EM_TESTE" || t.situacao === "ACABOU");
}

/** Se o teste entra no filtro. "Em teste" inclui os prorrogados e não inclui os já assinados. */
export function noFiltroTeste(t: TesteCarteira | null, f: FiltroTeste): boolean {
  if (!t) return false;
  if (f === "QUER_ASSINAR") return querAssinar(t);
  return t.situacao === f;
}

/** Filtra e ordena: Em teste e Teste acabou pelo fim mais próximo; Quer assinar pelo pedido mais antigo. */
export function filtrarPorTeste<T extends { teste: TesteCarteira | null }>(lista: T[], f: FiltroTeste): T[] {
  const chave = (x: T) => (f === "QUER_ASSINAR" ? x.teste?.querAssinarEm : x.teste?.fim) ?? "";
  return lista.filter((x) => noFiltroTeste(x.teste, f)).sort((a, b) => (chave(a) < chave(b) ? -1 : chave(a) > chave(b) ? 1 : 0));
}

/** Quantos escritórios em cada filtro (o número no botão do filtro). */
export function contarFiltrosTeste(lista: { teste: TesteCarteira | null }[]): Record<FiltroTeste, number> {
  const r: Record<FiltroTeste, number> = { EM_TESTE: 0, ACABOU: 0, QUER_ASSINAR: 0 };
  for (const x of lista) for (const f of Object.keys(r) as FiltroTeste[]) if (noFiltroTeste(x.teste, f)) r[f]++;
  return r;
}

const versao = z.number().int().min(1);
const motivo = z.string().max(300);
const dataIso = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** POST /v1/clientes/:id/teste/prorrogar: a data do novo último dia (desenho, decisão 4). */
export const prorrogarTesteSchema = z.object({ versao, fim: dataIso, motivo });
/** POST /v1/clientes/:id/teste/liberar e /teste/dispensar. */
export const motivoTesteSchema = z.object({ versao, motivo });
/** POST /v1/clientes/:id/assinatura/confirmar: `versao` é a da assinatura. O banco confere "como" e o detalhe. */
export const confirmarAssinaturaSchema = z.object({ versao, como: z.string().max(30), detalhe: z.string().max(2000) });
/**
 * POST /v1/escritorio/assinatura/quero-assinar: o recado é opcional (o banco confere o tamanho); as
 * versões dos Termos e da Política que a janela mostrou são obrigatórias desde o primeiro dia (F2.29,
 * SC-04). A frase não vem do navegador: o servidor manda FRASE_ACEITE_ASSINATURA.
 */
export const queroAssinarSchema = z.object({
  recado: z.string().max(2000).nullable().optional(),
  versaoTermos: z.number().int().min(1).max(999),
  versaoPrivacidade: z.number().int().min(1).max(999),
});

export type ProrrogarTesteEntrada = z.infer<typeof prorrogarTesteSchema>;
export type ConfirmarAssinaturaEntrada = z.infer<typeof confirmarAssinaturaSchema>;

// ------------------------------------------------------------------ Avisos (F1.34, migration 1163)

/** Os quatro passos à sócia dona, por e-mail e no sino do Portal (dia 1, dia 5, dia 7 e dia 8). */
export type PassoAvisoTeste = "TESTE_COMECOU" | "TESTE_ACABANDO" | "TESTE_ULTIMO_DIA" | "TESTE_ACABOU";
/** Os avisos do teste no sino do Console. */
export type AvisoTesteConsole = "TESTE_COMECOU" | "TESTE_ACABANDO" | "TESTE_ACABOU" | "TESTE_QUER_ASSINAR" | "TESTE_REPETIDO";

/** Situações em que o escritório encerrado é teste grátis não assinado, com a guarda curta (F1.57,
 *  1213): o teste previsto, em andamento, repetido ou acabado, sempre sem a assinatura confirmada.
 *  Dispensado, assinado, sem teste ou sem linha têm a guarda de 5 anos. O servidor decide; a tela
 *  só mostra. */
export const SITUACOES_TESTE_NAO_ASSINADO = ["PREVISTO", "EM_TESTE", "REPETIDO", "ACABOU"] as const;
export function encerraComoTesteNaoAssinado(situacao: string | null | undefined): boolean {
  return (SITUACOES_TESTE_NAO_ASSINADO as readonly string[]).includes(situacao ?? "");
}

/** Dias depois do último dia do teste para a Administração encerrar o teste não assinado (Termos v2,
 *  5.4; F2.23). O prazo só aparece na tela: a guarda curta vale mesmo se o encerramento atrasar (1213). */
export const PRAZO_ENCERRAR_TESTE_DIAS = 30;

/** O prazo dos Termos para encerrar o teste que acabou sem assinatura e quantos dias ele já passou
 *  (0 no prazo). `fim` é o último dia do teste e `hoje` é a data de Brasília, as duas "aaaa-mm-dd". */
export function prazoEncerrarTeste(fim: string, hoje: string): { prazo: string; vencido: boolean; diasVencido: number } {
  const [a, m, d] = fim.slice(0, 10).split("-").map(Number);
  const prazo = new Date(Date.UTC(a!, m! - 1, d! + PRAZO_ENCERRAR_TESTE_DIAS)).toISOString().slice(0, 10);
  const [ha, hm, hd] = hoje.slice(0, 10).split("-").map(Number);
  const dias = Math.round((Date.UTC(ha!, hm! - 1, hd!) - Date.parse(`${prazo}T00:00:00Z`)) / 86_400_000);
  return { prazo, vencido: dias > 0, diasVencido: Math.max(dias, 0) };
}

const SEMANA = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"] as const;

/** "03/12" de "2026-12-03". */
export function diaMesTeste(iso: string): string {
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
}

/** "quinta-feira, 03/12" de "2026-12-03" (a data é de Brasília; o dia da semana sai da própria data). */
export function diaComSemana(iso: string): string {
  const [a, m, d] = iso.slice(0, 10).split("-").map(Number);
  return `${SEMANA[new Date(Date.UTC(a!, m! - 1, d!)).getUTCDay()]}, ${diaMesTeste(iso)}`;
}

/** O dia seguinte, em data ISO (o primeiro dia só de consulta). */
export function diaSeguinte(iso: string): string {
  const [a, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(a!, m! - 1, d! + 1)).toISOString().slice(0, 10);
}

// ------------------------------------------------------------------ O quadro do Console (F1.35)

/** O envio de um passo, como `teste_bloco_console` (1163) devolve: a fila de `contrato_avisos`. */
export interface EnvioAvisoTeste {
  situacao: "ENVIADO" | "NA_FILA" | "DESCARTADO";
  /** Quando saiu, foi descartado ou entrou na fila. */
  em: string;
  /** A frase do descarte (`teste_aviso_motivo`), ou o último erro do envio. */
  motivo: string | null;
  fim?: string | null;
}

/** Um dos quatro passos à sócia dona pelas datas de hoje (`avisosPrevistos`). */
export interface AvisoPrevistoTeste {
  tipo: PassoAvisoTeste;
  dia: string;
  /** Com a assinatura confirmada, o do último dia e o do fim não saem. */
  sai: boolean;
  envio: EnvioAvisoTeste | null;
}

/** Tudo o que saiu ou foi descartado, também para os últimos dias de antes da prorrogação. */
export interface AvisoEnviadoTeste {
  tipo: PassoAvisoTeste;
  fim: string;
  situacao: EnvioAvisoTeste["situacao"];
  em: string;
  motivo: string | null;
}

interface QuemQuando {
  em: string;
  porId: string | null;
  por: string | null;
}

/**
 * O bloco do teste na aba Assinatura (GET /v1/clientes/:id/teste e `teste` em /assinatura):
 * `teste_json` interno (1161) com o que a 1162 e a 1163 acrescentam. Nulo sem linha de teste.
 */
export interface TesteConsole {
  situacao: Exclude<SituacaoTeste, "AGUARDANDO_LIBERACAO">;
  primeiroAcessoEm: string | null;
  diaUm: string | null;
  inicio: string | null;
  fim: string | null;
  soConsultaDesde: string | null;
  totalDias: number | null;
  diaAtual: number | null;
  versao: number;
  assinadaEm?: string;
  cobrancaComecaEm?: string;
  repetidoEm: string | null;
  dispensa: (QuemQuando & { motivo: string }) | null;
  liberacao: (QuemQuando & { motivo: string }) | null;
  confirmacao: (QuemQuando & { canal: string; como: ComoConfirmou | null; detalhe: string | null }) | null;
  hoje: string;
  comTeste: boolean;
  cadastradoEm: string;
  faltamDias: number | null;
  diasSoConsulta: number | null;
  fimOriginal: string | null;
  prorrogado: boolean | null;
  seEntrarHojeVaiAte: string | null;
  socioDono: { id: string; nome: string | null } | null;
  primeiroAcesso: QuemQuando | null;
  prorrogacoes: (QuemQuando & { fimAntes: string; fimNovo: string; motivo: string })[];
  testeAnterior: { escritorioId: string; nome: string | null; inicio: string | null; fim: string | null; contratoFimEm: string | null } | null;
  pedido: (QuemQuando & { recado: string | null }) | null;
  assinaturaPreparada: boolean;
  cobranca: {
    comecaEm: string;
    confirmada: boolean;
    primeiraCompetencia: string;
    primeiraEmitidaEm: string;
    primeiroVencimento: string | null;
  } | null;
  avisosPrevistos: AvisoPrevistoTeste[];
  avisosEnviados: AvisoEnviadoTeste[];
  /** O que dá para fazer agora: a permissão e a situação (o banco confere de novo). */
  acoes: { prorrogar: boolean; liberar: boolean; dispensar: boolean; confirmar: boolean };
}

/** GET /v1/clientes: o número de cada filtro do teste, contado no servidor. */
export type FiltrosTesteContagem = Record<FiltroTeste, number>;

// ------------------------------------------------------------------ O Portal (F1.36)

/** A primeira fatura, confirmada ou "se fosse confirmada agora" (`teste_cobranca_prevista`, 1162). */
export interface CobrancaPrevistaTeste {
  comecaEm: string;
  confirmada: boolean;
  primeiraCompetencia: string;
  primeiraEmitidaEm: string;
  primeiroVencimento: string | null;
}

/**
 * O bloco do Portal (`teste_bloco_portal`, 1162): em `cobranca.teste` de GET /v1/escritorio e em
 * `teste` de GET /v1/escritorio/faturas. Nulo sem teste, sem a chave no cadastro ou dispensado. O
 * repetido chega como AGUARDANDO_LIBERACAO, sem datas nem motivo (desenho, decisão 7). O pedido e
 * a primeira fatura só vêm para o sócio (`souSocio`).
 */
export type TestePortal =
  | {
      situacao: "AGUARDANDO_LIBERACAO";
      hoje: string;
      souSocio: boolean;
      socioDono: string | null;
      podePedir: false;
    }
  | {
      situacao: "PREVISTO" | "EM_TESTE" | "ACABOU" | "ASSINADO";
      hoje: string;
      inicio: string | null;
      fim: string | null;
      totalDias: number | null;
      /** Só dentro do teste. */
      diaAtual: number | null;
      soConsultaDesde: string | null;
      /** Só a partir do dia 5 (fim - 2), dentro do teste (decisão 2). */
      faltamDias: number | null;
      ultimoDia: boolean | null;
      souSocio: boolean;
      socioDono: string | null;
      assinadaEm: string | null;
      pedido: { em: string; por: string | null } | null;
      podePedir: boolean;
      cobranca: CobrancaPrevistaTeste | null;
    };

/** POST /v1/escritorio/assinatura/quero-assinar (`portal_quero_assinar`, 1162). */
export interface QueroAssinarResposta {
  novo: boolean;
  teste: TestePortal | null;
}

/** O Portal fica só para consulta pelo teste: acabou sem assinatura ou o repetido espera a liberação. */
export function travadoPeloTeste(t: Pick<TestePortal, "situacao"> | null | undefined): boolean {
  return t?.situacao === "ACABOU" || t?.situacao === "AGUARDANDO_LIBERACAO";
}
