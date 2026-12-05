// A porta do meio de pagamento da cobrança dos escritórios (F1.21, CO-06). O banco decide o que
// emitir, reemitir e cancelar (0693 e 1190); esta peça só fala com o meio de pagamento escolhido.
// Hoje ele está desligado: nada é emitido e a baixa continua manual.
//
// Escolha da Carol (05/12/2026): Pix pelo Mercado Pago, API de Pagamentos (Checkout Transparente),
// no lugar do Inter. A peça do Mercado Pago está abaixo; ela só liga com os segredos MP_* nas
// funções e com configuracoes.meio_pagamento = 'mercadopago' no banco. Plano e revisão em
// t3jus/f1-21-mercado-pago/plano.md; o código segue o do T-shirt Club, que já roda em produção.

import { diaBrasilia, ErroDominio } from "@t3jus/domain";

/** O que o banco manda emitir (rotina_cobranca_codigos_pendentes). */
export interface PedidoCobranca {
  /** Id da fatura ou da parcela no T3jus. */
  id: string;
  acao: "EMITIR_FATURA" | "EMITIR_PARCELA";
  /** Já emitida lá, mas sem os códigos ainda: só buscar os códigos. */
  pagamentoId: string | null;
  /** Quantas vezes a cobrança desta fatura ou parcela já foi trocada (2ª via, falha). */
  reemissao?: number;
  valorCentavos: number;
  /** AAAA-MM-DD */
  vencimento: string;
  descricao: string;
  pagador: {
    nome: string;
    cnpj: string | null;
    email: string;
    /** Só o boleto (fase 2) vai precisar do endereço. */
    endereco?: EnderecoPagador | null;
  };
}

export interface EnderecoPagador {
  logradouro: string;
  numero?: string | null;
  complemento?: string | null;
  bairro?: string | null;
  cidade: string;
  uf: string;
  cep: string;
}

/** O que o meio de pagamento devolve ao emitir. */
export interface CobrancaEmitida {
  pagamentoId: string;
  pixCopiaCola: string | null;
  linhaBoleto: string | null;
  codigoBarras: string | null;
  boletoUrl: string | null;
  /** Até quando a cobrança vale lá (instante ISO). */
  expiraEm?: string | null;
  /** A emissão falhou lá (recusada, ou a cobrança morreu antes de ter códigos). */
  falha?: true;
  /** O motivo da falha, para a Administração (sem dado do pagador). */
  erro?: string;
}

/** De qual fatura ou parcela é a cobrança, pela referência gravada lá. */
export interface ReferenciaCobranca {
  item: "FATURA" | "PARCELA";
  id: string;
}

/** A situação de uma cobrança lida no próprio meio de pagamento (fonte da baixa automática). */
export interface SituacaoCobranca {
  pagamentoId: string;
  /**
   * MARCADA: alguém deu baixa à mão lá, sem dinheiro passar pelo meio: nunca dá baixa aqui.
   * ESTORNADA: devolvida (no todo ou em parte), contestada ou em mediação: vai conferir.
   * DIVERGENTE: o pagamento é do T3jus, mas a conta, a moeda ou a forma não batem: vai conferir.
   * ALHEIA: não é cobrança do T3jus (a conta recebe outras coisas): é ignorada.
   * FALHA: a emissão falhou lá; a cobrança nunca terá códigos.
   */
  situacao: "A_PAGAR" | "PAGA" | "MARCADA" | "ESTORNADA" | "DIVERGENTE" | "ALHEIA" | "CANCELADA" | "EXPIRADA" | "FALHA";
  /** Só quando PAGA. */
  pagoEm?: string;
  valorPagoCentavos?: number;
  forma?: "PIX" | "BOLETO";
  /** Os códigos, quando já existem (A_PAGAR). */
  codigos?: Omit<CobrancaEmitida, "pagamentoId" | "falha" | "erro"> | null;
  referencia?: ReferenciaCobranca | null;
  /** O que não bateu (DIVERGENTE) ou o estado lá (ESTORNADA), para a Administração. */
  detalhe?: string;
}

export interface MeioPagamento {
  /** O mesmo nome de configuracoes.meio_pagamento. */
  readonly nome: string;
  emitir(p: PedidoCobranca): Promise<CobrancaEmitida>;
  cancelar(pagamentoId: string, motivo: string): Promise<void>;
  /** Lê a cobrança no meio de pagamento. A baixa só confia nesta leitura, nunca no corpo do aviso. */
  consultar(pagamentoId: string): Promise<SituacaoCobranca>;
  /**
   * Códigos das cobranças do T3jus mexidas entre os dois dias (AAAA-MM-DD): pagas, estornadas ou
   * contestadas. Para a conciliação diária.
   */
  recebidas(de: string, ate: string): Promise<string[]>;
  /**
   * Tira do aviso recebido só os códigos das cobranças citadas. Devolve null se o aviso não for
   * deste meio (assinatura errada) e lista vazia se ele não for de pagamento. A situação de cada
   * uma é lida de novo com `consultar`.
   */
  codigosDoAviso(pedido: Request, corpo: unknown): Promise<string[] | null>;
}

/** O meio não conhece o pagamento consultado (a simulação de aviso do painel do Mercado Pago). */
export class PagamentoInexistente extends Error {
  constructor(readonly pagamentoId: string) {
    super(`Pagamento ${pagamentoId} não existe no meio de pagamento`);
    this.name = "PagamentoInexistente";
  }
}

/** O meio desligado: a fila do banco vem vazia, então nada chega aqui; se chegar, recusa. */
export const meioDesligado: MeioPagamento = {
  nome: "desligado",
  emitir: () => Promise.reject(new ErroDominio("VALIDATION_ERROR", { motivo: "MEIO_DE_PAGAMENTO_DESLIGADO" })),
  cancelar: () => Promise.reject(new ErroDominio("VALIDATION_ERROR", { motivo: "MEIO_DE_PAGAMENTO_DESLIGADO" })),
  consultar: () => Promise.reject(new ErroDominio("VALIDATION_ERROR", { motivo: "MEIO_DE_PAGAMENTO_DESLIGADO" })),
  recebidas: () => Promise.reject(new ErroDominio("VALIDATION_ERROR", { motivo: "MEIO_DE_PAGAMENTO_DESLIGADO" })),
  codigosDoAviso: () => Promise.resolve(null),
};

// -------------------------------------------------------------------------------------------
// Mercado Pago: API de Pagamentos (POST/GET/PUT /v1/payments, GET /v1/payments/search).
//
// Conferido nas páginas oficiais em 05/12/2026 (revisão do plano): o Pix vale de 30 min a 30 dias
// e só sai com chave Pix na conta; o aviso vai para a URL de "Suas integrações", com x-signature,
// e precisa de resposta em até 22 s (o Mercado Pago repete a cada 15 min). Sem notification_url
// no pagamento: ela passaria na frente da URL do painel e sem garantia de assinatura.

export const LIMITES_MERCADO_PAGO = {
  /** Validade mínima do Pix exigida lá (30 min), com folga. */
  validadeMinimaMs: 35 * 60_000,
  /** Validade máxima do Pix lá. */
  validadeMaximaMs: 30 * 86_400_000,
  /** A 2ª via do Pix vencido vale 7 dias (desenho aprovado, sem multa nem juros). */
  segundaViaMs: 7 * 86_400_000,
  descricao: 200,
  /** Tempo de cada chamada: o aviso inteiro precisa caber nos 22 s do Mercado Pago. */
  tempoMs: 8000,
  paginasConciliacao: 20,
} as const;

export interface ConfigMercadoPago {
  /** Token de acesso da aplicação do T3jus (MP_ACCESS_TOKEN). */
  accessToken: string;
  /** Chave secreta da assinatura dos avisos (MP_WEBHOOK_SECRET). */
  segredoAviso: string;
}

/** 2026-12-10T23:59:59.000-03:00 (o formato de data do Mercado Pago, no horário de Brasília). */
export function dataMercadoPago(d: Date): string {
  const local = new Date(d.getTime() - 3 * 3600_000);
  return `${local.toISOString().slice(0, 23)}-03:00`;
}

/**
 * Até quando o Pix vale: 23h59 de Brasília do dia do vencimento. Se isso estiver a menos de 35 min
 * (vencido, ou emitido no fim do dia), é a 2ª via: 7 dias a partir de agora.
 */
export function validadePix(vencimento: string, agora = new Date()): Date {
  const fimDoDia = new Date(`${vencimento}T23:59:59.000-03:00`);
  const L = LIMITES_MERCADO_PAGO;
  if (fimDoDia.getTime() - agora.getTime() >= L.validadeMinimaMs) {
    return new Date(Math.min(fimDoDia.getTime(), agora.getTime() + L.validadeMaximaMs));
  }
  return new Date(agora.getTime() + L.segundaViaMs);
}

/** A referência do T3jus lá (external_reference e chave de idempotência): t3:F:<id>:<reemissão>. */
export function referenciaMercadoPago(p: Pick<PedidoCobranca, "acao" | "id" | "reemissao">): string {
  return `t3:${p.acao === "EMITIR_FATURA" ? "F" : "P"}:${p.id}:${p.reemissao ?? 0}`;
}

const REFERENCIA = /^t3:([FP]):([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}):\d{1,4}$/i;

export function lerReferencia(ref: string | null | undefined): ReferenciaCobranca | null {
  const m = REFERENCIA.exec(ref ?? "");
  return m ? { item: m[1].toUpperCase() === "F" ? "FATURA" : "PARCELA", id: m[2].toLowerCase() } : null;
}

/** O corpo da criação do Pix. */
export function corpoPixMercadoPago(p: PedidoCobranca, agora = new Date()) {
  const email = (p.pagador.email ?? "").trim();
  if (!email) throw new ErroDominio("VALIDATION_ERROR", { motivo: "PAGADOR_SEM_EMAIL" });
  const cnpj = (p.pagador.cnpj ?? "").replace(/\D/g, "");
  return {
    transaction_amount: Number((p.valorCentavos / 100).toFixed(2)),
    description: p.descricao.trim().slice(0, LIMITES_MERCADO_PAGO.descricao),
    payment_method_id: "pix",
    payer: { email, ...(cnpj.length === 14 ? { identification: { type: "CNPJ", number: cnpj } } : {}) },
    external_reference: referenciaMercadoPago(p),
    date_of_expiration: dataMercadoPago(validadePix(p.vencimento, agora)),
  };
}

interface PagamentoMp {
  id: number | string;
  status: string;
  status_detail?: string | null;
  date_approved?: string | null;
  date_of_expiration?: string | null;
  transaction_amount?: number;
  transaction_amount_refunded?: number;
  currency_id?: string;
  payment_method_id?: string;
  payment_type_id?: string;
  external_reference?: string | null;
  collector_id?: number | string | null;
  point_of_interaction?: { transaction_data?: { qr_code?: string; ticket_url?: string } };
}

/**
 * x-signature do aviso: "ts=…,v1=…", HMAC-SHA256 do manifesto id:<data.id>;request-id:<x-request-id>;ts:<ts>;
 * com a chave secreta. Recusa ts com mais de 5 min e compara em tempo constante. (Do T-shirt Club.)
 */
export async function assinaturaMercadoPagoValida(
  cabecalho: string | null, requestId: string | null, dataId: string, segredo: string, agora: Date = new Date(),
): Promise<boolean> {
  if (!cabecalho || !segredo || !dataId) return false;
  const partes = Object.fromEntries(cabecalho.split(",").map((p) => p.trim().split("=") as [string, string]));
  const ts = Number(partes.ts);
  if (!partes.ts || !partes.v1 || !Number.isFinite(ts)) return false;
  const tsMs = ts > 1e12 ? ts : ts * 1000;
  if (Math.abs(agora.getTime() - tsMs) > 5 * 60_000) return false;
  const id = /^[a-z0-9]+$/i.test(dataId) ? dataId.toLowerCase() : dataId;
  const manifesto = `id:${id};${requestId ? `request-id:${requestId};` : ""}ts:${partes.ts};`;
  const chave = await crypto.subtle.importKey("raw", new TextEncoder().encode(segredo), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const esperado = [...new Uint8Array(await crypto.subtle.sign("HMAC", chave, new TextEncoder().encode(manifesto)))]
    .map((b) => b.toString(16).padStart(2, "0")).join("");
  const recebido = partes.v1.toLowerCase();
  let diff = esperado.length ^ recebido.length;
  for (let i = 0; i < Math.max(esperado.length, recebido.length); i++) diff |= (esperado.charCodeAt(i) || 0) ^ (recebido.charCodeAt(i) || 0);
  return diff === 0;
}

const SEM_CODIGOS = { pixCopiaCola: null, linhaBoleto: null, codigoBarras: null, boletoUrl: null };
const VIVOS = new Set(["pending", "in_process", "authorized"]);
const ESTORNOS = new Set(["refunded", "charged_back", "in_mediation"]);

export function meioMercadoPago(cfg: ConfigMercadoPago, buscar: typeof fetch = fetch, relogio: () => Date = () => new Date()): MeioPagamento {
  const base = "https://api.mercadopago.com";
  let conta: string | null = null;

  async function chamar<T>(metodo: string, caminho: string, op: { corpo?: unknown; idempotencia?: string; inexistente?: string } = {}): Promise<T> {
    const r = await buscar(`${base}${caminho}`, {
      method: metodo,
      headers: {
        authorization: `Bearer ${cfg.accessToken}`,
        "content-type": "application/json",
        ...(op.idempotencia ? { "x-idempotency-key": op.idempotencia } : {}),
      },
      ...(op.corpo === undefined ? {} : { body: JSON.stringify(op.corpo) }),
      signal: AbortSignal.timeout(LIMITES_MERCADO_PAGO.tempoMs),
    });
    if (r.status === 404 && op.inexistente) throw new PagamentoInexistente(op.inexistente);
    if (!r.ok) {
      const e = new Error(`Mercado Pago respondeu ${r.status} em ${metodo} ${caminho.split("?")[0]}`) as Error & { status?: number };
      e.status = r.status;
      throw e;
    }
    return await r.json() as T;
  }

  /** O User ID da conta do token (collector_id dos pagamentos dela), lido uma vez por isolado. */
  async function minhaConta(): Promise<string> {
    if (!conta) conta = String((await chamar<{ id: number | string }>("GET", "/users/me")).id);
    return conta;
  }

  function codigosDe(p: PagamentoMp) {
    const qr = p.point_of_interaction?.transaction_data?.qr_code ?? null;
    return { ...SEM_CODIGOS, pixCopiaCola: qr, expiraEm: p.date_of_expiration ?? null };
  }

  async function ler(p: PagamentoMp): Promise<SituacaoCobranca> {
    const pagamentoId = String(p.id);
    const referencia = lerReferencia(p.external_reference);
    if (!referencia) return { pagamentoId, situacao: "ALHEIA" };
    const status = (p.status ?? "").toLowerCase();
    const recebido = status === "approved" || ESTORNOS.has(status);
    if (recebido) {
      const diferente = String(p.collector_id ?? "") !== await minhaConta() ? "CONTA"
        : (p.currency_id ?? "").toUpperCase() !== "BRL" ? "MOEDA"
        : !["pix", "bolbradesco"].includes((p.payment_method_id ?? "").toLowerCase()) ? "FORMA" : null;
      if (diferente) return { pagamentoId, situacao: "DIVERGENTE", referencia, detalhe: diferente };
    }
    if (ESTORNOS.has(status) || (status === "approved" && (p.transaction_amount_refunded ?? 0) > 0)) {
      return { pagamentoId, situacao: "ESTORNADA", referencia, detalhe: status };
    }
    if (status === "approved") {
      return {
        pagamentoId, situacao: "PAGA", referencia,
        pagoEm: diaBrasilia(p.date_approved ?? ""),
        valorPagoCentavos: Math.round((p.transaction_amount ?? 0) * 100),
        forma: (p.payment_method_id ?? "").toLowerCase() === "pix" ? "PIX" : "BOLETO",
      };
    }
    if (status === "cancelled") {
      return { pagamentoId, situacao: (p.status_detail ?? "").toLowerCase() === "expired" ? "EXPIRADA" : "CANCELADA", referencia };
    }
    if (status === "rejected") return { pagamentoId, situacao: "FALHA", referencia };
    // pending, in_process, authorized: ainda a pagar.
    const c = codigosDe(p);
    return { pagamentoId, situacao: "A_PAGAR", referencia, codigos: c.pixCopiaCola ? c : null };
  }

  async function consultar(pagamentoId: string): Promise<SituacaoCobranca> {
    return await ler(await chamar<PagamentoMp>("GET", `/v1/payments/${encodeURIComponent(pagamentoId)}`, { inexistente: pagamentoId }));
  }

  function emitida(p: PagamentoMp): CobrancaEmitida {
    const c = codigosDe(p);
    const status = (p.status ?? "").toLowerCase();
    if (!VIVOS.has(status) && status !== "approved") {
      return { pagamentoId: String(p.id), ...SEM_CODIGOS, falha: true, erro: `${status}${p.status_detail ? `/${p.status_detail}` : ""}` };
    }
    return { pagamentoId: String(p.id), ...c };
  }

  /** O pagamento com a mesma referência, se a gravação de uma emissão anterior se perdeu. */
  async function jaEmitido(ref: string): Promise<PagamentoMp | null> {
    const q = new URLSearchParams({ external_reference: ref, sort: "date_created", criteria: "desc" });
    const j = await chamar<{ results?: PagamentoMp[] }>("GET", `/v1/payments/search?${q}`);
    return (j.results ?? []).find((x) => x.external_reference === ref) ?? null;
  }

  return {
    nome: "mercadopago",
    async emitir(p) {
      if (p.pagamentoId) {
        const lido = await chamar<PagamentoMp>("GET", `/v1/payments/${encodeURIComponent(p.pagamentoId)}`);
        return emitida(lido);
      }
      const corpo = corpoPixMercadoPago(p, relogio());
      const existente = await jaEmitido(corpo.external_reference);
      if (existente) {
        const vivo = VIVOS.has((existente.status ?? "").toLowerCase())
          && Date.parse(existente.date_of_expiration ?? "") - relogio().getTime() >= 30 * 60_000;
        // Pago (a gravação se perdeu depois do pagamento) ou ainda valendo: é esse. Morto com a mesma
        // referência: falha, e a Administração confere (a reemissão muda a referência).
        if (vivo || (existente.status ?? "").toLowerCase() === "approved") return emitida(existente);
        return { pagamentoId: String(existente.id), ...SEM_CODIGOS, falha: true, erro: `referencia_morta/${existente.status}` };
      }
      try {
        return emitida(await chamar<PagamentoMp>("POST", "/v1/payments", { corpo, idempotencia: corpo.external_reference }));
      } catch (e) {
        // 400 e 422: o Mercado Pago recusou os dados (não adianta repetir a cada hora). O resto
        // (rede, 5xx, 429) fica para a próxima rodada.
        const status = (e as { status?: number }).status;
        if (status === 400 || status === 422) return { pagamentoId: "", ...SEM_CODIGOS, falha: true, erro: `recusado_${status}` };
        throw e;
      }
    },
    async cancelar(pagamentoId) {
      await chamar("PUT", `/v1/payments/${encodeURIComponent(pagamentoId)}`, { corpo: { status: "cancelled" } });
    },
    consultar,
    async recebidas(de, ate) {
      const saida = new Set<string>();
      const L = LIMITES_MERCADO_PAGO;
      for (let pagina = 0; pagina < L.paginasConciliacao; pagina++) {
        const q = new URLSearchParams({
          sort: "date_last_updated", criteria: "desc", range: "date_last_updated",
          begin_date: `${de}T00:00:00.000-03:00`, end_date: `${ate}T23:59:59.999-03:00`,
          limit: "50", offset: String(pagina * 50),
        });
        const j = await chamar<{ results?: PagamentoMp[]; paging?: { total?: number } }>("GET", `/v1/payments/search?${q}`);
        const lista = j.results ?? [];
        for (const x of lista) {
          const s = (x.status ?? "").toLowerCase();
          if (lerReferencia(x.external_reference) && (s === "approved" || ESTORNOS.has(s))) saida.add(String(x.id));
        }
        if (lista.length < 50 || (j.paging?.total !== undefined && (pagina + 1) * 50 >= j.paging.total)) break;
      }
      return [...saida];
    },
    async codigosDoAviso(pedido, corpo) {
      const url = new URL(pedido.url);
      const c = (corpo && typeof corpo === "object" ? corpo : {}) as { type?: unknown; data?: { id?: unknown } };
      const doCorpo = c.data?.id === undefined || c.data?.id === null ? null : String(c.data.id);
      const dataId = url.searchParams.get("data.id") ?? doCorpo ?? "";
      const ok = await assinaturaMercadoPagoValida(pedido.headers.get("x-signature"), pedido.headers.get("x-request-id"), dataId, cfg.segredoAviso, relogio());
      if (!ok) return null;
      if (doCorpo !== null && doCorpo !== dataId) return null;
      const tipo = String(url.searchParams.get("type") ?? c.type ?? "");
      if (tipo !== "payment") return [];
      return /^\d{1,20}$/.test(dataId) ? [dataId] : [];
    },
  };
}
