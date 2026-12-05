// Entrada da Edge Function api-console. As dependências reais ficam aqui; os testes montam o
// mesmo app com dependências falsas.

import { adminGoTrue, authGoTrue } from "../_shared/auth.ts";
import { bancoPostgrest } from "../_shared/banco.ts";
import { arquivosStorage } from "../_shared/arquivos.ts";
import { conferirVazadaHibp } from "../_shared/senha.ts";
import { emailsResend } from "../_shared/email.ts";
import { storageLimpeza } from "../_shared/guarda.ts";
import { meioMercadoPago, type MeioPagamento } from "../_shared/pagamento.ts";
import { criarApiConsole } from "./app.ts";

function exigir(nome: string): string {
  const v = Deno.env.get(nome);
  if (!v) throw new Error(`Falta a variável ${nome}`);
  return v;
}

const url = exigir("SUPABASE_URL");
const chaveServico = exigir("SUPABASE_SERVICE_ROLE_KEY");
const chaveResend = Deno.env.get("RESEND_API_KEY");

// Meio de pagamento da cobrança (F1.21): o Mercado Pago só liga com o token de acesso e a chave
// secreta dos avisos. Sem eles, a baixa continua manual e o resto do Console segue no ar. A fila
// ainda depende de configuracoes.meio_pagamento = 'mercadopago' no banco.
function meioPagamento(): MeioPagamento | undefined {
  const token = Deno.env.get("MP_ACCESS_TOKEN");
  const segredoAviso = Deno.env.get("MP_WEBHOOK_SECRET");
  if (!token || !segredoAviso) return undefined;
  return meioMercadoPago({ accessToken: token.trim(), segredoAviso: segredoAviso.trim() });
}
const app = criarApiConsole(Deno.env.get("REPASSE_SEGREDO"), {
  banco: bancoPostgrest(url, chaveServico),
  auth: authGoTrue(url, exigir("SUPABASE_ANON_KEY")),
  senhaVazada: conferirVazadaHibp(),
  admin: adminGoTrue(url, chaveServico),
  urlApp: exigir("CONSOLE_URL"),
  urlPortal: exigir("PORTAL_URL"),
  arquivos: arquivosStorage(url, chaveServico),
  emails: chaveResend ? emailsResend(chaveResend) : undefined,
  limpeza: storageLimpeza(url, chaveServico),
  pagamento: meioPagamento(),
});

Deno.serve(app.fetch);
