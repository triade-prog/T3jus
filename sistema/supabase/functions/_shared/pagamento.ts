// A porta do meio de pagamento da cobrança dos escritórios (F1.21, CO-06). O banco decide o que
// emitir e o que cancelar (0693); esta peça só fala com o meio de pagamento escolhido. Hoje ele
// está desligado: nada é emitido e a baixa continua manual.
//
// Escolha da Carol (22/11/2026): Pix e boleto pelo Inter Empresas (boleto com Pix). A peça do
// Inter está abaixo; ela só liga com os segredos INTER_* nas funções e com
// configuracoes.meio_pagamento = 'inter' no banco. Conferida contra o OpenAPI oficial da API
// Cobrança v3 do Inter em 29/11/2026 (plano e revisão em t3jus/f1-21-inter/plano.md).

import { diaBrasilia, ErroDominio } from "@t3jus/domain";

/** O que o banco manda emitir (rotina_cobranca_codigos_pendentes). */
export interface PedidoCobranca {
  /** Id da fatura ou da parcela no T3jus. */
  id: string;
  acao: "EMITIR_FATURA" | "EMITIR_PARCELA";
  /** Já emitida lá, mas sem os códigos ainda (a emissão do Inter é assíncrona): só buscar os códigos. */
  pagamentoId: string | null;
  valorCentavos: number;
  /** AAAA-MM-DD */
  vencimento: string;
  descricao: string;
  pagador: {
    nome: string;
    cnpj: string | null;
    email: string;
    /** O boleto registrado pede o endereço do pagador; a assinatura ainda não o guarda. */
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
  /** A emissão falhou lá (FALHA_EMISSAO, ou a cobrança morreu antes de ter códigos). */
  falha?: true;
}

/** A situação de uma cobrança lida no próprio meio de pagamento (fonte da baixa automática). */
export interface SituacaoCobranca {
  pagamentoId: string;
  /**
   * MARCADA: alguém deu baixa à mão lá, sem dinheiro passar pelo meio: nunca dá baixa aqui.
   * FALHA: a emissão falhou lá; a cobrança nunca terá códigos.
   */
  situacao: "A_PAGAR" | "PAGA" | "MARCADA" | "CANCELADA" | "EXPIRADA" | "FALHA";
  /** Só quando PAGA. */
  pagoEm?: string;
  valorPagoCentavos?: number;
  forma?: "PIX" | "BOLETO";
  /** Os códigos, quando já existem (A_PAGAR). */
  codigos?: Omit<CobrancaEmitida, "pagamentoId" | "falha"> | null;
}

export interface MeioPagamento {
  /** O mesmo nome de configuracoes.meio_pagamento. */
  readonly nome: string;
  emitir(p: PedidoCobranca): Promise<CobrancaEmitida>;
  cancelar(pagamentoId: string, motivo: string): Promise<void>;
  /** Lê a cobrança no meio de pagamento. A baixa só confia nesta leitura, nunca no corpo do aviso. */
  consultar(pagamentoId: string): Promise<SituacaoCobranca>;
  /** Códigos das cobranças pagas entre os dois dias (AAAA-MM-DD), para a conciliação diária. */
  recebidas(de: string, ate: string): Promise<string[]>;
  /**
   * Tira do aviso recebido só os códigos das cobranças citadas. Devolve null se o aviso não for
   * deste meio (chave errada). A situação de cada uma é lida de novo com `consultar`.
   */
  codigosDoAviso(pedido: Request, corpo: unknown): string[] | null;
}

/** O meio desligado: a fila do banco vem vazia, então nada chega aqui; se chegar, recusa. */
export const meioDesligado: MeioPagamento = {
  nome: "desligado",
  emitir: () => Promise.reject(new ErroDominio("VALIDATION_ERROR", { motivo: "MEIO_DE_PAGAMENTO_DESLIGADO" })),
  cancelar: () => Promise.reject(new ErroDominio("VALIDATION_ERROR", { motivo: "MEIO_DE_PAGAMENTO_DESLIGADO" })),
  consultar: () => Promise.reject(new ErroDominio("VALIDATION_ERROR", { motivo: "MEIO_DE_PAGAMENTO_DESLIGADO" })),
  recebidas: () => Promise.reject(new ErroDominio("VALIDATION_ERROR", { motivo: "MEIO_DE_PAGAMENTO_DESLIGADO" })),
  codigosDoAviso: () => null,
};

/** Comparação em tempo constante da chave do aviso. */
function chaveConfere(recebida: string | null, esperada: string): boolean {
  if (!recebida || !esperada) return false;
  const a = new TextEncoder().encode(recebida);
  const b = new TextEncoder().encode(esperada);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}

const reais = (centavos: number) => Number((centavos / 100).toFixed(2));
const centavos = (v: unknown) => Math.round(Number(v ?? 0) * 100);

// -------------------------------------------------------------------------------------------
// Inter Empresas: API Cobrança (Boleto com Pix) v3 e Token OAuth v2.
//
// Tudo exige o certificado da integração (mTLS): o `buscar` recebido já vem com o certificado e a
// chave (Deno.createHttpClient no index.ts). O token vale 60 min e o Inter só dá 5 por minuto: ele
// fica guardado no isolado da função.

/** Os limites do OpenAPI do Inter (EmitirCobrancaRequestBody, Pagador, Mensagem), conferidos em 29/11/2026. */
export const LIMITES_INTER = {
  seuNumero: 15, nome: 100, email: 50, endereco: 100, numero: 10, complemento: 30, bairro: 60, cidade: 60,
  mensagem: 78, motivoCancelamento: 50, valorMinimoCentavos: 250, numDiasAgenda: 60,
} as const;

export const BASES_INTER = {
  producao: "https://cdpj.partners.bancointer.com.br",
  sandbox: "https://cdpj-sandbox.partners.uatinter.co",
} as const;

export interface ConfigInter {
  clientId: string;
  clientSecret: string;
  /** Número da conta corrente (cabeçalho x-conta-corrente), quando a integração tem mais de uma. */
  conta?: string | null;
  /** Chave que vai no endereço do aviso (?chave=...), para descartar chamada que não é do Inter. */
  chaveAviso: string;
  /** Sem padrão de propósito: credencial de sandbox nunca cai em produção por esquecimento. */
  ambiente: keyof typeof BASES_INTER;
}

const ESCOPOS_INTER = "boleto-cobranca.read boleto-cobranca.write";

/** O cabeçalho x-conta-corrente aceita só números, com o dígito, sem zeros à esquerda. */
export function contaInter(conta: string | null | undefined): string | null {
  const so = (conta ?? "").replace(/\D/g, "").replace(/^0+/, "");
  return so || null;
}

/** Os códigos do Inter são UUID; o aviso só leva adiante o que tem essa cara. */
const CODIGO_INTER = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

/** A referência curta do T3jus (seuNumero, até 15): T3 + F (fatura) ou P (parcela) + 12 do id. */
export function seuNumeroInter(p: Pick<PedidoCobranca, "acao" | "id">): string {
  return `T3${p.acao === "EMITIR_FATURA" ? "F" : "P"}${p.id.replace(/-/g, "").slice(0, 12)}`;
}

const cortar = (v: string | null | undefined, n: number) => (v ?? "").trim().slice(0, n);

/** O corpo da emissão no Inter, já dentro dos limites dele. */
export function corpoEmissaoInter(p: PedidoCobranca) {
  const e = p.pagador.endereco;
  if (!p.pagador.cnpj) throw new ErroDominio("VALIDATION_ERROR", { motivo: "PAGADOR_SEM_CNPJ" });
  if (!e) throw new ErroDominio("VALIDATION_ERROR", { motivo: "PAGADOR_SEM_ENDERECO" });
  if (p.valorCentavos < LIMITES_INTER.valorMinimoCentavos) throw new ErroDominio("VALIDATION_ERROR", { motivo: "VALOR_ABAIXO_DO_MINIMO" });
  const email = (p.pagador.email ?? "").trim();
  return {
    seuNumero: seuNumeroInter(p),
    valorNominal: reais(p.valorCentavos),
    dataVencimento: p.vencimento,
    numDiasAgenda: LIMITES_INTER.numDiasAgenda,
    pagador: {
      cpfCnpj: p.pagador.cnpj.replace(/\D/g, ""), tipoPessoa: "JURIDICA",
      nome: cortar(p.pagador.nome, LIMITES_INTER.nome),
      // O e-mail não é obrigatório lá: o que não cabe não vai (cortado, viraria outro endereço).
      email: email.length <= LIMITES_INTER.email ? email : "",
      endereco: cortar(e.logradouro, LIMITES_INTER.endereco), numero: cortar(e.numero, LIMITES_INTER.numero),
      complemento: cortar(e.complemento, LIMITES_INTER.complemento), bairro: cortar(e.bairro, LIMITES_INTER.bairro),
      cidade: cortar(e.cidade, LIMITES_INTER.cidade), uf: e.uf.toUpperCase(), cep: e.cep.replace(/\D/g, ""),
    },
    mensagem: { linha1: cortar(p.descricao, LIMITES_INTER.mensagem) },
  };
}

export function meioInter(cfg: ConfigInter, buscar: typeof fetch = fetch): MeioPagamento {
  const base = BASES_INTER[cfg.ambiente];
  if (!base) throw new Error("INTER_AMBIENTE precisa ser sandbox ou producao");
  const conta = contaInter(cfg.conta);
  let token: { valor: string; ate: number } | null = null;

  async function autenticar(): Promise<string> {
    if (token && token.ate > Date.now() + 60_000) return token.valor;
    const r = await buscar(`${base}/oauth/v2/token`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: cfg.clientId, client_secret: cfg.clientSecret, grant_type: "client_credentials", scope: ESCOPOS_INTER }),
      signal: AbortSignal.timeout(8000),
    });
    // 429: o Inter dá só 5 tokens por minuto. A falha fica para a próxima rodada (e o Inter repete o aviso).
    if (!r.ok) throw new Error(`Inter recusou o token (${r.status})`);
    const j = await r.json() as { access_token: string; expires_in?: number };
    token = { valor: j.access_token, ate: Date.now() + (j.expires_in ?? 3600) * 1000 };
    return token.valor;
  }

  async function chamar<T>(metodo: string, caminho: string, corpo?: unknown): Promise<T> {
    const r = await buscar(`${base}${caminho}`, {
      method: metodo,
      headers: {
        authorization: `Bearer ${await autenticar()}`,
        "content-type": "application/json",
        ...(conta ? { "x-conta-corrente": conta } : {}),
      },
      ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) }),
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) throw new Error(`Inter respondeu ${r.status} em ${metodo} ${caminho.split("?")[0]}`);
    const texto = await r.text();
    return (texto ? JSON.parse(texto) : {}) as T;
  }

  interface CobrancaInter {
    cobranca?: { codigoSolicitacao?: string; seuNumero?: string; situacao?: string; valorTotalRecebido?: number | string; dataSituacao?: string | null; origemRecebimento?: string };
    boleto?: { linhaDigitavel?: string; codigoBarras?: string };
    pix?: { pixCopiaECola?: string };
  }

  const MORTAS = new Set(["FALHA_EMISSAO", "CANCELADO", "EXPIRADO"]);

  function codigosDe(j: CobrancaInter) {
    const c = { pixCopiaCola: j.pix?.pixCopiaECola ?? null, linhaBoleto: j.boleto?.linhaDigitavel ?? null,
                codigoBarras: j.boleto?.codigoBarras ?? null, boletoUrl: null };
    return c.pixCopiaCola || c.linhaBoleto ? c : null;
  }

  async function consultar(pagamentoId: string): Promise<SituacaoCobranca> {
    const j = await chamar<CobrancaInter>("GET", `/cobranca/v3/cobrancas/${encodeURIComponent(pagamentoId)}`);
    const s = (j.cobranca?.situacao ?? "").toUpperCase();
    if (s === "RECEBIDO") {
      return {
        pagamentoId, situacao: "PAGA",
        // dataSituacao é data pura no OpenAPI; se vier instante, sai o dia de Brasília (F3.182).
        pagoEm: diaBrasilia(j.cobranca?.dataSituacao ?? ""),
        valorPagoCentavos: centavos(j.cobranca?.valorTotalRecebido),
        forma: (j.cobranca?.origemRecebimento ?? "").toUpperCase() === "PIX" ? "PIX" : "BOLETO",
      };
    }
    if (s === "MARCADO_RECEBIDO") return { pagamentoId, situacao: "MARCADA" };
    if (s === "CANCELADO") return { pagamentoId, situacao: "CANCELADA" };
    if (s === "EXPIRADO") return { pagamentoId, situacao: "EXPIRADA" };
    if (s === "FALHA_EMISSAO") return { pagamentoId, situacao: "FALHA" };
    // A_RECEBER, ATRASADO, EM_PROCESSAMENTO, PROTESTO: ainda a pagar.
    return { pagamentoId, situacao: "A_PAGAR", codigos: codigosDe(j) };
  }

  async function codigos(pagamentoId: string): Promise<CobrancaEmitida> {
    const j = await chamar<CobrancaInter>("GET", `/cobranca/v3/cobrancas/${encodeURIComponent(pagamentoId)}`);
    const s = (j.cobranca?.situacao ?? "").toUpperCase();
    const c = codigosDe(j);
    if (MORTAS.has(s) && !c) return { pagamentoId, pixCopiaCola: null, linhaBoleto: null, codigoBarras: null, boletoUrl: null, falha: true };
    return { pagamentoId, ...(c ?? { pixCopiaCola: null, linhaBoleto: null, codigoBarras: null, boletoUrl: null }) };
  }

  /** A cobrança viva com o mesmo seuNumero e vencimento, se a gravação de uma emissão anterior se perdeu. */
  async function jaEmitida(p: PedidoCobranca): Promise<string | null> {
    const q = new URLSearchParams({ seuNumero: seuNumeroInter(p), dataInicial: p.vencimento, dataFinal: p.vencimento, filtrarDataPor: "VENCIMENTO" });
    const j = await chamar<{ cobrancas?: CobrancaInter[] }>("GET", `/cobranca/v3/cobrancas?${q}`);
    const viva = (j.cobrancas ?? []).find((x) => x.cobranca?.seuNumero === seuNumeroInter(p) && x.cobranca?.codigoSolicitacao
      && !MORTAS.has((x.cobranca?.situacao ?? "").toUpperCase()));
    return viva?.cobranca?.codigoSolicitacao ?? null;
  }

  return {
    nome: "inter",
    async emitir(p) {
      if (p.pagamentoId) return await codigos(p.pagamentoId);
      const corpo = corpoEmissaoInter(p);
      const existente = await jaEmitida(p);
      const codigoSolicitacao = existente
        ?? (await chamar<{ codigoSolicitacao: string }>("POST", "/cobranca/v3/cobrancas", corpo)).codigoSolicitacao;
      // A emissão é assíncrona no Inter: os códigos vêm na consulta (ou no aviso). Se ainda não
      // vierem, o código fica gravado e a próxima rodada busca só os códigos, sem emitir de novo.
      return await codigos(codigoSolicitacao).catch(() => ({ pagamentoId: codigoSolicitacao, pixCopiaCola: null, linhaBoleto: null, codigoBarras: null, boletoUrl: null }));
    },
    async cancelar(pagamentoId, motivo) {
      await chamar("POST", `/cobranca/v3/cobrancas/${encodeURIComponent(pagamentoId)}/cancelar`,
        { motivoCancelamento: cortar(motivo, LIMITES_INTER.motivoCancelamento) });
    },
    consultar,
    async recebidas(de, ate) {
      const saida: string[] = [];
      for (let pagina = 0; pagina < 20; pagina++) {
        const q = new URLSearchParams({ dataInicial: de, dataFinal: ate, filtrarDataPor: "PAGAMENTO", situacao: "RECEBIDO",
          "paginacao.itensPorPagina": "100", "paginacao.paginaAtual": String(pagina) });
        const j = await chamar<{ cobrancas?: CobrancaInter[]; ultimaPagina?: boolean; totalPaginas?: number }>("GET", `/cobranca/v3/cobrancas?${q}`);
        for (const x of j.cobrancas ?? []) if (x.cobranca?.codigoSolicitacao) saida.push(x.cobranca.codigoSolicitacao);
        if (j.ultimaPagina !== false || (j.totalPaginas !== undefined && pagina + 1 >= j.totalPaginas)) break;
      }
      return saida;
    },
    codigosDoAviso(pedido, corpo) {
      if (!chaveConfere(new URL(pedido.url).searchParams.get("chave"), cfg.chaveAviso)) return null;
      const lista = Array.isArray(corpo) ? corpo : [corpo];
      return [...new Set(lista
        .map((x) => (x && typeof x === "object" ? (x as Record<string, unknown>).codigoSolicitacao : null))
        .filter((c): c is string => typeof c === "string" && CODIGO_INTER.test(c)))]
        .slice(0, 50);
    },
  };
}
