"use client";
// Relatório da Reforma tributária, a página de impressão de uma emissão guardada (F3.210; FI-26).
// Desenho aprovado em docs/design/aprovadas/portal-reforma-tributaria (D46) e DC20: o PDF sai pela
// impressão do navegador, com a emissão guardada no servidor (reforma_emissoes, 1224) para reabrir
// igual. Tudo aqui vem do retrato guardado: nada é recalculado. Fica fora da moldura do Portal, como
// o carnê: a barra de cima só aparece na tela, e o aviso vai no pé de todas as páginas impressas.

import { useEffect, useState, type ReactNode } from "react";
import { reais, type EmissaoReforma, type ResultadoAnoReforma } from "@t3jus/domain";
import { textoDoErro, type ErroApi } from "../api.ts";
import { Icone } from "../Icone.tsx";
import { Carregando, ErroAoCarregar } from "../console/pecas.tsx";
import { chamarPortal } from "./Moldura.tsx";
import {
  ANO_INICIAL, ANOS_COMPARACAO, API_REFORMA, calculoDaEmissao, cartoesDoAno, classeDaCategoria, CONDICOES_127, dataBr, itensDoFinanceiro, linhaMemoria,
  linhasParametros, NOME_REGIME, nomeCategoria, notaCartao, opcoesSimples, oQueMuda, pct, quandoBr, reaisInteiros, resumoDoAno, ROTA_REFORMA,
  textoClasse, textoDeclaracaoEmissao, textoDetalhe, textoEmissao, textoIss, textoMunicipio, textoVariacao, textoVersaoParametros,
} from "./reforma.ts";

type Carga = { estado: "carregando" } | { estado: "erro"; erro: ErroApi; status: number } | { estado: "ok"; e: EmissaoReforma };

/** A página /financeiro/reforma-tributaria/relatorios/:id (com ?imprimir=1, abre a impressão). */
export function ReformaRelatorioImprimir({ id }: { id: string }) {
  const [carga, setCarga] = useState<Carga>({ estado: "carregando" });
  const [vez, setVez] = useState(0);
  useEffect(() => {
    let vivo = true;
    void chamarPortal<EmissaoReforma>(`${API_REFORMA}/emissoes/${id}`).then((r) => {
      if (!vivo) return;
      setCarga(r.ok ? { estado: "ok", e: r.dados } : { estado: "erro", erro: r.erro, status: r.status });
    });
    return () => { vivo = false; };
  }, [id, vez]);
  const carregado = carga.estado === "ok";
  useEffect(() => {
    if (!carregado) return;
    const q = new URLSearchParams(window.location.search);
    if (!q.has("imprimir")) return;
    q.delete("imprimir");
    const resto = q.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${resto ? `?${resto}` : ""}`);
    void document.fonts.ready.then(() => window.print());
  }, [carregado]);

  if (carga.estado === "carregando") {
    return <div className="rr-pagina"><div className="rr-estado"><Carregando rotulo="Abrindo o relatório…" linhas={4} /></div></div>;
  }
  if (carga.estado === "erro") {
    const nao = carga.status === 404;
    const desligada = carga.erro.detalhes?.motivo === "REFORMA_DESLIGADA";
    return (
      <div className="rr-pagina">
        <div className="rr-estado">
          <ErroAoCarregar oque="o relatório" aoTentar={() => { setCarga({ estado: "carregando" }); setVez((v) => v + 1); }}
            texto={nao ? "Ele não existe ou é de outro escritório. Volte à calculadora e abra pela lista dos relatórios emitidos."
              : desligada ? "A calculadora está desligada. Os relatórios emitidos continuam guardados e voltam quando ela ligar."
              : textoDoErro(carga.erro)} />
          <p><a className="btn btn-sec" href={ROTA_REFORMA}><Icone nome="esquerda" className="ico" />Voltar à calculadora</a></p>
        </div>
      </div>
    );
  }
  return <Relatorio e={carga.e} />;
}

// ------------------------------------------------------------------------- o relatório

function Relatorio({ e }: { e: EmissaoReforma }) {
  const [anoMem, setAnoMem] = useState<number>(ANO_INICIAL);
  const serie = e.resultado;
  const a = serie.find((x) => x.ano === ANO_INICIAL) ?? serie[serie.length - 1]!;
  const mem = serie.find((x) => x.ano === anoMem) ?? a;
  const versao = textoVersaoParametros(e.versaoParametros);
  const pe = <Pe e={e} />;
  return (
    <div className="rr-pagina">
      <header className="rr-barra">
        <h1>Relatório da reforma tributária<small>{textoEmissao(e)} · {versao}</small></h1>
        <nav aria-label="Relatório">
          <a className="rr-voltar" href={ROTA_REFORMA}><Icone nome="esquerda" className="ico ico-s" />Voltar à calculadora</a>
        </nav>
        <button type="button" onClick={() => window.print()}><Icone nome="impressora" className="ico ico-s" />Imprimir ou salvar em PDF</button>
        <p className="rr-dica">É o relatório como foi emitido, com os números daquele dia. Para guardar o PDF, escolha “Salvar como PDF” no destino da impressão. Papel A4.</p>
      </header>
      <table className="rr-doc" role="presentation">
        <tfoot><tr><td><div className="rr-rodape">{pe}</div></td></tr></tfoot>
        <tbody><tr><td>
          <main className="rr-folhas">
            <Capa e={e} pe={pe} />

            <Folha n={1} titulo={`Em resumo · ${a.ano}`} pe={pe}>
              <Resumo serie={serie} a={a} e={e} />
            </Folha>

            <Folha n={2} titulo={`Comparação de ${a.ano}, com 2026`} pe={pe}>
              <Comparacao a={a} e={e} />
            </Folha>

            <Folha n={3} titulo="Transição, de 2026 a 2033" pe={pe}>
              <Transicao serie={serie} e={e} />
            </Folha>

            <Folha n={4} titulo={`Memória de cálculo de ${mem.ano}`} pe={pe}
              extra={
                <div className="rr-so-tela rr-chips" role="group" aria-label="Ano da memória">
                  {ANOS_COMPARACAO.map((n) => <button key={n} type="button" aria-pressed={n === mem.ano} onClick={() => setAnoMem(n)}>{n}</button>)}
                </div>
              }>
              <Memoria a={mem} e={e} />
            </Folha>

            <Folha n={5} titulo="Dados usados" pe={pe}>
              <Dados e={e} />
            </Folha>

            <Folha n={6} titulo="Declaração do art. 127 da LC 214/2025" pe={pe}>
              <Declaracao e={e} />
            </Folha>

            <Folha n={7} titulo={`Parâmetros da versão ${e.versaoParametros.numero}`} pe={pe}>
              <Parametros e={e} />
            </Folha>
          </main>
        </td></tr></tbody>
      </table>
    </div>
  );
}

/** O aviso que vai no pé de cada folha (na tela) e de cada página (na impressão). */
function Pe({ e }: { e: EmissaoReforma }) {
  return (
    <p className="rr-pe">
      <Icone nome="escudo" className="ico ico-s" />
      <span><b>Estimativa da sociedade, sem valor de parecer.</b> Não inclui os lucros distribuídos nem a retenção de IR sobre dividendos (Lei 15.270/2025). Alíquotas de 2027 em diante são premissas. Confirme com o seu contador. Relatório nº {e.numero}, de {quandoBr(e.emitidoEm)}, parâmetros da versão {e.versaoParametros.numero}.</span>
    </p>
  );
}

function Folha({ n, titulo, pe, extra, children }: { n: number; titulo: string; pe: ReactNode; extra?: ReactNode; children: ReactNode }) {
  const id = `rr-t-${n}`;
  return (
    <section className="rr-folha" aria-labelledby={id}>
      <div className="rr-folha-cab">
        <h2 id={id}><span className="rr-n" aria-hidden="true">{n}</span>{titulo}</h2>
        {extra}
      </div>
      {children}
      <div className="rr-pe-folha">{pe}</div>
    </section>
  );
}

function Capa({ e, pe }: { e: EmissaoReforma; pe: ReactNode }) {
  const cen = e.entradas.cenario;
  const nome = e.escritorio.razaoSocial ?? e.escritorio.nome;
  const cnpj = e.escritorio.cnpj ? e.escritorio.cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5") : null;
  return (
    <section className="rr-folha rr-capa" aria-labelledby="rr-t-capa">
      <p className="rr-sobre">Financeiro · Reforma tributária</p>
      <h2 id="rr-t-capa" className="rr-titulo">Estimativa dos tributos do escritório na Reforma Tributária</h2>
      <p className="rr-lede">Quanto o escritório pagaria de tributos e quanto sobraria em cada regime, ano a ano de 2027 a 2033, comparado com 2026. Os números vieram do Financeiro do escritório no dia da emissão.</p>
      <dl className="rr-capa-dl">
        <div><dt>Escritório</dt><dd>{nome}{cnpj ? <small>CNPJ {cnpj}</small> : null}</dd></div>
        <div><dt>Relatório</dt><dd>nº {e.numero}<small>emitido em {quandoBr(e.emitidoEm)}{e.emitidoPor ? ` por ${e.emitidoPor.nome}` : ""}</small></dd></div>
        <div><dt>Regime hoje</dt><dd>{cen.regimeAtual ? NOME_REGIME[cen.regimeAtual] : "—"}{cen.simples2027S1 ? <small>1º semestre de 2027: {cen.simples2027S1 === "UNIFICADO" ? "unificado" : "híbrido"}</small> : null}</dd></div>
        <div><dt>Município</dt><dd>{e.entradas.municipio ? textoMunicipio(e.entradas.municipio) : "Informado pelo escritório"}</dd></div>
        <div><dt>Parâmetros</dt><dd>versão {e.versaoParametros.numero}<small>de {dataBr(e.versaoParametros.publicadaEm)} · cálculo {e.versaoMotor}</small></dd></div>
        <div><dt>Período dos dados</dt><dd>{dataBr(e.entradas.financeiro.periodo.de)} a {dataBr(e.entradas.financeiro.periodo.ate)}</dd></div>
      </dl>
      <div className="rr-aviso">
        <Icone nome="escudo" className="ico" />
        <div>
          <h3>É uma estimativa, não um parecer</h3>
          <ul>
            <li><b>Confirme com o seu contador</b> antes de mudar de regime ou fazer qualquer opção.</li>
            <li>As alíquotas de 2027 em diante são <b>premissas</b>: cada uma tem fonte e vigência na memória de cálculo e na lista dos parâmetros.</li>
            <li>A conta é da sociedade. <b>Ficam de fora</b> os lucros distribuídos aos sócios e a retenção de IR sobre dividendos (Lei 15.270/2025).</li>
          </ul>
        </div>
      </div>
      <div className="rr-pe-folha">{pe}</div>
    </section>
  );
}

function Resumo({ serie, a, e }: { serie: ResultadoAnoReforma[]; a: ResultadoAnoReforma; e: EmissaoReforma }) {
  const r = resumoDoAno(serie, a.ano, e.entradas.cenario);
  if (!r) return <p className="rr-texto">Nenhum regime ficou elegível neste ano.</p>;
  return (
    <>
      <p className="rr-destaque">{r.titulo}</p>
      <ul className="rr-lista">
        <li><Icone nome="check" className="ico" /><span><b>{r.frente}</b> {r.frenteResto}</span></li>
        <li><Icone nome="historico" className="ico" /><span><b>{r.ate}</b>{r.ateResto}</span></li>
        {r.pesar ? <li><Icone nome="pessoas" className="ico" /><span><b>Um ponto a pesar:</b> {r.pesar} Esta versão não calcula desconto ou reajuste de honorários.</span></li> : null}
        <li><Icone nome="agenda" className="ico" /><span><b>Próxima escolha:</b> o 2º semestre de 2027, em março. Leve este relatório ao seu contador antes de decidir.</span></li>
      </ul>
    </>
  );
}

function Comparacao({ a, e }: { a: ResultadoAnoReforma; e: EmissaoReforma }) {
  const cen = e.entradas.cenario;
  const cs = cartoesDoAno(a, cen);
  const ops = opcoesSimples(a, cen);
  return (
    <>
      <p className="rr-texto">CBS {pct(a.aliquotas.cbs, 2)} e IBS {pct(a.aliquotas.ibs, 2)} em {a.ano}{a.reducao127.aplicada ? ", com a redução de 30% do art. 127 fora do DAS" : ""}. O maior resultado entre os regimes possíveis vem marcado.</p>
      <table className="rr-tab rr-tab-cmp">
        <caption className="sr">Comparação dos regimes em {a.ano}</caption>
        <thead><tr><th scope="col">Regime</th><th scope="col" className="v">Resultado</th><th scope="col" className="v">Tributos</th><th scope="col" className="v">Carga</th><th scope="col" className="v">Margem</th><th scope="col" className="v">Crédito do cliente PJ</th></tr></thead>
        <tbody>
          {cs.map((k) => (
            <tr key={k.id} className={k.melhor ? "rr-melhor" : undefined}>
              <th scope="row">{k.longo}{k.melhor ? <span className="rr-selo">Maior resultado</span> : null}{k.hoje ? <span className="rr-selo rr-selo-hoje">Regime hoje</span> : null}
                <small>{textoVariacao(k.r.variacao2026.centavos)}</small>
                {notaCartao(k, a, cen) ? <small>{notaCartao(k, a, cen)}</small> : null}</th>
              <td className="v num" data-rot="Resultado">{reaisInteiros(k.r.resultado.centavos)}</td>
              <td className="v num" data-rot="Tributos">{reaisInteiros(k.r.totalTributos.centavos)}</td>
              <td className="v num" data-rot="Carga">{pct(k.r.carga)}</td>
              <td className="v num" data-rot="Margem">{pct(k.r.margem)}</td>
              <td className="v num" data-rot="Crédito do cliente PJ">{k.r.creditoPj100 ? `${reais(k.r.creditoPj100.centavos)} a cada R$ 100` : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {ops.length ? (
        <>
          <h3 className="rr-sub">No Simples, a escolha é por semestre</h3>
          <ul className="rr-sem">
            {ops.map((o) => <li key={o.r.id}><span><b>{o.nome}</b><small>{o.nota}</small></span><b className="num">{reaisInteiros(o.r.resultado.centavos)}</b></li>)}
          </ul>
        </>
      ) : null}
      <p className="rr-nota">Resultado é a receita menos as despesas e os tributos: o que sobra para a sociedade antes de distribuir lucros. Crédito do cliente PJ é quanto o cliente empresa abate do IBS/CBS dele a cada R$ 100 pagos ao escritório.</p>
    </>
  );
}

function Transicao({ serie, e }: { serie: ResultadoAnoReforma[]; e: EmissaoReforma }) {
  const cen = e.entradas.cenario;
  return (
    <>
      <p className="rr-texto">Resultado de cada regime, ano a ano, com as mesmas receitas e despesas do dia da emissão. Abaixo, os tributos do ano.</p>
      <table className="rr-tab rr-tab-tr">
        <caption className="sr">Transição de 2026 a 2033</caption>
        <thead><tr><th scope="col">Ano</th><th scope="col">O que muda</th><th scope="col" className="v">Simples unificado</th><th scope="col" className="v">Simples híbrido</th><th scope="col" className="v">Lucro Presumido</th><th scope="col" className="v">Lucro Real</th></tr></thead>
        <tbody>
          {serie.map((x) => {
            const m = oQueMuda(serie, x.ano);
            return (
              <tr key={x.ano}>
                <th scope="row">{x.ano}</th>
                <td data-rot="O que muda"><b>{m.titulo}</b><small>{m.texto}{m.selo === "premissa" ? " · premissa" : ""}</small></td>
                {cartoesDoAno(x, cen).map((k) => (
                  <td key={k.id} className={k.melhor ? "v rr-best" : "v"} data-rot={k.longo}>
                    <b className="num">{reaisInteiros(k.r.resultado.centavos)}</b>{k.melhor ? <span className="rr-maior">maior</span> : null}
                    <small>tributos {reaisInteiros(k.r.totalTributos.centavos)}</small>
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}

function Memoria({ a, e }: { a: ResultadoAnoReforma; e: EmissaoReforma }) {
  const cs = cartoesDoAno(a, e.entradas.cenario);
  const desp = a.regimes[0]?.despesas;
  const blocos = [
    ...cs.map((k) => ({ nome: k.longo, total: `${reaisInteiros(k.r.totalTributos.centavos)} de tributos`, linhas: k.r.memoria })),
    { nome: "Despesas do ano", total: desp ? reaisInteiros(desp.centavos) : "", linhas: a.memoriaComum },
  ];
  return (
    <>
      {blocos.map((b) => (
        <div className="rr-mem" key={b.nome}>
          <h3 className="rr-sub">{b.nome}<span className="num">{b.total}</span></h3>
          <table className="rr-tab rr-tab-mem">
            <caption className="sr">Memória de cálculo: {b.nome}</caption>
            <colgroup><col style={{ width: "22%" }} /><col style={{ width: "36%" }} /><col style={{ width: "16%" }} /><col style={{ width: "26%" }} /></colgroup>
            <thead><tr><th scope="col">Linha</th><th scope="col">Conta</th><th scope="col" className="v">Valor</th><th scope="col">Fonte e vigência</th></tr></thead>
            <tbody>
              {b.linhas.map((l, k) => {
                const x = linhaMemoria(l);
                return (
                  <tr key={k}>
                    <th scope="row">{x.linha}</th>
                    <td data-rot="Conta">{x.conta}</td>
                    <td className="v num" data-rot="Valor">{x.valor}</td>
                    <td data-rot="Fonte e vigência">{x.fonte}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ))}
      <h3 className="rr-sub">Premissas do cálculo</h3>
      <ul className="rr-premissas">{a.premissas.map((p) => <li key={p}>{p}</li>)}</ul>
    </>
  );
}

function Dados({ e }: { e: EmissaoReforma }) {
  const c = calculoDaEmissao(e);
  const cen = e.entradas.cenario;
  const iss = textoIss(c);
  const fracao = e.despesasTotal > 0 ? (e.semClassificacao / e.despesasTotal * 100).toFixed(1).replace(".", ",") : "0";
  return (
    <>
      <table className="rr-tab rr-tab-dados">
        <caption className="sr">Números do Financeiro e de onde vieram</caption>
        <thead><tr><th scope="col">Dado</th><th scope="col">Valor</th><th scope="col">De onde veio</th></tr></thead>
        <tbody>
          {itensDoFinanceiro(c).map((i) => (
            <tr key={i.chave}><th scope="row">{i.rotulo}</th><td className="num" data-rot="Valor">{i.valor}</td><td data-rot="De onde veio">{i.origem}</td></tr>
          ))}
          <tr><th scope="row">Receitas extraordinárias</th><td className="num" data-rot="Valor">{reais(cen.receitaExtraordinaria)}</td><td data-rot="De onde veio">Informadas pelo escritório.</td></tr>
          <tr><th scope="row">Acréscimo de presunção</th><td data-rot="Valor">{cen.acrescimoPresuncao ? "Considerado" : "Não considerado"}</td><td data-rot="De onde veio">LC 224/2025: só sobre a receita acima de R$ 5 milhões.</td></tr>
          <tr><th scope="row">ISS</th><td data-rot="Valor">{iss ?? "—"}</td><td data-rot="De onde veio">{c.origens.iss === "INFORMADO" ? "Informado pelo escritório, porque o município não tem parâmetro carregado." : "Parâmetro do município."}</td></tr>
        </tbody>
      </table>
      <h3 className="rr-sub">Despesas e fornecedores</h3>
      <table className="rr-tab rr-tab-cat">
        <caption className="sr">Como cada categoria de despesa entrou no cálculo</caption>
        <thead><tr><th scope="col">Categoria</th><th scope="col" className="v">No ano</th><th scope="col">Como entrou no cálculo</th></tr></thead>
        <tbody>
          {e.entradas.financeiro.despesas.map((d) => {
            const k = classeDaCategoria(c, d);
            return (
              <tr key={d.categoria}><th scope="row">{nomeCategoria(d)}</th><td className="v num" data-rot="No ano">{reais(d.valor)}</td>
                <td data-rot="Como entrou">{textoClasse(k.classe, k.nota)}<small>{textoDetalhe(c, d)}</small></td></tr>
            );
          })}
        </tbody>
      </table>
      <p className="rr-nota">Sem classificação: {reais(e.semClassificacao)}, {fracao}% das despesas do ano. Até 5%, conta como fornecedor sem crédito; acima de 5%, o relatório não é emitido.</p>
    </>
  );
}

function Declaracao({ e }: { e: EmissaoReforma }) {
  const d = textoDeclaracaoEmissao(e);
  return (
    <>
      <p className="rr-texto">A redução de 30% no IBS/CBS das sociedades de advogados só vale com as cinco condições do art. 127, § 1º, II, verdadeiras. Ela vale no Lucro Presumido, no Lucro Real e no IBS/CBS por fora do Simples híbrido; não vale no DAS do Simples unificado.</p>
      <ul className="rr-cond">
        {CONDICOES_127.map((t, k) => (
          <li key={t}><Icone nome={e.art127.condicoes[k] ? "check" : "xis"} className="ico" /><span>{t}<small>{e.art127.condicoes[k] ? "Declarada" : "Não declarada"}</small></span></li>
        ))}
      </ul>
      <p className={d.aplicada ? "rr-decl" : "rr-decl rr-decl-nao"}><Icone nome={d.aplicada ? "check" : "alerta"} className="ico ico-s" /><span>{d.texto}</span></p>
    </>
  );
}

function Parametros({ e }: { e: EmissaoReforma }) {
  const linhas = e.parametros ? linhasParametros(e.parametros.itens) : [];
  return (
    <>
      <p className="rr-texto">Os parâmetros da versão {e.versaoParametros.numero}, como estavam no dia da emissão. Uma versão nova vale para os cálculos seguintes e não muda este relatório. “Premissa” é valor ainda sem ato oficial.</p>
      <table className="rr-tab rr-tab-par">
        <caption className="sr">Parâmetros tributários usados, com vigência e fonte</caption>
        <thead><tr><th scope="col">Parâmetro</th><th scope="col" className="v">Valor</th><th scope="col">Vigência</th><th scope="col">Situação</th><th scope="col">Fonte</th></tr></thead>
        <tbody>
          {linhas.map((p, k) => (
            <tr key={`${p.chave}-${k}`}>
              <th scope="row">{p.rotulo}</th>
              <td className="v num" data-rot="Valor">{p.valor}</td>
              <td data-rot="Vigência">{p.vigencia}</td>
              <td data-rot="Situação">{p.situacao}</td>
              <td data-rot="Fonte">{p.link ? <a href={p.link} rel="noopener noreferrer" target="_blank">{p.fonte}</a> : p.fonte}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
