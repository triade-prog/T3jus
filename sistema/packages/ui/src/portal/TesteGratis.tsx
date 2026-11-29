"use client";
// Teste grátis de 7 dias no Portal (CO-09, F1.36), telas aprovadas em
// docs/design/aprovadas/teste-gratis (inicio.html e portal-escritorio.html, estados tg-*; D42,
// Carol, 27/11/2026): a faixa do teste no alto de todas as páginas, a janela "Quero assinar", as
// boas-vindas do Início, os atalhos do só consulta e o lado do teste em Plano e faturas. O
// escritório é sempre o da sessão (o servidor confere); o banco decide quem pode pedir (`podePedir`).

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { CONTATO_T3JUS, diaComSemana, diaMesTeste, mesPorExtenso, type PortalImplantacao, type QueroAssinarResposta, type TestePortal } from "@t3jus/domain";
import { textoDoErro, type ErroApi } from "../api.ts";
import { Icone } from "../Icone.tsx";
import { Aviso, descritoPor, ErroCampo, Janela } from "../console/pecas.tsx";
import { brl, dataBr } from "../console/cobranca.ts";
import { primeiroNome } from "./equipe.ts";
import { chamarPortal, recarregarEscritorio, ROTAS_PORTAL, type EscritorioPortal } from "./Moldura.tsx";
import type { PlanoFaturasPortal } from "./PlanoFaturas.tsx";
import {
  chaveBoasVindas, dentroDoTeste, diaCurto, diaLongoPortal, diasEntre, falarCom, linhaDosDias, peSemFatura, primeiraFatura, quandoPediu,
  textoBoasVindas, tiraDoTeste, type LadoPlanoTeste,
} from "./testeGratis.ts";

const ABRIR = "t3jus:quero-assinar";
/** Avisa as telas abertas (Plano e faturas) que o teste mudou depois do pedido. */
export const TESTE_MUDOU = "t3jus:teste-mudou";
const MAX_RECADO = 300;

/** Abre a janela "Quero assinar", que fica na moldura (um lugar só para a faixa, o Início e o plano). */
export function abrirQueroAssinar() {
  window.dispatchEvent(new Event(ABRIR));
}

/** O botão "Quero assinar" (desenho: btn-pri na faixa e no plano, btn-escuro no herói do só consulta). */
export function BotaoQueroAssinar({ classe = "btn btn-pri" }: { classe?: string }) {
  return (
    <button className={classe} type="button" aria-haspopup="dialog" onClick={abrirQueroAssinar}>
      <Icone nome="assinar" className="ico" />
      Quero assinar
    </button>
  );
}

export const ROTA_BAIXAR = () => `${ROTAS_PORTAL.escritorio}?exportar=1`;
const ROTA_PLANO = () => `${ROTAS_PORTAL.escritorio}#plano`;

/** A faixa do teste, logo abaixo do topo, em todas as páginas (desenho, slot-barra). */
export function FaixaTeste({ e }: { e: EscritorioPortal }) {
  const t = tiraDoTeste(e.cobranca?.teste, e.dono, e.pessoa);
  if (!t) return null;
  const acoes = t.verPlano || t.baixar || t.quero;
  return (
    <div className={t.classe} role="note" aria-label="Teste grátis">
      <Icone nome={t.icone} className="ico" />
      <span>
        <b>{t.forte}</b> {t.resto}
      </span>
      {acoes ? (
        <span className="tg-t-acoes">
          {t.verPlano ? (
            <a className="tg-link" href={ROTA_PLANO()}>
              Ver o plano
              <Icone nome="dir" className="ico ico-s" />
            </a>
          ) : null}
          {t.baixar ? (
            <a className="tg-link" href={ROTA_BAIXAR()}>
              <Icone nome="baixar" className="ico ico-s" />
              Baixar os dados
            </a>
          ) : null}
          {t.quero ? <BotaoQueroAssinar /> : null}
        </span>
      ) : null}
    </div>
  );
}

function Toast({ titulo, texto, aoFechar }: { titulo: string; texto: string; aoFechar: () => void }) {
  return (
    <div className="aviso aviso-sucesso toast" role="status">
      <Icone nome="check" className="ico" />
      <div>
        <strong className="aviso-titulo">{titulo}</strong>
        <p>{texto}</p>
      </div>
      <button className="fechar" type="button" aria-label="Fechar aviso" onClick={aoFechar}>
        <Icone nome="xis" className="ico" />
      </button>
    </div>
  );
}

/** O plano preparado pela equipe: só o sócio dono lê Plano e faturas (o banco confere). */
function usePlano(ligado: boolean) {
  const [plano, setPlano] = useState<PlanoFaturasPortal["assinatura"]>(null);
  useEffect(() => {
    if (!ligado) return;
    let vivo = true;
    void chamarPortal<PlanoFaturasPortal>("/v1/escritorio/faturas").then((r) => {
      if (vivo && r.ok) setPlano(r.dados.assinatura);
    });
    return () => {
      vivo = false;
    };
  }, [ligado]);
  return plano;
}

/**
 * Quem da equipe T3jus acompanha a implantação (F1.48, GET /v1/escritorio/implantacao); sem ninguém,
 * a equipe. A leitura é daqui, e não de ImplantacaoPortal.tsx, porque a moldura carrega este arquivo.
 */
function useQuemAcompanha(ligado: boolean): string | null {
  const [quem, setQuem] = useState<string | null>(null);
  useEffect(() => {
    if (!ligado) return;
    let vivo = true;
    void chamarPortal<PortalImplantacao>("/v1/escritorio/implantacao").then((r) => {
      if (vivo && r.ok) setQuem(r.dados.implantacao?.responsavel?.nome ?? null);
    });
    return () => {
      vivo = false;
    };
  }, [ligado]);
  return quem;
}

/**
 * A janela "Quero assinar" (tg-quero) e o aviso de pedido enviado (tg-pedido). Fica na moldura e
 * abre pelo evento de `abrirQueroAssinar`. Manda só o recado: o escritório é o da sessão.
 */
export function QueroAssinar({ e }: { e: EscritorioPortal }) {
  const t = e.cobranca?.teste;
  const ids = useId();
  const [aberta, setAberta] = useState(false);
  const [recado, setRecado] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [falha, setFalha] = useState<ErroApi | null>(null);
  const [erroRecado, setErroRecado] = useState(false);
  const [feito, setFeito] = useState<{ titulo: string; texto: string } | null>(null);
  const plano = usePlano(aberta && e.dono);
  const quem = useQuemAcompanha(aberta);
  const corpo = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const abrir = () => {
      setFalha(null);
      setErroRecado(false);
      setFeito(null);
      setAberta(true);
    };
    window.addEventListener(ABRIR, abrir);
    return () => window.removeEventListener(ABRIR, abrir);
  }, []);
  const fechar = useCallback(() => setAberta(false), []);
  if (!t || t.situacao === "AGUARDANDO_LIBERACAO" || !t.souSocio || !t.fim) return feito ? <Toast {...feito} aoFechar={() => setFeito(null)} /> : null;
  const fim = t.fim;
  const acabou = t.situacao === "ACABOU";

  async function enviar() {
    if (enviando) return;
    if (recado.trim().length > MAX_RECADO) {
      setErroRecado(true);
      corpo.current?.querySelector<HTMLElement>("textarea")?.focus();
      return;
    }
    setFalha(null);
    setErroRecado(false);
    setEnviando(true);
    const r = await chamarPortal<QueroAssinarResposta>("/v1/escritorio/assinatura/quero-assinar", { corpo: { recado: recado.trim() || null } });
    setEnviando(false);
    if (!r.ok) {
      const campos = r.erro.detalhes?.campos;
      if (Array.isArray(campos) && campos.includes("recado")) {
        setErroRecado(true);
        corpo.current?.querySelector<HTMLElement>("textarea")?.focus();
      } else setFalha(r.erro);
      return;
    }
    setAberta(false);
    setRecado("");
    setFeito({
      titulo: "Pedido enviado.",
      texto: `A equipe do T3jus vai falar com você para confirmar o plano.${acabou ? "" : ` O teste continua até ${diaComSemana(fim)}.`}`,
    });
    recarregarEscritorio();
    window.dispatchEvent(new Event(TESTE_MUDOU));
  }

  return (
    <>
      <Janela id={`${ids}-j`} aberta={aberta} aoFechar={fechar} sobretitulo="Teste grátis" titulo="Quero assinar o T3jus" descricao={`${ids}-d`} aoEnviar={() => void enviar()}
        pe={
          <>
            <button className="btn btn-fantasma" type="button" onClick={fechar} disabled={enviando}>
              Cancelar
            </button>
            <button className="btn btn-pri" type="submit" aria-busy={enviando || undefined}>
              <Icone nome="enviar" className="ico" />
              {enviando ? "Enviando…" : "Enviar o pedido"}
            </button>
          </>
        }>
        <div ref={corpo} style={{ display: "contents" }}>
          <p id={`${ids}-d`}>Você pede, e a equipe do T3jus confirma a assinatura com você.</p>
          {falha ? (
            <Aviso tom="urgencia" titulo="Não deu para enviar o pedido.">
              {textoDoErro(falha)}
            </Aviso>
          ) : null}
          <ul className="tg-conta">
            {plano ? (
              <li>
                <span>Plano preparado pela equipe</span>
                <b>
                  {plano.plano} · {brl(plano.precoCentavos)} por mês
                </b>
              </li>
            ) : null}
            <li>
              <span>{acabou ? "Seu teste foi até" : "Seu teste vai até"}</span>
              <b>{diaLongoPortal(fim)}</b>
            </li>
            {t.cobranca ? (
              <li>
                <span>Primeira fatura</span>
                <b>{primeiraFatura(t.cobranca)}</b>
              </li>
            ) : null}
          </ul>
          <ul className="tg-oque">
            <li>
              <Icone nome="sino" className="ico" />
              <span>
                Avisamos a equipe do T3jus agora.{" "}
                {quem ? (
                  <>
                    <b>{quem}</b> confirma
                  </>
                ) : (
                  "Ela confirma"
                )}{" "}
                com você o plano, a forma de pagamento e o e-mail das faturas.
              </span>
            </li>
            <li>
              <Icone nome="fatura" className="ico" />
              {acabou ? (
                <span>
                  <b>Nada foi cobrado no teste.</b> A cobrança começa no dia em que a equipe confirmar a assinatura.
                </span>
              ) : (
                <span>
                  <b>Nada é cobrado durante o teste.</b> A cobrança começa no dia seguinte ao fim, {diaMesTeste(t.soConsultaDesde ?? fim)}.
                </span>
              )}
            </li>
            <li>
              <Icone nome="cadeado" className="ico" />
              <span>{acabou ? "Até a equipe confirmar, o Portal continua só para consulta." : "Até a equipe confirmar, nada muda no Portal."}</span>
            </li>
          </ul>
          <div className="campo">
            <label htmlFor={`${ids}-r`}>
              Recado para a equipe <span className="opcional">(opcional)</span>
            </label>
            <textarea className="entrada" id={`${ids}-r`} name="recado" rows={2} maxLength={MAX_RECADO} value={recado} onChange={(x) => setRecado(x.target.value)}
              data-foco aria-invalid={erroRecado || undefined} aria-describedby={descritoPor(erroRecado && `${ids}-re`, `${ids}-ra`)} />
            {erroRecado ? <ErroCampo id={`${ids}-re`}>O recado vai até {MAX_RECADO} caracteres.</ErroCampo> : null}
            <p className="ajuda" id={`${ids}-ra`}>
              Por exemplo, o melhor horário para falar com você.
            </p>
          </div>
        </div>
      </Janela>
      {feito ? <Toast {...feito} aoFechar={() => setFeito(null)} /> : null}
    </>
  );
}

// ---------------------------------------------------------------------------------------
// Início

type Dentro = Exclude<TestePortal, { situacao: "AGUARDANDO_LIBERACAO" }> & { inicio: string; fim: string };

/** Os números do herói nas boas-vindas: os dias de teste e os compromissos de hoje (tg-dia1). */
export function DiaDoTeste({ t, compromissos }: { t: Dentro; compromissos: number }) {
  const n = diasEntre(t.hoje, t.fim);
  return (
    <ul className="dia" aria-label="O seu dia">
      <li>
        <a href="#t-boas">
          <span className="disco">
            <span>{n}</span>
          </span>
          <span>
            <b>{n === 1 ? "dia de teste" : "dias de teste"}</b>
            até {diaCurto(t.fim)}
          </span>
        </a>
      </li>
      <li>
        <a href={ROTAS_PORTAL.agenda}>
          <span className="disco">
            <span>{compromissos}</span>
          </span>
          <span>
            <b>{compromissos === 1 ? "compromisso hoje" : "compromissos hoje"}</b>
            {compromissos ? "na Agenda" : "a agenda está vazia"}
          </span>
        </a>
      </li>
    </ul>
  );
}

/** Os atalhos do herói nas boas-vindas: o primeiro cliente e a equipe. */
export function AtalhosBoasVindas() {
  return (
    <div className="dir campo-ambar">
      <p className="sobretitulo">Atalhos</p>
      <a data-muda className="btn btn-escuro" href={`${ROTAS_PORTAL.clientes}/novo`}>
        <Icone nome="pessoaMais" className="ico" />
        Novo cliente
      </a>
      <a className="btn btn-sec" href={ROTAS_PORTAL.equipe}>
        <Icone nome="pessoas" className="ico" />
        Convidar a equipe
      </a>
    </div>
  );
}

/** O herói no só consulta do teste (tg-dia8 e tg-dia8-equipe): os atalhos viram o que ainda dá para fazer. */
export function AtalhosSoConsulta({ e }: { e: EscritorioPortal }) {
  const t = e.cobranca?.teste;
  if (!t) return null;
  return (
    <div className="dir campo-ambar">
      <p className="sobretitulo">Só consulta</p>
      {t.souSocio ? (
        <>
          {t.podePedir ? <BotaoQueroAssinar classe="btn btn-escuro tg-ok" /> : null}
          {e.dono ? (
            <a className="btn btn-sec tg-ok" href={ROTA_BAIXAR()}>
              <Icone nome="baixar" className="ico" />
              Baixar os dados
            </a>
          ) : null}
        </>
      ) : (
        <p className="tg-so-consulta">Você continua vendo tudo. Para voltar a criar e mudar, fale com {falarCom(t.socioDono)}.</p>
      )}
    </div>
  );
}

function Passo({ n, titulo, texto, href, botao }: { n: number; titulo: string; texto: string; href: string; botao: string }) {
  return (
    <li>
      <span className="disco" aria-hidden="true">
        <span>{n}</span>
      </span>
      <span>
        <strong>{titulo}</strong>
        <span className="t">{texto}</span>
      </span>
      <a className="btn btn-sec" href={href}>
        {botao}
        <span className="sr">: {titulo.toLowerCase()}</span>
      </a>
    </li>
  );
}

/** Lê e grava o "fechei as boas-vindas" deste escritório neste navegador (pode não haver armazenamento). */
export function useBoasVindasFechadas(escritorioId: string): [boolean, () => void] {
  // O Início só monta com o escritório já carregado no navegador: dá para ler o armazenamento na hora.
  const [fechado, setFechado] = useState(() => {
    try {
      return window.localStorage.getItem(chaveBoasVindas(escritorioId)) === "1";
    } catch {
      // Sem armazenamento: o quadro volta na próxima visita, enquanto o Início estiver vazio.
      return false;
    }
  });
  const fechar = useCallback(() => {
    setFechado(true);
    try {
      window.localStorage.setItem(chaveBoasVindas(escritorioId), "1");
    } catch {
      // idem
    }
  }, [escritorioId]);
  return [fechado, fechar];
}

/** O quadro de boas-vindas do teste no Início (tg-dia1), até a sócia fechar (decisão 8). */
export function BoasVindasTeste({ e, aoFechar }: { e: EscritorioPortal; aoFechar: () => void }) {
  const t = e.cobranca?.teste;
  const quem = useQuemAcompanha(true);
  if (!t || t.situacao !== "EM_TESTE" || !dentroDoTeste(t)) return null;
  const p = textoBoasVindas(t, e.nome);
  return (
    <section className="folha tg-boas" aria-labelledby="t-boas">
      <div>
        <div className="tg-boas-cab">
          <p className="sobretitulo">
            Teste grátis · dia {t.diaAtual ?? 1} de {t.totalDias ?? 7}
          </p>
          <button className="fechar" type="button" aria-label="Fechar as boas-vindas" onClick={aoFechar}>
            <Icone nome="xis" className="ico" />
          </button>
        </div>
        <h2 id="t-boas">
          Boas-vindas ao T3jus, {primeiroNome(e.pessoa)}.
        </h2>
        <p>
          {p.antes}
          <b>{p.ate}</b>
          {p.depois}
        </p>
        <h3 className="sobretitulo">Por onde começar</h3>
        <ol className="tg-passos">
          <Passo n={1} titulo="Chamar a equipe" texto="Convide quem trabalha com você e escolha as áreas de cada pessoa." href={ROTAS_PORTAL.equipe} botao="Convidar" />
          <Passo n={2} titulo="Trazer os clientes" texto="Importe a planilha do sistema antigo ou cadastre um por um." href={`${ROTAS_PORTAL.clientes}/importar`} botao="Importar" />
          <Passo n={3} titulo="Marcar os compromissos" texto="Audiências, reuniões e prazos na Agenda, para a equipe toda ver." href={ROTAS_PORTAL.agenda} botao="Abrir a Agenda" />
        </ol>
      </div>
      <div>
        {quem ? (
          <>
            <h3 className="sobretitulo">Quem acompanha vocês</h3>
            <p className="tg-quem">
              <span className="av" aria-hidden="true">
                {quem.trim().charAt(0)}
              </span>
              <span>
                <b>{quem}</b>
                <small>Implantação do T3jus</small>
              </span>
            </p>
          </>
        ) : null}
        <h3 className="sobretitulo">Os {t.totalDias ?? 7} dias</h3>
        <ul className="tg-linha7">
          {linhaDosDias(t).map((l) => (
            <li key={l.dia}>
              <b>{l.dia}</b>
              <span>{l.texto}</span>
            </li>
          ))}
        </ul>
        {t.podePedir ? (
          <p className="tg-boas-acoes">
            <BotaoQueroAssinar />
          </p>
        ) : null}
      </div>
    </section>
  );
}

/** "As suas áreas ainda estão vazias." (tg-dia1), no lugar dos blocos das áreas. */
export function AreasVazias() {
  return (
    <Aviso tom="info" titulo="As suas áreas ainda estão vazias." className="tg-vazio">
      Quando chegarem os primeiros clientes, prazos e parcelas, o Início mostra aqui o que pede você a cada dia.
    </Aviso>
  );
}

// ---------------------------------------------------------------------------------------
// Escritório › Plano e faturas antes da assinatura (tg-plano, tg-plano-pedido, tg-plano-assinado, tg-plano-dia8)

type Datado = Exclude<TestePortal, { situacao: "AGUARDANDO_LIBERACAO" }>;

function Pe({ children }: { children: ReactNode }) {
  return (
    <p className="tg-sem-fatura">
      <Icone nome="fatura" className="ico" />
      <span>{children}</span>
    </p>
  );
}

function Botoes({ children }: { children: ReactNode }) {
  return <p className="tg-botoes">{children}</p>;
}

function LadoTeste({ lado, t, precoCentavos }: { lado: LadoPlanoTeste; t: Datado; precoCentavos: number | null }) {
  const fim = t.fim ?? t.hoje;
  const c = t.cobranca;
  const falar = (
    <a className="btn btn-sec" href={`mailto:${CONTATO_T3JUS}`}>
      <Icone nome="envelope" className="ico" />
      Falar com o T3jus
    </a>
  );
  if (lado === "teste") {
    return (
      <div>
        <p className="sobretitulo">Teste grátis</p>
        <p className="tg-preco tg-preco-data">Até {diaComSemana(fim)}</p>
        <p>
          {t.faltamDias === 1 ? (
            <>
              Falta <b>1 dia</b>, contando hoje.
            </>
          ) : t.faltamDias ? (
            <>
              Faltam <b>{t.faltamDias} dias</b>, contando hoje.
            </>
          ) : (
            <>Hoje é o dia {t.diaAtual ?? 1} de {t.totalDias ?? 7}.</>
          )}{" "}
          Nada é cobrado no teste.
        </p>
        {c ? (
          <p>
            Se assinar, a cobrança começa em <b>{dataBr(c.comecaEm)}</b>, e a primeira fatura é a de <b>{mesPorExtenso(c.primeiraCompetencia)}</b>
            {c.primeiroVencimento ? (
              <>
                , com vencimento em <b>{dataBr(c.primeiroVencimento)}</b>
              </>
            ) : null}
            .
          </p>
        ) : null}
        <Botoes>
          {t.podePedir ? <BotaoQueroAssinar /> : null}
          {falar}
        </Botoes>
      </div>
    );
  }
  if (lado === "pedido" && t.pedido) {
    return (
      <div>
        <p className="sobretitulo">Teste grátis até {diaComSemana(fim)}</p>
        <p>
          <span className="selo selo-quer">
            <Icone nome="assinar" className="ico" />
            Pedido enviado
          </span>
        </p>
        <p>
          Você pediu para assinar em <b>{quandoPediu(t.pedido.em)}</b>. A equipe do T3jus confirma com você o plano, a forma de pagamento e o e-mail das faturas.
        </p>
        {c ? (
          <p>
            Nada é cobrado no teste. Com a assinatura confirmada, a primeira fatura é a de <b>{mesPorExtenso(c.primeiraCompetencia)}</b>
            {c.primeiroVencimento ? (
              <>
                , com vencimento em <b>{dataBr(c.primeiroVencimento)}</b>
              </>
            ) : null}
            .
          </p>
        ) : (
          <p>Nada é cobrado no teste.</p>
        )}
      </div>
    );
  }
  if (lado === "assinado") {
    return (
      <div>
        <p className="sobretitulo">Assinatura</p>
        {t.assinadaEm ? (
          <p>
            <span className="selo selo-assinado">
              <Icone nome="check" className="ico" />
              Confirmada em {dataBr(t.assinadaEm).slice(0, 5)}
            </span>
          </p>
        ) : null}
        {dentroDoTeste(t) ? (
          <p>
            O teste segue até <b>{diaComSemana(fim)}</b>, e nada muda no Portal.
          </p>
        ) : null}
        {c ? (
          <p>
            A primeira fatura, de <b>{mesPorExtenso(c.primeiraCompetencia)}</b>
            {precoCentavos !== null ? (
              <>
                , no valor de <b>{brl(precoCentavos)}</b>
              </>
            ) : null}
            , chega por e-mail em <b>{diaMesTeste(c.primeiraEmitidaEm)}</b>
            {c.primeiroVencimento ? (
              <>
                {" "}e vence em <b>{dataBr(c.primeiroVencimento)}</b>
              </>
            ) : null}
            .
          </p>
        ) : null}
      </div>
    );
  }
  // O teste acabou sem assinatura (tg-plano-dia8).
  return (
    <div className="tg-pt-acabou">
      <p className="sobretitulo">O teste terminou em {diaMesTeste(fim)}</p>
      <p>
        Desde {t.soConsultaDesde === t.hoje ? "hoje" : diaMesTeste(t.soConsultaDesde ?? t.hoje)}, o Portal está <b>só para consulta</b>: você vê e baixa tudo, mas ninguém cria nem muda nada.{" "}
        <b>Nenhum dado foi apagado.</b>
      </p>
      {t.pedido ? (
        <p>
          Você pediu para assinar em <b>{quandoPediu(t.pedido.em)}</b>. Quando a equipe do T3jus confirmar, tudo volta na hora.
        </p>
      ) : (
        <p>Para voltar a usar tudo, peça a assinatura. Quando a equipe do T3jus confirmar, tudo volta na hora.</p>
      )}
      <Botoes>
        {t.podePedir ? <BotaoQueroAssinar /> : null}
        <a className="btn btn-sec" href={ROTA_BAIXAR()}>
          <Icone nome="baixar" className="ico" />
          Baixar os dados
        </a>
      </Botoes>
    </div>
  );
}

/**
 * O miolo de Plano e faturas antes da assinatura: o plano preparado pela equipe à esquerda, o teste
 * à direita e o pé sem faturas.
 */
export function PlanoNoTeste({ lado, t, plano, implantacao }: {
  lado: LadoPlanoTeste; t: Datado; plano: PlanoFaturasPortal["assinatura"];
  /** A linha da implantação assistida (CO-08), como no plano de sempre. */
  implantacao?: ReactNode;
}) {
  return (
    <>
      <div className="tg-pt-plano">
        <div>
          <p className="sobretitulo">Plano preparado pela equipe do T3jus</p>
          {plano ? (
            <>
              <p className="tg-plano-nome tg-plano-grande">{plano.plano}</p>
              <p className="tg-preco">
                {brl(plano.precoCentavos)}
                <small>por mês</small>
              </p>
              <p>
                Até <b>{plano.pessoasIncluidas} pessoas</b>, com todas as áreas. Hoje {plano.pessoasAtivas === 1 ? "é" : "são"} <b>{plano.pessoasAtivas}</b>.
              </p>
              {implantacao}
              <p>
                Vence todo dia <b>{plano.diaVencimento}</b> · {plano.forma === "CARNE" ? "carnê, com Pix e boleto em cada parcela" : "Pix ou boleto"}
                {plano.emailCobranca ? (
                  <>
                    {" "}· a fatura chega em <span style={{ overflowWrap: "anywhere" }}>{plano.emailCobranca}</span>
                  </>
                ) : null}
                .
              </p>
            </>
          ) : (
            <p>A equipe do T3jus ainda está preparando o seu plano.</p>
          )}
          <p>
            Para mudar o plano antes de assinar, <a href={`mailto:${CONTATO_T3JUS}`}>fale com o T3jus</a>.
          </p>
        </div>
        <LadoTeste lado={lado} t={t} precoCentavos={plano?.precoCentavos ?? null} />
      </div>
      <Pe>{peSemFatura(lado, t)}</Pe>
    </>
  );
}
