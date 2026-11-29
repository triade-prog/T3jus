// Entrada da Edge Function api-console. As dependências reais ficam aqui; os testes montam o
// mesmo app com dependências falsas.

import { adminGoTrue, authGoTrue } from "../_shared/auth.ts";
import { bancoPostgrest } from "../_shared/banco.ts";
import { arquivosStorage } from "../_shared/arquivos.ts";
import { conferirVazadaHibp } from "../_shared/senha.ts";
import { emailsResend } from "../_shared/email.ts";
import { storageLimpeza } from "../_shared/guarda.ts";
import { meioInter, type MeioPagamento } from "../_shared/pagamento.ts";
import { criarApiConsole } from "./app.ts";
import { registrar } from "../_shared/registro.ts";

function exigir(nome: string): string {
  const v = Deno.env.get(nome);
  if (!v) throw new Error(`Falta a variável ${nome}`);
  return v;
}

const url = exigir("SUPABASE_URL");
const chaveServico = exigir("SUPABASE_SERVICE_ROLE_KEY");
const chaveResend = Deno.env.get("RESEND_API_KEY");

// Meio de pagamento da cobrança (F1.21): o Inter só liga com todos os segredos da integração. O
// certificado e a chave (PEM, colados direto ou em base64) vão nas chamadas por mTLS. Sem eles, ou
// com algum mal colado, a baixa continua manual e o resto do Console segue no ar.
function pem(valor: string): string {
  const v = valor.trim();
  if (v.startsWith("-----BEGIN")) return v.replace(/\\n/g, "\n");
  return new TextDecoder().decode(Uint8Array.from(atob(v.replace(/\s/g, "")), (c) => c.charCodeAt(0))).trim();
}
function meioPagamento(): MeioPagamento | undefined {
  const [id, segredo, cert, chave, aviso, ambiente] = ["INTER_CLIENT_ID", "INTER_CLIENT_SECRET", "INTER_CERTIFICADO", "INTER_CHAVE", "INTER_CHAVE_AVISO", "INTER_AMBIENTE"]
    .map((n) => Deno.env.get(n));
  if (!id || !segredo || !cert || !chave || !aviso || !ambiente) return undefined;
  try {
    if (ambiente !== "sandbox" && ambiente !== "producao") throw new Error("INTER_AMBIENTE precisa ser sandbox ou producao");
    const cliente = Deno.createHttpClient({ cert: pem(cert), key: pem(chave) });
    const buscar: typeof fetch = (url, init) => fetch(url, { ...init, client: cliente });
    return meioInter({ clientId: id, clientSecret: segredo, conta: Deno.env.get("INTER_CONTA"), chaveAviso: aviso, ambiente }, buscar);
  } catch (erro) {
    registrar("erro", { funcao: "api-console", etapa: "meio-de-pagamento", erro: erro instanceof Error ? erro.message : "falhou" });
    return undefined;
  }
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
