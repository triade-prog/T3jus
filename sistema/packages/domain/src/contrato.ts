// Fim do contrato do escritório e saída da pessoa (F0.14, PT-11). Os prazos estão no banco
// (0210_fim_contrato.sql, em configuracoes); aqui ficam os tipos do que o servidor manda e os
// esquemas do que a tela envia. Decisões da Carol de 19/11/2026: 30 dias só de consulta,
// guarda de 5 anos, reabrir com motivo, só a Administração, entrada apagada aos 90 dias.

import { z } from "zod";
import { somarMeses } from "./honorarios.ts";

/** Contato do T3jus nas telas do Portal e nos e-mails (cobrança, teste grátis e fim do contrato):
 * o mesmo dos Termos de uso, seção 18 (P10, aprovado pela Carol em 29/11/2026). */
export const CONTATO_T3JUS = "contato@t3jus.pro";

/** ABERTO não aparece: sem fim registrado, o servidor manda null. */
export const SITUACOES_CONTRATO_T3JUS = {
  MARCADO: "Encerramento marcado",
  CONSULTA: "Só consulta",
  FECHADO: "Acesso fechado",
} as const;
export type SituacaoContratoT3jus = keyof typeof SITUACOES_CONTRATO_T3JUS;

/** As datas que as telas mostram, calculadas pelo banco a partir da data do fim. */
export interface DatasContrato {
  fimEm: string;
  situacao: SituacaoContratoT3jus;
  /** Último dia só de consulta (fim + 29). */
  consultaAte: string;
  /** Dia em que o acesso fecha (fim + 30). */
  acessoFechaEm: string;
  acessoFechadoEm: string | null;
  /** Quando a entrada de quem só tinha este escritório some (acesso fechado + 90). */
  entradasAte: string;
  /** Fim da guarda (5 anos depois do fim; no teste não assinado, 12 meses depois de o acesso fechar): até aqui dá para reabrir. */
  guardaAte: string;
  /** Encerrado por teste grátis não assinado (F1.37, CO-09): a guarda é a curta. Só vem quando é verdade. */
  testeNaoAssinado?: true;
  exportadoEm?: string | null;
}

/** O encerramento como o Console vê: com o motivo e quem registrou. */
export interface EncerramentoConsole extends DatasContrato {
  motivo: string;
  registradoEm: string;
  estagioAntes: "IMPLANTACAO" | "ATIVO";
  por: { id: string; nome: string | null };
}

/** Saída da pessoa: desde quando ela está sem acesso e quando a entrada some (ou sumiu). */
export interface SaidaPessoa {
  semAcessoDesde?: string;
  entradaApagaEm?: string;
  entradaApagadaEm?: string;
}

const dataIso = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const motivo = z.string().trim().min(1).max(300);

export const encerrarContratoT3jusSchema = z.object({
  versao: z.number().int().min(1),
  fimEm: dataIso,
  motivo,
  nomeConfirmado: z.string().trim().min(1).max(160),
  /** Teste grátis que acabou sem assinatura (F1.37, CO-09): a guarda é a de 12 meses depois de o acesso fechar. */
  testeNaoAssinado: z.boolean().optional(),
});
export const reabrirContratoSchema = z.object({ versao: z.number().int().min(1), motivo });

/** "dd/mm/aaaa" vira "aaaa-mm-dd"; null se a data não existe. */
export function dataDigitada(texto: string): string | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(texto.trim());
  if (!m) return null;
  const [, d, mes, a] = m;
  const dt = new Date(Date.UTC(Number(a), Number(mes) - 1, Number(d)));
  if (dt.getUTCFullYear() !== Number(a) || dt.getUTCMonth() !== Number(mes) - 1 || dt.getUTCDate() !== Number(d)) return null;
  return `${a}-${mes}-${d}`;
}

/** Soma dias a uma data "aaaa-mm-dd" (sem fuso). */
export function somarDias(iso: string, dias: number): string {
  const [a, m, d] = iso.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10);
}

/** Meses da guarda curta do teste grátis não assinado (configuracoes.prazo_guarda_teste_meses, 1164). */
export const GUARDA_TESTE_MESES = 12;

/**
 * As datas do quadro da janela de encerrar, iguais às do banco (30 dias, 90 dias, 5 anos).
 * Com `testeNaoAssinado` (F1.51 e F1.57, CO-09), a guarda é a curta: 12 meses depois de o acesso
 * fechar, nunca depois da de 5 anos (guarda_ate(date, boolean), 1164). Os meses somam como o
 * Postgres, cortando no fim do mês: 29/02 mais 5 anos é 28/02, nunca uma data que não existe.
 */
export function datasDoFim(
  fimEm: string,
  opcoes: { testeNaoAssinado?: boolean; consulta?: number; entrada?: number; guardaAnos?: number; guardaTesteMeses?: number } = {},
) {
  const { testeNaoAssinado = false, consulta = 30, entrada = 90, guardaAnos = 5, guardaTesteMeses = GUARDA_TESTE_MESES } = opcoes;
  const fecha = somarDias(fimEm, consulta);
  const longa = somarMeses(fimEm, guardaAnos * 12);
  const curta = somarMeses(fecha, guardaTesteMeses);
  return {
    fimEm,
    consultaAte: somarDias(fimEm, consulta - 1),
    acessoFechaEm: fecha,
    entradasAte: somarDias(fecha, entrada),
    // A última entrada é no último dia de consulta; o registro dela sai 6 meses depois.
    registrosAte: somarMeses(somarDias(fimEm, consulta - 1), 6),
    guardaAte: testeNaoAssinado && curta < longa ? curta : longa,
  };
}
