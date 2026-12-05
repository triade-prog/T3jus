// Login e sessão dos dois sistemas (F0.6, PT-08), com as diferenças de cada um:
// - Console T3jus: só a equipe ativa, sempre com o autenticador (aal2).
// - Portal do advogado: quem tem vínculo ativo; o autenticador é pedido de quem o cadastrou.
// Senha errada e conta sem acesso respondem igual. Tentativas contadas por e-mail + IP em
// hash. A recuperação responde sempre a mesma coisa, exista a conta ou não.

import type { Context, Hono, MiddlewareHandler } from "hono";
import {
  abrirLinkSenhaSchema,
  codigoAutenticadorSchema,
  criarSenhaSchema,
  type DocumentosVigentes,
  entrarSchema,
  ErroDominio,
  FRASE_ACEITE_CONVITE,
  pedirLinkAcessoSchema,
  recuperarSenhaSchema,
  redefinirSenhaSchema,
  TEXTO_LINK_ENVIADO,
  TEXTO_RECUPERACAO_ENVIADA,
  usarLinkAcessoSchema,
} from "@t3jus/domain";
import type { Portador, ProvedorAuth, SessaoAuth } from "./auth.ts";
import { ErroBanco, type Banco } from "./banco.ts";
import { apagarCookie, gravarCookie, lerCookie } from "./cookies.ts";
import { base64url, deBase64url, sha256Hex } from "./cripto.ts";
import { ipDaChamada, navegadorDaChamada } from "./repasse.ts";
import { claimsJwt, claimsSemValidar } from "./jwt.ts";
import { registrar } from "./registro.ts";
import type { ConferirVazada } from "./senha.ts";
import { lerCorpo } from "./validar.ts";

/** Igual ao timebox das sessões no config.toml (12 h). */
const SESSAO_SEGUNDOS = 12 * 60 * 60;
/** Link de nova senha e convite: 1 hora, igual ao otp_expiry do config.toml. */
const LINK_SEGUNDOS = 60 * 60;

export interface ConfigSistema {
  sistema: "portal" | "console";
  cookie: string;
  /** Link de nova senha ou convite aberto pela tela, até a senha nova ser salva. */
  cookieLink: string;
  /** Console: sempre. Portal: só de quem cadastrou um autenticador. */
  autenticadorObrigatorio: boolean;
  /** Função do banco que diz se a pessoa entra neste sistema. */
  funcaoAcesso: "acesso_portal" | "acesso_console";
  /**
   * Portal (F3.136): o acesso e o escritório da sessão numa consulta só, pedida ao banco ao
   * mesmo tempo que o Auth confere o token. Sem ela, só a funcaoAcesso, depois do Auth.
   */
  funcaoContexto?: "acesso_portal_sessao";
  /** Endereço do app, para o link de redefinir senha. */
  urlApp: string;
}

export interface DepsSessao {
  banco: Banco;
  auth: ProvedorAuth;
  /** Senha nova em lista de senhas vazadas. Sem ela, só o Auth confere. */
  senhaVazada?: ConferirVazada;
}

export interface Sessao {
  pessoaId: string;
  email: string;
  sessaoId: string;
  accessToken: string;
}

/**
 * escritorioDaSessao: o escritório escolhido nesta sessão, quando já veio junto com a
 * conferência do acesso (null = nenhum escolhido; ausente = não calculado ainda).
 */
export type VarsSessao = { Variables: { sessao: Sessao; escritorioDaSessao?: string | null } };

interface Contexto {
  acesso: boolean;
  /** undefined quando o banco ainda não tem acesso_portal_sessao (migration 0880 não aplicada). */
  escritorio?: string | null;
}

type TipoLink = "recovery" | "invite";

/** Qualquer app cujas variáveis incluem a sessão (o Portal soma o escritório). */
type ComSessao = { Variables: VarsSessao["Variables"] };

/** O PostgREST diz assim que a função não existe (migration ainda não aplicada). */
export function funcaoNaoExiste(e: unknown): boolean {
  return e instanceof ErroBanco && (e.codigo === "PGRST202" || e.codigo === "404");
}

/** m: manter conectado (cookie com prazo) ou não (cookie que some ao fechar o navegador). */
function empacotar(s: Pick<SessaoAuth, "accessToken" | "refreshToken">, manter: boolean): string {
  return `v1.${base64url(JSON.stringify({ a: s.accessToken, r: s.refreshToken, ...(manter ? {} : { m: false }) }))}`;
}

function desempacotar(valor: string | null): { a: string; r: string; manter: boolean } | null {
  if (!valor?.startsWith("v1.")) return null;
  try {
    const v = JSON.parse(deBase64url(valor.slice(3)));
    return typeof v?.a === "string" && typeof v?.r === "string" ? { a: v.a, r: v.r, manter: v.m !== false } : null;
  } catch {
    return null;
  }
}

async function acesso(deps: DepsSessao, cfg: ConfigSistema, pessoa: string | null, acao: string, dados: Record<string, unknown> = {}) {
  await deps.banco.rpc("registrar_acesso", { p_pessoa: pessoa, p_acao: acao, p_dados: { sistema: cfg.sistema, ...dados } });
}

export function criarSessao(cfg: ConfigSistema, deps: DepsSessao) {
  function gravarSessao(c: Context, s: SessaoAuth, manter: boolean): void {
    c.header("set-cookie", gravarCookie(cfg.cookie, empacotar(s, manter), manter ? SESSAO_SEGUNDOS : null), { append: true });
  }

  /** A escolha "manter conectado" que já está no cookie desta sessão. */
  function manterDoCookie(c: Context): boolean {
    return desempacotar(lerCookie(c.req.raw.headers, cfg.cookie))?.manter ?? true;
  }

  /** Sessão do cookie, renovada se o token venceu. Ainda não confere autenticador nem acesso. */
  async function sessaoDoCookie(c: Context): Promise<(Portador & { accessToken: string }) | null> {
    const s = desempacotar(lerCookie(c.req.raw.headers, cfg.cookie));
    if (!s) return null;
    const p = await deps.auth.portador(s.a);
    if (p) return { ...p, accessToken: s.a };
    const nova = await deps.auth.renovar(s.r);
    if (!nova) return null;
    const pn = await deps.auth.portador(nova.accessToken);
    if (!pn) return null;
    gravarSessao(c, nova, s.manter);
    return { ...pn, accessToken: nova.accessToken };
  }

  /** Toda rota fora do login: sessão completa de quem ainda tem acesso a este sistema. */
  /** Acesso e escritório da sessão numa consulta só (Portal); sem a 0880, só o acesso. */
  async function contexto(pessoa: string, sessaoId: string): Promise<Contexto> {
    if (cfg.funcaoContexto) {
      try {
        const r = await deps.banco.rpc<{ acesso: boolean; escritorio: string | null }>(cfg.funcaoContexto, { p_pessoa: pessoa, p_sessao: sessaoId });
        return { acesso: r?.acesso === true, escritorio: r?.escritorio ?? null };
      } catch (e) {
        if (!funcaoNaoExiste(e)) throw e;
      }
    }
    return { acesso: Boolean(await deps.banco.rpc<boolean>(cfg.funcaoAcesso, { p_pessoa: pessoa })) };
  }

  const exigirSessao: MiddlewareHandler<ComSessao> = async (c, next) => {
    // "/v1/x" e "/v1/x/*" casam com o mesmo caminho: confere uma vez só por pedido (F3.136).
    if (c.get("sessao")) return await next();
    // F3.136: com funcaoContexto, o banco é consultado ao mesmo tempo que o Auth confere o
    // token, com a pessoa e a sessão que o token diz ter. O resultado só é usado se o Auth
    // aceitar o token e devolver a mesma pessoa e a mesma sessão (renovar mantém as duas).
    const previa = cfg.funcaoContexto ? claimsSemValidar(desempacotar(lerCookie(c.req.raw.headers, cfg.cookie))?.a ?? "") : null;
    const adiantado = previa
      ? contexto(previa.pessoaId, previa.sessaoId).then((v) => ({ v }), (erro: unknown) => ({ erro }))
      : null;

    const s = await sessaoDoCookie(c);
    if (!s) throw new ErroDominio("UNAUTHORIZED");
    if (!s.emailVerificado) throw new ErroDominio("EMAIL_NOT_VERIFIED");
    if (cfg.autenticadorObrigatorio && !s.temAutenticador) throw new ErroDominio("MFA_REQUIRED");
    if ((cfg.autenticadorObrigatorio || s.temAutenticador) && s.aal !== "aal2") throw new ErroDominio("MFA_REQUIRED");
    // Conferido a cada chamada: vínculo revogado ou equipe desativada param na hora (PT-21).
    const mesmo = adiantado && previa!.pessoaId === s.userId.toLowerCase() && previa!.sessaoId === s.sessaoId.toLowerCase();
    let ctx: Contexto;
    if (mesmo) {
      const r = await adiantado;
      if ("erro" in r) throw r.erro;
      ctx = r.v;
    } else {
      ctx = await contexto(s.userId, s.sessaoId);
    }
    if (!ctx.acesso) throw new ErroDominio("FORBIDDEN");
    c.set("sessao", { pessoaId: s.userId, email: s.email, sessaoId: s.sessaoId, accessToken: s.accessToken });
    if (ctx.escritorio !== undefined) c.set("escritorioDaSessao", ctx.escritorio);
    await next();
  };

  /** Grava a sessão da senha ou do link e diz a próxima etapa (autenticador ou pronto). */
  async function abrirSessao(c: Context, r: SessaoAuth, manter: boolean, acaoParcial: string) {
    const temAutenticador = (await deps.auth.fatores(r.accessToken)).some((f) => f.verificado);
    gravarSessao(c, r, manter);
    const etapa = temAutenticador ? "CODIGO" : cfg.autenticadorObrigatorio ? "CADASTRAR_AUTENTICADOR" : "PRONTO";
    await acesso(deps, cfg, r.userId, etapa === "PRONTO" ? "acesso.entrou" : acaoParcial);
    return etapa;
  }

  function rotas<E extends ComSessao>(app: Hono<E>): void {
    app.post("/v1/auth/entrar", async (c) => {
      const { email, senha, manterConectado } = await lerCorpo(c, entrarSchema);
      const chave = await sha256Hex(`${email}|${ipDaChamada(c.req.raw.headers) ?? "sem-ip"}`);
      if (!(await deps.banco.rpc<boolean>("limite_ok", { p_tipo: "login", p_chave: chave }))) throw new ErroDominio("RATE_LIMITED");

      const r = await deps.auth.entrarComSenha(email, senha);
      if (r === "EMAIL_NAO_VERIFICADO") throw new ErroDominio("EMAIL_NOT_VERIFIED");
      const temAcesso = r !== "CREDENCIAIS" && (await deps.banco.rpc<boolean>(cfg.funcaoAcesso, { p_pessoa: r.userId }));
      if (r === "CREDENCIAIS" || !temAcesso) {
        // Conta sem acesso a este sistema responde igual a senha errada.
        if (r !== "CREDENCIAIS") await deps.auth.sair(r.accessToken).catch(() => undefined);
        await deps.banco.rpc("limite_contar", { p_tipo: "login", p_chave: chave });
        await acesso(deps, cfg, null, r === "CREDENCIAIS" ? "acesso.senha_errada" : "acesso.sem_acesso");
        throw new ErroDominio("INVALID_CREDENTIALS");
      }

      return c.json({ etapa: await abrirSessao(c, r, manterConectado ?? true, "acesso.senha_conferida") });
    });

    // Link de acesso por e-mail (entrar sem senha). Só para conta que já existe; a resposta é a
    // mesma exista a conta ou não, e os pedidos contam no mesmo limite da recuperação.
    app.post("/v1/auth/link", async (c) => {
      const { email, manterConectado } = await lerCorpo(c, pedirLinkAcessoSchema);
      const chave = await sha256Hex(`link|${email}`);
      if (await deps.banco.rpc<boolean>("limite_contar", { p_tipo: "recuperacao", p_chave: chave })) {
        // A escolha vai no caminho (o modelo do e-mail acrescenta ?token_hash=... ao fim).
        const volta = `${cfg.urlApp}/entrar/link${manterConectado === false ? "/sessao" : ""}`;
        try {
          await deps.auth.pedirLinkAcesso(email, volta);
        } catch (e) {
          registrar("erro", { funcao: cfg.sistema, rota: "link", erro: e });
        }
      }
      return c.json({ mensagem: TEXTO_LINK_ENVIADO });
    });

    // O link volta para a tela de entrar, que troca o token por uma sessão. Depois dele, o
    // autenticador é pedido igual ao login com senha.
    app.post("/v1/auth/link/usar", async (c) => {
      const { tokenHash, manterConectado } = await lerCorpo(c, usarLinkAcessoSchema);
      const r = await deps.auth.usarLinkAcesso(tokenHash);
      if (!r) throw new ErroDominio("TOKEN_INVALID");
      if (!(await deps.banco.rpc<boolean>(cfg.funcaoAcesso, { p_pessoa: r.userId }))) {
        await deps.auth.sair(r.accessToken).catch(() => undefined);
        await acesso(deps, cfg, null, "acesso.sem_acesso");
        throw new ErroDominio("TOKEN_INVALID");
      }
      return c.json({ etapa: await abrirSessao(c, r, manterConectado ?? true, "acesso.link_conferido") });
    });

    // Cadastrar um autenticador: o primeiro, logo depois da senha; os seguintes, já com o código.
    app.post("/v1/auth/autenticador/cadastrar", async (c) => {
      const s = await sessaoDoCookie(c);
      if (!s) throw new ErroDominio("UNAUTHORIZED");
      if (s.temAutenticador && s.aal !== "aal2") throw new ErroDominio("MFA_REQUIRED");
      return c.json(await deps.auth.cadastrarTotp(s.accessToken));
    });

    app.post("/v1/auth/autenticador/verificar", async (c) => {
      const s = await sessaoDoCookie(c);
      if (!s) throw new ErroDominio("UNAUTHORIZED");
      const { codigo, factorId } = await lerCorpo(c, codigoAutenticadorSchema);
      if (!(await deps.banco.rpc<boolean>("limite_contar", { p_tipo: "autenticador", p_chave: s.userId }))) {
        throw new ErroDominio("RATE_LIMITED");
      }
      const fatores = await deps.auth.fatores(s.accessToken);
      const fator = factorId ? fatores.find((f) => f.id === factorId) : fatores.find((f) => f.verificado);
      if (!fator) throw new ErroDominio("MFA_INVALID");
      const primeiroCadastro = !fator.verificado;
      const nova = await deps.auth.verificarTotp(s.accessToken, fator.id, codigo);
      if (!nova) throw new ErroDominio("MFA_INVALID");
      gravarSessao(c, nova, manterDoCookie(c));
      await acesso(deps, cfg, s.userId, primeiroCadastro ? "acesso.autenticador_cadastrado" : "acesso.entrou");
      return c.json({ ok: true });
    });

    app.post("/v1/auth/sair", async (c) => {
      const s = desempacotar(lerCookie(c.req.raw.headers, cfg.cookie));
      if (s) await deps.auth.sair(s.a).catch(() => undefined);
      c.header("set-cookie", apagarCookie(cfg.cookie), { append: true });
      return c.json({ ok: true });
    });

    // Sessões revogáveis: encerra a conta em todos os aparelhos.
    app.post("/v1/auth/sair-de-todas", exigirSessao, async (c) => {
      const s = c.get("sessao");
      await deps.auth.sairDeTodas(s.accessToken);
      await acesso(deps, cfg, s.pessoaId, "acesso.sessoes_encerradas");
      c.header("set-cookie", apagarCookie(cfg.cookie), { append: true });
      return c.json({ ok: true });
    });

    app.post("/v1/auth/recuperar", async (c) => {
      const { email } = await lerCorpo(c, recuperarSenhaSchema);
      const chave = await sha256Hex(email);
      if (await deps.banco.rpc<boolean>("limite_contar", { p_tipo: "recuperacao", p_chave: chave })) {
        try {
          await deps.auth.pedirRecuperacao(email, `${cfg.urlApp}/redefinir`);
        } catch (e) {
          registrar("erro", { funcao: cfg.sistema, rota: "recuperar", erro: e });
        }
      }
      // Mesma resposta para conta que existe, que não existe e para quem passou do limite.
      return c.json({ mensagem: TEXTO_RECUPERACAO_ENVIADA });
    });

    // A sessão que o link do e-mail dá. Com token_hash, o servidor troca pelo Auth (uso único).
    // Com o access_token do modelo padrão do Supabase, só vale se o Auth ainda aceita o token e
    // se ele nasceu do mesmo tipo de link (amr: recovery ou invite), nunca de um login comum.
    async function sessaoDoLink(tokenHash: string | undefined, accessToken: string | undefined, tipo: TipoLink): Promise<SessaoAuth | null> {
      if (tokenHash) return tipo === "recovery" ? await deps.auth.usarRecuperacao(tokenHash) : await deps.auth.usarConvite(tokenHash);
      if (!accessToken) return null;
      let metodos: unknown[] = [];
      try {
        const amr = claimsJwt(accessToken).amr;
        metodos = Array.isArray(amr) ? amr.map((x) => (typeof x === "string" ? x : (x as { method?: unknown })?.method)) : [];
      } catch {
        return null;
      }
      if (!metodos.includes(tipo)) return null;
      const p = await deps.auth.portador(accessToken);
      return p ? { accessToken, refreshToken: "", expiraEm: 0, userId: p.userId } : null;
    }

    // A tela abre o link (o token é de uso único) e guarda a sessão dele num cookie de 1 hora,
    // separado da sessão de entrar: com ele a pessoa só salva a senha nova.
    function guardarLink(c: Context, r: SessaoAuth, tipo: TipoLink): void {
      const valor = `v1.${base64url(JSON.stringify({ a: r.accessToken, r: r.refreshToken, t: tipo }))}`;
      c.header("set-cookie", gravarCookie(cfg.cookieLink, valor, LINK_SEGUNDOS), { append: true });
    }

    async function linkDoCookie(c: Context, tipo: TipoLink): Promise<(SessaoAuth & { email: string }) | null> {
      const valor = lerCookie(c.req.raw.headers, cfg.cookieLink);
      if (!valor?.startsWith("v1.")) return null;
      let v: { a?: unknown; r?: unknown; t?: unknown };
      try {
        v = JSON.parse(deBase64url(valor.slice(3)));
      } catch {
        return null;
      }
      if (typeof v.a !== "string" || typeof v.r !== "string" || v.t !== tipo) return null;
      const p = await deps.auth.portador(v.a);
      return p ? { accessToken: v.a, refreshToken: v.r, expiraEm: 0, userId: p.userId, email: p.email } : null;
    }

    /** O link do corpo (chamada direta) ou o da tela (cookie). */
    async function sessaoDaTroca(c: Context, d: { tokenHash?: string; accessToken?: string }, tipo: TipoLink) {
      const s = d.tokenHash || d.accessToken ? await sessaoDoLink(d.tokenHash, d.accessToken, tipo) : await linkDoCookie(c, tipo);
      if (!s) throw new ErroDominio("TOKEN_INVALID");
      return s;
    }

    async function trocarSenha(s: SessaoAuth, novaSenha: string): Promise<void> {
      const vazada = (await deps.senhaVazada?.(novaSenha)) ?? false;
      if (vazada || (await deps.auth.trocarSenha(s.accessToken, novaSenha)) === "FRACA") throw new ErroDominio("PASSWORD_WEAK");
    }

    app.post("/v1/auth/redefinir/abrir", async (c) => {
      const { tokenHash } = await lerCorpo(c, abrirLinkSenhaSchema);
      const r = await deps.auth.usarRecuperacao(tokenHash);
      if (!r) throw new ErroDominio("TOKEN_INVALID");
      const p = await deps.auth.portador(r.accessToken);
      if (!p) throw new ErroDominio("TOKEN_INVALID");
      guardarLink(c, r, "recovery");
      return c.json({ email: p.email });
    });

    app.post("/v1/auth/redefinir", async (c) => {
      const d = await lerCorpo(c, redefinirSenhaSchema);
      const s = await sessaoDaTroca(c, d, "recovery");
      await trocarSenha(s, d.novaSenha);
      // Depois de redefinir, as sessões antigas caem em todos os aparelhos (inclusive a
      // desta troca): entra de novo com a senha nova.
      await deps.auth.sairDeTodas(s.accessToken);
      await acesso(deps, cfg, s.userId, "acesso.senha_redefinida");
      c.header("set-cookie", apagarCookie(cfg.cookie), { append: true });
      c.header("set-cookie", apagarCookie(cfg.cookieLink), { append: true });
      return c.json({ ok: true });
    });

    // Convite (PT-20): a tela mostra quem convidou e para onde antes de a pessoa criar a senha.
    app.post("/v1/auth/criar-senha/abrir", async (c) => {
      const { tokenHash } = await lerCorpo(c, abrirLinkSenhaSchema);
      const r = await deps.auth.usarConvite(tokenHash);
      if (!r) throw new ErroDominio("TOKEN_INVALID");
      const p = await deps.auth.portador(r.accessToken);
      if (!p) throw new ErroDominio("TOKEN_INVALID");
      guardarLink(c, r, "invite");
      const dados = await deps.banco
        .rpc<Record<string, unknown>>("dados_convite", { p_pessoa: r.userId, p_sistema: cfg.sistema.toUpperCase() })
        .catch(() => ({}));
      // As versões em vigor (F2.14): a tela monta os links por elas e as devolve no aceite. Fora do
      // catch: se falhar, melhor um erro claro do que a tela cair na versão de reserva.
      const documentos = await deps.banco.rpc<DocumentosVigentes>("documentos_vigentes", {});
      return c.json({ email: p.email, ...dados, documentos });
    });

    // Convite aceito: a pessoa cria a própria senha, confirma o nome e aceita os Termos. Com
    // acesso a este sistema, já entra (no Console, segue para cadastrar o autenticador).
    app.post("/v1/auth/criar-senha", async (c) => {
      const d = await lerCorpo(c, criarSenhaSchema);
      const s = await sessaoDaTroca(c, d, "invite");
      // No Portal, a versão dos Termos e da Política que a tela mostrou tem de ser a em vigor
      // (F2.14, SC-04). Confere antes de trocar a senha; o banco confere de novo ao gravar o aceite.
      if (cfg.sistema === "portal") {
        const vigentes = await deps.banco.rpc<DocumentosVigentes>("documentos_vigentes", {});
        if (d.versaoTermos !== vigentes.termos.versao || d.versaoPrivacidade !== vigentes.privacidade.versao) {
          throw new ErroDominio("VALIDATION_ERROR", { motivo: "TERMOS_DESATUALIZADOS", termos: vigentes.termos, privacidade: vigentes.privacidade });
        }
      }
      await trocarSenha(s, d.novaSenha);
      // O Console não grava aceite (F2.26); o banco ignora as versões lá.
      await deps.banco.rpc("aceitar_convite", {
        p_pessoa: s.userId,
        p_nome: d.nome,
        p_sistema: cfg.sistema.toUpperCase(),
        // F2.30: o endereço de rede e o navegador que o repasse gravou entram no registro do aceite (1215).
        p_dados: {
          versaoTermos: d.versaoTermos ?? null, versaoPrivacidade: d.versaoPrivacidade ?? null, frase: FRASE_ACEITE_CONVITE,
          ip: ipDaChamada(c.req.raw.headers), navegador: navegadorDaChamada(c.req.raw.headers),
        },
      });
      c.header("set-cookie", apagarCookie(cfg.cookieLink), { append: true });
      const temAcesso = s.refreshToken !== "" && (await deps.banco.rpc<boolean>(cfg.funcaoAcesso, { p_pessoa: s.userId }));
      if (!temAcesso) {
        await deps.auth.sair(s.accessToken).catch(() => undefined);
        c.header("set-cookie", apagarCookie(cfg.cookie), { append: true });
        return c.json({ etapa: "ENTRAR" });
      }
      return c.json({ etapa: await abrirSessao(c, s, true, "acesso.senha_conferida") });
    });
  }

  return { rotas, exigirSessao };
}
