"use client";
// Implantação assistida no Portal (F1.48, CO-08). Desenho aprovado D43 em
// docs/design/aprovadas/console-implantacao: portal-escritorio.html (pt-impl, pt-impl-concluida,
// pt-impl-erro, pt-plano-*) e portal-inicio.html (pt-inicio-socia, pt-inicio-sem-treino,
// pt-inicio-treinada). A folha Escritório › Implantação é só dos sócios; cada pessoa vê o próprio
// treino no Início. Nada de valores aqui: o valor e a isenção ficam em Plano e faturas, do sócio
// dono. O banco (portal_implantacao, 1185) só manda o que a pessoa pode ver, com o escritório da
// sessão; o Portal não vê quem entrou nem quando, só se a pessoa aceitou o convite.

import { useCallback, useEffect, useState } from "react";
import { AREAS_PORTAL, diaBrasilia, type AreaPortal, type CodigoErro, type PortalImplantacao } from "@t3jus/domain";
import { Icone, type NomeIcone } from "../Icone.tsx";
import { Carregando, Estado } from "../console/pecas.tsx";
import { iniciais } from "../console/tempo.ts";
import { chamarPortal, ROTAS_PORTAL } from "./Moldura.tsx";
import {
  antesDoPrazo, cartaoDoInicio, custoImplantacao, dataBrCurta, DIFERENCIAL_IMPLANTACAO, discoPrazo, linhaTreino, nomesTemas, origemImportacao,
  oQueFalta, papelPessoa, primeiro, textoDias, duracaoTreino, formaMinuscula,
} from "./implantacao.ts";

export const ROTAS_IMPLANTACAO = {
  folha: `${ROTAS_PORTAL.escritorio}#implantacao`,
  importacoes: "/clientes/importacoes",
  importar: "/clientes/importar",
  whatsapp: "/meu-escritorio/whatsapp",
  equipe: ROTAS_PORTAL.equipe,
  ajuda: ROTAS_PORTAL.ajuda,
} as const;

type Carga = { estado: "carregando" } | { estado: "erro"; codigo: CodigoErro } | { estado: "ok"; dados: PortalImplantacao };

/** GET /v1/escritorio/implantacao, com "Tentar de novo". */
export function useImplantacaoPortal(ligado = true): [Carga, () => void] {
  const [c, setC] = useState<Carga>({ estado: "carregando" });
  const [vez, setVez] = useState(0);
  useEffect(() => {
    if (!ligado) return;
    let vivo = true;
    void Promise.resolve().then(async () => {
      if (!vivo) return;
      setC({ estado: "carregando" });
      const r = await chamarPortal<PortalImplantacao>("/v1/escritorio/implantacao");
      if (!vivo) return;
      setC(r.ok ? { estado: "ok", dados: r.dados } : { estado: "erro", codigo: r.erro.codigo });
    });
    return () => {
      vivo = false;
    };
  }, [ligado, vez]);
  return [c, useCallback(() => setVez((v) => v + 1), [])];
}

type Socio = Extract<PortalImplantacao, { socio: true }>;
type Impl = NonNullable<Socio["implantacao"]>;
type Sit = NonNullable<Socio["situacao"]>;

function Atalho({ href, children }: { href: string; children: string }) {
  return (
    <a className="ia-atalho" href={href}>
      {children}
      <Icone nome="dir" className="ico ico-s" />
    </a>
  );
}

function Feito({ s, concluida, resp }: { s: Sit; concluida: boolean; resp: string }) {
  const semConvite = s.pessoas.filter((p) => !p.convite.aceitou);
  const aceitaram = s.pessoas.length - semConvite.length;
  const itens: { c: "sim" | "nao" | "meio"; i: NomeIcone; t: string; d: string; a?: { href: string; rot: string } }[] = [
    s.socioEntrou.entrou
      ? { c: "sim", i: "check", t: s.socioEntrou.voce ? "Você entrou no Portal" : "Um sócio entrou no Portal",
          d: s.socioEntrou.dia ? `Em ${dataBrCurta(s.socioEntrou.dia)}. A implantação começou aqui.` : "A implantação começou aqui." }
      : { c: "nao", i: "inicio", t: "Nenhum sócio entrou ainda", d: "A implantação começa no primeiro acesso de um sócio." },
    s.importacao.concluida
      ? { c: "sim", i: "check", t: "Clientes importados", d: `${origemImportacao(s.importacao.origem)}${s.importacao.em ? `, em ${dataBrCurta(s.importacao.em)}` : ""}.`,
          a: concluida ? undefined : { href: ROTAS_IMPLANTACAO.importacoes, rot: "Ver a importação" } }
      : { c: "nao", i: "baixar", t: "Clientes ainda não importados", d: `${resp} ajuda a trazer os clientes do sistema antigo.`,
          a: { href: ROTAS_IMPLANTACAO.importar, rot: "Importar clientes" } },
    s.whatsapp.ligado
      ? { c: "sim", i: "check", t: "WhatsApp ligado", d: s.whatsapp.desde ? `Desde ${dataBrCurta(s.whatsapp.desde)}.` : "O número do escritório está ligado." }
      : { c: "nao", i: "whats", t: "WhatsApp ainda não ligado", d: `${resp} ajuda a ligar o número do escritório.`,
          a: { href: ROTAS_IMPLANTACAO.whatsapp, rot: "Ligar o WhatsApp" } },
    semConvite.length === 0
      ? { c: "sim", i: "check", t: "Toda a equipe entrou", d: `${s.total} de ${s.total} ${s.total === 1 ? "pessoa aceitou" : "pessoas aceitaram"} o convite.` }
      : { c: "meio", i: "pessoas", t: `${aceitaram} de ${s.total} ${s.total === 1 ? "pessoa entrou" : "pessoas entraram"}`,
          d: `${semConvite.map((p) => p.nome).join(", ")} ainda não ${semConvite.length === 1 ? "aceitou" : "aceitaram"} o convite.`,
          a: { href: ROTAS_IMPLANTACAO.equipe, rot: "Ir para Equipe" } },
  ];
  return (
    <>
      <div className="ia-cab ia-cab-sec">
        <div>
          <h3>O que já aconteceu</h3>
          <p className="sub">Atualiza sozinho, conforme o escritório usa o Portal.</p>
        </div>
      </div>
      <ul className="ia-feito">
        {itens.map((x) => (
          <li key={x.t}>
            <span className={`ia-marca ia-${x.c}`} aria-hidden="true">
              <Icone nome={x.i} className="ico" />
            </span>
            <div>
              <strong>{x.t}</strong>
              <small>{x.d}</small>
              {x.a ? <Atalho href={x.a.href}>{x.a.rot}</Atalho> : null}
            </div>
            <span className="sr">{x.c === "sim" ? "Feito" : x.c === "meio" ? "Em parte" : "Ainda não"}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

function Pessoas({ s, resp }: { s: Sit; resp: string }) {
  return (
    <>
      <div className="ia-cab ia-cab-sec">
        <div>
          <h3>Treino de cada pessoa</h3>
          <p className="sub">Quem tem acesso ao Portal. Cada pessoa vê o próprio treino no Início.</p>
        </div>
      </div>
      <div className="ia-conta">
        <span className="ia-grande">
          {s.treinadas} de {s.total}
          <small>{s.total === 1 ? "pessoa treinada" : "pessoas treinadas"}</small>
        </span>
        <span className="ia-barra" aria-hidden="true">
          {Array.from({ length: s.total }, (_, n) => (
            <i key={n} className={n < s.treinadas ? "ia-cheia" : undefined} />
          ))}
        </span>
      </div>
      <div className="ia-pessoas-cab" aria-hidden="true">
        <span />
        <span>Pessoa</span>
        <span>Convite</span>
        <span>Treino</span>
      </div>
      <ul className="ia-pessoas" aria-label="Treino de cada pessoa">
        {s.pessoas.map((p) => (
          <li key={p.id}>
            <span className={`av-p${p.voce ? " forte" : ""}`} aria-hidden="true">
              {iniciais(p.nome)}
            </span>
            <div className="ia-nome">
              <strong>
                {p.nome}
                {p.voce ? <span className="voce">você</span> : null}
              </strong>
              <small>{papelPessoa(p)}</small>
            </div>
            <div className="ia-col">
              <span className="ia-rot-cel">Convite</span>
              {p.convite.aceitou ? (
                <span className="selo selo-ok">
                  <Icone nome="check" className="ico" />
                  Aceitou
                </span>
              ) : (
                <span className="selo selo-neutro">
                  <Icone nome="envelope" className="ico" />
                  Ainda não entrou
                </span>
              )}
              <small>{p.convite.aceitou ? "aceitou o convite" : `convidado em ${dataBrCurta(p.convite.convidadaEm)}`}</small>
            </div>
            <div className="ia-col">
              <span className="ia-rot-cel">Treino</span>
              {p.treino.treinada ? (
                <span className="selo selo-ativo">
                  <Icone nome="check" className="ico" />
                  Com treino
                </span>
              ) : (
                <span className="selo selo-atencao">
                  <Icone nome="relogio" className="ico" />
                  Ainda sem treino
                </span>
              )}
              <small>
                {p.treino.treinada ? linhaTreino(p.treino) : p.convite.aceitou ? `${resp} combina o horário com a pessoa` : "Primeiro, a pessoa precisa aceitar o convite"}
              </small>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

function Topo({ i, s, verFaturas }: { i: Impl; s: Sit; verFaturas: boolean }) {
  const custo = custoImplantacao(i.condicao, i.condicaoTexto);
  const ondeValor = verFaturas ? (
    <>
      {" "}
      {i.estado === "CONCLUIDA" ? "Veja em " : "O valor e a isenção aparecem em "}
      <a href="#plano">Plano e faturas</a>.
    </>
  ) : null;
  if (i.estado === "CONCLUIDA") {
    return (
      <div className="ia-topo">
        <div>
          <p className="im-rot">Concluída</p>
          <p className="ia-prazo">
            <span className="disco im-d-ok" aria-hidden="true">
              <Icone nome="check" className="ico" />
            </span>
            <span>
              <b>em {i.concluidaEm ? dataBrCurta(diaBrasilia(i.concluidaEm)) : "—"}</b>
              <small>{i.concluidaEm ? antesDoPrazo(i.concluidaEm, i.prazoAte) : ""}</small>
            </span>
          </p>
        </div>
        <div>
          <p className="im-rot">Quem acompanhou</p>
          <Quem nome={i.responsavel?.nome ?? null} />
          <p>
            Continua à disposição pela <a href={ROTAS_IMPLANTACAO.ajuda}>Ajuda</a>.
          </p>
        </div>
        <div>
          <p className="im-rot">Custo</p>
          <p>
            <b>{custo.forte}</b>
            {custo.resto}
            {ondeValor}
          </p>
        </div>
      </div>
    );
  }
  const n = s.diasAtePrazo ?? 0;
  return (
    <div className="ia-topo">
      <div>
        <p className="im-rot">Prazo</p>
        <p className="ia-prazo">
          <span className={`disco ${discoPrazo(n)}`} aria-hidden="true">
            <span>{Math.abs(n)}</span>
          </span>
          <span>
            <b>até {dataBrCurta(i.prazoAte)}</b>
            <small>
              {textoDias(n)} · começou em {dataBrCurta(i.abertaEm, true)}
            </small>
          </span>
        </p>
      </div>
      <div>
        <p className="im-rot">Quem acompanha</p>
        <Quem nome={i.responsavel?.nome ?? null} />
        <p>
          <a className="btn btn-sec btn-compacto" href={ROTAS_IMPLANTACAO.ajuda}>
            <Icone nome="ajuda" className="ico ico-s" />
            {i.responsavel ? `Falar com ${primeiro(i.responsavel.nome)}` : "Falar com a equipe T3jus"}
          </a>
        </p>
      </div>
      <div>
        <p className="im-rot">Custo</p>
        <p>
          <b>{custo.forte}</b>
          {custo.resto}
          {ondeValor}
        </p>
      </div>
    </div>
  );
}

function Quem({ nome }: { nome: string | null }) {
  return (
    <div className="ia-quem">
      <span className="av-p forte" aria-hidden="true">
        {nome ? iniciais(nome) : "T3"}
      </span>
      <span>
        <strong>{nome ?? "Equipe T3jus"}</strong>
        <small>{nome ? "equipe T3jus" : "vai indicar quem acompanha o escritório"}</small>
      </span>
    </div>
  );
}

function FolhaCasca({ children, selo, sub }: { children: React.ReactNode; selo?: React.ReactNode; sub?: string }) {
  return (
    <section className="folha ia-folha" aria-labelledby="t-impl" id="implantacao" style={{ overflow: "hidden" }}>
      <div className="ia-cab">
        <div>
          <h2 id="t-impl">
            <Icone nome="coluna" className="ico" />
            Implantação assistida
          </h2>
          {sub ? <p className="sub">{sub}</p> : null}
        </div>
        {selo}
      </div>
      {children}
    </section>
  );
}

/** Escritório › Implantação, só para os sócios (o banco confere; quem não é sócio não vê nada). */
export function FolhaImplantacao({ verFaturas }: { verFaturas: boolean }) {
  const [c, tentar] = useImplantacaoPortal();
  if (c.estado === "carregando") {
    return (
      <FolhaCasca>
        <Carregando rotulo="Carregando a implantação…" linhas={3} />
      </FolhaCasca>
    );
  }
  // Sem a rota no servidor (a api-portal antiga, antes de publicar o F1.48), a folha não aparece.
  if (c.estado === "erro" && c.codigo === "NOT_FOUND") return null;
  if (c.estado === "erro") {
    return (
      <FolhaCasca>
        <Estado icone="alerta" erro titulo="Não deu para carregar a implantação"
          acoes={
            <>
              <button className="btn btn-pri" type="button" onClick={tentar}>
                <Icone nome="reenviar" className="ico" />
                Tentar de novo
              </button>
              <small className="ia-codigo">Código para o suporte: {c.codigo}</small>
            </>
          }>
          Só esta parte falhou; o resto do Portal funciona. Tente de novo em instantes.
        </Estado>
      </FolhaCasca>
    );
  }
  const d = c.dados;
  if (!d.socio || !d.implantacao || !d.situacao) return null;
  const i = d.implantacao;
  const s = d.situacao;
  const concluida = i.estado === "CONCLUIDA";
  const resp = i.responsavel ? primeiro(i.responsavel.nome) : "A equipe T3jus";
  return (
    <FolhaCasca
      sub={concluida ? "Concluída. Quem entrar no escritório daqui para a frente também recebe o treino." : "Nos primeiros 30 dias, a equipe T3jus treina todas as pessoas do escritório e acompanha o uso."}
      selo={
        concluida ? (
          <span className="selo selo-ativo">
            <Icone nome="check" className="ico" />
            Concluída
          </span>
        ) : (
          <span className="selo selo-implant">Em andamento</span>
        )
      }>
      <Topo i={i} s={s} verFaturas={verFaturas} />
      {concluida && i.resumo ? (
        <div className="ia-resumo-sec">
          <p className="im-rot">Resumo da equipe T3jus</p>
          <p className="ia-resumo">“{i.resumo}”</p>
          <p className="ia-resumo-pe">
            {[i.concluidaPor, i.concluidaEm ? dataBrCurta(diaBrasilia(i.concluidaEm)) : null].filter(Boolean).join(" · ")}
          </p>
        </div>
      ) : null}
      {concluida ? null : (
        <ul className="ia-diferencial" aria-label="O que a implantação assistida inclui">
          {DIFERENCIAL_IMPLANTACAO.map((x) => (
            <li key={x.titulo}>
              <Icone nome={x.icone} className="ico" />
              <b>{x.titulo}</b>
              <span>{x.texto}</span>
            </li>
          ))}
        </ul>
      )}
      <Feito s={s} concluida={concluida} resp={resp} />
      <Pessoas s={s} resp={resp} />
      <p className="docs-pe">
        <Icone nome="olho" className="ico" />
        <span>Só os sócios veem esta parte. Cada pessoa vê o próprio treino no Início.</span>
      </p>
    </FolhaCasca>
  );
}

/** O cartão do Início: o dos sócios (a implantação em andamento) ou "Seu treino" de cada pessoa. */
export function CartaoImplantacaoInicio({ areas }: { areas: readonly string[] }) {
  const [c] = useImplantacaoPortal();
  if (c.estado !== "ok") return null;
  const d = c.dados;
  const qual = cartaoDoInicio(d);
  if (!qual || !d.implantacao) return null;
  const resp = d.implantacao.responsavel?.nome ?? null;
  const falar = (
    <a className="btn btn-sec" href={ROTAS_IMPLANTACAO.ajuda}>
      <Icone nome="ajuda" className="ico" />
      {resp ? `Falar com ${primeiro(resp)}` : "Falar com a equipe T3jus"}
    </a>
  );
  if (qual === "socio" && d.socio && d.situacao) {
    const s = d.situacao;
    const falta = oQueFalta(s);
    const n = s.diasAtePrazo ?? 0;
    return (
      <section className="ia-cartao" aria-labelledby="t-ci">
        <div>
          <p className="im-rot">Implantação assistida · {textoDias(n)}</p>
          <h2 id="t-ci">A equipe T3jus está treinando o escritório.</h2>
          <p>
            {resp ? `${resp} acompanha vocês` : "A equipe T3jus acompanha vocês"} até <b>{dataBrCurta(d.implantacao.prazoAte)}</b>.{" "}
            {s.treinadas === 0 ? (
              <>Ainda ninguém recebeu o treino.</>
            ) : (
              <>
                Já {s.treinadas === 1 ? "é" : "são"} <b>{s.treinadas} de {s.total} {s.total === 1 ? "pessoa treinada" : "pessoas treinadas"}</b>
                {d.seuTreino ? ", você inclusive" : ""}.
              </>
            )}
          </p>
        </div>
        {falta.length ? (
          <ul className="ia-falta" aria-label="O que falta">
            {falta.slice(0, 2).map((x) => (
              <li key={x.texto}>
                <Icone nome={x.icone} className="ico" />
                <span>{x.texto}</span>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="ia-falta" aria-label="O que falta">
            <li>
              <Icone nome="check" className="ico" />
              <span>Todas as pessoas já têm treino</span>
            </li>
          </ul>
        )}
        <a className="btn btn-sec" href={ROTAS_IMPLANTACAO.folha}>
          <Icone nome="coluna" className="ico" />
          Ver a implantação
        </a>
      </section>
    );
  }
  if (qual === "sem-treino") {
    const area = areas[0] ? AREAS_PORTAL[areas[0] as AreaPortal] : null;
    return (
      <section className="ia-seu" aria-labelledby="t-seu">
        <span className="disco" aria-hidden="true">
          <Icone nome="treino" className="ico" />
        </span>
        <div>
          <h2 id="t-seu">Seu treino ainda vai ser marcado.</h2>
          <p>
            {resp ? `${resp}, da equipe T3jus,` : "A equipe T3jus"} vai combinar um horário com você, por vídeo, no escritório ou por telefone, sem custo. Até lá, a Ajuda tem os primeiros passos
            {area ? ` do ${area}` : " do Portal"}.
          </p>
        </div>
        {falar}
      </section>
    );
  }
  const t = d.seuTreino!;
  return (
    <section className="ia-seu" aria-labelledby="t-seu">
      <span className="disco" aria-hidden="true">
        <Icone nome="check" className="ico" />
      </span>
      <div>
        <h2 id="t-seu">Você recebeu o treino em {dataBrCurta(t.dia, true)}.</h2>
        <p>
          {formaMinuscula(t.forma).replace(/^./, (x) => x.toUpperCase())}, {duracaoTreino(t.duracaoMin)}
          {t.dadoPor ? `, com ${t.dadoPor}` : ""}
          {t.temas.length ? (
            <>
              : <b>{nomesTemas(t.temas)}</b>
            </>
          ) : null}
          . Ficou alguma dúvida? {resp ? `${primeiro(resp)} continua` : "A equipe T3jus continua"} acompanhando o escritório até {dataBrCurta(d.implantacao.prazoAte, true)}.
        </p>
      </div>
      {falar}
    </section>
  );
}
