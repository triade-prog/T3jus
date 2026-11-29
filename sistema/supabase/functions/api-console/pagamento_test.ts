// Meio de pagamento da cobrança (F1.21, CO-06): a rota da rotina emite e cancela o que o banco
// listou; o aviso do meio de pagamento só dá baixa depois de ler a cobrança de novo lá.
import { assertEquals } from "@std/assert";
import { criarApiConsole } from "./app.ts";
import { adminFalso, arquivosFalsos, authFalso, bancoFalso, pedido } from "../_shared/teste_util.ts";
import { contaInter, corpoEmissaoInter, LIMITES_INTER, meioInter, type MeioPagamento, type PedidoCobranca, type SituacaoCobranca } from "../_shared/pagamento.ts";

const FATURA = "6b2c3d4e-5f6a-4b7c-9d8e-0f1a2b3c4d5e";
const PARCELA = "8d4e5f6a-7b8c-4d9e-8f0a-1b2c3d4e5f6a";
const PEDIDO = {
  acao: "EMITIR_FATURA", id: FATURA, pagamentoId: null, provedor: "falso", valorCentavos: 43100, vencimento: "2026-12-10",
  descricao: "T3jus · fatura de dezembro de 2026", pagador: { nome: "Cedro & Lima Advocacia", cnpj: "12345678000190", email: "financeiro@cedrolima.exemplo.com.br" },
};

function meioFalso(situacoes: Record<string, SituacaoCobranca> = {}, falhar = false) {
  const feitos: string[] = [];
  const meio: MeioPagamento = {
    nome: "falso",
    emitir: (p) => {
      if (falhar) return Promise.reject(new Error("fora do ar"));
      feitos.push(`emitir ${p.id}`);
      return Promise.resolve({ pagamentoId: "cob-1", pixCopiaCola: "000201...", linhaBoleto: "07790...", codigoBarras: null, boletoUrl: null });
    },
    cancelar: (id) => (feitos.push(`cancelar ${id}`), Promise.resolve()),
    consultar: (id) => Promise.resolve(situacoes[id] ?? { pagamentoId: id, situacao: "A_PAGAR" }),
    recebidas: () => Promise.resolve(Object.keys(situacoes)),
    codigosDoAviso: (r, corpo) => new URL(r.url).searchParams.get("chave") === "certa" ? (corpo as { codigo: string }[]).map((x) => x.codigo) : null,
  };
  return { meio, feitos };
}

function montar(meio?: MeioPagamento, fila: unknown[] = []) {
  const db = bancoFalso({
    rotina_cobranca_codigos_pendentes: () => fila,
    rotina_cobranca_codigos_gravar: () => null,
    cobranca_baixa_automatica: (a) => ({ resultado: a.p_pagamento_id === "cob-repetida" ? "JA_PAGA" : "PAGA" }),
    cobranca_pagamento_conferir: (a) => a.p_motivo,
    rotina_cobranca_aviso_emissao: (a) => (a.p_dados as { falha?: boolean }).falha ? "FALHA" : "GRAVADA",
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
  assertEquals(await (await m.pedir("/v1/rotina/cobranca-codigos", { corpo: {} })).json(), { emitidas: 0, canceladas: 0, falhas: 0 });
  assertEquals(m.chamadas.length, 0);
  assertEquals((await m.pedir("/v1/pagamento/aviso?chave=certa", { corpo: [], segredo: null })).status, 404);
});

Deno.test("F1.21: a rotina emite o que o banco listou, grava os códigos e cancela a cobrança da fatura cancelada", async () => {
  const { meio, feitos } = meioFalso();
  const m = montar(meio, [PEDIDO, { acao: "CANCELAR_PARCELA", id: PARCELA, pagamentoId: "cob-velha", provedor: "falso" }]);
  assertEquals((await m.pedir("/v1/rotina/cobranca-codigos", { corpo: {}, segredo: null })).status, 403);
  assertEquals(await (await m.pedir("/v1/rotina/cobranca-codigos", { corpo: {} })).json(), { emitidas: 1, canceladas: 1, falhas: 0 });
  assertEquals(feitos, [`emitir ${FATURA}`, "cancelar cob-velha"]);
  const gravados = m.chamadas.filter((c) => c.funcao === "rotina_cobranca_codigos_gravar").map((c) => c.args);
  assertEquals(gravados[0], { p_acao: "EMITIR_FATURA", p_id: FATURA, p_provedor: "falso",
    p_dados: { pagamentoId: "cob-1", pixCopiaCola: "000201...", linhaBoleto: "07790...", codigoBarras: null, boletoUrl: null } });
  assertEquals(gravados[1], { p_acao: "CANCELAR_PARCELA", p_id: PARCELA, p_provedor: "falso", p_dados: {} });
});

Deno.test("F1.21: se o meio de pagamento falha, nada é gravado e a próxima rodada tenta de novo", async () => {
  const { meio } = meioFalso({}, true);
  const m = montar(meio, [PEDIDO]);
  assertEquals(await (await m.pedir("/v1/rotina/cobranca-codigos", { corpo: {} })).json(), { emitidas: 0, canceladas: 0, falhas: 1 });
  assertEquals(m.chamadas.some((c) => c.funcao === "rotina_cobranca_codigos_gravar"), false);
});

Deno.test("F1.21: o aviso só dá baixa no que a leitura lá diz que foi pago, e chave errada é recusada", async () => {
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

const COD = "183e982a-34e5-4bc0-9643-def54320abcd";
const ENDERECO = { logradouro: "Rua das Flores", numero: "10", cidade: "Salvador", uf: "BA", cep: "40000-000" };

/** Um Inter falso: responde o token, a lista por seuNumero, a emissão e a leitura de cada código. */
function interFalso(leituras: Record<string, unknown>, lista: unknown[] = []) {
  const chamadas: { metodo: string; url: string; corpo?: unknown }[] = [];
  const buscar: typeof fetch = (url, init) => {
    const u = String(url);
    chamadas.push({ metodo: init?.method ?? "GET", url: u, corpo: typeof init?.body === "string" ? JSON.parse(init.body) : undefined });
    const json = (v: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(v), { status }));
    if (u.endsWith("/oauth/v2/token")) return json({ access_token: "tk", expires_in: 3600 });
    if (u.includes("/cobranca/v3/cobrancas?")) return json({ cobrancas: lista, ultimaPagina: true });
    if (u.endsWith("/cobranca/v3/cobrancas") && init?.method === "POST") return json({ codigoSolicitacao: COD });
    if (u.endsWith("/cancelar")) return Promise.resolve(new Response(null, { status: 202 }));
    const id = decodeURIComponent(u.split("/cobrancas/")[1] ?? "");
    if (leituras[id]) return json(leituras[id]);
    return Promise.resolve(new Response("", { status: 404 }));
  };
  const inter = meioInter({ clientId: "id", clientSecret: "s", chaveAviso: "certa", conta: "0123-4", ambiente: "sandbox" }, buscar);
  return { inter, chamadas };
}

Deno.test("F1.21: peça do Inter: token, emissão do boleto com Pix, leitura do pagamento e chave do aviso", async () => {
  const { inter, chamadas } = interFalso({
    [COD]: { cobranca: { codigoSolicitacao: COD, situacao: "RECEBIDO", valorTotalRecebido: "431.00", dataSituacao: "2026-12-08", origemRecebimento: "PIX" },
      boleto: { linhaDigitavel: "07790001", codigoBarras: "0779" }, pix: { pixCopiaECola: "000201abc" } },
  });
  const semEndereco = await inter.emitir(PEDIDO as never).catch((e) => e.detalhes?.motivo);
  assertEquals(semEndereco, "PAGADOR_SEM_ENDERECO");
  const pedido = { ...PEDIDO, pagador: { ...PEDIDO.pagador, endereco: ENDERECO } };
  const r = await inter.emitir(pedido as never);
  assertEquals(r, { pagamentoId: COD, pixCopiaCola: "000201abc", linhaBoleto: "07790001", codigoBarras: "0779", boletoUrl: null });
  assertEquals(chamadas[0].url.startsWith("https://cdpj-sandbox.partners.uatinter.co/"), true);
  // Antes de emitir, procura a mesma cobrança pelo seuNumero (gravação perdida de uma rodada anterior).
  const busca = new URL(chamadas.find((c) => c.url.includes("/cobrancas?"))!.url);
  assertEquals([busca.searchParams.get("seuNumero"), busca.searchParams.get("filtrarDataPor"), busca.searchParams.get("dataInicial")],
    ["T3F6b2c3d4e5f6a", "VENCIMENTO", "2026-12-10"]);
  const emissao = chamadas.find((c) => c.metodo === "POST" && c.url.endsWith("/cobrancas"))!.corpo as Record<string, unknown>;
  assertEquals(emissao.valorNominal, 431);
  assertEquals(emissao.seuNumero, "T3F6b2c3d4e5f6a");
  assertEquals(chamadas.filter((c) => c.url.endsWith("/oauth/v2/token")).length, 1);
  assertEquals(await inter.consultar(COD), { pagamentoId: COD, situacao: "PAGA", pagoEm: "2026-12-08", valorPagoCentavos: 43100, forma: "PIX" });
  assertEquals(inter.codigosDoAviso(new Request("https://x/aviso?chave=certa"), [{ codigoSolicitacao: COD }, { codigoSolicitacao: COD }]), [COD]);
  // Só código com cara de UUID segue adiante.
  assertEquals(inter.codigosDoAviso(new Request("https://x/aviso?chave=certa"), [{ codigoSolicitacao: "../../x" }]), []);
  assertEquals(inter.codigosDoAviso(new Request("https://x/aviso?chave=outra"), [{ codigoSolicitacao: COD }]), null);
});

Deno.test("F1.21: a conta vai só com números, sem zeros na frente, e o ambiente é obrigatório", () => {
  assertEquals(contaInter("0123-4"), "1234");
  assertEquals(contaInter(""), null);
  assertEquals(contaInter(undefined), null);
  let erro = "";
  try {
    meioInter({ clientId: "a", clientSecret: "b", chaveAviso: "c", ambiente: "" as never });
  } catch (e) { erro = (e as Error).message; }
  assertEquals(erro.includes("INTER_AMBIENTE"), true);
});

Deno.test("F1.21: o corpo da emissão cabe nos limites do Inter e valor abaixo do mínimo não vai", () => {
  const longo = "x".repeat(300);
  const pedido = { ...PEDIDO, descricao: longo, pagador: { nome: longo, cnpj: "12.345.678/0001-90", email: `${"a".repeat(45)}@exemplo.com.br`,
    endereco: { logradouro: longo, numero: longo, complemento: longo, bairro: longo, cidade: longo, uf: "ba", cep: "40000-000" } } } as PedidoCobranca;
  const c = corpoEmissaoInter(pedido);
  const L = LIMITES_INTER;
  const medidas: [string, number, number][] = [
    ["nome", c.pagador.nome.length, L.nome], ["endereco", c.pagador.endereco.length, L.endereco], ["numero", c.pagador.numero.length, L.numero],
    ["complemento", c.pagador.complemento.length, L.complemento], ["bairro", c.pagador.bairro.length, L.bairro],
    ["cidade", c.pagador.cidade.length, L.cidade], ["mensagem", c.mensagem.linha1.length, L.mensagem], ["seuNumero", c.seuNumero.length, L.seuNumero],
  ];
  for (const [campo, tem, max] of medidas) assertEquals(tem <= max, true, `${campo}: ${tem} > ${max}`);
  // E-mail que não cabe não vai cortado (viraria outro endereço): vai vazio.
  assertEquals(c.pagador.email, "");
  assertEquals([c.pagador.cpfCnpj, c.pagador.cep, c.pagador.uf, c.numDiasAgenda], ["12345678000190", "40000000", "BA", 60]);
  let motivo = "";
  try { corpoEmissaoInter({ ...pedido, valorCentavos: 249 }); } catch (e) { motivo = (e as { detalhes?: { motivo?: string } }).detalhes?.motivo ?? ""; }
  assertEquals(motivo, "VALOR_ABAIXO_DO_MINIMO");
});

Deno.test("F1.21: a emissão aproveita a cobrança viva com o mesmo seuNumero e ignora a que falhou", async () => {
  const viva = { cobranca: { codigoSolicitacao: COD, seuNumero: "T3F6b2c3d4e5f6a", situacao: "A_RECEBER" } };
  const morta = { cobranca: { codigoSolicitacao: "00000000-0000-4000-8000-000000000000", seuNumero: "T3F6b2c3d4e5f6a", situacao: "FALHA_EMISSAO" } };
  const leitura = { [COD]: { cobranca: { codigoSolicitacao: COD, situacao: "A_RECEBER" }, pix: { pixCopiaECola: "000201viva" } } };
  const pedido = { ...PEDIDO, pagador: { ...PEDIDO.pagador, endereco: ENDERECO } } as PedidoCobranca;
  const a = interFalso(leitura, [morta, viva]);
  assertEquals((await a.inter.emitir(pedido)).pixCopiaCola, "000201viva");
  assertEquals(a.chamadas.some((c) => c.metodo === "POST" && c.url.endsWith("/cobrancas")), false);
  const b = interFalso(leitura, [morta]);
  await b.inter.emitir(pedido);
  assertEquals(b.chamadas.some((c) => c.metodo === "POST" && c.url.endsWith("/cobrancas")), true);
});

Deno.test("F1.21: emissão que falhou lá volta como falha; baixa feita à mão lá não vira PAGA", async () => {
  const OUTRO = "11111111-2222-4333-8444-555555555555";
  const { inter } = interFalso({
    [COD]: { cobranca: { codigoSolicitacao: COD, situacao: "FALHA_EMISSAO" } },
    [OUTRO]: { cobranca: { codigoSolicitacao: OUTRO, situacao: "MARCADO_RECEBIDO" } },
  });
  const r = await inter.emitir({ ...PEDIDO, pagamentoId: COD } as PedidoCobranca);
  assertEquals([r.pagamentoId, r.falha], [COD, true]);
  assertEquals((await inter.consultar(OUTRO)).situacao, "MARCADA");
  assertEquals((await inter.consultar(COD)).situacao, "FALHA");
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
    emitir: (p) => Promise.resolve({ pagamentoId: "cob-x", pixCopiaCola: null, linhaBoleto: null, codigoBarras: null, boletoUrl: null, ...(p.id === FATURA ? { falha: true as const } : {}) }),
    cancelar: (id) => (feitos.push(`cancelar ${id}`), Promise.resolve()),
    consultar: (id) => Promise.resolve(situacoes[id]),
    recebidas: () => Promise.resolve([]),
    codigosDoAviso: () => null,
  };
  const m = montar(meio, [
    { ...PEDIDO, pagamentoId: "cob-x" },
    { acao: "CANCELAR_FATURA", id: FATURA, pagamentoId: "cob-morta", provedor: "falso" },
    { acao: "CANCELAR_FATURA", id: FATURA, pagamentoId: "cob-paga", provedor: "falso" },
    { acao: "CANCELAR_PARCELA", id: PARCELA, pagamentoId: "cob-viva", provedor: "falso" },
  ]);
  assertEquals(await (await m.pedir("/v1/rotina/cobranca-codigos", { corpo: {} })).json(), { emitidas: 0, canceladas: 3, falhas: 1 });
  assertEquals(feitos, ["cancelar cob-viva"]);
  const gravados = m.chamadas.filter((c) => c.funcao === "rotina_cobranca_codigos_gravar").map((c) => c.args.p_acao);
  assertEquals(gravados, ["FALHA_FATURA", "CANCELAR_FATURA", "CANCELAR_FATURA", "CANCELAR_PARCELA"]);
  // A paga lá passa pela baixa automática (que manda conferir se a fatura já tinha baixa manual).
  assertEquals(m.chamadas.filter((c) => c.funcao === "cobranca_baixa_automatica").length, 1);
});

Deno.test("F1.21: o aviso grava os códigos da emissão, a falha e manda conferir a baixa feita à mão lá", async () => {
  const { meio } = meioFalso({
    "cob-1": { pagamentoId: "cob-1", situacao: "A_PAGAR", codigos: { pixCopiaCola: "000201", linhaBoleto: "0779", codigoBarras: null, boletoUrl: null } },
    "cob-2": { pagamentoId: "cob-2", situacao: "FALHA" },
    "cob-3": { pagamentoId: "cob-3", situacao: "MARCADA" },
  });
  const m = montar(meio);
  const r = await m.pedir("/v1/pagamento/aviso?chave=certa", { corpo: [{ codigo: "cob-1" }, { codigo: "cob-2" }, { codigo: "cob-3" }], segredo: null });
  assertEquals(await r.json(), { recebidos: 3, pagas: 0 });
  assertEquals(m.chamadas.filter((c) => c.funcao === "rotina_cobranca_aviso_emissao").map((c) => c.args.p_dados),
    [{ pixCopiaCola: "000201", linhaBoleto: "0779", codigoBarras: null, boletoUrl: null }, { falha: true }]);
  assertEquals(m.chamadas.filter((c) => c.funcao === "cobranca_pagamento_conferir").map((c) => c.args.p_motivo), ["MARCADO_RECEBIDO_NO_MEIO"]);
  assertEquals(m.chamadas.some((c) => c.funcao === "cobranca_baixa_automatica"), false);
});

Deno.test("F1.21: a conciliação diária dá baixa no pago cujo aviso se perdeu e pede o segredo do repasse", async () => {
  const { meio } = meioFalso({
    "cob-1": { pagamentoId: "cob-1", situacao: "PAGA", pagoEm: "2026-12-08", valorPagoCentavos: 43100, forma: "BOLETO" },
    "cob-repetida": { pagamentoId: "cob-repetida", situacao: "PAGA", pagoEm: "2026-12-07", valorPagoCentavos: 43100, forma: "PIX" },
  });
  const m = montar(meio);
  assertEquals((await m.pedir("/v1/rotina/pagamento-conciliar", { corpo: {}, segredo: null })).status, 403);
  assertEquals(await (await m.pedir("/v1/rotina/pagamento-conciliar", { corpo: {} })).json(), { conferidas: 2, pagas: 1, falhas: 0 });
  assertEquals(await (await montar().pedir("/v1/rotina/pagamento-conciliar", { corpo: {} })).json(), { conferidas: 0, pagas: 0, falhas: 0 });
});

Deno.test("F3.182: o dia do pagamento do Inter é o de Brasília, venha a data pura ou o instante", async () => {
  const lerCom = (dataSituacao: string | null) =>
    interFalso({ [COD]: { cobranca: { situacao: "RECEBIDO", valorTotalRecebido: "431.00", dataSituacao, origemRecebimento: "PIX" } } }).inter.consultar(COD);
  const casos: [string | null, string][] = [
    ["2026-12-08", "2026-12-08"],
    ["2026-12-08T22:30:00", "2026-12-08"],
    ["2026-12-08T22:30:00-03:00", "2026-12-08"],
    // 22h30 de 08/12 em Brasília, em UTC: o slice antigo dava 2026-12-09.
    ["2026-12-09T01:30:00Z", "2026-12-08"],
    // Sem a data (o JSON pode mandar null): sai vazio, e o aviso não dá baixa (api-console/app.ts).
    [null, ""],
  ];
  for (const [dataSituacao, dia] of casos) {
    assertEquals(await lerCom(dataSituacao), { pagamentoId: COD, situacao: "PAGA", pagoEm: dia, valorPagoCentavos: 43100, forma: "PIX" }, String(dataSituacao));
  }
});
