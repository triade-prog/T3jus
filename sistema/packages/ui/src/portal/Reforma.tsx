"use client";
// Financeiro do Portal, Reforma tributária (F3.209; FI-26), desenho aprovado em
// docs/design/aprovadas/portal-reforma-tributaria (D46, Carol, 04/12/2026). Só a sócia dona vê
// (DC20) e só com a calculadora ligada (reforma_ligada): desligada, a aba some e o endereço direto
// mostra o estado "desligada". O cálculo vem pronto da api-portal (motor de packages/domain, a
// mesma conta do PDF); aqui a sócia confere os números do Financeiro, informa o que só ela sabe,
// classifica as despesas e lê a comparação, a transição e a memória. Cada mudança é salva no
// servidor (o cenário inteiro, com a versão lida) e a tela pede o cálculo de novo. Emitir (F3.210)
// grava o relatório no servidor, que roda o motor de novo com os dados de agora, e abre a página de
// impressão; as emissões anteriores reabrem iguais ao emitido (ReformaRelatorio.tsx).

import { useCallback, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import {
  lerReais, REDUCOES_FORNECEDOR, reais,
  type CalculoReforma, type CenarioInformado, type ConfirmacaoReforma, type DespesaCategoriaReforma, type MunicipioReforma,
  type EmissaoReformaResumo, type EmissoesReforma, type ReducaoFornecedor, type ResultadoAnoReforma, type SalvarCenarioReforma, type TipoFornecedor,
} from "@t3jus/domain";
import { textoDoErro, type ErroApi } from "../api.ts";
import { Icone } from "../Icone.tsx";
import { Aviso, Carregando, ErroAoCarregar, Estado, Janela } from "../console/pecas.tsx";
import { ROTAS_FINANCEIRO } from "./financeiro.ts";
import { Folha } from "./FinanceiroResumo.tsx";
import { buscarSituacaoReforma, chamarPortal, type EscritorioPortal } from "./Moldura.tsx";
import { MolduraArea } from "./MolduraArea.tsx";
import {
  ANO_INICIAL, ANOS_COMPARACAO, API_REFORMA, avisoParametrosNovos, cartoesDoAno, rotaRelatorio, textoEmissao, textoErroEmissao, textoVersaoParametros, classeDaCategoria, CONDICOES_127, corpoCenario, creditavelDoTipo, dataBr, itensDoFinanceiro,
  lerPercentual, linhaMemoria, naUnidade, NOME_REGIME, NOME_TIPO, nomeCategoria, notaCartao, opcoesSimples, oQueMuda, pct, premissaNoAno, quandoBr, reaisInteiros,
  resumoDoAno, textoClasse, textoConferir, textoDeclaracao, textoDetalhe, textoIss, textoMunicipio, textoVariacao, UNIDADES, type Cartao, type ItemDado,
  type Unidade,
} from "./reforma.ts";

const ROTA_RELATORIOS = "/financeiro/relatorios";

type Carga = { estado: "carregando" } | { estado: "erro"; erro: ErroApi } | { estado: "desligada" } | { estado: "ok"; dados: CalculoReforma };

const desligadaPeloServidor = (e: ErroApi) => e.detalhes?.motivo === "REFORMA_DESLIGADA";

// ------------------------------------------------------------------------- estados sem a calculadora

function Topo({ sobretitulo, lede, botao }: { sobretitulo: string; lede?: string; botao?: ReactNode }) {
  return (
    <div className="pt-cab">
      <div>
        <p className="sobretitulo">{sobretitulo}</p>
        <h1>Reforma tributária</h1>
        <span className="fio" aria-hidden="true" />
        {lede ? <p className="lede">{lede}</p> : null}
      </div>
      {botao}
    </div>
  );
}

function Desligada() {
  return (
    <div className="rt">
      <Topo sobretitulo="Financeiro" />
      <div className="estado rt-desl">
        <span className="icone-estado"><Icone nome="cadeado" className="ico" /></span>
        <h2>A calculadora ainda está desligada</h2>
        <p>Ela compara Simples, Lucro Presumido e Lucro Real de 2027 a 2033 com os números do seu Financeiro. Antes de abrir, um contador está conferindo as contas e as alíquotas.</p>
        <p>Quando ligar, avisamos no sino e ela aparece aqui no Financeiro, ao lado de Relatórios. Só a sócia dona vê.</p>
        <div className="acoes">
          <a className="btn btn-pri" href={ROTA_RELATORIOS}><Icone nome="funcoes" className="ico" />Ver os Relatórios</a>
          <a className="btn btn-sec" href={ROTAS_FINANCEIRO.resumo}>Voltar ao Resumo</a>
        </div>
      </div>
    </div>
  );
}

function SemAcesso({ escritorio }: { escritorio: EscritorioPortal }) {
  const dono = escritorio.socios[0];
  return (
    <div className="rt">
      <Estado icone="cadeado" titulo="A calculadora fica com a sócia dona" nivel={1} moldura
        acoes={<a className="btn btn-pri" href={ROTAS_FINANCEIRO.resumo}><Icone nome="carteira" className="ico" />Ir para o Resumo</a>}>
        {`Nesta versão, só ${dono ?? "a sócia dona"} abre a calculadora da reforma tributária, porque ela mostra a folha e o pró-labore dos sócios. O resto do Financeiro continua com você.`}
      </Estado>
    </div>
  );
}

/** O aviso fixo, no alto: estimativa, premissas e o que fica de fora. */
function AvisoEstimativa({ versao }: { versao: string | null }) {
  return (
    <section className="rt-aviso campo-ambar" aria-labelledby="rt-t-aviso">
      <div className="rt-aviso-ico"><Icone nome="escudo" className="ico" /></div>
      <div>
        <h2 id="rt-t-aviso">É uma estimativa, não um parecer</h2>
        <ul>
          <li><b>Confirme com o seu contador</b> antes de mudar de regime ou fazer qualquer opção.</li>
          <li>As alíquotas de 2027 em diante são <b>premissas</b>: cada uma tem fonte e vigência na memória de cálculo.{versao ? ` ${versao}` : ""}</li>
          <li>A conta é da sociedade. <b>Ficam de fora</b> os lucros distribuídos aos sócios e a retenção de IR sobre dividendos (Lei 15.270/2025).</li>
        </ul>
      </div>
    </section>
  );
}

const textoVersao = (c: CalculoReforma) => (c.parametros ? `Parâmetros da versão ${c.parametros.versaoId}, de ${dataBr(c.parametros.publicadaEm)}.` : null);

/** O primeiro uso: o aviso próprio da calculadora, aceito pela sócia (fica no servidor). */
function PrimeiroUso({ aoAceitar }: { aoAceitar: () => Promise<string | null> }) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  return (
    <div className="rt">
      <Topo sobretitulo="Financeiro · só você vê" lede="Quanto o escritório pagaria de tributos e quanto sobraria em cada regime, ano a ano de 2027 a 2033, comparado com 2026. Os números vêm do seu Financeiro." />
      <section className="rt-aviso campo-ambar" aria-labelledby="rt-t-primeiro">
        <div className="rt-aviso-ico"><Icone nome="escudo" className="ico" /></div>
        <div>
          <p className="sobretitulo">Antes de começar</p>
          <h2 id="rt-t-primeiro">É uma estimativa, não um parecer</h2>
          <ul>
            <li>É uma <b>estimativa dos tributos da sociedade</b>, sem valor de parecer.</li>
            <li><b>Não inclui</b> os lucros distribuídos aos sócios nem a retenção de IR sobre dividendos (Lei 15.270/2025).</li>
            <li>As alíquotas de 2027 em diante são <b>premissas</b> até os atos oficiais.</li>
            <li><b>Confirme com o seu contador</b> antes de mudar de regime ou fazer qualquer opção.</li>
          </ul>
          {erro ? <p className="rt-erro" role="alert"><Icone nome="alerta" className="ico ico-s" />{erro}</p> : null}
          <div className="rt-aceite">
            <button className="btn btn-pri" type="button" disabled={enviando} onClick={async () => {
              setEnviando(true);
              setErro(await aoAceitar());
              setEnviando(false);
            }}>
              <Icone nome="check" className="ico" />{enviando ? "Abrindo…" : "Entendi, abrir a calculadora"}
            </button>
            <span>Fica registrado que você leu o aviso, com a data.</span>
          </div>
        </div>
      </section>
    </div>
  );
}

// ------------------------------------------------------------------------- a página

/** A Reforma tributária, dentro da área Financeiro. */
export function ReformaFinanceiro() {
  return (
    <MolduraArea area="FINANCEIRO" secao="reforma-tributaria" pagina="co-ficha co-carteira">
      {(e) => (e.dono ? <Calculadora /> : <SemAcesso escritorio={e} />)}
    </MolduraArea>
  );
}

function useCalculo() {
  const [carga, setCarga] = useState<Carga>({ estado: "carregando" });
  const carregar = useCallback(async () => {
    const s = await buscarSituacaoReforma();
    if (s && !s.ligada) return setCarga({ estado: "desligada" });
    const r = await chamarPortal<CalculoReforma>(API_REFORMA);
    if (r.ok) setCarga({ estado: "ok", dados: r.dados });
    else setCarga(desligadaPeloServidor(r.erro) ? { estado: "desligada" } : { estado: "erro", erro: r.erro });
  }, []);
  useEffect(() => {
    void Promise.resolve().then(carregar);
  }, [carregar]);
  return { carga, carregar };
}

function Calculadora() {
  const { carga, carregar } = useCalculo();
  if (carga.estado === "carregando") return <Carregando rotulo="Carregando a calculadora…" linhas={4} />;
  if (carga.estado === "desligada") return <Desligada />;
  if (carga.estado === "erro") return <ErroAoCarregar oque="a calculadora" aoTentar={() => void carregar()} texto={textoDoErro(carga.erro)} />;
  const c = carga.dados;
  if (!c.cenario?.aviso) {
    return (
      <PrimeiroUso aoAceitar={async () => {
        const r = await chamarPortal<CenarioInformado>(`${API_REFORMA}/aviso`, { metodo: "POST", corpo: {} });
        if (!r.ok) return textoDoErro(r.erro);
        await carregar();
        return null;
      }} />
    );
  }
  return <Tela c={c} recarregar={carregar} />;
}

function Tela({ c, recarregar }: { c: CalculoReforma; recarregar: () => Promise<void> }) {
  const [ano, setAno] = useState<number>(ANO_INICIAL);
  const [unidade, setUnidade] = useState<Unidade>("ano");
  const [aviso, setAviso] = useState<{ tom: "urgencia" | "info"; texto: string } | null>(null);
  const [salvando, setSalvando] = useState(false);
  const serie = c.resultado;
  const a = serie?.find((x) => x.ano === ano) ?? null;
  const travado = !!a?.semClassificacao.emissaoTravada;
  const versao = textoVersao(c);

  async function salvar(mudanca: Partial<SalvarCenarioReforma>): Promise<boolean> {
    setSalvando(true);
    const r = await chamarPortal<CenarioInformado>(`${API_REFORMA}/cenario`, { metodo: "PUT", corpo: corpoCenario(c.cenario, mudanca) });
    if (!r.ok) {
      setAviso(r.erro.codigo === "VERSION_CONFLICT"
        ? { tom: "info", texto: "Outra pessoa mudou estes dados agora. Carregamos a versão nova; confira e faça a mudança de novo." }
        : { tom: "urgencia", texto: `Não deu para salvar: ${textoDoErro(r.erro)}` });
    } else setAviso(null);
    await recarregar();
    setSalvando(false);
    return r.ok;
  }

  const emissoes = useEmissoes();
  const [emitindo, setEmitindo] = useState(false);
  const podeEmitir = !!serie && !travado && !salvando && !emitindo;

  async function emitir() {
    setEmitindo(true);
    const r = await chamarPortal<EmissaoReformaResumo>(`${API_REFORMA}/emissoes`, { metodo: "POST", corpo: {} });
    if (r.ok) {
      window.location.assign(rotaRelatorio(r.dados.id, true));
      return;
    }
    setAviso({ tom: "urgencia", texto: `O relatório não foi emitido. ${textoErroEmissao(r.erro)}` });
    await Promise.all([recarregar(), emissoes.carregar()]);
    setEmitindo(false);
  }

  const emitirTopo = (
    <button className="btn btn-sec" type="button" disabled={!podeEmitir} aria-describedby={travado ? "rt-travado" : undefined} onClick={() => void emitir()}>
      <Icone nome="baixar" className="ico" />{emitindo ? "Emitindo…" : "Emitir relatório"}
    </button>
  );
  const novos = emissoes.dados ? avisoParametrosNovos(emissoes.dados) : null;

  return (
    <div className="rt" aria-busy={salvando || undefined}>
      <Topo sobretitulo="Financeiro · só você vê" botao={emitirTopo}
        lede="Quanto o escritório pagaria de tributos e quanto sobraria em cada regime, ano a ano de 2027 a 2033, comparado com 2026. Os números vêm do seu Financeiro." />
      <AvisoEstimativa versao={versao} />
      {aviso ? <Aviso tom={aviso.tom}>{aviso.texto}</Aviso> : null}
      {novos ? <Aviso tom="info" titulo="Parâmetros novos desde o último relatório">{novos}</Aviso> : null}
      {serie && a ? <EmResumo serie={serie} ano={ano} cen={c.cenario} /> : null}

      <h2 className="rt-sec"><Disco n={1} />Dados do cálculo</h2>
      <div className="fi-grade fi-grade-meio rt-dados">
        <DoFinanceiro c={c} salvar={salvar} salvando={salvando} />
        <OQueInforma c={c} salvar={salvar} salvando={salvando} />
      </div>
      <Despesas c={c} a={a} recarregar={recarregar} />

      {serie && a ? (
        <>
          <h2 className="rt-sec"><Disco n={2} />Comparação do ano</h2>
          <BarraAno ano={ano} unidade={unidade} a={a} aoAno={setAno} aoUnidade={setUnidade} />
          <Cartoes a={a} cen={c.cenario} unidade={unidade} />
          <div className="rt-notas">
            <Semestres a={a} cen={c.cenario} />
            <ComoLer a={a} />
          </div>

          <h2 className="rt-sec"><Disco n={3} />Transição, de 2026 a 2033</h2>
          <Transicao serie={serie} ano={ano} cen={c.cenario} />

          <h2 className="rt-sec"><Disco n={4} />Memória de cálculo de {ano}</h2>
          <Memoria a={a} cen={c.cenario} />
          <section className="rt-prem" aria-labelledby="rt-t-prem">
            <h3 id="rt-t-prem"><Icone nome="alerta" className="ico" />Premissas do cálculo</h3>
            <ul>{a.premissas.map((p) => <li key={p}>{negritoAteDoisPontos(p)}</li>)}</ul>
          </section>
        </>
      ) : <Pendencias c={c} />}

      <Emitidos emissoes={emissoes.dados} erro={emissoes.erro} aoTentar={() => void emissoes.carregar()} />

      <div className="rt-fim">
        <p><Icone nome="escudo" className="ico" /><span>Estimativa da sociedade, sem lucros distribuídos (Lei 15.270/2025). Confirme com o seu contador.{versao ? ` ${versao}` : ""} O relatório fica guardado e reabre igual.</span></p>
        <button className="btn btn-pri" type="button" disabled={!podeEmitir} aria-describedby={travado ? "rt-travado" : undefined} onClick={() => void emitir()}>
          <Icone nome="baixar" className="ico" />{emitindo ? "Emitindo…" : "Emitir relatório em PDF"}
        </button>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------------- relatórios emitidos

function useEmissoes() {
  const [dados, setDados] = useState<EmissoesReforma | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const carregar = useCallback(async () => {
    const r = await chamarPortal<EmissoesReforma>(`${API_REFORMA}/emissoes`);
    if (r.ok) {
      setDados(r.dados);
      setErro(null);
    } else setErro(textoDoErro(r.erro));
  }, []);
  useEffect(() => {
    void Promise.resolve().then(carregar);
  }, [carregar]);
  return { dados, erro, carregar };
}

/** A lista dos relatórios já emitidos, cada um com Reabrir (a página do retrato guardado). */
function Emitidos({ emissoes, erro, aoTentar }: { emissoes: EmissoesReforma | null; erro: string | null; aoTentar: () => void }) {
  const lista = emissoes?.emissoes ?? [];
  return (
    <Folha id="rt-t-emis" icone="doc" titulo="Relatórios emitidos"
      sub="Cada relatório guarda os números, a classificação, a declaração e os parâmetros do dia. Reabrir mostra igual ao emitido.">
      {erro ? (
        <p className="rt-emis-vazio"><Icone nome="alerta" className="ico ico-s" />Não deu para carregar a lista: {erro}{" "}
          <button className="ver" type="button" onClick={aoTentar}>Tentar de novo</button></p>
      ) : !emissoes ? (
        <p className="rt-emis-vazio">Carregando os relatórios…</p>
      ) : lista.length === 0 ? (
        <p className="rt-emis-vazio">Nenhum relatório emitido ainda. Ao emitir, ele fica guardado aqui para levar ao seu contador.</p>
      ) : (
        <ul className="rt-sem-l rt-emis">
          {lista.map((e) => (
            <li key={e.id}>
              <span>
                <b>Relatório nº {e.numero}</b>
                <small>{textoEmissao(e).replace(/^Relatório nº \d+, e/, "E")}. {textoVersaoParametros(e.versaoParametros)}</small>
                {e.melhor2027?.rotulo ? <small>Maior resultado em 2027: {e.melhor2027.rotulo}</small> : null}
              </span>
              <a className="btn btn-sec btn-compacto" href={rotaRelatorio(e.id)} aria-label={`Reabrir o relatório nº ${e.numero}`}>
                <Icone nome="doc" className="ico" />Reabrir
              </a>
            </li>
          ))}
        </ul>
      )}
    </Folha>
  );
}

const Disco = ({ n }: { n: number }) => <span className="disco" style={{ "--d": "34px", "--f": "18px" } as CSSProperties}><span>{n}</span></span>;

function negritoAteDoisPontos(t: string): ReactNode {
  const i = t.indexOf(":");
  if (i < 0 || i > 40) return t;
  return <><b>{t.slice(0, i)}.</b>{` ${t.slice(i + 1).trim().replace(/^./, (x) => x.toUpperCase())}`}</>;
}

// ------------------------------------------------------------------------- em resumo

function EmResumo({ serie, ano, cen }: { serie: ResultadoAnoReforma[]; ano: number; cen: CenarioInformado | null }) {
  const r = resumoDoAno(serie, ano, cen);
  if (!r) return null;
  return (
    <section className="folha rt-resumo" aria-labelledby="rt-t-resumo">
      <div className="folha-cab"><div><p className="sobretitulo">Em resumo · {ano}</p><h2 id="rt-t-resumo">{r.titulo}</h2></div></div>
      <ul className="rt-resumo-l">
        <li><Icone nome="check" className="ico" /><span><b>{r.frente}</b> {r.frenteResto}</span></li>
        <li><Icone nome="historico" className="ico" /><span><b>{r.ate}</b>{r.ateResto}</span></li>
        {r.pesar ? <li><Icone nome="pessoas" className="ico" /><span><b>Um ponto a pesar:</b> {r.pesar} Esta versão não calcula desconto ou reajuste de honorários.</span></li> : null}
        <li><Icone nome="agenda" className="ico" /><span><b>Próxima escolha:</b> o 2º semestre de 2027, em março. Leve o PDF ao seu contador antes de decidir.</span></li>
      </ul>
    </section>
  );
}

// ------------------------------------------------------------------------- dados do Financeiro

type Salvar = (m: Partial<SalvarCenarioReforma>) => Promise<boolean>;

function DoFinanceiro({ c, salvar, salvando }: { c: CalculoReforma; salvar: Salvar; salvando: boolean }) {
  const itens = itensDoFinanceiro(c);
  const falta = itens.filter((i) => !i.conferido).length;
  return (
    <Folha id="rt-t-fin" icone="carteira" titulo="Do seu Financeiro" sub={textoConferir(falta)}>
      <ul className="rt-lista">
        {itens.map((i) => <ItemFinanceiro key={i.chave} i={i} c={c} salvar={salvar} salvando={salvando} />)}
      </ul>
    </Folha>
  );
}

function ItemFinanceiro({ i, c, salvar, salvando }: { i: ItemDado; c: CalculoReforma; salvar: Salvar; salvando: boolean }) {
  const [ajustando, setAjustando] = useState(i.falta);
  const id = `rt-d-${i.chave.toLowerCase()}`;
  const confirmar = () => void salvar({ confirmados: [...new Set([...(c.cenario?.confirmados ?? []), i.chave])] as ConfirmacaoReforma[] });
  return (
    <li className={i.conferido ? "" : "rt-pend"}>
      <div className="rt-d">
        <p className="rt-d-rot" id={`${id}-r`}>{i.rotulo}</p>
        <p className="rt-d-val num">{i.valor}</p>
        <p className="rt-d-orig">{i.origem}</p>
      </div>
      {i.conferido ? (
        <span className="selo selo-em-dia"><Icone nome="check" className="ico" />Confirmado</span>
      ) : ajustando && i.ajuste ? (
        <Ajuste i={i} c={c} salvando={salvando} aoCancelar={i.falta ? null : () => setAjustando(false)}
          aoSalvar={async (m) => {
            if (await salvar(m)) setAjustando(false);
          }} />
      ) : (
        <span className="rt-acoes-sug">
          <span className="selo rt-selo-sug">Sugerido</span>
          {i.ajuste ? <button className="btn btn-sec btn-compacto" type="button" disabled={salvando} aria-describedby={`${id}-r`} onClick={() => setAjustando(true)}>Ajustar</button> : null}
          <button className="btn btn-pri btn-compacto" type="button" disabled={salvando} aria-describedby={`${id}-r`} onClick={confirmar}>
            <Icone nome="check" className="ico" />Confirmar
          </button>
        </span>
      )}
    </li>
  );
}

const centavosParaTexto = (c: number | null | undefined) => (c === null || c === undefined ? "" : reais(c).replace("R$ ", ""));

function Ajuste({ i, c, salvando, aoSalvar, aoCancelar }: {
  i: ItemDado; c: CalculoReforma; salvando: boolean; aoSalvar: (m: Partial<SalvarCenarioReforma>) => Promise<void>; aoCancelar: (() => void) | null;
}) {
  const f = c.financeiro;
  const cen = c.cenario;
  const inicial = (): string[] => {
    if (i.ajuste === "pessoas") return [String(cen?.socios ?? f.pessoas.socios), String(cen?.advogadosNaoSocios ?? f.pessoas.advogadosNaoSocios), String(cen?.empregados ?? f.pessoas.empregados)];
    if (i.chave === "RBT12") return [centavosParaTexto(cen?.rbt12)];
    if (i.chave === "FOLHA") return [centavosParaTexto(cen?.folhaMensal ?? f.folhaMensal)];
    if (i.chave === "PRO_LABORE") return [centavosParaTexto(cen?.proLaboreMensal ?? f.proLaboreMensal)];
    const pj = cen?.parcelaPj ?? f.parcelaPj;
    return [pj === null ? "" : String(Math.round(Number(pj) * 10000) / 100).replace(".", ",")];
  };
  const [v, setV] = useState<string[]>(inicial);
  const [erro, setErro] = useState<string | null>(null);
  const id = `rt-aj-${i.chave.toLowerCase()}`;

  function montar(): Partial<SalvarCenarioReforma> | string {
    if (i.ajuste === "pessoas") {
      const n = v.map((x) => Number(x.trim()));
      if (n.some((x) => !Number.isInteger(x) || x < 0 || x > 999) || v.some((x) => x.trim() === "")) return "Use números inteiros, de 0 a 999.";
      return { socios: n[0]!, advogadosNaoSocios: n[1]!, empregados: n[2]! };
    }
    if (i.ajuste === "percentual") {
      const p = lerPercentual(v[0]!);
      return p === null ? "Escreva um percentual de 0 a 100, como 65 ou 65,5." : { parcelaPj: p };
    }
    let d: number;
    try {
      d = lerReais(v[0]!).centavos;
    } catch {
      return "Escreva o valor em reais, como 1.440.000,00.";
    }
    if (d < 0) return "O valor não pode ser negativo.";
    if (i.chave === "RBT12") return { rbt12: d };
    if (i.chave === "FOLHA") return { folhaMensal: d };
    return { proLaboreMensal: d };
  }

  const campo = (k: number, rotulo: string, modo: "decimal" | "numeric") => (
    <label className="campo" key={k}>
      <span className="campo-rotulo">{rotulo}</span>
      <input className="entrada" inputMode={modo} value={v[k]} aria-invalid={erro ? true : undefined} aria-describedby={erro ? `${id}-e` : undefined}
        onChange={(e) => setV((x) => x.map((y, j) => (j === k ? e.target.value : y)))} />
    </label>
  );
  return (
    <form className="rt-ajuste" aria-label={`Ajustar ${i.rotulo}`} noValidate onSubmit={(e) => {
      e.preventDefault();
      const m = montar();
      if (typeof m === "string") return setErro(m);
      setErro(null);
      void aoSalvar(m);
    }}>
      <div className="rt-ajuste-campos">
        {i.ajuste === "pessoas" ? (
          <>{campo(0, "Sócios", "numeric")}{campo(1, "Advogados não sócios", "numeric")}{campo(2, "Empregados", "numeric")}</>
        ) : campo(0, i.chave === "RBT12" ? "RBT12, em reais" : i.ajuste === "percentual" ? "Clientes PJ, em % do recebido" : `${i.rotulo} por mês, em reais`, "decimal")}
      </div>
      {erro ? <p className="erro-msg" id={`${id}-e`}><Icone nome="alerta" className="ico ico-s" />{erro}</p> : null}
      <div className="rt-acoes-sug">
        {aoCancelar ? <button className="btn btn-sec btn-compacto" type="button" onClick={aoCancelar}>Cancelar</button> : null}
        <button className="btn btn-pri btn-compacto" type="submit" disabled={salvando}><Icone nome="check" className="ico" />Salvar</button>
      </div>
    </form>
  );
}

// ------------------------------------------------------------------------- o que a sócia informa

const REGIMES = ["SIMPLES_UNIFICADO", "SIMPLES_HIBRIDO", "PRESUMIDO", "REAL"] as const;

function OQueInforma({ c, salvar, salvando }: { c: CalculoReforma; salvar: Salvar; salvando: boolean }) {
  const cen = c.cenario;
  const regime = cen?.regimeAtual ?? null;
  const simples = regime === "SIMPLES_UNIFICADO" || regime === "SIMPLES_HIBRIDO";
  const cond = cen?.art127.condicoes ?? [false, false, false, false, false];
  const decl = textoDeclaracao(cen);
  return (
    <Folha id="rt-t-inf" icone="lapis" titulo="O que você informa" sub="Só o escritório sabe. Fica guardado para a próxima vez.">
      <div className="rt-form">
        <div className={simples ? "rt-2" : undefined}>
          <label className="campo"><span className="campo-rotulo">Regime hoje</span>
            <select className="entrada" value={regime ?? ""} disabled={salvando} aria-invalid={regime ? undefined : true} aria-describedby={regime ? undefined : "rt-aj-regime"}
              onChange={(e) => {
                const r = e.target.value as (typeof REGIMES)[number];
                const s1 = r === "SIMPLES_UNIFICADO" ? "UNIFICADO" : r === "SIMPLES_HIBRIDO" ? "HIBRIDO" : null;
                void salvar({ regimeAtual: r, simples2027S1: cen?.simples2027S1 ?? s1 });
              }}>
              {regime ? null : <option value="">Escolha o regime</option>}
              {REGIMES.map((r) => <option key={r} value={r}>{NOME_REGIME[r]}</option>)}
            </select>
            {regime ? null : <span className="campo-ajuda" id="rt-aj-regime">Sem o regime de hoje, a comparação não roda.</span>}
          </label>
          {simples ? (
            <label className="campo"><span className="campo-rotulo">1º semestre de 2027</span>
              <select className="entrada" value={cen?.simples2027S1 ?? ""} disabled={salvando} aria-describedby="rt-aj-s1"
                onChange={(e) => void salvar({ simples2027S1: e.target.value as "UNIFICADO" | "HIBRIDO" })}>
                {cen?.simples2027S1 ? null : <option value="">Escolha</option>}
                <option value="UNIFICADO">Simples unificado</option>
                <option value="HIBRIDO">Simples híbrido</option>
              </select>
              <span className="campo-ajuda" id="rt-aj-s1">Já decidido: a opção fechou em 30/11/2026.</span>
            </label>
          ) : null}
        </div>
        <Municipio c={c} salvar={salvar} salvando={salvando} />
        <fieldset className="rt-127">
          <legend>Redução de 30% no IBS/CBS (art. 127 da LC 214/2025)</legend>
          <p className="campo-ajuda">A redução só vale se as cinco condições forem verdadeiras. Desmarque qualquer uma e ela sai do cálculo.</p>
          {CONDICOES_127.map((t, k) => (
            <label className="rt-chk" key={t}>
              <input type="checkbox" checked={cond[k]} disabled={salvando}
                onChange={(e) => void salvar({ art127: cond.map((x, j) => (j === k ? e.target.checked : x)) as [boolean, boolean, boolean, boolean, boolean] })} />
              <span>{t}</span>
            </label>
          ))}
          <p className="rt-decl"><Icone nome={decl.ok ? "check" : "alerta"} className="ico ico-s" />
            <span>{decl.ok && cen?.art127.declaradoPor && cen.art127.declaradoEm
              ? <>Declarado por <b>{cen.art127.declaradoPor.nome}</b> em {quandoBr(cen.art127.declaradoEm)}. No PDF: “redução aplicada por declaração do escritório”.</>
              : decl.texto}</span>
          </p>
        </fieldset>
      </div>
    </Folha>
  );
}

function Municipio({ c, salvar, salvando }: { c: CalculoReforma; salvar: Salvar; salvando: boolean }) {
  const atual = c.municipio;
  const [texto, setTexto] = useState(atual ? textoMunicipio(atual) : "");
  const [lista, setLista] = useState<MunicipioReforma[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const cen = c.cenario;
  const iss = textoIss(c);
  const precisaIss = c.iss.length === 0;
  async function carregarLista() {
    if (lista) return;
    const r = await chamarPortal<MunicipioReforma[]>(`${API_REFORMA}/municipios`);
    if (r.ok) setLista(r.dados);
  }
  function escolher(t: string) {
    setTexto(t);
    const m = lista?.find((x) => textoMunicipio(x) === t);
    if (m && m.codigoIbge !== atual?.codigoIbge) {
      setErro(null);
      void salvar({ municipioIbge: m.codigoIbge });
    }
  }
  const origem = cen?.municipioIbge ? "Escolhido por você." : atual ? "Sugerido pelo endereço do escritório." : "Escolha o município da sede do escritório.";
  return (
    <>
      <label className="campo"><span className="campo-rotulo">Município da sede</span>
        <span className="rt-busca"><Icone nome="busca" className="ico" />
          <input className="entrada" list="rt-municipios" value={texto} disabled={salvando} aria-describedby="rt-aj-mun" autoComplete="off"
            onFocus={() => void carregarLista()} onChange={(e) => escolher(e.target.value)}
            onBlur={() => {
              if (lista && texto && !lista.some((x) => textoMunicipio(x) === texto)) setErro("Escolha um município da lista.");
            }} />
        </span>
        <datalist id="rt-municipios">{(lista ?? []).map((m) => <option key={m.codigoIbge} value={textoMunicipio(m)} />)}</datalist>
        <span className="campo-ajuda" id="rt-aj-mun">{erro ? `${erro} ` : ""}{origem}{iss ? ` ${iss}` : precisaIss && atual ? " Este município ainda não tem o ISS nos parâmetros: informe abaixo." : ""}</span>
      </label>
      {precisaIss ? <IssInformado c={c} salvar={salvar} salvando={salvando} /> : null}
    </>
  );
}

function IssInformado({ c, salvar, salvando }: { c: CalculoReforma; salvar: Salvar; salvando: boolean }) {
  const i = c.cenario?.iss ?? null;
  const [modalidade, setModalidade] = useState<"FIXO" | "PERCENTUAL">(i?.modalidade ?? "FIXO");
  const [valor, setValor] = useState(i?.modalidade === "PERCENTUAL" ? String(Math.round(Number(i.aliquota ?? 0) * 10000) / 100).replace(".", ",") : centavosParaTexto(i?.anualProfissional));
  const [erro, setErro] = useState<string | null>(null);
  return (
    <fieldset className="rt-127">
      <legend>ISS informado pelo escritório</legend>
      <div className="rt-2">
        <label className="campo"><span className="campo-rotulo">Como cobra</span>
          <select className="entrada" value={modalidade} onChange={(e) => setModalidade(e.target.value as "FIXO" | "PERCENTUAL")}>
            <option value="FIXO">Fixo por profissional</option>
            <option value="PERCENTUAL">Percentual sobre o preço</option>
          </select>
        </label>
        <label className="campo"><span className="campo-rotulo">{modalidade === "FIXO" ? "Por profissional, por ano (R$)" : "Alíquota (%), até 5"}</span>
          <input className="entrada" inputMode="decimal" value={valor} aria-invalid={erro ? true : undefined} aria-describedby={erro ? "rt-iss-e" : undefined} onChange={(e) => setValor(e.target.value)} />
        </label>
      </div>
      {erro ? <p className="erro-msg" id="rt-iss-e"><Icone nome="alerta" className="ico ico-s" />{erro}</p> : null}
      <div className="rt-acoes-sug">
        <button className="btn btn-pri btn-compacto" type="button" disabled={salvando} onClick={() => {
          if (modalidade === "PERCENTUAL") {
            const p = lerPercentual(valor);
            if (p === null || Number(p) <= 0 || Number(p) > 0.05) return setErro("Escreva a alíquota de 0,01 a 5, como 2 ou 5.");
            setErro(null);
            return void salvar({ iss: { modalidade, aliquota: p, anualProfissional: null } });
          }
          let d = 0;
          try {
            d = lerReais(valor).centavos;
          } catch {
            d = 0;
          }
          if (d <= 0) return setErro("Escreva o valor em reais, como 2.537,26.");
          setErro(null);
          void salvar({ iss: { modalidade, anualProfissional: d, aliquota: null } });
        }}><Icone nome="check" className="ico" />Salvar o ISS</button>
      </div>
    </fieldset>
  );
}

// ------------------------------------------------------------------------- despesas e fornecedores

function Despesas({ c, a, recarregar }: { c: CalculoReforma; a: ResultadoAnoReforma | null; recarregar: () => Promise<void> }) {
  const [aberta, setAberta] = useState<DespesaCategoriaReforma | null>(null);
  const sem = a?.semClassificacao;
  const fr = sem?.fracao ? Number(sem.fracao) : 0;
  const pctSem = sem?.fracao ? pct(sem.fracao, 0) : "0%";
  return (
    <section className="folha" aria-labelledby="rt-t-cat" style={{ overflow: "hidden" }}>
      <div className="folha-cab"><div><h2 id="rt-t-cat"><Icone nome="filtro" className="ico" />Despesas e fornecedores</h2>
        <p className="sub">Cada categoria vem com um padrão. Detalhe por fornecedor só quando um deles for diferente.</p></div></div>
      <table className="re-tab rt-tab-cat">
        <colgroup><col style={{ width: "18%" }} /><col style={{ width: "16%" }} /><col /><col style={{ width: 130 }} /></colgroup>
        <thead><tr><th scope="col">Categoria</th><th scope="col" className="v">No ano</th><th scope="col">Como entra no cálculo</th><th scope="col"><span className="sr">Ação</span></th></tr></thead>
        <tbody>
          {c.financeiro.despesas.map((d) => {
            const k = classeDaCategoria(c, d);
            return (
              <tr key={d.categoria}>
                <th scope="row">{nomeCategoria(d)}</th>
                <td className="v num" data-rot="No ano">{reais(d.valor)}</td>
                <td data-rot="Como entra">{textoClasse(k.classe, k.nota)}<small>{textoDetalhe(c, d)}</small></td>
                <td className="rt-ac">
                  <button className="ver" type="button" aria-haspopup="dialog" aria-label={`Detalhar ${nomeCategoria(d)}`} onClick={() => setAberta(d)}>
                    Detalhar<Icone nome="dir" className="ico ico-s" />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="rt-faixa">
        <div className="rt-faixa-txt">
          <b>Sem classificação: {sem ? reais(sem.valor.centavos) : "R$ 0,00"}</b>
          <span>{pctSem} das despesas do ano. Até 5%, conta como fornecedor sem crédito. Acima de 5%, o PDF fica travado até classificar.</span>
          {sem?.emissaoTravada ? <span className="rt-trava" id="rt-travado"><Icone nome="cadeado" className="ico ico-s" />O PDF está travado: classifique as despesas acima de 5%.</span> : null}
        </div>
        <div className="rt-medidor" role="img" aria-label={`${pctSem} sem classificação, limite de 5%`}>
          <span className="rt-med-val" style={{ width: `${Math.min(100, fr * 1000)}%` }} />
          <span className="rt-lim" style={{ left: "50%" }}><i>limite 5%</i></span>
        </div>
      </div>
      {aberta ? <JanelaCategoria c={c} d={aberta} aoFechar={() => setAberta(null)} recarregar={recarregar} /> : null}
    </section>
  );
}

const TIPOS: TipoFornecedor[] = ["REGULAR", "SIMPLES", "NAO_CONTRIBUINTE", "SEM_CLASSIFICACAO"];
type Linha = { tipo: TipoFornecedor | "CATEGORIA"; reducao: ReducaoFornecedor; pis: boolean };

function JanelaCategoria({ c, d, aoFechar, recarregar }: {
  c: CalculoReforma; d: DespesaCategoriaReforma; aoFechar: () => void; recarregar: () => Promise<void>;
}) {
  const k = classeDaCategoria(c, d);
  const atualCat = c.classificacoes.find((x) => x.nivel === "CATEGORIA" && x.chave === d.categoria) ?? null;
  const [cat, setCat] = useState<Linha>({ tipo: k.classe.tipo, reducao: k.classe.reducao, pis: k.classe.pisCofins2026 });
  const [forn, setForn] = useState<Record<string, Linha>>(() => Object.fromEntries(d.fornecedores.map((f) => {
    const x = c.classificacoes.find((y) => y.nivel === "FORNECEDOR" && y.chave === f.chave);
    return [f.chave, x ? { tipo: x.tipo, reducao: x.reducao, pis: x.pisCofins2026 } : { tipo: "CATEGORIA", reducao: 0, pis: false }];
  })));
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const nome = nomeCategoria(d);

  async function enviar() {
    setEnviando(true);
    const pedidos: Promise<{ ok: boolean; erro?: ErroApi }>[] = [];
    const mudouCat = cat.tipo !== k.classe.tipo || cat.reducao !== k.classe.reducao || cat.pis !== k.classe.pisCofins2026;
    if (mudouCat && cat.tipo !== "CATEGORIA") {
      pedidos.push(chamarPortal(`${API_REFORMA}/classificacoes`, { metodo: "PUT", corpo: {
        nivel: "CATEGORIA", chave: d.categoria, tipo: cat.tipo, reducao: cat.reducao, creditavel: creditavelDoTipo(cat.tipo), pisCofins2026: cat.pis, versao: atualCat?.versao ?? 0,
      } }));
    }
    for (const f of d.fornecedores) {
      const l = forn[f.chave]!;
      const x = c.classificacoes.find((y) => y.nivel === "FORNECEDOR" && y.chave === f.chave);
      if (l.tipo === "CATEGORIA") {
        if (x) pedidos.push(chamarPortal(`${API_REFORMA}/classificacoes/remover`, { metodo: "POST", corpo: { nivel: "FORNECEDOR", chave: f.chave, versao: x.versao } }));
      } else if (!x || x.tipo !== l.tipo || x.reducao !== l.reducao || x.pisCofins2026 !== l.pis) {
        pedidos.push(chamarPortal(`${API_REFORMA}/classificacoes`, { metodo: "PUT", corpo: {
          nivel: "FORNECEDOR", chave: f.chave, tipo: l.tipo, reducao: l.reducao, creditavel: creditavelDoTipo(l.tipo), pisCofins2026: l.pis, versao: x?.versao ?? 0,
        } }));
      }
    }
    const rs = await Promise.all(pedidos);
    const falhou = rs.find((r) => !r.ok);
    await recarregar();
    setEnviando(false);
    if (falhou?.erro) {
      setErro(falhou.erro.codigo === "VERSION_CONFLICT" ? "Outra pessoa mudou esta classificação agora. Carregamos a versão nova; confira de novo." : textoDoErro(falhou.erro));
      return;
    }
    aoFechar();
  }

  const seletor = (l: Linha, aoMudar: (l: Linha) => void, rotulo: string, comCategoria: boolean) => (
    <div className="rt-2">
      <label className="campo"><span className="campo-rotulo">{rotulo}</span>
        <select className="entrada" value={l.tipo} onChange={(e) => {
          const t = e.target.value as Linha["tipo"];
          aoMudar({ tipo: t, reducao: t === "REGULAR" ? l.reducao : 0, pis: t === "REGULAR" });
        }}>
          {comCategoria ? <option value="CATEGORIA">Igual à categoria</option> : null}
          {TIPOS.map((t) => <option key={t} value={t}>{NOME_TIPO[t]}</option>)}
        </select>
      </label>
      {l.tipo === "REGULAR" ? (
        <label className="campo"><span className="campo-rotulo">Redução de alíquota</span>
          <select className="entrada" value={l.reducao} onChange={(e) => aoMudar({ ...l, reducao: Number(e.target.value) as ReducaoFornecedor })}>
            {REDUCOES_FORNECEDOR.map((r) => <option key={r} value={r}>{r === 0 ? "Sem redução" : `${r}%`}</option>)}
          </select>
        </label>
      ) : null}
    </div>
  );

  return (
    <Janela id="rt-janela-cat" aberta aoFechar={aoFechar} titulo={`Como ${nome} entra no cálculo`} sobretitulo="Despesas e fornecedores" descricao="rt-janela-cat-d"
      aoEnviar={() => void enviar()}
      pe={<>
        <button className="btn btn-sec" type="button" onClick={aoFechar}>Cancelar</button>
        <button className="btn btn-pri" type="submit" disabled={enviando}><Icone nome="check" className="ico" />{enviando ? "Salvando…" : "Salvar"}</button>
      </>}>
      <p id="rt-janela-cat-d" className="campo-ajuda">
        {reais(d.valor)} no ano, em {d.contas} {d.contas === 1 ? "conta paga" : "contas pagas"}. A redução vale para o fornecedor ou a categoria inteira, e não por compra.
      </p>
      {erro ? <p className="erro-msg" role="alert"><Icone nome="alerta" className="ico ico-s" />{erro}</p> : null}
      <div className="rt-jan-bloco">
        <h3>Padrão da categoria</h3>
        {seletor(cat, setCat, `Tipo de ${nome}`, false)}
        {cat.tipo === "REGULAR" ? (
          <label className="rt-chk"><input type="checkbox" checked={cat.pis} onChange={(e) => setCat({ ...cat, pis: e.target.checked })} />
            <span>Dá crédito de PIS/Cofins em 2026 (só o Lucro Real usa)</span></label>
        ) : null}
      </div>
      {d.fornecedores.length ? (
        <div className="rt-jan-bloco">
          <h3>Por fornecedor</h3>
          <ul className="rt-jan-forn">
            {d.fornecedores.map((f) => (
              <li key={f.chave}>
                <p><b>{f.nome ?? f.chave}</b><span className="num">{reais(f.valor)}</span></p>
                {seletor(forn[f.chave]!, (l) => setForn((x) => ({ ...x, [f.chave]: l })), `Tipo de ${f.nome ?? f.chave}`, true)}
              </li>
            ))}
          </ul>
        </div>
      ) : <p className="campo-ajuda">Nenhum fornecedor com nome nesta categoria no período.</p>}
    </Janela>
  );
}

// ------------------------------------------------------------------------- comparação do ano

function BarraAno({ ano, unidade, a, aoAno, aoUnidade }: { ano: number; unidade: Unidade; a: ResultadoAnoReforma; aoAno: (n: number) => void; aoUnidade: (u: Unidade) => void }) {
  return (
    <section className="re-barra rt-barra" aria-label="Ano da comparação">
      <span className="re-rot" aria-hidden="true">Ano</span>
      <div className="chips" role="group" aria-label="Ano">
        {ANOS_COMPARACAO.map((n) => <button key={n} type="button" aria-pressed={n === ano} onClick={() => aoAno(n)}>{n}</button>)}
      </div>
      <div className="chips rt-un" role="group" aria-label="Valores">
        {UNIDADES.map((u) => <button key={u.u} type="button" aria-pressed={u.u === unidade} onClick={() => aoUnidade(u.u)}>{u.nome}</button>)}
      </div>
      <p className="re-per">
        <b>{ano}, comparado com 2026</b>
        <span>CBS {pct(a.aliquotas.cbs, 2)} e IBS {pct(a.aliquotas.ibs, 2)} {premissaNoAno(a) ? <span className="selo rt-premissa">premissa</span> : null}</span>
      </p>
    </section>
  );
}

function Cartoes({ a, cen, unidade }: { a: ResultadoAnoReforma; cen: CenarioInformado | null; unidade: Unidade }) {
  const cs = cartoesDoAno(a, cen);
  return <div className="rt-cards">{cs.map((c) => <CartaoRegime key={c.id} c={c} a={a} cen={cen} unidade={unidade} />)}</div>;
}

function CartaoRegime({ c, a, cen, unidade }: { c: Cartao; a: ResultadoAnoReforma; cen: CenarioInformado | null; unidade: Unidade }) {
  const r = c.r;
  const receita = r.receita.centavos;
  const id = `rt-c-${c.id.toLowerCase()}`;
  const rot = unidade === "mes" ? `Resultado por mês em ${a.ano}` : unidade === "receita" ? `Resultado em ${a.ano}, sobre a receita` : `Resultado em ${a.ano}`;
  const nota = notaCartao(c, a, cen);
  return (
    <section className={c.melhor ? "rt-card rt-melhor campo-vinho" : `rt-card${c.fora ? " rt-fora" : ""}`} aria-labelledby={id}>
      <div className="rt-card-cab">
        <p className="sobretitulo">{c.sobre}</p>
        <h3 id={id}>{c.nome}</h3>
        {c.melhor || c.hoje ? (
          <div className="rt-selos">
            {c.melhor ? <span className="selo rt-selo-melhor"><Icone nome="check" className="ico" />Maior resultado em {a.ano}</span> : null}
            {c.hoje ? <span className="selo rt-selo-hoje">Seu regime hoje</span> : null}
          </div>
        ) : null}
      </div>
      <p className="rt-rot">{rot}</p>
      <p className="rt-res num">{naUnidade(r.resultado.centavos, receita, unidade)}</p>
      <p className="rt-cmp"><Icone nome="historico" className="ico" /><span>{textoVariacao(r.variacao2026.centavos)}</span></p>
      <dl className="rt-dl">
        <div><dt>{unidade === "mes" ? "Tributos por mês" : "Tributos no ano"}</dt><dd className="num">{naUnidade(r.totalTributos.centavos, receita, unidade)}</dd></div>
        <div><dt>Carga sobre a receita</dt><dd className="num">{pct(r.carga)}</dd></div>
        <div><dt>Margem</dt><dd className="num">{pct(r.margem)}</dd></div>
        <div><dt>Crédito do cliente PJ</dt><dd className="num">{r.creditoPj100 ? <>{reais(r.creditoPj100.centavos)}<small> a cada R$ 100</small></> : "—"}</dd></div>
      </dl>
      {nota ? <p className="rt-card-nota">{nota}</p> : null}
    </section>
  );
}

function Semestres({ a, cen }: { a: ResultadoAnoReforma; cen: CenarioInformado | null }) {
  const ops = opcoesSimples(a, cen);
  const decidido = a.ano === 2027 && cen?.simples2027S1;
  return (
    <section className="folha rt-sem" aria-labelledby="rt-t-sem">
      <div className="folha-cab"><div><h2 id="rt-t-sem"><Icone nome="agenda" className="ico" />No Simples, a escolha é por semestre</h2>
        <p className="sub">{decidido ? "O 1º semestre de 2027 já está decidido. O 2º você escolhe em março de 2027." : `Em ${a.ano}, cada semestre pode ser unificado ou híbrido.`}</p></div></div>
      <ul className="rt-sem-l">
        {ops.map((o) => (
          <li key={o.r.id}><span><b>{o.nome}</b><small>{o.nota}</small></span><b className="num">{reaisInteiros(o.r.resultado.centavos)}</b></li>
        ))}
      </ul>
    </section>
  );
}

function ComoLer({ a }: { a: ResultadoAnoReforma }) {
  const r = a.regimes[0];
  return (
    <section className="folha rt-leia" aria-labelledby="rt-t-leia">
      <div className="folha-cab"><div><h2 id="rt-t-leia"><Icone nome="ajuda" className="ico" />Como ler</h2></div></div>
      <dl className="rt-leia-dl">
        <div><dt>Resultado</dt><dd>{r ? `Receita de ${reais(r.receita.centavos)} menos despesas de ${reais(r.despesas.centavos)} e menos os tributos.` : ""} É o que sobra para a sociedade antes de distribuir lucros.</dd></div>
        <div><dt>Crédito do cliente PJ</dt><dd>Quanto o cliente empresa abate do IBS/CBS dele a cada R$ 100 pagos ao escritório. Pesa na hora de negociar honorários.</dd></div>
      </dl>
    </section>
  );
}

// ------------------------------------------------------------------------- transição

function Transicao({ serie, ano, cen }: { serie: ResultadoAnoReforma[]; ano: number; cen: CenarioInformado | null }) {
  return (
    <section className="folha" aria-labelledby="rt-t-tr" style={{ overflow: "hidden" }}>
      <div className="folha-cab"><div><h2 id="rt-t-tr"><Icone nome="historico" className="ico" />Resultado de cada regime, ano a ano</h2>
        <p className="sub">Com as mesmas receitas e despesas de hoje. O maior de cada ano vem marcado.</p></div></div>
      <table className="re-tab rt-tab-tr" aria-labelledby="rt-t-tr">
        <colgroup><col style={{ width: 92 }} /><col style={{ width: "23%" }} /><col /><col /><col /><col /></colgroup>
        <thead><tr><th scope="col">Ano</th><th scope="col">O que muda</th><th scope="col" className="v">Simples unificado</th><th scope="col" className="v">Simples híbrido</th><th scope="col" className="v">Lucro Presumido</th><th scope="col" className="v">Lucro Real</th></tr></thead>
        <tbody>
          {serie.map((x) => {
            const m = oQueMuda(serie, x.ano);
            const cs = cartoesDoAno(x, cen);
            const cls = [x.ano === serie[0]!.ano ? "rt-base" : "", x.ano === ano ? "rt-sel" : ""].filter(Boolean).join(" ") || undefined;
            return (
              <tr key={x.ano} className={cls}>
                <th scope="row"><span className="rt-ano">{x.ano}</span>{x.ano === ano ? <small>ano escolhido</small> : null}</th>
                <td className="rt-muda"><b>{m.titulo}</b><span>{m.texto}</span>{m.selo ? <span className={m.selo === "base" ? "selo selo-neutro" : "selo rt-premissa"}>{m.selo}</span> : null}</td>
                {cs.map((c) => (
                  <td key={c.id} className={c.melhor ? "v rt-best" : "v"} data-rot={c.longo}>
                    <b className="num">{reaisInteiros(c.r.resultado.centavos)}</b>
                    {c.melhor ? <span className="rt-maior"><Icone nome="check" className="ico" />maior</span> : null}
                    <small>tributos {reaisInteiros(c.r.totalTributos.centavos)}</small>
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="pt-pe-folha"><Icone nome="ajuda" className="ico" /><span>De 2027 em diante, as alíquotas são premissas. A CBS de 2027 depende de resolução do Senado. Quando sair um parâmetro novo, o Portal avisa e recalcula; os PDFs já emitidos não mudam.</span></p>
    </section>
  );
}

// ------------------------------------------------------------------------- memória

function Memoria({ a, cen }: { a: ResultadoAnoReforma; cen: CenarioInformado | null }) {
  const cs = cartoesDoAno(a, cen);
  const desp = a.regimes[0]?.despesas;
  return (
    <div className="rt-mems">
      {cs.map((c) => (
        <BlocoMemoria key={c.id} nome={c.longo} total={`${reaisInteiros(c.r.totalTributos.centavos)} de tributos em ${a.ano}`} linhas={c.r.memoria} />
      ))}
      <BlocoMemoria nome="Despesas do ano" total={desp ? `${reaisInteiros(desp.centavos)} em ${a.ano}` : ""} linhas={a.memoriaComum} />
    </div>
  );
}

function BlocoMemoria({ nome, total, linhas }: { nome: string; total: string; linhas: ResultadoAnoReforma["memoriaComum"] }) {
  return (
    <details className="rt-mem">
      <summary><Icone nome="doc" className="ico" /><span className="rt-mem-nome">{nome}</span><span className="rt-mem-tot num">{total}</span><Icone nome="baixo" className="ico re-seta" /></summary>
      <table className="rt-tab-mem">
        <caption className="sr">Memória de cálculo: {nome}</caption>
        <colgroup><col style={{ width: "27%" }} /><col style={{ width: "33%" }} /><col style={{ width: "15%" }} /><col style={{ width: "25%" }} /></colgroup>
        <thead><tr><th scope="col">Linha</th><th scope="col">Conta</th><th scope="col" className="v">Valor</th><th scope="col">Fonte e vigência</th></tr></thead>
        <tbody>
          {linhas.map((l, k) => {
            const x = linhaMemoria(l);
            return (
              <tr key={k} className={/^Tributos do ano$|^Despesas do ano$/.test(l.rotulo) ? "rt-total" : undefined}>
                <th scope="row">{x.linha}</th>
                <td className="rt-conta" data-rot="Conta">{x.conta}</td>
                <td className="v num" data-rot="Valor">{x.valor}</td>
                <td className="rt-fonte" data-rot="Fonte e vigência">{x.fonte}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </details>
  );
}

// ------------------------------------------------------------------------- sem cálculo

function Pendencias({ c }: { c: CalculoReforma }) {
  const itens: string[] = [];
  if (c.pendencias.includes("REGIME")) itens.push("o regime de hoje, em “O que você informa”");
  if (c.pendencias.includes("ISS")) itens.push("o município da sede ou o ISS, em “O que você informa”");
  if (c.pendencias.includes("RBT12")) itens.push("o RBT12, porque o Financeiro tem menos de 12 meses com dado");
  if (c.pendencias.includes("PARAMETROS")) itens.push("os parâmetros tributários, que a Equipe T3jus ainda não publicou");
  const texto = c.erro
    ? `A conta parou num ponto que precisa de ajuste: ${c.erro.mensagem}. Fale com a Equipe T3jus pela Ajuda.`
    : `Para comparar os regimes, falta ${itens.join("; ")}. Quando estiver tudo aqui, a comparação, a transição e a memória aparecem nesta página.`;
  return (
    <Estado icone="relogio" titulo={c.erro ? "A comparação não fechou" : "Falta pouco para comparar"} nivel={2} moldura>
      {texto}
    </Estado>
  );
}
