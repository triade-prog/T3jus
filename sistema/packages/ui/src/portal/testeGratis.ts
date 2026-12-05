// Teste grátis de 7 dias no Portal (CO-09, F1.36): as regras de texto das telas aprovadas em
// docs/design/aprovadas/teste-gratis (inicio.html e portal-escritorio.html, estados tg-*; D42,
// Carol, 27/11/2026, com as 8 decisões do NOTAS.md). As datas e o que cada pessoa vê vêm prontos
// do banco (`teste_bloco_portal`, 1162); aqui só se escreve o que a tela mostra, separado para os
// testes. O gênero do sócio dono não é conhecido: onde o desenho diz "a sócia dona", a tela usa o
// nome com "quem cuida do escritório", como as faixas da cobrança (F1.20).

import { diaComSemana, diaMesTeste, diaSeguinte, FRASE_ACEITE_ASSINATURA, mesPorExtenso, somarDias, type DocumentosVigentes, type TestePortal } from "@t3jus/domain";
import type { NomeIcone } from "../Icone.tsx";
import { dataBr } from "../console/cobranca.ts";
import { hora } from "../console/tempo.ts";

type Datado = Extract<TestePortal, { situacao: "PREVISTO" | "EM_TESTE" | "ACABOU" | "ASSINADO" }>;

const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Dias de a até b, contando os dois ("2026-11-27" e "2026-12-03" dão 7). */
export function diasEntre(a: string, b: string): number {
  const ms = (iso: string) => {
    const [x, m, d] = iso.slice(0, 10).split("-").map(Number) as [number, number, number];
    return Date.UTC(x, m - 1, d);
  };
  return Math.round((ms(b) - ms(a)) / 864e5) + 1;
}

/** "Faltam 2 dias, contando hoje." */
export function faltam(n: number): string {
  return n === 1 ? "Falta 1 dia, contando hoje." : `Faltam ${n} dias, contando hoje.`;
}

/** "quinta, 03/12" (o herói do Início, onde cabe pouco). */
export function diaCurto(iso: string): string {
  return diaComSemana(iso).replace("-feira", "");
}

/** "Quinta-feira, 03/12/2026". */
export function diaLongoPortal(iso: string): string {
  return `${maiuscula(diaComSemana(iso))}/${iso.slice(0, 4)}`;
}

/** "01/12, às 16h20" (o pedido para assinar, no horário de Brasília). */
export function quandoPediu(iso: string): string {
  return `${dataBr(iso).slice(0, 5)}, às ${hora(iso)}`;
}

/** "Janeiro de 2027 · vence em 10/01/2027" (a primeira fatura). */
export function primeiraFatura(c: NonNullable<Datado["cobranca"]>): string {
  const mes = maiuscula(mesPorExtenso(c.primeiraCompetencia));
  return c.primeiroVencimento ? `${mes} · vence em ${dataBr(c.primeiroVencimento)}` : mes;
}

/** Com quem a equipe fala no só consulta: o nome, sem o gênero. */
export function falarCom(socioDono: string | null): string {
  return socioDono ? `${socioDono}, quem cuida do escritório` : "o sócio dono";
}

const datado = (t: TestePortal | null | undefined): t is Datado => !!t && t.situacao !== "AGUARDANDO_LIBERACAO";
/** Dentro dos dias do teste (do dia 1 ao último), em teste ou já assinado. */
export const dentroDoTeste = (t: TestePortal | null | undefined): t is Datado & { inicio: string; fim: string } =>
  datado(t) && !!t.inicio && !!t.fim && t.hoje >= t.inicio && t.hoje <= t.fim;

export type TipoTira = "teste" | "pedido" | "ultimo" | "consulta" | "assinado";

export interface TiraTeste {
  tipo: TipoTira;
  classe: string;
  icone: NomeIcone;
  forte: string;
  resto: string;
  /** "Ver o plano": só o sócio dono, que vê Plano e faturas. */
  verPlano: boolean;
  /** "Baixar os dados": só o sócio dono, que exporta. */
  baixar: boolean;
  /** "Quero assinar": o sócio, enquanto pode pedir. */
  quero: boolean;
}

const CLASSE: Record<TipoTira, string> = {
  teste: "tg-tira",
  pedido: "tg-tira tg-t-pedido",
  assinado: "tg-tira tg-t-pedido",
  ultimo: "tg-tira tg-t-ultimo",
  consulta: "tg-tira tg-t-consulta",
};

function tira(tipo: TipoTira, icone: NomeIcone, forte: string, resto: string, o: Partial<Pick<TiraTeste, "verPlano" | "baixar" | "quero">> = {}): TiraTeste {
  return { tipo, classe: CLASSE[tipo], icone, forte, resto, verPlano: !!o.verPlano, baixar: !!o.baixar, quero: !!o.quero };
}

/** Quem pediu: "Você pediu" ou "Marina Ribeiro pediu". */
function quemPediu(p: { por: string | null }, eu: string): string {
  return !p.por || p.por === eu ? "Você pediu" : `${p.por} pediu`;
}

/**
 * A faixa do teste no alto de todas as páginas (desenho, inicio.html: dia1, dia6, equipe, pedido,
 * ultimo, consulta, consulta-equipe e assinado). `dono` é o sócio dono (vê o plano e exporta);
 * `eu` é o nome de quem está no Portal. Null: sem faixa (previsto, dispensado, assinado depois do fim).
 */
export function tiraDoTeste(t: TestePortal | null | undefined, dono: boolean, eu: string): TiraTeste | null {
  if (!t) return null;
  if (t.situacao === "AGUARDANDO_LIBERACAO") {
    // Decisão 7: só consulta, sem dizer o motivo.
    return tira("consulta", "cadeado", "Portal só para consulta.", "A equipe do T3jus está liberando o seu acesso.");
  }
  if (!t.fim) return null;
  const ate = diaComSemana(t.fim);
  if (t.situacao === "ACABOU") {
    if (!t.souSocio) {
      return tira("consulta", "cadeado", "Portal só para consulta.",
        `O teste do T3jus terminou em ${diaMesTeste(t.fim)}. Você continua vendo tudo. Para voltar ao normal, fale com ${falarCom(t.socioDono)}.`);
    }
    const pedido = t.pedido ? ` ${quemPediu(t.pedido, eu)} para assinar em ${quandoPediu(t.pedido.em)}; a equipe do T3jus confirma com você.` : "";
    return tira("consulta", "cadeado", "Portal só para consulta.",
      `O teste terminou em ${diaMesTeste(t.fim)}. Seus dados estão guardados: você vê e baixa tudo, mas ninguém cria nem muda nada.${pedido}`,
      { baixar: dono, quero: t.podePedir });
  }
  if (!dentroDoTeste(t)) return null;
  if (t.situacao === "ASSINADO") {
    if (!t.souSocio || !t.assinadaEm) return null;
    const fatura = t.cobranca ? ` A primeira fatura, de ${mesPorExtenso(t.cobranca.primeiraCompetencia, true)}, chega em ${diaMesTeste(t.cobranca.primeiraEmitidaEm)}.` : "";
    return tira("assinado", "check", `Assinatura confirmada em ${dataBr(t.assinadaEm).slice(0, 5)}.`, `O teste segue até ${ate}.${fatura}`, { verPlano: dono });
  }
  if (t.situacao !== "EM_TESTE") return null;
  const forte = `Teste grátis do T3jus até ${ate}.`;
  if (!t.souSocio) {
    const conta = t.faltamDias ? `${faltam(t.faltamDias)} ` : "";
    return tira("teste", "ampulheta", forte, `${conta}Quem assina pelo escritório é ${t.socioDono ?? "o sócio dono"}.`);
  }
  if (t.pedido) {
    return tira("pedido", "assinar", `${quemPediu(t.pedido, eu)} para assinar em ${quandoPediu(t.pedido.em)}.`,
      `A equipe do T3jus confirma o plano com você. O teste continua até ${ate}.`, { verPlano: dono });
  }
  if (t.ultimoDia) {
    return tira("ultimo", "relogio", "Hoje é o último dia do seu teste.",
      `A partir de amanhã, ${diaMesTeste(diaSeguinte(t.fim))}, o Portal fica só para consulta até a assinatura. Nada é apagado.`, { verPlano: dono, quero: t.podePedir });
  }
  const resto = t.faltamDias ? faltam(t.faltamDias) : `Hoje é o dia ${t.diaAtual ?? 1} de ${t.totalDias ?? 7}. Nada é cobrado no teste.`;
  return tira("teste", "ampulheta", forte, resto, { verPlano: dono, quero: t.podePedir });
}

/**
 * O quadro de boas-vindas no Início (decisão 8): só o sócio dono, com o teste em andamento, até ele
 * fechar ou até o Início ter conteúdo próprio, o que vier primeiro; nunca depois do teste.
 */
export function mostraBoasVindas(t: TestePortal | null | undefined, o: { dono: boolean; fechado: boolean; inicioVazio: boolean }): boolean {
  return o.dono && !o.fechado && o.inicioVazio && t?.situacao === "EM_TESTE" && dentroDoTeste(t);
}

/** A chave do "fechei as boas-vindas" no navegador (uma conveniência de quem vê; nada no servidor). */
export const chaveBoasVindas = (escritorioId: string) => `t3jus.boas-vindas-teste.${escritorioId}`;

/** O parágrafo das boas-vindas: o dia 1 como no desenho; nos outros dias, quando começou e quanto falta. */
export function textoBoasVindas(t: Datado & { inicio: string; fim: string }, escritorio: string): { antes: string; ate: string; depois: string } {
  const n = diasEntre(t.hoje, t.fim);
  if (t.hoje === t.inicio) {
    return { antes: `O teste da ${escritorio} começou agora, no seu primeiro acesso. Ele vai até `, ate: diaComSemana(t.fim),
      depois: `: ${n} ${n === 1 ? "dia" : "dias"}, contando hoje. A equipe do escritório usa o Portal inteiro, e nada é cobrado.` };
  }
  return { antes: `O teste da ${escritorio} começou em ${diaMesTeste(t.inicio)}, no primeiro acesso. Ele vai até `, ate: diaComSemana(t.fim),
    depois: `: ${n === 1 ? "falta 1 dia" : `faltam ${n} dias`}, contando hoje. A equipe do escritório usa o Portal inteiro, e nada é cobrado.` };
}

/** "Os 7 dias": o começo, o lembrete do dia 5, o último dia e o só consulta (com "Hoje," no dia de hoje). */
export function linhaDosDias(t: Datado & { inicio: string; fim: string }): { dia: string; texto: string }[] {
  const rot = (iso: string) => (iso === t.hoje ? `Hoje, ${diaMesTeste(iso)}` : diaMesTeste(iso));
  const lembrete = somarDias(t.fim, -2);
  const linhas = [
    { dia: rot(t.inicio), texto: t.hoje === t.inicio ? "O teste começa. Mandamos um e-mail com a data do fim." : "O teste começou. Mandamos um e-mail com a data do fim." },
  ];
  if (lembrete > t.inicio) linhas.push({ dia: rot(lembrete), texto: "Lembrete: faltam 3 dias." });
  linhas.push({ dia: rot(t.fim), texto: "Último dia do teste." });
  linhas.push({ dia: rot(diaSeguinte(t.fim)), texto: "Sem assinatura, o Portal fica só para consulta. Nada é apagado, e você baixa tudo." });
  return linhas;
}

/** O que o lado do teste mostra em Plano e faturas antes da assinatura (portal-escritorio.html). */
export type LadoPlanoTeste = "teste" | "pedido" | "assinado" | "acabou";

export function ladoDoPlano(t: TestePortal | null | undefined, faturas: number): LadoPlanoTeste | null {
  if (!datado(t) || faturas > 0) return null;
  if (t.situacao === "ACABOU") return "acabou";
  if (t.situacao === "ASSINADO") return dentroDoTeste(t) || !!t.cobranca ? "assinado" : null;
  if (t.situacao !== "EM_TESTE" || !dentroDoTeste(t)) return null;
  return t.pedido ? "pedido" : "teste";
}

/** O pé da folha, sem faturas ainda. */
export function peSemFatura(lado: LadoPlanoTeste, t: Datado): string {
  if (lado === "acabou") return "Nenhuma fatura. Sem assinatura, nada é cobrado.";
  if (lado === "assinado" && t.cobranca) {
    return `Nenhuma fatura ainda. A primeira, de ${mesPorExtenso(t.cobranca.primeiraCompetencia)}, é emitida em ${dataBr(t.cobranca.primeiraEmitidaEm)}.`;
  }
  return "Nenhuma fatura ainda. Durante o teste, nada é cobrado; as faturas aparecem aqui depois da assinatura.";
}

// ---------------------------------------------------------------------------------------
// A caixa do aceite no "Quero assinar" (F2.29, SC-04, desenho D49)

export type VersoesAceite = { termos: number; privacidade: number };

/** As versões de um DocumentosVigentes (ou do detalhe do TERMOS_DESATUALIZADOS); sem as duas, null. */
export function versoesVigentes(x: unknown): VersoesAceite | null {
  const v = (d: unknown) => {
    const n = typeof d === "object" && d !== null ? (d as { versao?: unknown }).versao : null;
    return typeof n === "number" && Number.isInteger(n) && n >= 1 ? n : null;
  };
  const o = (typeof x === "object" && x !== null ? x : {}) as Partial<Record<keyof DocumentosVigentes, unknown>>;
  const termos = v(o.termos);
  const privacidade = v(o.privacidade);
  return termos && privacidade ? { termos, privacidade } : null;
}

/**
 * A frase da caixa em pedaços, para os dois nomes virarem links: sai da mesma constante que o
 * servidor grava com o aceite (FRASE_ACEITE_ASSINATURA), então o que a pessoa lê é o que fica gravado.
 */
export function partesFraseAceite(): { antes: string; termos: string; meio: string; privacidade: string; depois: string } {
  const termos = "Termos de uso";
  const privacidade = "Política de privacidade";
  const [antes = "", resto = ""] = FRASE_ACEITE_ASSINATURA.split(termos);
  const [meio = "", depois = ""] = resto.split(privacidade);
  return { antes, termos, meio, privacidade, depois };
}
