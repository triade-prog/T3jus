// Meio de pagamento da cobrança (F1.21, CO-06): a rota da rotina emite, reemite e cancela o que o
// banco listou; o aviso do meio de pagamento só dá baixa depois de ler a cobrança de novo lá. A peça
// do Mercado Pago (decisão da Carol de 05/12/2026) é testada com um Mercado Pago falso.
import { assertEquals } from "@std/assert";
import { criarApiConsole } from "./app.ts";
import { adminFalso, arquivosFalsos, authFalso, bancoFalso, pedido } from "../_shared/teste_util.ts";
import {
  assinaturaMercadoPagoValida, corpoPixMercadoPago, lerReferencia, meioMercadoPago, PagamentoInexistente, validadePix,
  type MeioPagamento, type PedidoCobranca, type SituacaoCobranca,
} from "../_shared/pagamento.ts";

const FATURA = "6b2c3d4e-5f6a-4b7c-9d8e-0f1a2b3c4d5e";
const PARCELA = "8d4e5f6a-7b8c-4d9e-8f0a-1b2c3d4e5f6a";
const PEDIDO = {
  acao: "EMITIR_FATURA", id: FATURA, pagamentoId: null, reemissao: 0, provedor: "falso", valorCentavos: 43100, vencimento: "2026-12-10",
  descricao: "T3jus · fatura de dezembro de 2026", pagador: { nome: "Cedro & Lima Advocacia", cnpj: "12345678000190", email: "financeiro@cedrolima.exemplo.com.br" },
};

function meioFalso(situacoes: Record<string, SituacaoCobranca> = {}, falhar = false) {
  const feitos: string[] = [];
  const meio: MeioPagamento = {
    nome: "falso",
    emitir: (p) => {
      if (falhar) return Promise.reject(new Error("fora do ar"));
      feitos.push(`emitir ${p.id}`);
      return Promise.resolve({ pagamentoId: "cob-1", pixCopiaCola: "000201...", linhaBoleto: null, codigoBarras: null, boletoUrl: null, expiraEm: "2026-12-10T23:59:59.000-03:00" });
    },
    cancelar: (id) => (feitos.push(`cancelar ${id}`), Promise.resolve()),
    consultar: (id) => situacoes[id] ? Promise.resolve(situacoes[id]) : id === "cob-inexistente" ? Promise.reject(new PagamentoInexistente(id)) : Promise.resolve({ pagamentoId: id, situacao: "A_PAGAR" }),
    recebidas: () => Promise.resolve(Object.keys(situacoes)),
    codigosDoAviso: (r, corpo) => Promise.resolve(new URL(r.url).searchParams.get("chave") === "certa" ? (corpo as { codigo: string }[]).map((x) => x.codigo) : null),
  };
  return { meio, feitos };
}

function montar(meio?: MeioPagamento, fila: unknown[] = []) {
  const db = bancoFalso({
    rotina_cobranca_codigos_pendentes: () => fila,
    rotina_cobranca_codigos_gravar: () => null,
    cobranca_baixa_automatica: (a) => ({ resultado: a.p_pagamento_id === "cob-repetida" ? "JA_PAGA" : a.p_pagamento_id === "cob-perdida" ? "NAO_ENCONTRADA" : "PAGA" }),
    cobranca_pagamento_conferir: (a) => a.p_motivo,
    cobranca_pagamento_sem_cobranca: () => "PAGAMENTO_SEM_COBRANCA",
    rotina_cobranca_aviso_emissao: (a) => (a.p_dados as { falha?: boolean; morta?: boolean }).falha ? "FALHA" : (a.p_dados as { morta?: boolean }).morta ? "MORTA" : "GRAVADA",
    rotina_cobranca_envios_pendentes: () => [],
  });
  const app = criarApiConsole("segredo-de-repasse-de-teste", {
    banco: db.banco, auth: authFalso([]).auth, admin: adminFalso().admin,
    urlApp: "https://console.exemplo", urlPortal: "https://portal.exemplo", arquivos: arquivosFalsos().arquivos,
    emails: { enviar: () => Promise.resolve() }, pagamento: meio,
  });
  return { pedir: pedido(app, "api-console"), ...db };
}

Deno.test("F1.21: sem meio de pagamento ligado, a rotina não pede nada ao banco e o aviso não existe", async () => {
  const m = montar();
  assertEquals(await (await m.pedir("/v1/rotina/cobranca-codigos", { corpo: {} })).json(), { emitidas: 0, reemitidas: 0, canceladas: 0, falhas: 0 });
  assertEquals(m.chamadas.length, 0);
  assertEquals((await m.pedir("/v1/pagamento/aviso?chave=certa", { corpo: [], segredo: null })).status, 404);
});

Deno.test("F1.21: a rotina emite o que o banco listou, grava os códigos e a validade, e cancela a cobrança da fatura cancelada", async () => {
  const { meio, feitos } = meioFalso();
  const m = montar(meio, [PEDIDO, { acao: "CANCELAR_PARCELA", id: PARCELA, pagamentoId: "cob-velha", provedor: "falso" }]);
  assertEquals((await m.pedir("/v1/rotina/cobranca-codigos", { corpo: {}, segredo: null })).status, 403);
  assertEquals(await (await m.pedir("/v1/rotina/cobranca-codigos", { corpo: {} })).json(), { emitidas: 1, reemitidas: 0, canceladas: 1, falhas: 0 });
  assertEquals(feitos, [`emitir ${FATURA}`, "cancelar cob-velha"]);
  const gravados = m.chamadas.filter((c) => c.funcao === "rotina_cobranca_codigos_gravar").map((c) => c.args);
  assertEquals(gravados[0], { p_acao: "EMITIR_FATURA", p_id: FATURA, p_provedor: "falso",
    p_dados: { pagamentoId: "cob-1", pixCopiaCola: "000201...", linhaBoleto: null, codigoBarras: null, boletoUrl: null, expiraEm: "2026-12-10T23:59:59.000-03:00" } });
  assertEquals(gravados[1], { p_acao: "CANCELAR_PARCELA", p_id: PARCELA, p_provedor: "falso", p_dados: { pagamentoId: "cob-velha" } });
});

Deno.test("F1.21: se o meio de pagamento falha, nada é gravado e a próxima rodada tenta de novo", async () => {
  const { meio } = meioFalso({}, true);
  const m = montar(meio, [PEDIDO]);
  assertEquals(await (await m.pedir("/v1/rotina/cobranca-codigos", { corpo: {} })).json(), { emitidas: 0, reemitidas: 0, canceladas: 0, falhas: 1 });
  assertEquals(m.chamadas.some((c) => c.funcao === "rotina_cobranca_codigos_gravar"), false);
});

Deno.test("F1.21: Pix vencido: a rotina cancela lá o que ainda vale, dá baixa no que foi pago no último minuto e solta o código para a 2ª via", async () => {
  const { meio, feitos } = meioFalso({
    "cob-venceu": { pagamentoId: "cob-venceu", situacao: "EXPIRADA" },
    "cob-pagou": { pagamentoId: "cob-pagou", situacao: "PAGA", pagoEm: "2026-12-10", valorPagoCentavos: 43100, forma: "PIX" },
  });
  const m = montar(meio, [
    { acao: "REEMITIR_FATURA", id: FATURA, pagamentoId: "cob-venceu", provedor: "falso" },
    { acao: "REEMITIR_PARCELA", id: PARCELA, pagamentoId: "cob-viva", provedor: "falso" },
    { acao: "REEMITIR_FATURA", id: FATURA, pagamentoId: "cob-pagou", provedor: "falso" },
    { acao: "REEMITIR_FATURA", id: FATURA, pagamentoId: "cob-inexistente", provedor: "falso" },
  ]);
  assertEquals(await (await m.pedir("/v1/rotina/cobranca-codigos", { corpo: {} })).json(), { emitidas: 0, reemitidas: 4, canceladas: 0, falhas: 0 });
  assertEquals(feitos, ["cancelar cob-viva"]);
  assertEquals(m.chamadas.filter((c) => c.funcao === "cobranca_baixa_automatica").map((c) => c.args.p_pagamento_id), ["cob-pagou"]);
  assertEquals(m.chamadas.filter((c) => c.funcao === "rotina_cobranca_codigos_gravar").map((c) => [c.args.p_acao, (c.args.p_dados as { pagamentoId: string }).pagamentoId]), [
    ["REEMITIR_FATURA", "cob-venceu"], ["REEMITIR_PARCELA", "cob-viva"], ["REEMITIR_FATURA", "cob-pagou"], ["REEMITIR_FATURA", "cob-inexistente"],
  ]);
});

Deno.test("F1.21: o aviso só dá baixa no que a leitura lá diz que foi pago, e aviso sem assinatura é recusado", async () => {
  const { meio } = meioFalso({
    "cob-1": { pagamentoId: "cob-1", situacao: "PAGA", pagoEm: "2026-12-08", valorPagoCentavos: 43100, forma: "PIX" },
  });
  const m = montar(meio);
  assertEquals((await m.pedir("/v1/pagamento/aviso?chave=errada", { corpo: [{ codigo: "cob-1" }], segredo: null })).status, 403);
  const r = await m.pedir("/v1/pagamento/aviso?chave=certa", { corpo: [{ codigo: "cob-1" }, { codigo: "cob-2" }], segredo: null });
  assertEquals(await r.json(), { recebidos: 2, pagas: 1 });
  const baixas = m.chamadas.filter((c) => c.funcao === "cobranca_baixa_automatica").map((c) => c.args);
  assertEquals(baixas, [{ p_provedor: "falso", p_pagamento_id: "cob-1", p_pago_em: "2026-12-08", p_valor_centavos: 43100, p_forma: "PIX" }]);
});

Deno.test("F1.21: aviso de pagamento que o meio não conhece (simulação do painel) responde 200 sem fazer nada", async () => {
  const { meio } = meioFalso();
  const m = montar(meio);
  const r = await m.pedir("/v1/pagamento/aviso?chave=certa", { corpo: [{ codigo: "cob-inexistente" }], segredo: null });
  assertEquals([r.status, await r.json()], [200, { recebidos: 1, pagas: 0 }]);
  assertEquals(m.chamadas.length, 0);
});

Deno.test("F1.21: o aviso grava os códigos, a falha, o Pix que morreu lá, e manda conferir estorno, baixa à mão e dados diferentes", async () => {
  const ref = { item: "FATURA" as const, id: FATURA };
  const { meio } = meioFalso({
    "cob-1": { pagamentoId: "cob-1", situacao: "A_PAGAR", codigos: { pixCopiaCola: "000201", linhaBoleto: null, codigoBarras: null, boletoUrl: null } },
    "cob-2": { pagamentoId: "cob-2", situacao: "FALHA" },
    "cob-3": { pagamentoId: "cob-3", situacao: "MARCADA" },
    "cob-4": { pagamentoId: "cob-4", situacao: "EXPIRADA", referencia: ref },
    "cob-5": { pagamentoId: "cob-5", situacao: "ESTORNADA", referencia: ref, detalhe: "charged_back" },
    "cob-6": { pagamentoId: "cob-6", situacao: "DIVERGENTE", referencia: ref, detalhe: "CONTA" },
    "cob-7": { pagamentoId: "cob-7", situacao: "ALHEIA" },
  });
  const m = montar(meio);
  const corpo = ["cob-1", "cob-2", "cob-3", "cob-4", "cob-5", "cob-6", "cob-7"].map((codigo) => ({ codigo }));
  const r = await m.pedir("/v1/pagamento/aviso?chave=certa", { corpo, segredo: null });
  assertEquals(await r.json(), { recebidos: 7, pagas: 0 });
  assertEquals(m.chamadas.filter((c) => c.funcao === "rotina_cobranca_aviso_emissao").map((c) => c.args.p_dados),
    [{ pixCopiaCola: "000201", linhaBoleto: null, codigoBarras: null, boletoUrl: null }, { falha: true }, { morta: true }]);
  assertEquals(m.chamadas.filter((c) => c.funcao === "cobranca_pagamento_conferir").map((c) => [c.args.p_motivo, c.args.p_dados]), [
    ["MARCADO_RECEBIDO_NO_MEIO", {}], ["ESTORNO_OU_CONTESTACAO_NO_MEIO", { estado: "charged_back" }], ["DADOS_DO_PAGAMENTO_DIFERENTES", { diferente: "CONTA" }],
  ]);
  assertEquals(m.chamadas.some((c) => c.funcao === "cobranca_baixa_automatica"), false);
});

Deno.test("F1.21: pago lá com a referência do T3jus e sem cobrança aqui nunca some: vai conferir", async () => {
  const { meio } = meioFalso({
    "cob-perdida": { pagamentoId: "cob-perdida", situacao: "PAGA", pagoEm: "2026-12-08", valorPagoCentavos: 43100, forma: "PIX", referencia: { item: "PARCELA", id: PARCELA } },
  });
  const m = montar(meio);
  await m.pedir("/v1/pagamento/aviso?chave=certa", { corpo: [{ codigo: "cob-perdida" }], segredo: null });
  assertEquals(m.chamadas.filter((c) => c.funcao === "cobranca_pagamento_sem_cobranca").map((c) => c.args), [{
    p_provedor: "falso", p_pagamento_id: "cob-perdida", p_item: "PARCELA", p_item_id: PARCELA,
    p_dados: { pagoEm: "2026-12-08", valorCentavos: 43100, forma: "PIX" } }]);
});

Deno.test("F1.21: a rotina grava a falha de emissão e lê antes de cancelar (o que já morreu ou foi pago lá não é cancelado)", async () => {
  const feitos: string[] = [];
  const situacoes: Record<string, SituacaoCobranca> = {
    "cob-morta": { pagamentoId: "cob-morta", situacao: "EXPIRADA" },
    "cob-paga": { pagamentoId: "cob-paga", situacao: "PAGA", pagoEm: "2026-12-08", valorPagoCentavos: 43100, forma: "PIX" },
    "cob-viva": { pagamentoId: "cob-viva", situacao: "A_PAGAR" },
  };
  const meio: MeioPagamento = {
    nome: "falso",
    emitir: () => Promise.resolve({ pagamentoId: "", pixCopiaCola: null, linhaBoleto: null, codigoBarras: null, boletoUrl: null, falha: true, erro: "recusado_400" }),
    cancelar: (id) => (feitos.push(`cancelar ${id}`), Promise.resolve()),
    consultar: (id) => Promise.resolve(situacoes[id]),
    recebidas: () => Promise.resolve([]),
    codigosDoAviso: () => Promise.resolve(null),
  };
  const m = montar(meio, [
    PEDIDO,
    { acao: "CANCELAR_FATURA", id: FATURA, pagamentoId: "cob-morta", provedor: "falso" },
    { acao: "CANCELAR_FATURA", id: FATURA, pagamentoId: "cob-paga", provedor: "falso" },
    { acao: "CANCELAR_PARCELA", id: PARCELA, pagamentoId: "cob-viva", provedor: "falso" },
  ]);
  assertEquals(await (await m.pedir("/v1/rotina/cobranca-codigos", { corpo: {} })).json(), { emitidas: 0, reemitidas: 0, canceladas: 3, falhas: 1 });
  assertEquals(feitos, ["cancelar cob-viva"]);
  const gravados = m.chamadas.filter((c) => c.funcao === "rotina_cobranca_codigos_gravar").map((c) => c.args);
  assertEquals(gravados.map((g) => g.p_acao), ["FALHA_FATURA", "CANCELAR_FATURA", "CANCELAR_FATURA", "CANCELAR_PARCELA"]);
  assertEquals(gravados[0].p_dados, { pagamentoId: "", erro: "recusado_400" });
  // A paga lá passa pela baixa automática (que manda conferir se a fatura já tinha baixa manual).
  assertEquals(m.chamadas.filter((c) => c.funcao === "cobranca_baixa_automatica").length, 1);
});

Deno.test("F1.21: a conciliação diária dá baixa no pago cujo aviso se perdeu e pede o segredo do repasse", async () => {
  const { meio } = meioFalso({
    "cob-1": { pagamentoId: "cob-1", situacao: "PAGA", pagoEm: "2026-12-08", valorPagoCentavos: 43100, forma: "PIX" },
    "cob-repetida": { pagamentoId: "cob-repetida", situacao: "PAGA", pagoEm: "2026-12-07", valorPagoCentavos: 43100, forma: "PIX" },
    "cob-estornada": { pagamentoId: "cob-estornada", situacao: "ESTORNADA", detalhe: "refunded" },
  });
  const m = montar(meio);
  assertEquals((await m.pedir("/v1/rotina/pagamento-conciliar", { corpo: {}, segredo: null })).status, 403);
  assertEquals(await (await m.pedir("/v1/rotina/pagamento-conciliar", { corpo: {} })).json(), { conferidas: 3, pagas: 1, falhas: 0 });
  assertEquals(m.chamadas.filter((c) => c.funcao === "cobranca_pagamento_conferir").map((c) => c.args.p_motivo), ["ESTORNO_OU_CONTESTACAO_NO_MEIO"]);
  assertEquals(await (await montar().pedir("/v1/rotina/pagamento-conciliar", { corpo: {} })).json(), { conferidas: 0, pagas: 0, falhas: 0 });
});

// ─── A peça do Mercado Pago, com um Mercado Pago falso ──────────────────────────────────────

const CONTA = 998877;
const AGORA = new Date("2026-12-01T12:00:00.000-03:00");
const REF = `t3:F:${FATURA}:0`;
const TOKEN_FALSO = "tk-falso";

/** Um Mercado Pago falso: /users/me, busca por referência e por período, criação, leitura e cancelamento. */
function mpFalso(pagamentos: Record<string, Record<string, unknown>> = {}, op: { busca?: unknown[]; criar?: (corpo: Record<string, unknown>) => Response } = {}) {
  const chamadas: { metodo: string; url: string; corpo?: Record<string, unknown>; cabecalhos: Record<string, string> }[] = [];
  const buscar: typeof fetch = (url, init) => {
    const u = String(url);
    const corpo = typeof init?.body === "string" ? JSON.parse(init.body) : undefined;
    chamadas.push({ metodo: init?.method ?? "GET", url: u, corpo, cabecalhos: { ...(init?.headers as Record<string, string>) } });
    const json = (v: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(v), { status }));
    if (u.endsWith("/users/me")) return json({ id: CONTA });
    if (u.includes("/v1/payments/search?")) {
      const q = new URL(u).searchParams;
      if (q.get("external_reference")) return json({ results: (op.busca ?? []).filter((x) => (x as { external_reference: string }).external_reference === q.get("external_reference")) });
      const lista = op.busca ?? [];
      const offset = Number(q.get("offset") ?? 0);
      return json({ results: lista.slice(offset, offset + 50), paging: { total: lista.length, limit: 50, offset } });
    }
    if (u.endsWith("/v1/payments") && init?.method === "POST") {
      return op.criar ? Promise.resolve(op.criar(corpo)) : json({
        id: 555, status: "pending", status_detail: "pending_waiting_transfer", external_reference: corpo.external_reference,
        date_of_expiration: corpo.date_of_expiration, transaction_amount: corpo.transaction_amount, currency_id: "BRL", payment_method_id: "pix",
        collector_id: CONTA, point_of_interaction: { transaction_data: { qr_code: "00020126pix555", ticket_url: "https://mp/ticket" } },
      }, 201);
    }
    const id = decodeURIComponent(u.split("/v1/payments/")[1] ?? "");
    if (init?.method === "PUT") return json({ id, status: "cancelled" });
    if (pagamentos[id]) return json(pagamentos[id]);
    return Promise.resolve(new Response("{}", { status: 404 }));
  };
  const mp = meioMercadoPago({ accessToken: TOKEN_FALSO, segredoAviso: "segredo-do-aviso" }, buscar, () => AGORA);
  return { mp, chamadas };
}

const pago = (extra: Record<string, unknown> = {}) => ({
  id: 777, status: "approved", status_detail: "accredited", date_approved: "2026-12-09T01:30:00.000-04:00", transaction_amount: 431,
  currency_id: "BRL", payment_method_id: "pix", collector_id: CONTA, external_reference: REF, ...extra,
});

Deno.test("F1.21: Mercado Pago: emite o Pix com a referência, a chave de idempotência e a validade, sem notification_url", async () => {
  const { mp, chamadas } = mpFalso();
  const r = await mp.emitir(PEDIDO as PedidoCobranca);
  assertEquals(r, { pagamentoId: "555", pixCopiaCola: "00020126pix555", linhaBoleto: null, codigoBarras: null, boletoUrl: null, expiraEm: "2026-12-10T23:59:59.000-03:00" });
  // Antes de emitir, procura pela referência (gravação perdida de uma rodada anterior).
  assertEquals(new URL(chamadas[0].url).searchParams.get("external_reference"), REF);
  const post = chamadas.find((c) => c.metodo === "POST")!;
  assertEquals(post.cabecalhos["x-idempotency-key"], REF);
  assertEquals(post.cabecalhos.authorization.endsWith(TOKEN_FALSO), true);
  assertEquals(post.corpo, {
    transaction_amount: 431, description: "T3jus · fatura de dezembro de 2026", payment_method_id: "pix",
    payer: { email: "financeiro@cedrolima.exemplo.com.br", identification: { type: "CNPJ", number: "12345678000190" } },
    external_reference: REF, date_of_expiration: "2026-12-10T23:59:59.000-03:00",
  });
});

Deno.test("F1.21: Mercado Pago: a 2ª via muda a referência e vale 7 dias; o pagamento vivo com a mesma referência é aproveitado", async () => {
  assertEquals(corpoPixMercadoPago({ ...PEDIDO, reemissao: 2, vencimento: "2026-11-20" } as PedidoCobranca, AGORA).external_reference, `t3:F:${FATURA}:2`);
  assertEquals(corpoPixMercadoPago({ ...PEDIDO, acao: "EMITIR_PARCELA", id: PARCELA } as PedidoCobranca, AGORA).external_reference, `t3:P:${PARCELA}:0`);
  const vivo = { id: 444, status: "pending", external_reference: REF, date_of_expiration: "2026-12-10T23:59:59.000-03:00",
    point_of_interaction: { transaction_data: { qr_code: "00020126vivo" } } };
  const a = mpFalso({}, { busca: [vivo] });
  assertEquals((await a.mp.emitir(PEDIDO as PedidoCobranca)).pixCopiaCola, "00020126vivo");
  assertEquals(a.chamadas.some((c) => c.metodo === "POST"), false);
  // Com a mesma referência e já morto lá: não emite outro com a chave repetida; falha para conferir.
  const b = mpFalso({}, { busca: [{ ...vivo, status: "cancelled", status_detail: "expired" }] });
  const r = await b.mp.emitir(PEDIDO as PedidoCobranca);
  assertEquals([r.falha, r.pagamentoId], [true, "444"]);
  assertEquals(b.chamadas.some((c) => c.metodo === "POST"), false);
});

Deno.test("F1.21: Mercado Pago: dados recusados (400) viram falha; rede e 5xx ficam para a próxima rodada", async () => {
  const a = mpFalso({}, { criar: () => new Response("{}", { status: 400 }) });
  const r = await a.mp.emitir(PEDIDO as PedidoCobranca);
  assertEquals([r.falha, r.erro], [true, "recusado_400"]);
  const b = mpFalso({}, { criar: () => new Response("{}", { status: 503 }) });
  let erro = "";
  await b.mp.emitir(PEDIDO as PedidoCobranca).catch((e) => (erro = (e as Error).message));
  assertEquals(erro.includes("503"), true);
  const c = mpFalso({}, { criar: (corpo) => new Response(JSON.stringify({ id: 9, status: "rejected", status_detail: "rejected_by_bank", external_reference: corpo.external_reference }), { status: 201 }) });
  assertEquals((await c.mp.emitir(PEDIDO as PedidoCobranca)).falha, true);
});

Deno.test("F1.21: Mercado Pago: validade do Pix até 23h59 do vencimento, com 2ª via de 7 dias e teto de 30 dias", () => {
  const iso = (d: Date) => d.toISOString();
  assertEquals(iso(validadePix("2026-12-10", AGORA)), "2026-12-11T02:59:59.000Z");
  // Vence hoje às 23h40: menos de 35 min, sai a 2ª via de 7 dias, sem falhar.
  const tarde = new Date("2026-12-10T23:40:00.000-03:00");
  assertEquals(iso(validadePix("2026-12-10", tarde)), iso(new Date(tarde.getTime() + 7 * 86_400_000)));
  // Vencida há dias: 7 dias a partir de agora.
  assertEquals(iso(validadePix("2026-11-20", AGORA)), iso(new Date(AGORA.getTime() + 7 * 86_400_000)));
  // Nunca mais de 30 dias.
  assertEquals(iso(validadePix("2027-03-01", AGORA)), iso(new Date(AGORA.getTime() + 30 * 86_400_000)));
});

Deno.test("F1.21: Mercado Pago: a leitura confere a conta, a moeda e a referência antes de dizer PAGA", async () => {
  const { mp } = mpFalso({
    "777": pago(),
    "778": pago({ id: 778, collector_id: 123 }),
    "779": pago({ id: 779, currency_id: "USD" }),
    "780": pago({ id: 780, transaction_amount_refunded: 100 }),
    "781": pago({ id: 781, status: "charged_back" }),
    "782": pago({ id: 782, external_reference: "pedido-da-loja" }),
    "783": { id: 783, status: "cancelled", status_detail: "expired", external_reference: REF },
    "784": { id: 784, status: "cancelled", status_detail: "by_collector", external_reference: REF },
    "785": { id: 785, status: "pending", external_reference: REF, point_of_interaction: { transaction_data: { qr_code: "00020126p" } } },
  });
  const referencia = { item: "FATURA" as const, id: FATURA };
  // 01h30 de 09/12 em -04:00 é 02h30 em Brasília: o dia é 09/12.
  assertEquals(await mp.consultar("777"), { pagamentoId: "777", situacao: "PAGA", referencia, pagoEm: "2026-12-09", valorPagoCentavos: 43100, forma: "PIX" });
  assertEquals(await mp.consultar("778"), { pagamentoId: "778", situacao: "DIVERGENTE", referencia, detalhe: "CONTA" });
  assertEquals((await mp.consultar("779")).detalhe, "MOEDA");
  assertEquals(await mp.consultar("780"), { pagamentoId: "780", situacao: "ESTORNADA", referencia, detalhe: "approved" });
  assertEquals((await mp.consultar("781")).situacao, "ESTORNADA");
  assertEquals(await mp.consultar("782"), { pagamentoId: "782", situacao: "ALHEIA" });
  assertEquals((await mp.consultar("783")).situacao, "EXPIRADA");
  assertEquals((await mp.consultar("784")).situacao, "CANCELADA");
  assertEquals((await mp.consultar("785")).codigos?.pixCopiaCola, "00020126p");
  let inexistente = false;
  await mp.consultar("123456").catch((e) => (inexistente = e instanceof PagamentoInexistente));
  assertEquals(inexistente, true);
});

Deno.test("F1.21: Mercado Pago: a conciliação pagina pela busca e só traz pagamentos do T3jus pagos ou estornados", async () => {
  const lista = Array.from({ length: 60 }, (_, i) => ({ id: 1000 + i, status: i % 3 === 0 ? "pending" : i % 3 === 1 ? "approved" : "refunded",
    external_reference: i === 4 ? "outra-coisa" : REF }));
  const { mp, chamadas } = mpFalso({}, { busca: lista });
  const ids = await mp.recebidas("2026-11-28", "2026-12-01");
  assertEquals(ids.length, 39);
  assertEquals(ids.includes("1004"), false);
  const buscas = chamadas.filter((c) => c.url.includes("/search?")).map((c) => new URL(c.url).searchParams);
  assertEquals(buscas.map((q) => q.get("offset")), ["0", "50"]);
  assertEquals([buscas[0].get("range"), buscas[0].get("begin_date"), buscas[0].get("end_date")],
    ["date_last_updated", "2026-11-28T00:00:00.000-03:00", "2026-12-01T23:59:59.999-03:00"]);
});

/** Assina como o Mercado Pago: HMAC-SHA256 de id:<data.id>;request-id:<x-request-id>;ts:<ts>; */
async function assinar(dataId: string, requestId: string, ts: number, segredo = "segredo-do-aviso") {
  const chave = await crypto.subtle.importKey("raw", new TextEncoder().encode(segredo), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const v1 = [...new Uint8Array(await crypto.subtle.sign("HMAC", chave, new TextEncoder().encode(`id:${dataId};request-id:${requestId};ts:${ts};`)))]
    .map((b) => b.toString(16).padStart(2, "0")).join("");
  return `ts=${ts},v1=${v1}`;
}

Deno.test("F1.21: Mercado Pago: o aviso só vale com a assinatura certa, recente e do mesmo pagamento", async () => {
  const { mp } = mpFalso();
  const ts = Math.floor(AGORA.getTime() / 1000);
  const aviso = async (q: string, corpo: unknown, assinatura: string | null) =>
    await mp.codigosDoAviso(new Request(`https://x/v1/pagamento/aviso?${q}`, { method: "POST", headers: {
      ...(assinatura ? { "x-signature": assinatura } : {}), "x-request-id": "req-1" } }), corpo);
  const corpo = { type: "payment", action: "payment.updated", data: { id: "777" } };
  assertEquals(await aviso("data.id=777&type=payment", corpo, await assinar("777", "req-1", ts)), ["777"]);
  assertEquals(await aviso("data.id=777&type=payment", corpo, null), null);
  assertEquals(await aviso("data.id=777&type=payment", corpo, await assinar("777", "req-1", ts, "outro-segredo")), null);
  // Assinatura velha (mais de 5 min) não vale.
  assertEquals(await aviso("data.id=777&type=payment", corpo, await assinar("777", "req-1", ts - 600)), null);
  // Assinado para um pagamento, com outro no corpo: recusado.
  assertEquals(await aviso("data.id=777&type=payment", { ...corpo, data: { id: "778" } }, await assinar("777", "req-1", ts)), null);
  // Assinado, mas não é de pagamento: 200 sem fazer nada.
  assertEquals(await aviso("data.id=777&type=chargebacks", { type: "chargebacks", data: { id: "777" } }, await assinar("777", "req-1", ts)), []);
  assertEquals(await assinaturaMercadoPagoValida(null, "req-1", "777", "segredo-do-aviso", AGORA), false);
});

Deno.test("F1.21: Mercado Pago: a referência só aceita a forma do T3jus", () => {
  assertEquals(lerReferencia(`t3:P:${PARCELA}:12`), { item: "PARCELA", id: PARCELA });
  assertEquals(lerReferencia("t3:F:nao-e-uuid:0"), null);
  assertEquals(lerReferencia(null), null);
});
