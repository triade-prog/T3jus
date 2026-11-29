// Teste de ponta a ponta da peça do Inter no SANDBOX (F1.21). Roda à mão, nunca no CI:
//
//   INTER_CLIENT_ID=... INTER_CLIENT_SECRET=... \
//   INTER_CERTIFICADO_ARQUIVO=caminho/do.crt INTER_CHAVE_ARQUIVO=caminho/do.key \
//   deno run --allow-env --allow-read --allow-net=cdpj-sandbox.partners.uatinter.co scripts/inter-sandbox.ts
//
// Usa a mesma peça das funções (meioInter) com o ambiente "sandbox": pede o token, emite uma
// cobrança de R$ 10, espera os códigos, paga pelo endpoint de teste do sandbox, confere que a
// leitura diz PAGA, emite outra e cancela. O sandbox só funciona de segunda a sexta, 8h às 20h, e
// aceita 10 chamadas por minuto: o script espera entre as chamadas. Não imprime segredo nenhum.

import { BASES_INTER, meioInter, type PedidoCobranca } from "../supabase/functions/_shared/pagamento.ts";

const exigir = (n: string) => {
  const v = Deno.env.get(n);
  if (!v) throw new Error(`Falta ${n}`);
  return v;
};
const cliente = Deno.createHttpClient({
  cert: await Deno.readTextFile(exigir("INTER_CERTIFICADO_ARQUIVO")),
  key: await Deno.readTextFile(exigir("INTER_CHAVE_ARQUIVO")),
});
const ESPERA_MS = 7000;
let ultima = 0;
const buscar: typeof fetch = async (url, init) => {
  const falta = ultima + ESPERA_MS - Date.now();
  if (falta > 0) await new Promise((r) => setTimeout(r, falta));
  ultima = Date.now();
  const r = await fetch(url, { ...init, client: cliente });
  console.log(`${init?.method ?? "GET"} ${String(url).replace(BASES_INTER.sandbox, "").split("?")[0]} → ${r.status}`);
  return r;
};
const inter = meioInter({
  clientId: exigir("INTER_CLIENT_ID"), clientSecret: exigir("INTER_CLIENT_SECRET"), conta: Deno.env.get("INTER_CONTA"),
  chaveAviso: "nao-usada-no-script", ambiente: "sandbox",
}, buscar);

const amanha = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
const pedido = (id: string): PedidoCobranca => ({
  id, acao: "EMITIR_FATURA", pagamentoId: null, valorCentavos: 1000, vencimento: amanha,
  descricao: "T3jus · teste do sandbox",
  pagador: { nome: "Escritório de Teste", cnpj: "11222333000181", email: "teste@exemplo.com.br",
    endereco: { logradouro: "Avenida Brasil", numero: "100", bairro: "Centro", cidade: "Belo Horizonte", uf: "MG", cep: "30110000" } },
});

async function comCodigos(id: string) {
  let r = await inter.emitir(pedido(id));
  for (let i = 0; i < 6 && !r.falha && !r.pixCopiaCola && !r.linhaBoleto; i++) r = await inter.emitir({ ...pedido(id), pagamentoId: r.pagamentoId });
  console.log(`  emitida: falha=${r.falha ?? false} pix=${Boolean(r.pixCopiaCola)} boleto=${Boolean(r.linhaBoleto)} barras=${r.codigoBarras?.length ?? 0} dígitos`);
  return r;
}

console.log("1. Emitir e pagar");
const idA = crypto.randomUUID();
const a = await comCodigos(idA);
if (a.falha || !a.linhaBoleto) throw new Error("A emissão não trouxe os códigos");
await buscar(`${BASES_INTER.sandbox}/oauth/v2/token`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({ client_id: exigir("INTER_CLIENT_ID"), client_secret: exigir("INTER_CLIENT_SECRET"), grant_type: "client_credentials", scope: "boleto-cobranca.write" }) })
  .then(async (t) => {
    const { access_token } = await t.json() as { access_token: string };
    await buscar(`${BASES_INTER.sandbox}/cobranca/v3/cobrancas/${a.pagamentoId}/pagar`, {
      method: "POST", headers: { authorization: `Bearer ${access_token}`, "content-type": "application/json" },
      body: JSON.stringify({ pagarCom: "BOLETO" }) });
  });
const lida = await inter.consultar(a.pagamentoId);
console.log(`  leitura depois de pagar: ${lida.situacao} ${lida.valorPagoCentavos ?? ""} ${lida.forma ?? ""} ${lida.pagoEm ?? ""}`);

console.log("2. Emitir de novo a mesma fatura (deve achar a mesma cobrança pelo seuNumero, sem POST)");
const repetida = await inter.emitir(pedido(idA));
console.log(`  mesma cobrança: ${repetida.pagamentoId === a.pagamentoId}`);

console.log("3. Emitir e cancelar");
const b = await comCodigos(crypto.randomUUID());
await inter.cancelar(b.pagamentoId, "Teste do sandbox");
console.log(`  leitura depois de cancelar: ${(await inter.consultar(b.pagamentoId)).situacao}`);

console.log("4. Recebidas de hoje (conciliação)");
const hoje = new Date().toISOString().slice(0, 10);
console.log(`  a paga aparece na lista: ${(await inter.recebidas(hoje, amanha)).includes(a.pagamentoId)}`);
