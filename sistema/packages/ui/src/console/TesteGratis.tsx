"use client";
// Teste grátis de 7 dias no Console (CO-09, F1.35), telas aprovadas em
// docs/design/aprovadas/teste-gratis (ficha.html?aba=assinatura, estados tg-*; D42, Carol, 27/11/2026):
// o quadro do teste na aba Assinatura, a situação da cobrança e o "Como funciona" do teste, e as
// janelas de prorrogar, liberar, dispensar e confirmar a assinatura. O banco decide quem pode cada
// ação (`acoes` do bloco) e confere de novo; a tela só mostra o motivo a quem não pode. Depois do
// 7º dia, a faixa mostra o prazo dos Termos para encerrar (último dia + 30, F2.23; desenho D50.7,
// Carol, 04/12/2026), só na tela: a guarda curta vale mesmo se o encerramento atrasar (1213).

import { useId, useRef, useState, type ReactNode, type RefObject } from "react";
import {
  COMO_CONFIRMOU, dataDigitada, diaBrasilia, diaComSemana, diaMesTeste, mesPorExtenso, prazoEncerrarTeste, somarDias, type ComoConfirmou, type TesteConsole,
} from "@t3jus/domain";
import { textoDoErro, type ErroApi } from "../api.ts";
import { Icone, type NomeIcone } from "../Icone.tsx";
import { brl, dataBr, type AssinaturaResposta } from "./cobranca.ts";
import { chamarConsole } from "./Moldura.tsx";
import { Aviso, descritoPor, ErroCampo, focarPrimeiroErro, Janela } from "./pecas.tsx";
import {
  antesDepois, diaLongo, diaRelativo, diasDoTeste, fimNovoValido, instante, linhasAvisos, noDia, primeiroNome, selosFicha, textoComo,
  dias as nDias, type SeloTeste,
} from "./teste.ts";
import { hora } from "./tempo.ts";

const MAX = 300;
const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** As ações do teste que pedem a Administração (o banco confere em cada uma). */
export const PODE_PRORROGAR = "console.teste.prorrogar";
export const PODE_CONFIRMAR = "console.assinatura.confirmar";

export type JanelaTeste = "prorrogar" | "liberar" | "dispensar" | "confirmar";

export function Selos({ selos }: { selos: SeloTeste[] }) {
  return (
    <>
      {selos.map((s) => (
        <span key={s.texto} className={s.classe}>
          <Icone nome={s.icone} className="ico" />
          {s.texto}
        </span>
      ))}
    </>
  );
}

// ------------------------------------------------------------------ peças do quadro

function Disco({ classe = "", grande, pequeno, icone }: { classe?: string; grande?: ReactNode; pequeno?: string; icone?: NomeIcone }) {
  return (
    <span className={`tg-disco${classe ? ` ${classe}` : ""}`} aria-hidden="true">
      {icone ? <Icone nome={icone} className="ico" /> : <b>{grande}</b>}
      {pequeno ? <small>{pequeno}</small> : null}
    </span>
  );
}

function Faixa({ classe = "", icone, titulo, children, acoes, prazo }: {
  classe?: string; icone: NomeIcone; titulo: ReactNode; children: ReactNode; acoes?: ReactNode; prazo?: ReactNode;
}) {
  return (
    <div className={`tg-faixa${classe ? ` ${classe}` : ""}`} role="note">
      <Icone nome={icone} className="ico ico-g" />
      <div>
        <h3>{titulo}</h3>
        {prazo ? <div className="tg-prazo">{prazo}</div> : null}
        <p>{children}</p>
      </div>
      {acoes ? <div className="acoes">{acoes}</div> : null}
    </div>
  );
}

function Msg({ children }: { children: ReactNode }) {
  return (
    <p className="permissao tg-msg">
      <Icone nome="cadeado" className="ico" />
      <span>{children}</span>
    </p>
  );
}

type Linha = [ReactNode, ReactNode, string?];
function Dl({ itens }: { itens: (Linha | null | false)[] }) {
  return (
    <dl className="tg-dl">
      {itens.filter((x): x is Linha => !!x).map(([rot, val, c], i) => (
        <div key={i} className={c}>
          <dt>{rot}</dt>
          <dd>{val}</dd>
        </div>
      ))}
    </dl>
  );
}

function Dias({ t }: { t: TesteConsole }) {
  const lista = diasDoTeste(t);
  if (!lista.length) return null;
  const extra = lista.some((d) => d.extra);
  const depois = lista.some((d) => d.estado === "depois");
  const hoje = lista.some((d) => d.estado === "hoje");
  const falta = lista.some((d) => d.estado === "falta");
  return (
    <>
      <ol className="tg-dias" style={{ ["--n" as string]: lista.length }} aria-label="Os dias do teste">
        {lista.map((d) => {
          const dm = diaMesTeste(d.data);
          if (d.estado === "depois") {
            return (
              <li key={d.data} className="depois">
                <span className="q" aria-hidden="true">
                  <Icone nome="cadeado" className="ico" />
                </span>
                <span aria-hidden="true">{dm}</span>
                <span className="sr">{dm}: só consulta</span>
              </li>
            );
          }
          const cls = [d.estado === "passou" ? "feito" : "", d.estado === "hoje" ? "hoje" : "", d.extra ? "extra" : ""].filter(Boolean).join(" ");
          return (
            <li key={d.data} className={cls || undefined}>
              <span className="q" aria-hidden="true">
                {d.n}
              </span>
              <span aria-hidden="true">{d.estado === "hoje" ? <b>hoje</b> : dm}</span>
              <span className="sr">
                Dia {d.n}, {dm}: {d.estado === "hoje" ? "hoje" : d.estado === "passou" ? "passou" : "falta"}
                {d.extra ? ", dia a mais" : ""}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="tg-legenda" aria-hidden="true">
        <span>
          <i className="l-feito" />
          Já passou
        </span>
        {hoje ? (
          <span>
            <i className="l-hoje" />
            Hoje
          </span>
        ) : null}
        {falta || !depois ? (
          <span>
            <i className="l-falta" />
            Falta
          </span>
        ) : null}
        {extra ? (
          <span>
            <i className="l-extra" />
            Dia a mais (prorrogação)
          </span>
        ) : null}
        {depois ? (
          <span>
            <Icone nome="cadeado" className="ico ico-s" />
            Só consulta
          </span>
        ) : null}
      </p>
    </>
  );
}

function Avisos({ t }: { t: TesteConsole }) {
  const linhas = linhasAvisos(t);
  if (!linhas.length) return <>Ainda nenhum.</>;
  return (
    <ul className="tg-avisos">
      {linhas.map((l, i) => (
        <li key={i} className={l.feito ? undefined : "prev"}>
          <Icone nome={l.feito ? "check" : "relogio"} className="ico" />
          <span>
            <b>{l.rotulo}</b> · {l.texto}
            <span className="sr">{l.feito ? ": enviado" : ": previsto"}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** "Marina Ribeiro, sócio dono" ou "…, sócio". */
function quemEntrou(t: TesteConsole): string {
  const p = t.primeiroAcesso;
  if (!p?.por) return "um sócio";
  return `${p.por}, ${t.socioDono && t.socioDono.id === p.porId ? "sócio dono" : "sócio"}`;
}

function linhaPedido(t: TesteConsole, acabou: boolean): Linha {
  const p = t.pedido;
  if (!p) return ["Pedido no Portal", acabou ? "Não pediu para assinar." : "Ainda não pediu para assinar."];
  return [
    "Pedido no Portal",
    <>
      {instante(p.em)}
      <small>{p.por ?? "O sócio"} apertou “Quero assinar”. O sino avisou a Administração, a Implantação e o Financeiro.</small>
      {p.recado ? <span className="tg-motivo">“{p.recado}”</span> : null}
    </>,
  ];
}

export interface QuadroProps {
  id: string;
  nome: string;
  t: TesteConsole;
  r: AssinaturaResposta;
  permissoes: string[];
  /** O primeiro sócio convidado, para o teste previsto. */
  convite: { nome: string; em: string } | null;
  abrir: (j: JanelaTeste) => void;
  preparar?: () => void;
}

/** O quadro do teste na aba Assinatura (desenho, estados tg-previsto a tg-liberar). */
export function QuadroTeste({ id, nome, t, r, permissoes, convite, abrir, preparar }: QuadroProps) {
  const ids = useId();
  const pode = (a: string) => permissoes.includes(a);
  const adm = pode(PODE_PRORROGAR);
  const preparada = t.assinaturaPreparada;
  const s = t.situacao;
  const selos = selosFicha(t);

  const bConfirmar = (
    <button className="btn btn-pri" type="button" onClick={() => abrir("confirmar")}>
      <Icone nome="assinar" className="ico" />
      Confirmar a assinatura
    </button>
  );
  const bProrrogar = (texto: string) => (
    <button className="btn btn-sec" type="button" onClick={() => abrir("prorrogar")}>
      <Icone nome="mais-dias" className="ico" />
      {texto}
    </button>
  );
  const bDispensar = (
    <button className="btn btn-fantasma" type="button" onClick={() => abrir("dispensar")}>
      <Icone nome="dispensar" className="ico" />
      Dispensar o teste
    </button>
  );
  const bPreparar = (pri: boolean) =>
    preparar ? (
      <button className={pri ? "btn btn-pri" : "btn btn-sec"} type="button" onClick={preparar}>
        <Icone nome="planos" className="ico" />
        Preparar a assinatura
      </button>
    ) : null;
  const msgConf = !pode(PODE_CONFIRMAR) && preparada ? <Msg>Confirmar a assinatura é com a Administração ou o Financeiro.</Msg> : null;
  const msgPreparar = !preparada && !preparar ? <Msg>Preparar a assinatura é com a Administração ou o Financeiro. Sem ela, não há o que confirmar.</Msg> : null;
  const msgAdm = !adm ? <Msg>Prorrogar, liberar e dispensar o teste é com a Administração, sempre com motivo.</Msg> : null;

  const acoes = (...itens: ReactNode[]) => (itens.some(Boolean) ? <div className="tg-acoes">{itens}</div> : null);

  // O prazo dos Termos para encerrar o teste que acabou sem assinatura (F2.23, D50.7).
  const pz = s === "ACABOU" && t.fim ? prazoEncerrarTeste(t.fim, t.hoje) : null;
  const diasVencido = pz ? `${pz.diasVencido} ${pz.diasVencido === 1 ? "dia" : "dias"}` : "";

  // A faixa do pedido "Quero assinar" (tg-quer-assinar), com o prazo depois do 7º dia (D50.7, c e d).
  const pedido = t.pedido && (s === "EM_TESTE" || s === "ACABOU") ? t.pedido : null;
  const quemPediu = primeiroNome(pedido?.por) ?? "o sócio";
  const faixaPedido = pedido ? (
    <Faixa icone="assinar" titulo={`${pedido.por ?? "O sócio"} pediu para assinar · ${quandoPedido(pedido.em, t.hoje)}, às ${hora(pedido.em)}, pelo Portal`}
      acoes={t.acoes.confirmar ? bConfirmar : undefined}
      prazo={pz ? (
        pz.vencido ? (
          <span className="selo selo-urgente">
            <Icone nome="alerta" className="ico" />
            Prazo dos Termos vencido em {dataBr(pz.prazo)}
          </span>
        ) : (
          <span className="selo selo-atencao">
            <Icone nome="relogio" className="ico" />
            Confirmar ou encerrar até {dataBr(pz.prazo)} · prazo dos Termos
          </span>
        )
      ) : undefined}>
      {pz?.vencido
        ? `A assinatura ainda não foi confirmada. Confirme hoje com ${pedido.por ?? quemPediu} ou encerre como fim de contrato: a guarda fica certa nos dois casos.`
        : `${preparada
          ? `A assinatura já está preparada${r.assinatura ? ` (plano ${r.assinatura.plano.nome})` : ""}. Confirme com ${quemPediu} a forma de pagamento e o e-mail de cobrança, e depois confirme aqui.`
          : `A assinatura ainda não foi preparada. Prepare o plano, o dia e a forma com ${quemPediu}, e depois confirme aqui.`}${pz ? " Se não houver assinatura até o prazo, encerre como fim de contrato." : ""}`}
    </Faixa>
  ) : null;

  let disco: ReactNode;
  let titulo: ReactNode;
  let sub: ReactNode;
  let tira: ReactNode = null;
  let dados: ReactNode;
  let barra: ReactNode = null;
  let faixa: ReactNode = faixaPedido;

  if (s === "PREVISTO") {
    disco = <Disco classe="tg-d-prev" icone="ampulheta" />;
    titulo = "Previsto";
    sub = (
      <>
        Começa quando um sócio entrar no Portal pela primeira vez.
        {convite ? (
          <>
            {" "}
            <b>{convite.nome}</b> foi convidado em {dataBr(convite.em)} e ainda não entrou.
          </>
        ) : null}
      </>
    );
    tira = (
      <>
        <ol className="tg-dias" style={{ ["--n" as string]: 7 }} aria-label="Os 7 dias do teste, ainda sem data">
          {Array.from({ length: 7 }, (_, i) => (
            <li key={i}>
              <span className="q" aria-hidden="true">
                {i + 1}
              </span>
              <span aria-hidden="true">{i === 0 ? "1º acesso" : "—"}</span>
              <span className="sr">
                Dia {i + 1}
                {i === 0 ? ", o dia do primeiro acesso" : ""}
              </span>
            </li>
          ))}
        </ol>
        {t.seEntrarHojeVaiAte ? (
          <p className="tg-legenda">
            <span>
              Se {primeiroNome(convite?.nome) ?? "um sócio"} entrar hoje, a qualquer hora, o teste vai até <b>&nbsp;{diaComSemana(t.seEntrarHojeVaiAte)}</b>.
            </span>
          </p>
        ) : null}
      </>
    );
    dados = (
      <Dl itens={[
        ["Cadastrado com teste", <>Sim, em {dataBr(t.cadastradoEm)}<small>a chave do teste estava ligada no dia do cadastro</small></>],
        convite ? ["Sócio convidado", <>{convite.nome}<small>convite enviado em {dataBr(convite.em)}</small></>] : ["Sócio convidado", "Nenhum ainda"],
        ["No primeiro acesso", `${primeiroNome(convite?.nome) ?? "O sócio"} recebe um e-mail e um aviso no sino com o último dia do teste.`, "inteira"],
      ]} />
    );
    barra = acoes(t.acoes.dispensar ? bDispensar : null, !adm ? <Msg>Dispensar o teste é com a Administração, sempre com motivo. Serve para pilotos e fundadores.</Msg> : null);
  } else if (s === "EM_TESTE") {
    const ult = t.prorrogacoes.at(-1);
    disco = <Disco grande={t.diaAtual} pequeno={`de ${t.totalDias}`} />;
    titulo = `Em teste até ${diaComSemana(t.fim!)}`;
    const faltam = t.faltamDias ?? 0;
    sub = t.prorrogado && ult ? (
      <>
        Prorrogado por {ult.por ?? "alguém da equipe"} em {dataBr(ult.em)}, às {hora(ult.em)}. {faltam === 1 ? "Falta" : "Faltam"} <b>{nDias(faltam)}</b>, contando hoje.
      </>
    ) : (
      <>
        {faltam === 1 ? "Falta" : "Faltam"} <b>{nDias(faltam)}</b>, contando hoje.{" "}
        {t.liberacao ? `Começou na liberação de ${t.liberacao.por ?? "alguém da Administração"}.` : `Começou no primeiro acesso de ${t.primeiroAcesso?.por ?? "um sócio"}.`}
      </>
    );
    tira = <Dias t={t} />;
    dados = (
      <Dl itens={[
        t.primeiroAcesso ? ["Primeiro acesso", <>{instante(t.primeiroAcesso.em)}<small>{quemEntrou(t)}</small></>] : null,
        ["Último dia", <>{diaLongo(t.fim!)}{t.prorrogado && t.fimOriginal ? <small>era {diaComSemana(t.fimOriginal)}/{t.fimOriginal.slice(0, 4)}</small> : null}</>],
        t.prorrogado && ult ? ["Motivo da prorrogação", <span key="motivo" className="tg-motivo" style={{ margin: 0 }}>“{ult.motivo}”</span>, "inteira"] : null,
        ["Sem assinatura, só consulta a partir de", <>{diaLongo(t.soConsultaDesde!)}, à 0h{t.prorrogado ? null : <small>horário de Brasília, o mesmo da Bahia</small>}</>],
        linhaPedido(t, false),
        ["Avisos ao sócio dono", <Avisos key="avisos" t={t} />, "inteira"],
      ]} />
    );
    barra = acoes(
      !pedido && t.acoes.confirmar ? bConfirmar : null,
      !preparada ? bPreparar(true) : null,
      t.acoes.prorrogar ? bProrrogar(t.prorrogado ? "Prorrogar de novo" : "Prorrogar") : null,
      t.acoes.dispensar ? bDispensar : null,
      msgAdm,
      pedido ? null : msgConf,
      msgPreparar,
    );
  } else if (s === "ACABOU") {
    const d = t.diasSoConsulta ?? 0;
    disco = <Disco classe="tg-d-urg" grande={d} pequeno={d === 1 ? "dia" : "dias"} />;
    titulo = `Acabou sem assinar ${noDia(t.fim!)}`;
    sub = `Há ${nDias(d)} o Portal da ${nome} está só para consulta: a equipe vê e baixa tudo, mas não cria nem muda nada. A demora em decidir não dá mais dias.`;
    tira = <Dias t={t} />;
    dados = (
      <Dl itens={[
        t.primeiroAcesso ? ["Primeiro acesso", <>{instante(t.primeiroAcesso.em)}<small>{quemEntrou(t)}</small></>] : null,
        ["Último dia", diaLongo(t.fim!)],
        ["Só consulta desde", `${diaLongo(t.soConsultaDesde!)}, à 0h`],
        linhaPedido(t, true),
        ["Avisos ao sócio dono", <Avisos key="avisos" t={t} />, "inteira"],
      ]} />
    );
    faixa = faixaPedido ?? (
      <Faixa classe="tg-f-urg" icone="alerta"
        titulo={pz?.vencido
          ? `O prazo dos Termos para encerrar passou em ${dataBr(pz.prazo)}. Encerre como fim de contrato.`
          : `O teste acabou em ${diaMesTeste(t.fim!)} sem assinatura. Proposta: encerrar como fim de contrato.`}
        prazo={pz ? (
          pz.vencido ? (
            <span className="selo selo-urgente">
              <Icone nome="alerta" className="ico" />
              Prazo vencido há {diasVencido}
            </span>
          ) : (
            <span className="selo selo-atencao">
              <Icone nome="relogio" className="ico" />
              Encerrar até {dataBr(pz.prazo)} · prazo dos Termos
            </span>
          )
        ) : undefined}
        acoes={pode("console.contrato.encerrar") ? (
          <a className="btn btn-pri" href={`/clientes/${id}/contrato?encerrar=1`}>
            <Icone nome="fim" className="ico" />
            Encerrar o contrato
          </a>
        ) : undefined}>
        {pz?.vencido ? (
          <>
            O teste acabou em {diaMesTeste(t.fim!)} sem assinatura, e os Termos (5.4) pedem o encerramento em até 30 dias. A guarda continua certa: ao encerrar, os
            dados ficam guardados 12 meses depois de o acesso fechar. Se o escritório ainda quiser assinar, prorrogue: a escrita volta na hora.
          </>
        ) : (
          <>
            Ao encerrar, com o motivo “teste não assinado”, o escritório tem 30 dias para consultar e baixar os dados, com os e-mails do fim, e depois o acesso fecha.
            Os dados ficam guardados 12 meses depois disso. Se o escritório ainda quiser assinar, prorrogue: a escrita volta na hora.
          </>
        )}
      </Faixa>
    );
    barra = acoes(
      !pedido && t.acoes.confirmar ? bConfirmar : null,
      t.acoes.prorrogar ? bProrrogar("Prorrogar e devolver a escrita") : null,
      !preparada ? bPreparar(false) : null,
      !adm ? <Msg>Encerrar e prorrogar é com a Administração, sempre com motivo.</Msg> : null,
      pedido ? null : msgConf,
      msgPreparar,
    );
  } else if (s === "ASSINADO") {
    const c = t.confirmacao;
    const segue = t.fim! >= t.hoje;
    disco = <Disco classe="tg-d-ok" icone="check" />;
    titulo = segue ? `Assinado · o teste segue até ${diaMesTeste(t.fim!)}` : `Assinado · o teste acabou em ${diaMesTeste(t.fim!)}`;
    sub = c ? (
      <>
        Confirmada {diaRelativo(c.em, t.hoje) === "hoje" ? "hoje, " : "em "}
        {dataBr(c.em)}, às {hora(c.em)}, por {c.por ?? "alguém da equipe"}.
        {segue ? ` Até ${diaComSemana(t.fim!).split("-")[0]!.split(",")[0]}, a equipe da ${nome} usa tudo como no teste.` : ""}
      </>
    ) : "Assinatura confirmada.";
    tira = <Dias t={t} />;
    const cb = t.cobranca;
    dados = (
      <Dl itens={[
        c ? ["Como confirmou", <>{textoComo(c.como)}{c.detalhe ? <span className="tg-motivo">“{c.detalhe}”</span> : null}</>, "inteira"] : null,
        cb ? ["A cobrança começa", <>{diaLongo(cb.comecaEm)}<small>{t.fim && cb.comecaEm === somarDias(t.fim, 1) ? "o dia seguinte ao fim do teste" : "o dia da confirmação"}</small></>] : null,
        cb ? ["Primeira fatura", <>{maiuscula(mesPorExtenso(cb.primeiraCompetencia))}{cb.primeiroVencimento ? `, vence em ${dataBr(cb.primeiroVencimento)}` : ""}<small>emitida em {dataBr(cb.primeiraEmitidaEm)}</small></>] : null,
        ["Avisos ao sócio dono", <Avisos key="avisos" t={t} />, "inteira"],
      ]} />
    );
  } else if (s === "DISPENSADO") {
    const dsp = t.dispensa;
    const c = t.confirmacao;
    const cb = t.cobranca;
    const antes = !t.primeiroAcesso || (dsp && t.primeiroAcesso.em > dsp.em);
    disco = <Disco classe="tg-d-neutro" icone="dispensar" />;
    titulo = "Teste dispensado";
    sub = dsp ? `Por ${dsp.por ?? "alguém da Administração"} em ${dataBr(dsp.em)}${antes ? ", antes do primeiro acesso" : ""}.` : "Sem teste: a cobrança começa na confirmação da assinatura.";
    dados = (
      <Dl itens={[
        dsp ? ["Motivo", <span key="motivo" className="tg-motivo" style={{ margin: 0 }}>“{dsp.motivo}”</span>, "inteira"] : null,
        ["Assinatura confirmada", c ? <>{dataBr(c.em)}, por {c.por ?? "alguém da equipe"}<small>{textoComo(c.como).toLowerCase()}</small>{c.detalhe ? <span className="tg-motivo">“{c.detalhe}”</span> : null}</> : "Ainda não."],
        cb?.confirmada
          ? ["A cobrança começou", <>{dataBr(cb.comecaEm)}, na confirmação<small>sem teste, não há dias grátis</small></>]
          : ["A cobrança começa", <>No dia da confirmação<small>sem teste, não há dias grátis</small></>],
        ["Primeiro acesso", t.primeiroAcesso ? <>{instante(t.primeiroAcesso.em)}<small>{t.primeiroAcesso.por ?? "Um sócio"}; marca só o dia 1 da implantação</small></> : "Ainda ninguém entrou no Portal."],
        cb?.confirmada ? ["Primeira fatura", `${maiuscula(mesPorExtenso(cb.primeiraCompetencia))}${cb.primeiroVencimento ? `, vence em ${dataBr(cb.primeiroVencimento)}` : ""}`] : null,
      ]} />
    );
    // Sem a confirmação, o dispensado ainda precisa dela para começar a cobrar.
    barra = acoes(t.acoes.confirmar ? bConfirmar : null, !preparada ? bPreparar(true) : null, c ? null : msgConf, c ? null : msgPreparar);
  } else {
    // REPETIDO
    const ant = t.testeAnterior;
    const quem = t.primeiroAcesso?.por ?? "O sócio";
    disco = <Disco classe="tg-d-rep" icone="repetido" />;
    titulo = "Esperando a decisão da Administração";
    sub = "O teste não começa sozinho quando a pessoa já teve outro.";
    const periodo = ant?.inicio && ant.fim ? `de ${diaMesTeste(ant.inicio)} a ${dataBr(ant.fim)}` : null;
    dados = (
      <Dl itens={[
        t.primeiroAcesso ? ["Primeiro acesso", <>{instante(t.primeiroAcesso.em)}<small>{quemEntrou(t)}</small></>] : null,
        ant ? ["Teste anterior", <>{ant.nome ?? "Outro escritório"}<small>sócio{periodo ? ` · teste ${periodo}` : ""}{ant.contratoFimEm ? ` · encerrada em ${dataBr(ant.contratoFimEm)}` : ""}</small></>] : null,
        ["Como o T3jus percebeu", "A mesma pessoa, com o mesmo cadastro, já foi sócia de um escritório que teve teste.", "inteira"],
        [`O que ${primeiroNome(quem)} vê no Portal`, `Só consulta, com “A equipe do T3jus está liberando o seu acesso.” ${primeiroNome(quem)} não vê o motivo.`, "inteira"],
      ]} />
    );
    const quando = t.primeiroAcesso ? `${diaRelativo(t.primeiroAcesso.em, t.hoje) ?? `em ${dataBr(t.primeiroAcesso.em)}`} às ${hora(t.primeiroAcesso.em)}` : null;
    faixa = (
      <Faixa classe="tg-f-amb" icone="repetido" titulo={`${quem} já teve um teste no T3jus`}
        acoes={t.acoes.liberar || t.acoes.dispensar ? (
          <>
            {t.acoes.liberar ? (
              <button className="btn btn-pri" type="button" onClick={() => abrir("liberar")}>
                <Icone nome="ampulheta" className="ico" />
                Liberar o teste
              </button>
            ) : null}
            {t.acoes.dispensar ? (
              <button className="btn btn-sec" type="button" onClick={() => abrir("dispensar")}>
                <Icone nome="dispensar" className="ico" />
                Dispensar o teste
              </button>
            ) : null}
          </>
        ) : undefined}>
        {primeiroNome(quem)} foi sócio da {ant?.nome ?? "outro escritório"}, que fez o teste{periodo ? ` ${periodo}` : ""}
        {ant?.contratoFimEm ? ` e foi encerrada em ${dataBr(ant.contratoFimEm)}` : ""}. Por isso, o teste da {nome} não começou: desde o primeiro acesso
        {quando ? `, ${quando},` : ""} o Portal está só para consulta, até a Administração decidir.
      </Faixa>
    );
    barra = acoes(msgAdm);
  }

  return (
    <section className="folha tg-quadro" aria-labelledby={`${ids}-t`}>
      {faixa}
      <div className="tg-q-topo">
        {disco}
        <div>
          <p className="sobretitulo">Teste grátis de 7 dias</p>
          <h2 id={`${ids}-t`}>{titulo}</h2>
          <p className="sub">{sub}</p>
        </div>
        <span className="tg-cab-selo">
          <Selos selos={selos} />
        </span>
      </div>
      {tira}
      {dados}
      {barra}
    </section>
  );
}

/** "ontem, 01/12" ou "28/11": o dia do pedido na faixa (tg-quer-assinar). */
function quandoPedido(iso: string, hoje: string): string {
  const rel = diaRelativo(iso, hoje);
  return `${rel ? `${rel}, ` : ""}${diaMesTeste(diaBrasilia(iso))}`;
}

// ------------------------------------------------------------------ a lateral

/** "Situação da cobrança" enquanto o teste não virou cobrança (desenho, coluna da direita). */
export function SituacaoTeste({ t, r }: { t: TesteConsole; r: AssinaturaResposta }) {
  const ids = useId();
  const cb = t.cobranca;
  const s = t.situacao;
  let selo: SeloTeste = selosFicha(t)[0]!;
  let grande: ReactNode = null;
  let texto: ReactNode;
  if (s === "PREVISTO") {
    texto = "Nenhuma fatura. A cobrança só começa depois do teste e da assinatura confirmada.";
  } else if (s === "EM_TESTE") {
    if (!t.prorrogado) selo = { ...selo, texto: "Em teste" };
    grande = (
      <>
        <p className="tg-grande">Nenhuma fatura</p>
        {t.prorrogado ? null : <p>Durante o teste, nada é cobrado, mesmo com a assinatura confirmada.</p>}
      </>
    );
    texto = cb ? (
      <>
        Se a assinatura for {t.assinaturaPreparada ? "" : "preparada e "}confirmada até {diaComSemana(t.fim!)}, a cobrança começa em <b>{dataBr(cb.comecaEm)}</b> e a primeira
        mensalidade é a de <b>{mesPorExtenso(cb.primeiraCompetencia)}</b>.
      </>
    ) : "Nenhuma fatura durante o teste.";
  } else if (s === "ACABOU") {
    grande = <p className="tg-grande">Nenhuma fatura</p>;
    texto = "Sem assinatura, nada é cobrado. Se o escritório assinar agora, a cobrança começa no dia da confirmação.";
  } else if (s === "REPETIDO") {
    texto = "Nenhuma fatura. Liberado, o teste começa no dia da decisão; dispensado, a cobrança começa na confirmação da assinatura.";
  } else if (s === "DISPENSADO") {
    texto = "Nenhuma fatura. A cobrança começa no dia em que a assinatura for confirmada, e a primeira mensalidade é a do mês seguinte.";
  } else {
    selo = { classe: "selo selo-assinado", icone: "check", texto: "Assinado" };
    grande = r.valores && r.assinatura?.precoCentavos !== undefined ? <p className="tg-grande">{brl(r.assinatura.precoCentavos)}</p> : null;
    texto = cb ? (
      <>
        A primeira fatura, de <b>{mesPorExtenso(cb.primeiraCompetencia)}</b>, é emitida em <b>{dataBr(cb.primeiraEmitidaEm)}</b>
        {cb.primeiroVencimento ? (
          <>
            {" "}
            e vence em <b>{dataBr(cb.primeiroVencimento)}</b>
          </>
        ) : null}
        .
      </>
    ) : "A cobrança começa depois do teste.";
  }
  return (
    <section className="folha" aria-labelledby={`${ids}-s`}>
      <div className="folha-cab" style={{ paddingBottom: 6 }}>
        <h2 id={`${ids}-s`} style={{ fontSize: 20 }}>
          Situação da cobrança
        </h2>
      </div>
      <div className="tg-situ">
        <p>
          <Selos selos={[selo]} />
        </p>
        {grande}
        <p>{texto}</p>
      </div>
    </section>
  );
}

/** "Como funciona · O teste grátis." (desenho, em todos os estados do teste). */
export function ComoFuncionaTeste() {
  const ids = useId();
  return (
    <section className="explica campo-ambar" aria-labelledby={`${ids}-c`}>
      <p className="sobretitulo">Como funciona</p>
      <h2 id={`${ids}-c`}>O teste grátis.</h2>
      <ul>
        <li>
          <Icone nome="ampulheta" className="ico" />
          <span>7 dias, contados do primeiro acesso de um sócio ao Portal. O dia 1 é o dia desse acesso, a qualquer hora.</span>
        </li>
        <li>
          <Icone nome="fatura" className="ico" />
          <span>Nenhuma fatura no teste, mesmo assinando antes. A cobrança começa no dia seguinte ao fim, e a primeira mensalidade é a do mês seguinte.</span>
        </li>
        <li>
          <Icone nome="cadeado" className="ico" />
          <span>No 8º dia sem assinatura, o Portal fica só para consulta: o escritório vê e baixa tudo. Nada é apagado.</span>
        </li>
        <li>
          <Icone nome="mais-dias" className="ico" />
          <span>Mais dias, teste repetido e dispensa ficam com a Administração, sempre com motivo.</span>
        </li>
      </ul>
    </section>
  );
}

// ------------------------------------------------------------------ as janelas

type Falha = { tipo: "conflito"; quem: string | null; em: string | null } | { tipo: "erro"; erro: ErroApi };
type Campo = "fim" | "motivo" | "detalhe" | "como";

/** "Falta uma informação." ou "Faltam duas informações." (desenho, tg-*-erros). */
export function faltamInformacoes(n: number): { titulo: string; texto: string } {
  const numero = ["", "uma", "duas", "três", "quatro"][n] ?? String(n);
  return n === 1
    ? { titulo: "Falta uma informação.", texto: "Confira o campo destacado." }
    : { titulo: `Faltam ${numero} informações.`, texto: "Confira os campos destacados." };
}

/** A resposta do servidor: o conflito de versão (PT-19), os campos recusados ou o motivo. */
function lerFalha(r: { status: number; erro: ErroApi }): { falha: Falha | null; campos: Campo[] } {
  if (r.status === 409) {
    const d = r.erro.detalhes ?? {};
    return { falha: { tipo: "conflito", quem: typeof d.quem === "string" ? d.quem : null, em: typeof d.em === "string" ? d.em : null }, campos: [] };
  }
  const campos = Array.isArray(r.erro.detalhes?.campos) ? (r.erro.detalhes.campos as string[]).filter((c): c is Campo => ["fim", "motivo", "detalhe", "como"].includes(c)) : [];
  if (campos.length) return { falha: null, campos };
  return { falha: { tipo: "erro", erro: r.erro }, campos: [] };
}

function AvisoFalha({ falha }: { falha: Falha }) {
  return (
    <Aviso tom="urgencia" titulo="Não deu para fazer agora.">
      {falha.tipo === "conflito"
        ? `${falha.quem ?? "Outra pessoa"} mudou este teste${falha.em ? ` às ${hora(falha.em)}` : ""}. Feche e confira antes de tentar de novo.`
        : textoDoErro(falha.erro)}
    </Aviso>
  );
}

function CampoTexto({ id, rotulo, valor, mudar, ajuda, erro, foco }: {
  id: string; rotulo: string; valor: string; mudar: (v: string) => void; ajuda: string; erro: string | null; foco?: boolean;
}) {
  return (
    <div className="campo">
      <div className="fc-rot">
        <label htmlFor={id}>{rotulo}</label>
        <span className="fc-contador" id={`${id}-c`}>
          {valor.length} de {MAX} caracteres
        </span>
      </div>
      <textarea className="entrada" id={id} rows={3} maxLength={MAX} value={valor} onChange={(e) => mudar(e.target.value)} data-foco={foco || undefined}
        aria-required="true" aria-invalid={erro ? true : undefined} aria-describedby={descritoPor(erro && `${id}-e`, `${id}-a`, `${id}-c`)} />
      {erro ? <ErroCampo id={`${id}-e`}>{erro}</ErroCampo> : null}
      <p className="ajuda" id={`${id}-a`}>
        {ajuda}
      </p>
    </div>
  );
}

function useEnvio(caminho: string, corpo: RefObject<HTMLDivElement | null>, aoFeito: (dados: Record<string, unknown>) => void) {
  const [enviando, setEnviando] = useState(false);
  const [falha, setFalha] = useState<Falha | null>(null);
  const [servidor, setServidor] = useState<Campo[]>([]);
  async function enviar(dados: Record<string, unknown>) {
    setFalha(null);
    setServidor([]);
    setEnviando(true);
    const r = await chamarConsole<Record<string, unknown>>(caminho, { corpo: dados });
    setEnviando(false);
    if (r.ok) return aoFeito(r.dados);
    const l = lerFalha(r);
    setFalha(l.falha);
    setServidor(l.campos);
    if (l.campos.length) focarPrimeiroErro(corpo.current);
  }
  return { enviando, falha, servidor, enviar };
}

function Pe({ aoFechar, enviando, icone, texto, focoCancelar }: { aoFechar: () => void; enviando: boolean; icone: NomeIcone; texto: string; focoCancelar?: boolean }) {
  return (
    <>
      <button className="btn btn-fantasma" type="button" onClick={aoFechar} disabled={enviando} data-foco={focoCancelar || undefined}>
        Cancelar
      </button>
      <button className="btn btn-pri" type="submit" aria-busy={enviando || undefined}>
        <Icone nome={icone} className="ico" />
        {enviando ? "Enviando…" : texto}
      </button>
    </>
  );
}

export interface JanelaProps {
  id: string;
  nome: string;
  t: TesteConsole;
  aoFechar: () => void;
  aoFeito: (dados: Record<string, unknown>) => void;
}

/** Prorrogar o teste (tg-prorrogar e tg-prorrogar-erros): a data do novo último dia e o motivo. */
export function JanelaProrrogar({ id, nome, t, aoFechar, aoFeito }: JanelaProps) {
  const ids = useId();
  const [data, setData] = useState("");
  const [motivo, setMotivo] = useState("");
  const [erros, setErros] = useState<Set<Campo>>(new Set());
  const corpo = useRef<HTMLDivElement>(null);
  const e = useEnvio(`/v1/clientes/${id}/teste/prorrogar`, corpo, aoFeito);
  const novo = dataDigitada(data);
  const valido = fimNovoValido(novo, t);
  const ad = valido ? antesDepois(t, novo) : null;
  const marcados = new Set<Campo>([...erros, ...e.servidor]);

  function enviar() {
    const x = new Set<Campo>();
    if (!valido) x.add("fim");
    if (!motivo.trim()) x.add("motivo");
    setErros(x);
    if (x.size) return focarPrimeiroErro(corpo.current);
    void e.enviar({ versao: t.versao, fim: novo, motivo: motivo.trim() });
  }

  const n = marcados.size;
  return (
    <Janela id={`${ids}-j`} aberta aoFechar={aoFechar} sobretitulo={`Teste grátis · ${nome}`} titulo="Prorrogar o teste" descricao={`${ids}-d`} aoEnviar={enviar}
      pe={<Pe aoFechar={aoFechar} enviando={e.enviando} icone="mais-dias" texto={ad ? `Prorrogar até ${ad.novo.dia}` : "Prorrogar"} />}>
      <div ref={corpo} style={{ display: "contents" }}>
        <p id={`${ids}-d`}>Só a Administração prorroga, sempre com motivo. Dá para prorrogar também depois do fim, enquanto o contrato não for encerrado.</p>
        {n ? <Aviso tom="urgencia" titulo={faltamInformacoes(n).titulo}>{faltamInformacoes(n).texto}</Aviso> : e.falha ? <AvisoFalha falha={e.falha} /> : null}
        <div className="campo">
          <label htmlFor={`${ids}-f`}>Novo último dia</label>
          <input className="entrada" id={`${ids}-f`} type="text" inputMode="numeric" autoComplete="off" value={data} onChange={(x) => setData(x.target.value)}
            data-foco aria-required="true" aria-invalid={marcados.has("fim") || undefined}
            aria-describedby={descritoPor(marcados.has("fim") && `${ids}-f-e`, `${ids}-f-a`)} />
          {marcados.has("fim") ? <ErroCampo id={`${ids}-f-e`}>Escolha um dia depois de {diaComSemana(t.fim!)}/{t.fim!.slice(0, 4)}, o último dia de hoje.</ErroCampo> : null}
          <p className="ajuda" id={`${ids}-f-a`}>
            Depois de {dataBr(t.fim!)}. O Portal só trava à 0h do dia seguinte.
          </p>
        </div>
        {ad ? (
          <div className="tg-antes-depois">
            <div>
              <small>Hoje</small>
              <strong>{ad.hoje.dia}</strong>
              <span>
                {ad.hoje.semana} · {ad.hoje.total} dias
              </span>
            </div>
            <span className="seta" aria-hidden="true">
              <Icone nome="seta" className="ico" />
            </span>
            <div className="novo">
              <small>Com a prorrogação</small>
              <strong>{ad.novo.dia}</strong>
              <span>
                {ad.novo.semana} · {ad.novo.total} dias
              </span>
            </div>
          </div>
        ) : null}
        <CampoTexto id={`${ids}-m`} rotulo="Motivo" valor={motivo} mudar={setMotivo} ajuda="Fica no histórico interno, com o fim de antes e o novo. O escritório não vê."
          erro={marcados.has("motivo") ? "Escreva o motivo. Toda prorrogação precisa de um." : null} />
        {ad ? (
          <ul className="tg-oque">
            <li>
              <Icone nome="sino" className="ico" />
              <span>Os avisos do fim saem de novo para a data nova: “faltam 3 dias” em {ad.acabando} e “último dia” em {ad.novo.dia}.</span>
            </li>
            <li>
              <Icone nome="fatura" className="ico" />
              <span>Se a assinatura for confirmada, a cobrança passa a começar em {ad.cobranca}.</span>
            </li>
          </ul>
        ) : null}
      </div>
    </Janela>
  );
}

/** Liberar o teste repetido (tg-liberar): começa hoje, como se fosse o primeiro acesso. */
export function JanelaLiberar({ id, nome, t, aoFechar, aoFeito }: JanelaProps) {
  const ids = useId();
  const [motivo, setMotivo] = useState("");
  const [erro, setErro] = useState(false);
  const corpo = useRef<HTMLDivElement>(null);
  const e = useEnvio(`/v1/clientes/${id}/teste/liberar`, corpo, aoFeito);
  const quem = primeiroNome(t.primeiroAcesso?.por) ?? "o sócio";
  const avisa = t.socioDono?.nome ?? t.primeiroAcesso?.por ?? "O sócio dono";
  const marcado = erro || e.servidor.includes("motivo");
  function enviar() {
    setErro(!motivo.trim());
    if (!motivo.trim()) return focarPrimeiroErro(corpo.current);
    void e.enviar({ versao: t.versao, motivo: motivo.trim() });
  }
  return (
    <Janela id={`${ids}-j`} aberta aoFechar={aoFechar} sobretitulo={`Teste grátis · ${nome}`} titulo="Liberar o teste repetido" descricao={`${ids}-d`} aoEnviar={enviar}
      pe={<Pe aoFechar={aoFechar} enviando={e.enviando} icone="ampulheta" texto="Liberar o teste" />}>
      <div ref={corpo} style={{ display: "contents" }}>
        <p id={`${ids}-d`}>O teste da {nome} começa hoje, como se fosse o primeiro acesso de {quem}.</p>
        {marcado ? <Aviso tom="urgencia" titulo={faltamInformacoes(1).titulo}>{faltamInformacoes(1).texto}</Aviso> : e.falha ? <AvisoFalha falha={e.falha} /> : null}
        <ul className="tg-conta">
          <li>
            <span>Dia 1</span>
            <b>Hoje, {diaComSemana(t.hoje)}/{t.hoje.slice(0, 4)}</b>
          </li>
          <li>
            <span>Último dia</span>
            <b>{diaLongo(somarDias(t.hoje, 6))}</b>
          </li>
          <li>
            <span>O Portal</span>
            <b>Volta a gravar agora</b>
          </li>
        </ul>
        <CampoTexto id={`${ids}-m`} rotulo="Motivo" valor={motivo} mudar={setMotivo} ajuda="Fica no histórico interno. O escritório não vê." foco
          erro={marcado ? "Escreva o motivo. Toda liberação precisa de um." : null} />
        <ul className="tg-oque">
          <li>
            <Icone nome="sino" className="ico" />
            <span>{avisa} recebe agora o e-mail e o aviso do dia 1, com o último dia do teste.</span>
          </li>
        </ul>
      </div>
    </Janela>
  );
}

/** Dispensar o teste (tg-dispensar, alertdialog com o foco em Cancelar). */
export function JanelaDispensar({ id, nome, t, aoFechar, aoFeito, convite }: JanelaProps & { convite: string | null }) {
  const ids = useId();
  const [motivo, setMotivo] = useState("");
  const [erro, setErro] = useState(false);
  const corpo = useRef<HTMLDivElement>(null);
  const e = useEnvio(`/v1/clientes/${id}/teste/dispensar`, corpo, aoFeito);
  const marcado = erro || e.servidor.includes("motivo");
  function enviar() {
    setErro(!motivo.trim());
    if (!motivo.trim()) return focarPrimeiroErro(corpo.current);
    void e.enviar({ versao: t.versao, motivo: motivo.trim() });
  }
  return (
    <Janela id={`${ids}-j`} aberta alerta aoFechar={aoFechar} sobretitulo={`Teste grátis · ${nome}`} titulo={`Dispensar o teste da ${nome}?`} descricao={`${ids}-d`}
      aoEnviar={enviar} pe={<Pe aoFechar={aoFechar} enviando={e.enviando} icone="dispensar" texto="Dispensar o teste" focoCancelar />}>
      <div ref={corpo} style={{ display: "contents" }}>
        <p id={`${ids}-d`}>Para pilotos, fundadores e quem já combinou a assinatura. Depois de dispensado, o teste não começa mais.</p>
        {marcado ? <Aviso tom="urgencia" titulo={faltamInformacoes(1).titulo}>{faltamInformacoes(1).texto}</Aviso> : e.falha ? <AvisoFalha falha={e.falha} /> : null}
        <ul className="tg-oque">
          <li>
            <Icone nome="cadeado" className="ico" />
            <span>
              O Portal não trava no 8º dia.
              {t.situacao === "PREVISTO" ? ` O primeiro acesso de ${primeiroNome(convite) ?? "um sócio"} só marca o dia 1 da implantação.` : ""}
            </span>
          </li>
          <li>
            <Icone nome="fatura" className="ico" />
            <span>A cobrança começa no dia em que a assinatura for confirmada, e a primeira mensalidade é a do mês seguinte.</span>
          </li>
          <li>
            <Icone nome="planos" className="ico" />
            <span>O combinado com pilotos e fundadores fica no desconto da assinatura, e não em dias sem cobrança.</span>
          </li>
        </ul>
        <CampoTexto id={`${ids}-m`} rotulo="Motivo" valor={motivo} mudar={setMotivo} ajuda="Fica no histórico interno e no quadro do teste."
          erro={marcado ? "Escreva o motivo. Toda dispensa precisa de um." : null} />
      </div>
    </Janela>
  );
}

/** Confirmar a assinatura (tg-confirmar e tg-confirmar-erros): como o escritório confirmou e o detalhe. */
export function JanelaConfirmar({ id, nome, t, r, aoFechar, aoFeito }: JanelaProps & { r: AssinaturaResposta }) {
  const ids = useId();
  const a = r.assinatura;
  const [como, setComo] = useState<ComoConfirmou>(t.pedido ? "PORTAL" : "EMAIL");
  const [detalhe, setDetalhe] = useState("");
  const [erro, setErro] = useState(false);
  const corpo = useRef<HTMLDivElement>(null);
  const e = useEnvio(`/v1/clientes/${id}/assinatura/confirmar`, corpo, aoFeito);
  const marcados = new Set<Campo>([...(erro ? (["detalhe"] as Campo[]) : []), ...e.servidor]);
  const cb = t.cobranca;
  const noTeste = t.situacao === "EM_TESTE";
  function enviar() {
    setErro(!detalhe.trim());
    if (!detalhe.trim()) return focarPrimeiroErro(corpo.current);
    void e.enviar({ versao: a?.versao ?? 0, como, detalhe: detalhe.trim() });
  }
  const n = marcados.size;
  return (
    <Janela id={`${ids}-j`} aberta aoFechar={aoFechar} sobretitulo={`Assinatura · ${nome}`} titulo="Confirmar a assinatura" descricao={`${ids}-d`} aoEnviar={enviar}
      pe={<Pe aoFechar={aoFechar} enviando={e.enviando} icone="assinar" texto="Confirmar a assinatura" />}>
      <div ref={corpo} style={{ display: "contents" }}>
        <p id={`${ids}-d`}>
          {noTeste ? "A assinatura fica confirmada agora. A cobrança só começa depois do teste." : "A assinatura fica confirmada agora, e a cobrança começa hoje."}
        </p>
        {n ? <Aviso tom="urgencia" titulo={faltamInformacoes(n).titulo}>{faltamInformacoes(n).texto}</Aviso> : e.falha ? <AvisoFalha falha={e.falha} /> : null}
        <ul className="tg-conta">
          {a ? (
            <li>
              <span>Plano</span>
              <b>
                {a.plano.nome}
                {r.valores && a.precoCentavos !== undefined ? ` · ${brl(a.precoCentavos)} por mês` : ""}
              </b>
            </li>
          ) : null}
          {a ? (
            <li>
              <span>Vencimento e forma</span>
              <b>
                Todo dia {a.diaVencimento}
                {r.valores ? ` · ${a.forma === "PIX" ? "Pix" : a.forma === "BOLETO" ? "Boleto" : "Carnê"}` : ""}
              </b>
            </li>
          ) : null}
          {t.fim && t.situacao !== "DISPENSADO" ? (
            <li>
              <span>Fim do teste</span>
              <b>{diaLongo(t.fim)}</b>
            </li>
          ) : null}
          {cb ? (
            <li>
              <span>A cobrança começa</span>
              <b>{diaLongo(cb.comecaEm)}</b>
            </li>
          ) : null}
          {cb ? (
            <li>
              <span>Primeira fatura</span>
              <b>
                {maiuscula(mesPorExtenso(cb.primeiraCompetencia))}
                {cb.primeiroVencimento ? ` · vence em ${dataBr(cb.primeiroVencimento)}` : ""}
              </b>
            </li>
          ) : null}
        </ul>
        <div className="campo">
          <label htmlFor={`${ids}-como`}>Como o escritório confirmou</label>
          <select className="entrada" id={`${ids}-como`} value={como} onChange={(x) => setComo(x.target.value as ComoConfirmou)}
            aria-invalid={marcados.has("como") || undefined} aria-describedby={marcados.has("como") ? `${ids}-como-e` : undefined}>
            {(Object.keys(COMO_CONFIRMOU) as ComoConfirmou[]).map((k) => (
              <option key={k} value={k}>
                {COMO_CONFIRMOU[k]}
              </option>
            ))}
          </select>
          {marcados.has("como") ? <ErroCampo id={`${ids}-como-e`}>Escolha como o escritório confirmou.</ErroCampo> : null}
        </div>
        <CampoTexto id={`${ids}-det`} rotulo="O que foi combinado" valor={detalhe} mudar={setDetalhe} foco
          ajuda="Por exemplo: com quem falou, quando e o que ficou acertado. Só a equipe T3jus vê."
          erro={marcados.has("detalhe") ? "Escreva o que foi combinado com o escritório. Isso fica no histórico." : null} />
        <ul className="tg-oque">
          <li>
            <Icone nome="fatura" className="ico" />
            <span>
              {noTeste && cb ? (
                <>
                  <b>Nenhuma fatura sai durante o teste.</b> A primeira é emitida em {diaMesTeste(cb.primeiraEmitidaEm)}, a de {mesPorExtenso(cb.primeiraCompetencia, true)}.
                </>
              ) : cb ? (
                <>
                  <b>A cobrança começa hoje.</b> A primeira fatura é a de {mesPorExtenso(cb.primeiraCompetencia, true)}.
                </>
              ) : (
                <b>Nenhuma fatura sai durante o teste.</b>
              )}
            </span>
          </li>
          <li>
            <Icone nome="sino" className="ico" />
            <span>Os avisos de fim do teste param. No Portal, a faixa do teste muda para “Assinatura confirmada”.</span>
          </li>
          <li>
            <Icone nome="historico" className="ico" />
            <span>Fica no histórico, com o seu nome, o jeito que o escritório confirmou e o detalhe.</span>
          </li>
        </ul>
      </div>
    </Janela>
  );
}

/** O aviso de feito de cada ação (o desenho traz o da confirmação; os outros seguem o mesmo jeito). */
export function avisoFeito(j: JanelaTeste, t: TesteConsole | null, nome: string): { titulo: string; texto: string } {
  if (j === "confirmar") {
    const c = t?.cobranca?.comecaEm;
    return { titulo: "Assinatura confirmada.", texto: c ? `A cobrança começa em ${dataBr(c)}. Nenhuma fatura sai antes disso.` : "Ficou no histórico, com o detalhe." };
  }
  if (j === "prorrogar") return { titulo: t?.fim ? `Teste prorrogado até ${diaMesTeste(t.fim)}.` : "Teste prorrogado.", texto: "Os avisos do fim saem de novo para a data nova. O motivo ficou no histórico." };
  if (j === "liberar") return { titulo: "Teste liberado.", texto: `O teste da ${nome} começou hoje${t?.fim ? ` e vai até ${diaComSemana(t.fim)}` : ""}. O motivo ficou no histórico.` };
  return { titulo: "Teste dispensado.", texto: "A cobrança começa no dia em que a assinatura for confirmada. O motivo ficou no histórico." };
}
