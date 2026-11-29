// Teste grátis de 7 dias no Console (CO-09, F1.35): as regras de texto das telas aprovadas em
// docs/design/aprovadas/teste-gratis (carteira.html e ficha.html, D42), separadas para os testes.
// As datas vêm prontas do banco (1162 e 1163); aqui só se escreve o que a tela mostra.

import {
  COMO_CONFIRMOU, diaBrasilia, diaComSemana, diaMesTeste, diaSeguinte, querAssinar, somarDias,
  type AvisoEnviadoTeste, type AvisoPrevistoTeste, type PassoAvisoTeste, type TesteCarteira, type TesteConsole,
} from "@t3jus/domain";
import type { NomeIcone } from "../Icone.tsx";
import type { ClienteCarteira } from "./carteira.ts";
import { dataBr } from "./cobranca.ts";
import { hora } from "./tempo.ts";

export interface SeloTeste {
  classe: string;
  icone: NomeIcone;
  texto: string;
}

const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** "Quinta-feira, 03/12/2026". */
export function diaLongo(iso: string): string {
  return `${maiuscula(diaComSemana(iso))}/${iso.slice(0, 4)}`;
}

/** "no domingo, 29/11" ou "na quinta-feira, 03/12". */
export function noDia(iso: string): string {
  const s = diaComSemana(iso);
  return `${s.startsWith("sábado") || s.startsWith("domingo") ? "no" : "na"} ${s}`;
}

/** "27/11/2026, 23h40", no horário de Brasília. */
export function instante(iso: string): string {
  return `${dataBr(iso)}, ${hora(iso)}`;
}

/** "hoje" ou "ontem" para o dia do instante, ou null. */
export function diaRelativo(iso: string, hoje: string): string | null {
  const d = diaBrasilia(iso);
  if (d === hoje) return "hoje";
  if (diaSeguinte(d) === hoje) return "ontem";
  return null;
}

/** "Marina Ribeiro" → "Marina". */
export const primeiroNome = (nome: string | null | undefined) => (nome ?? "").trim().split(/\s+/)[0] || null;

/** Plural simples: "1 dia", "3 dias". */
export const dias = (n: number) => `${n} ${n === 1 ? "dia" : "dias"}`;

// ------------------------------------------------------------------ Selos

const SELO_QUER: SeloTeste = { classe: "selo selo-quer", icone: "assinar", texto: "Quer assinar" };

/**
 * Os selos do teste na coluna Pendências da carteira (desenho, decisão 5). O assinado e o
 * dispensado seguem como os outros escritórios, sem selo do teste.
 */
export function selosCarteira(t: TesteCarteira | null | undefined): SeloTeste[] {
  if (!t) return [];
  const quer = querAssinar(t) ? [SELO_QUER] : [];
  switch (t.situacao) {
    case "PREVISTO":
      return [{ classe: "selo selo-previsto", icone: "ampulheta", texto: "Teste previsto" }];
    case "EM_TESTE":
      return [
        t.prorrogado && t.fim
          ? { classe: "selo selo-teste", icone: "mais-dias", texto: `Em teste · até ${diaMesTeste(t.fim)}` }
          : { classe: "selo selo-teste", icone: "ampulheta", texto: `Em teste · dia ${t.diaAtual ?? 1} de ${t.totalDias ?? 7}` },
        ...quer,
      ];
    case "ACABOU":
      return [{ classe: "selo selo-acabou", icone: "alerta", texto: t.fim ? `Teste acabou em ${diaMesTeste(t.fim)}` : "Teste acabou" }, ...quer];
    case "REPETIDO":
      return [{ classe: "selo selo-repetido", icone: "repetido", texto: "Teste repetido · decidir" }];
    default:
      return [];
  }
}

/** Os selos do cabeçalho da ficha e do quadro do teste. */
export function selosFicha(t: TesteConsole | null | undefined): SeloTeste[] {
  if (!t) return [];
  const quer = t.pedido && (t.situacao === "EM_TESTE" || t.situacao === "ACABOU") ? [SELO_QUER] : [];
  switch (t.situacao) {
    case "PREVISTO":
      return [{ classe: "selo selo-previsto", icone: "ampulheta", texto: "Teste previsto" }];
    case "EM_TESTE":
      return [
        t.prorrogado
          ? { classe: "selo selo-teste", icone: "mais-dias", texto: `Em teste · dia ${t.diaAtual} de ${t.totalDias}, prorrogado` }
          : { classe: "selo selo-teste", icone: "ampulheta", texto: `Em teste · dia ${t.diaAtual} de ${t.totalDias}` },
        ...quer,
      ];
    case "ACABOU":
      return [{ classe: "selo selo-acabou", icone: "alerta", texto: `Teste acabou em ${diaMesTeste(t.fim!)} · sem assinar` }, ...quer];
    case "REPETIDO":
      return [{ classe: "selo selo-repetido", icone: "repetido", texto: "Teste repetido · decidir" }];
    case "DISPENSADO":
      return [{ classe: "selo selo-dispensado", icone: "dispensar", texto: "Teste dispensado" }];
    case "ASSINADO":
      return [{ classe: "selo selo-assinado", icone: "check", texto: t.fim ? `Assinado · teste até ${diaMesTeste(t.fim)}` : "Assinado" }];
    default:
      return [];
  }
}

// ------------------------------------------------------------------ Pedem você agora

export interface TarefaTeste {
  clienteId: string;
  titulo: string;
  detalhe: string;
}

/**
 * O que o teste pede na carteira: confirmar quem pediu para assinar (Administração e Financeiro) e
 * decidir o teste acabado ou repetido (Administração). Os pedidos mais antigos primeiro.
 */
export function tarefasDoTeste(lista: Pick<ClienteCarteira, "id" | "nome" | "funcoes" | "teste">[], hoje: string): TarefaTeste[] {
  const confirmar: (TarefaTeste & { k: string })[] = [];
  const decidir: (TarefaTeste & { k: string })[] = [];
  for (const c of lista) {
    const t = c.teste;
    if (!t) continue;
    const adm = c.funcoes.includes("ADMINISTRACAO");
    if (querAssinar(t) && (adm || c.funcoes.includes("FINANCEIRO"))) {
      const quando = t.querAssinarEm!;
      const rel = diaRelativo(quando, hoje);
      const prazo = t.fim ? (t.situacao === "EM_TESTE" ? `teste até ${diaMesTeste(t.fim)}` : `teste acabou em ${diaMesTeste(t.fim)}`) : "";
      confirmar.push({
        k: quando, clienteId: c.id, titulo: `Confirmar a assinatura da ${c.nome}`,
        detalhe: `Pediu ${rel ?? `em ${dataBr(quando).slice(0, 5)}`}, ${hora(quando)}${prazo ? ` · ${prazo}` : ""}`,
      });
    } else if (adm && t.situacao === "ACABOU" && t.fim) {
      decidir.push({ k: t.fim, clienteId: c.id, titulo: `Decidir o teste da ${c.nome}`, detalhe: `Acabou em ${diaMesTeste(t.fim)} sem assinar` });
    } else if (adm && t.situacao === "REPETIDO") {
      decidir.push({ k: "9", clienteId: c.id, titulo: `Decidir o teste repetido da ${c.nome}`, detalhe: "Só consulta até a decisão" });
    }
  }
  const ordem = (a: { k: string }, b: { k: string }) => (a.k < b.k ? -1 : a.k > b.k ? 1 : 0);
  return [...confirmar.sort(ordem), ...decidir.sort(ordem)].map(({ k: _, ...t }) => t);
}

// ------------------------------------------------------------------ A tira dos dias

export interface DiaDoTeste {
  /** 1 a N, ou null nos dias de só consulta depois do fim. */
  n: number | null;
  data: string;
  estado: "passou" | "hoje" | "falta" | "depois";
  extra: boolean;
}

/** Os dias do teste (com os de só consulta depois do fim, até 7), do jeito da tira do desenho. */
export function diasDoTeste(t: Pick<TesteConsole, "inicio" | "fim" | "hoje" | "fimOriginal">): DiaDoTeste[] {
  if (!t.inicio || !t.fim) return [];
  const r: DiaDoTeste[] = [];
  for (let d = t.inicio, n = 1; d <= t.fim; d = diaSeguinte(d), n++) {
    r.push({ n, data: d, estado: d < t.hoje ? "passou" : d === t.hoje ? "hoje" : "falta", extra: !!t.fimOriginal && d > t.fimOriginal });
  }
  for (let d = diaSeguinte(t.fim), i = 0; d <= t.hoje && i < 7; d = diaSeguinte(d), i++) r.push({ n: null, data: d, estado: "depois", extra: false });
  return r;
}

// ------------------------------------------------------------------ Os avisos à sócia dona

export interface LinhaAviso {
  feito: boolean;
  rotulo: string;
  texto: string;
}

const ROTULO: Record<PassoAvisoTeste, string> = { TESTE_COMECOU: "Dia 1", TESTE_ACABANDO: "Dia 5", TESTE_ULTIMO_DIA: "Dia 7", TESTE_ACABOU: "Dia 8" };

function quando(iso: string, hoje: string): string {
  const d = diaBrasilia(iso);
  return `${d === hoje ? "hoje, " : ""}${diaMesTeste(d)}, ${hora(iso).replace(/h00$/, "h")}`;
}

const minuscula = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

function descartado(motivo: string | null): string {
  return `não saiu: ${motivo ? minuscula(motivo.replace(/\.$/, "")) : "o aviso foi descartado"}. O motivo está no histórico.`;
}

/** O texto de cada passo, igual ao do e-mail e do sino (desenho, ficha). */
function textoPasso(tipo: PassoAvisoTeste, fim: string, enviado: boolean): string {
  switch (tipo) {
    case "TESTE_COMECOU":
      return `e-mail e sino: “Seu teste vai até ${diaComSemana(fim)}.”`;
    case "TESTE_ACABANDO":
      return enviado ? "e-mail e sino: faltam 3 dias, com “Quero assinar”" : "“Faltam 3 dias.”";
    case "TESTE_ULTIMO_DIA":
      return "“Hoje é o último dia do seu teste.”";
    case "TESTE_ACABOU":
      return enviado ? `“O teste terminou em ${diaMesTeste(fim)}. Seus dados estão guardados.”` : "“O teste terminou. Seus dados estão guardados.” Só sai sem assinatura.";
  }
}

function linhaPrevista(a: AvisoPrevistoTeste, fim: string, hoje: string, rotulo = ROTULO[a.tipo]): LinhaAviso {
  const e = a.envio;
  if (e?.situacao === "ENVIADO") return { feito: true, rotulo, texto: `${quando(e.em, hoje)} · ${textoPasso(a.tipo, fim, true)}` };
  if (e?.situacao === "DESCARTADO") return { feito: false, rotulo, texto: descartado(e.motivo) };
  return { feito: false, rotulo, texto: `${diaMesTeste(a.dia)}, 8h · ${textoPasso(a.tipo, fim, false)}` };
}

const CURTO_ANTES: Record<PassoAvisoTeste, string> = {
  TESTE_COMECOU: "e-mail e sino", TESTE_ACABANDO: "faltam 3 dias", TESTE_ULTIMO_DIA: "último dia, antes da prorrogação", TESTE_ACABOU: "fim, antes da prorrogação",
};

/**
 * As linhas de "Avisos à sócia dona". Sem prorrogação, um passo por linha. Prorrogado, os passos do
 * último dia de antes, os que já saíram de novo para a data nova e os que faltam, juntos.
 */
export function linhasAvisos(t: Pick<TesteConsole, "fim" | "hoje" | "prorrogado" | "avisosPrevistos" | "avisosEnviados" | "situacao">): LinhaAviso[] {
  if (!t.fim) return [];
  const fim = t.fim;
  const previstos = t.avisosPrevistos;
  const assinado = t.situacao === "ASSINADO";
  const naoSaem = previstos.filter((a) => !a.sai && !a.envio);
  const fimAssinado: LinhaAviso[] = assinado && naoSaem.length
    ? [{ feito: false, rotulo: naoSaem.map((a) => ROTULO[a.tipo]).join(" e ").replace(/ e Dia/g, " e dia"), texto: "não saem mais, porque a assinatura foi confirmada." }]
    : [];
  if (!t.prorrogado) {
    return [...previstos.filter((a) => a.sai || a.envio).map((a) => linhaPrevista(a, fim, t.hoje)), ...fimAssinado];
  }
  const antes: LinhaAviso[] = t.avisosEnviados
    .filter((a: AvisoEnviadoTeste) => (a.fim !== fim || a.tipo === "TESTE_COMECOU") && a.situacao !== "NA_FILA")
    .map((a) => a.situacao === "ENVIADO"
      ? { feito: true, rotulo: ROTULO[a.tipo], texto: `${quando(a.em, t.hoje)} · ${CURTO_ANTES[a.tipo]}` }
      : { feito: false, rotulo: ROTULO[a.tipo], texto: descartado(a.motivo) });
  const novos = previstos.filter((a) => a.tipo !== "TESTE_COMECOU");
  const deNovo: LinhaAviso[] = novos
    .filter((a) => a.envio && a.envio.situacao !== "NA_FILA")
    .map((a) => a.envio!.situacao === "ENVIADO"
      ? { feito: true, rotulo: "De novo, para a data nova", texto: `${quando(a.envio!.em, t.hoje)} · “Seu teste vai até ${diaComSemana(fim)}.”` }
      : linhaPrevista(a, fim, t.hoje));
  const faltam = novos.filter((a) => a.sai && (!a.envio || a.envio.situacao === "NA_FILA"));
  const partes = faltam.map((a) =>
    a.tipo === "TESTE_ACABANDO" ? `faltam 3 dias · ${diaMesTeste(a.dia)}, 8h` : a.tipo === "TESTE_ULTIMO_DIA" ? `último dia · ${diaMesTeste(a.dia)}, 8h` : `fim · ${diaMesTeste(a.dia)}, 8h, só sem assinatura`);
  const linhaFaltam: LinhaAviso[] = partes.length
    ? [{ feito: false, rotulo: maiuscula(partes[0]!.split(" · ")[0]!), texto: [partes[0]!.split(" · ").slice(1).join(" · "), ...partes.slice(1).map((p) => `e ${p}`)].join(" · ") }]
    : [];
  return [...antes, ...deNovo, ...linhaFaltam, ...fimAssinado];
}

// ------------------------------------------------------------------ A prorrogação

/** O antes e o depois da janela de prorrogar: o último dia e o total de dias. */
export function antesDepois(t: Pick<TesteConsole, "inicio" | "fim">, novoFim: string) {
  const total = (fim: string) => Math.round((Date.parse(fim) - Date.parse(t.inicio!)) / 864e5) + 1;
  return {
    hoje: { dia: diaMesTeste(t.fim!), semana: diaComSemana(t.fim!).split(",")[0]!, total: total(t.fim!) },
    novo: { dia: diaMesTeste(novoFim), semana: diaComSemana(novoFim).split(",")[0]!, total: total(novoFim) },
    /** Os avisos saem de novo para a data nova (1163) e a cobrança passa a começar no dia seguinte. */
    acabando: diaMesTeste(somarDias(novoFim, -2)),
    cobranca: dataBr(diaSeguinte(novoFim)),
  };
}

/** A data nova vale: depois do último dia de agora e não antes de hoje (o banco confere de novo). */
export function fimNovoValido(novo: string | null, t: Pick<TesteConsole, "fim" | "hoje">): novo is string {
  return !!novo && !!t.fim && novo > t.fim && novo >= t.hoje;
}

/** "Pediu no Portal (Quero assinar)", ou o código, se vier outro. */
export const textoComo = (como: string | null | undefined) => (como && como in COMO_CONFIRMOU ? COMO_CONFIRMOU[como as keyof typeof COMO_CONFIRMOU] : como ?? "");
