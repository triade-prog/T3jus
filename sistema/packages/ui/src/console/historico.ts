// Histórico administrativo do Console (CO-04): cada ação do banco vira uma frase para quem
// lê. As pessoas citadas nos dados vêm por id; quem chama diz o nome que conhece.

import { CATEGORIAS_DOCUMENTO, COMO_CONFIRMOU, diaBrasilia, diaComSemana, diaMesTeste, diaSeguinte, ESTAGIOS, FUNCOES_CONSOLE, mesPorExtenso, somarDias } from "@t3jus/domain";

export interface EventoHistorico {
  id: number;
  ocorridoEm: string;
  autor: { id: string; nome: string | null } | null;
  acao: string;
  entidade: string;
  entidadeId: string | null;
  dados: Record<string, unknown> | null;
  interno?: boolean;
}

export interface FraseEvento {
  /** Quem fez (em negrito na tela); null quando foi o sistema. */
  quem: string | null;
  /** O que fez, depois do nome. */
  fez: string;
  /** Linha de detalhe, opcional. */
  detalhe?: string;
  /** O ponto da linha do tempo, quando não é o de sempre: "sis" (o sistema) ou "forte". */
  ponto?: "sis" | "forte";
}

const TIPO_AVISO: Record<string, string> = { TESTE_COMECOU: "do dia 1", TESTE_ACABANDO: "do dia 5", TESTE_ULTIMO_DIA: "do último dia", TESTE_ACABOU: "do fim do teste" };

const MOTIVO_DESCARTE: Record<string, string> = {
  PRORROGADO: "O último dia do teste mudou: o aviso sai para a data nova.",
  ASSINADO: "A assinatura foi confirmada: os avisos do teste param.",
  DISPENSADO: "O teste foi dispensado: os avisos do teste param.",
  CONTRATO_ENCERRADO: "O contrato foi encerrado.",
  SEM_SOCIO: "O escritório estava sem sócio dono.",
};

const dm = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v) ? diaMesTeste(v.slice(0, 10)) : "uma data");
const aspas = (v: unknown) => (typeof v === "string" && v ? `“${v}”` : undefined);

/** O dia em que o passo do aviso sai, pelo último dia do teste (1163). */
function diaDoPasso(tipo: unknown, fim: unknown): string | null {
  if (typeof fim !== "string") return null;
  const f = fim.slice(0, 10);
  return tipo === "TESTE_ACABANDO" ? somarDias(f, -2) : tipo === "TESTE_ULTIMO_DIA" ? f : tipo === "TESTE_ACABOU" ? diaSeguinte(f) : null;
}

/**
 * O aviso do dia 5 (1165): quantos dias faltavam no envio e se a assinatura estava preparada. Os
 * eventos de antes da 1165 não têm as chaves e ficam com "Faltam 3 dias." apenas.
 */
function detalheDoDia5(d: Record<string, unknown>): string {
  const n = typeof d.faltam_dias === "number" && d.faltam_dias > 0 ? d.faltam_dias : 3;
  const faltam = n === 1 ? "Falta 1 dia." : `Faltam ${n} dias.`;
  return d.assinatura_preparada === true ? `${faltam} A assinatura já estava preparada.`
    : d.assinatura_preparada === false ? `${faltam} A assinatura não estava preparada.`
    : faltam;
}

/**
 * "Plano Escritório, todo dia 10, Pix. Ainda sem confirmação." (desenho, tg-ribeiro). O desenho só
 * tem o Pix, e a cobrança vai mudar (Mercado Pago, só Pix por enquanto): outra forma não é citada.
 */
function detalheDaAssinatura(d: Record<string, unknown>): string {
  const plano = typeof d.plano === "string" && d.plano ? (/^plano\b/i.test(d.plano) ? d.plano : `Plano ${d.plano}`) : null;
  const partes = [plano, typeof d.dia === "number" ? `todo dia ${d.dia}` : null, d.forma === "PIX" ? "Pix" : null].filter(Boolean);
  return `${partes.length ? `${partes.join(", ")}. ` : ""}Ainda sem confirmação.`;
}

/** Os eventos do teste grátis (CO-09, F1.35), com as frases do desenho (ficha.html?aba=historico). */
function fraseDoTeste(e: EventoHistorico, quem: string | null, nomeDe: (id: string) => string | null, escritorio?: string): FraseEvento | null {
  const d = e.dados ?? {};
  const autor = e.autor?.nome ?? null;
  switch (e.acao) {
    case "teste.comecou":
      return d.origem === "LIBERADO"
        ? { quem: null, ponto: "sis", fez: `começou o teste grátis, liberado por ${autor ?? "alguém da Administração"}`, detalhe: `Dia 1: ${dm(d.inicio)}. Último dia: ${dm(d.fim)}.` }
        : {
            quem: null, ponto: "sis", fez: `começou o teste grátis no primeiro acesso de ${autor ?? "um sócio"}`,
            detalhe: `Dia 1: ${dm(d.inicio)}. Último dia: ${dm(d.fim)}. Só consulta a partir de ${typeof d.fim === "string" ? diaMesTeste(diaSeguinte(d.fim.slice(0, 10))) : "o dia seguinte"}, à 0h, se não assinar.`,
          };
    case "teste.repetido":
      return {
        quem: null, ponto: "sis", fez: `segurou o teste repetido no primeiro acesso de ${autor ?? "um sócio"}`,
        detalhe: "A mesma pessoa já foi sócia de um escritório que teve teste. O Portal fica só para consulta até a Administração decidir.",
      };
    case "teste.liberado":
      return { quem, ponto: "forte", fez: `liberou o teste repetido, de ${dm(d.inicio)} a ${dm(d.fim)}`, detalhe: aspas(d.motivo) };
    case "teste.dispensado":
      return { quem, ponto: "forte", fez: "dispensou o teste grátis", detalhe: aspas(d.motivo) };
    case "teste.prorrogado":
      return { quem, ponto: "forte", fez: `prorrogou o teste de ${dm(d.fim_antes)} para ${dm(d.fim_novo)}`, detalhe: aspas(d.motivo) };
    case "teste.quer_assinar":
      return {
        quem, ponto: "forte", fez: "apertou “Quero assinar”, pelo Portal",
        detalhe: `O sino avisou Administração, Implantação e Financeiro. ${d.situacao === "ACABOU" ? `O teste acabou em ${dm(d.fim)}.` : `O teste vai até ${dm(d.fim)}.`}${d.com_recado ? " Deixou um recado, que está na aba Assinatura." : ""}`,
      };
    case "teste.aviso_enviado": {
      const para = typeof d.pessoa_id === "string" ? nomeDe(d.pessoa_id) : null;
      const fim = typeof d.fim === "string" ? d.fim.slice(0, 10) : null;
      const detalhe = d.tipo === "TESTE_COMECOU" ? (fim ? `“Seu teste vai até ${diaComSemana(fim)}.”` : undefined)
        : d.tipo === "TESTE_ACABANDO" ? detalheDoDia5(d)
        : d.tipo === "TESTE_ULTIMO_DIA" ? "“Hoje é o último dia do seu teste.”"
        : `“O teste terminou em ${dm(d.fim)}. Seus dados estão guardados.”`;
      return { quem: null, ponto: "sis", fez: `mandou o aviso ${TIPO_AVISO[String(d.tipo)] ?? "do teste"}${para ? ` a ${para}` : " ao sócio dono"}, por e-mail e no sino`, detalhe };
    }
    case "teste.aviso_descartado": {
      const dia = diaDoPasso(d.tipo, d.fim);
      const detalhe = d.motivo === "JANELA"
        ? `A rotina das 8h não rodou${dia ? ` em ${diaMesTeste(dia)}` : " a tempo"}. Um aviso que perde o dia dele não sai depois: nunca sai “hoje é o último dia” no dia 8.`
        : MOTIVO_DESCARTE[String(d.motivo)] ?? "O teste mudou.";
      return { quem: null, ponto: "sis", fez: `descartou o aviso ${TIPO_AVISO[String(d.tipo)] ?? "do teste"}`, detalhe };
    }
    case "teste.assinatura_preparada":
      return { quem, fez: "preparou a assinatura", detalhe: detalheDaAssinatura(d) };
    case "teste.acabou":
      return {
        quem: null, ponto: "sis", fez: `deixou o Portal${escritorio ? ` da ${escritorio}` : ""} só para consulta`,
        detalhe: `O teste acabou em ${dm(d.fim)} sem assinatura. Ninguém do escritório cria nem muda nada; a leitura e a exportação continuam.`,
      };
    case "teste.sino_equipe":
      // Por enquanto só o sino do dia 8 vai ao histórico (1165); outro passo cai em "registrou uma ação".
      return d.tipo === "TESTE_ACABOU"
        ? { quem: null, ponto: "sis", fez: "avisou a Administração e a Implantação no sino", detalhe: "Proposta: encerrar como fim de contrato, com o motivo “teste não assinado”." }
        : null;
    case "teste.cobranca_comecou":
      return {
        quem: null, ponto: "sis", fez: "começou a cobrança",
        detalhe: `Em ${dataDoEvento(d.inicio_cobranca)}, ${d.origem === "DISPENSADO" ? "com o teste dispensado" : "o dia seguinte ao fim do teste"}.${typeof d.primeira_competencia === "string" ? ` A primeira mensalidade é a de ${mesPorExtenso(d.primeira_competencia)}.` : ""}`,
      };
    case "assinatura.confirmada": {
      const como = typeof d.como === "string" && d.como in COMO_CONFIRMOU ? COMO_CONFIRMOU[d.como as keyof typeof COMO_CONFIRMOU] : null;
      return {
        quem, ponto: "forte", fez: "confirmou a assinatura",
        detalhe: [como, aspas(d.detalhe), typeof d.cobranca_comeca_em === "string" ? `A cobrança começa em ${dataDoEvento(d.cobranca_comeca_em)}.` : null].filter(Boolean).join(" · ") || undefined,
      };
    }
    default:
      return null;
  }
}

const CAMPOS_FICHA: Record<string, string> = {
  nome: "nome", cidade: "cidade", uf: "UF", endereco: "endereço", cnpj: "CNPJ", contatos: "contatos",
};

const nomeFuncao = (f: unknown) => (typeof f === "string" && f in FUNCOES_CONSOLE ? FUNCOES_CONSOLE[f as keyof typeof FUNCOES_CONSOLE] : String(f ?? ""));
const lista = (v: unknown) => (Array.isArray(v) ? v.map(nomeFuncao).join(", ") : "");

/** "2026-11-30" vira "30/11/2026"; um instante vira o dia de Brasília (F3.175). */
export function dataDoEvento(v: unknown): string {
  return typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v) ? diaBrasilia(v).split("-").reverse().join("/") : "uma data";
}

/** `escritorio` é o nome do escritório da ficha, para "deixou o Portal da {escritório} só para consulta". */
export function fraseDoEvento(e: EventoHistorico, nomeDe: (id: string) => string | null = () => null, escritorio?: string): FraseEvento {
  const quem = e.autor ? (e.autor.nome ?? "Alguém da equipe") : null;
  const d = e.dados ?? {};
  const pessoa = typeof d.pessoa_id === "string" ? nomeDe(d.pessoa_id) : null;
  const alvo = e.entidade === "pessoa" && e.entidadeId ? nomeDe(e.entidadeId) : null;
  const teste = fraseDoTeste(e, quem, nomeDe, escritorio);
  if (teste) return teste;
  switch (e.acao) {
    case "escritorio.cadastrado":
      return { quem, fez: "cadastrou o escritório em implantação" };
    case "ficha.alterada": {
      const campos = Array.isArray(d.campos) ? d.campos.map((c) => CAMPOS_FICHA[String(c)] ?? String(c)) : [];
      return { quem, fez: "editou a ficha", detalhe: campos.length ? `Campos: ${campos.join(", ")}` : undefined };
    }
    case "socio.convidado":
      return { quem, fez: pessoa ? `convidou ${pessoa} como sócio dono` : "convidou o sócio dono" };
    case "socio.convite_reenviado":
      return { quem, fez: pessoa ? `reenviou o convite de ${pessoa}` : "reenviou o convite do sócio" };
    case "vinculo.revogado":
      return { quem, fez: "encerrou um acesso ao escritório" };
    case "contrato.alterado":
      return { quem, fez: "alterou a referência do contrato" };
    case "documento.anexado": {
      const cat = typeof d.categoria === "string" ? CATEGORIAS_DOCUMENTO[d.categoria as keyof typeof CATEGORIAS_DOCUMENTO] : undefined;
      return { quem, fez: "anexou um documento", detalhe: cat };
    }
    case "documento.aberto":
      return { quem, fez: "abriu um documento" };
    case "nota.escrita":
      return { quem, fez: "escreveu uma nota interna" };
    case "equipe.atribuida":
      return { quem, fez: `atribuiu ${pessoa ?? "alguém da equipe"}${d.funcao ? ` como ${nomeFuncao(d.funcao)}` : ""}` };
    case "equipe.atribuicao_retirada":
      return { quem, fez: "retirou alguém da equipe deste cliente" };
    case "equipe.membro_cadastrado":
      return { quem, fez: `cadastrou ${alvo ?? "uma pessoa"} na equipe`, detalhe: lista(d.funcoes) ? `Funções: ${lista(d.funcoes)}` : undefined };
    case "equipe.funcoes_alteradas":
      return { quem, fez: `mudou as funções de ${alvo ?? "uma pessoa"}`, detalhe: `De ${lista(d.antes) || "nenhuma"} para ${lista(d.depois) || "nenhuma"}` };
    case "equipe.membro_desativado":
      return { quem, fez: `desativou ${alvo ?? "uma pessoa"}` };
    case "escritorio.exportado":
      return { quem, fez: "exportou os dados do escritório" };
    case "contrato.encerramento_marcado":
      return { quem, fez: `marcou o fim do contrato para ${dataDoEvento(d.fim_em)}`, detalhe: typeof d.motivo === "string" ? `“${d.motivo}”` : undefined };
    case "contrato.encerramento_desmarcado":
      return { quem, fez: "desmarcou o fim do contrato", detalhe: typeof d.motivo === "string" ? `“${d.motivo}”` : undefined };
    case "contrato.convites_cancelados":
      return { quem, fez: "cancelou os convites pendentes do escritório", detalhe: typeof d.quantidade === "number" ? `${d.quantidade} ${d.quantidade === 1 ? "convite" : "convites"}` : undefined };
    case "contrato.acesso_fechado":
      return { quem, fez: "fechou o acesso do escritório, 30 dias depois do fim do contrato", detalhe: typeof d.sessoes === "number" ? `${d.sessoes} ${d.sessoes === 1 ? "sessão encerrada" : "sessões encerradas"}` : undefined };
    case "contrato.aviso_enviado": {
      const quemRecebe = pessoa ? `${pessoa}, quem cuida do escritório,` : "quem cuida do escritório";
      return d.tipo === "FECHA_EM_3"
        ? { quem, fez: `lembrou ${quemRecebe} por e-mail que o acesso fecha em 3 dias`, detalhe: `Acesso fecha em ${dataDoEvento(d.acesso_fecha_em)}` }
        : { quem, fez: `avisou ${quemRecebe} por e-mail do fim do contrato`, detalhe: `Prazo para baixar os dados: até ${dataDoEvento(d.consulta_ate)}` };
    }
    case "pessoa.entrada_apagada":
      return { quem, fez: `apagou a entrada (e-mail e senha) de ${alvo ?? "uma pessoa"}`, detalhe: "90 dias sem nenhum acesso · o nome continua como autor no histórico" };
    case "dados.prazos_aplicados":
      return { quem, fez: "aplicou os prazos de guarda dos dados" };
    case "estado.mudou": {
      if (e.entidade === "clientes" && d.para === "ENCERRADO") {
        return { quem, fez: "encerrou o contrato", detalhe: typeof d.motivo === "string" ? `“${d.motivo}”` : undefined };
      }
      if (e.entidade === "clientes" && d.de === "ENCERRADO") {
        return { quem, fez: "reabriu o contrato", detalhe: typeof d.motivo === "string" ? `“${d.motivo}”` : undefined };
      }
      if (e.entidade === "clientes" && typeof d.para === "string" && d.para in ESTAGIOS) {
        return {
          quem,
          fez: `passou o cliente para ${ESTAGIOS[d.para as keyof typeof ESTAGIOS]}`,
          detalhe: typeof d.motivo === "string" ? `“${d.motivo}”` : undefined,
        };
      }
      return { quem, fez: "mudou uma situação", detalhe: typeof d.motivo === "string" ? `“${d.motivo}”` : undefined };
    }
    default:
      return { quem, fez: "registrou uma ação" };
  }
}

/**
 * Agrupa os eventos por dia (horário de Brasília), do mais novo para o mais antigo pela hora, e pelo
 * id no empate. Ordena uma cópia: a lista carregada continua na ordem do servidor (id). O "só
 * consulta" do dia 8 é gravado às 8h com a hora da 0h (1165) e precisa ficar abaixo do que
 * aconteceu entre 0h e 8h.
 */
export function agruparPorDia(eventos: EventoHistorico[]): { dia: string; eventos: EventoHistorico[] }[] {
  const fmt = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric" });
  const grupos: { dia: string; eventos: EventoHistorico[] }[] = [];
  const ordenados = [...eventos].sort((a, b) => Date.parse(b.ocorridoEm) - Date.parse(a.ocorridoEm) || b.id - a.id);
  for (const e of ordenados) {
    const dia = fmt.format(new Date(e.ocorridoEm));
    const ultimo = grupos.at(-1);
    if (ultimo?.dia === dia) ultimo.eventos.push(e);
    else grupos.push({ dia, eventos: [e] });
  }
  return grupos;
}

/** O cursor do "Carregar mais antigos": o menor id carregado (a paginação do servidor é pelo id). */
export function cursorMaisAntigo(eventos: EventoHistorico[]): number | undefined {
  return eventos.length ? Math.min(...eventos.map((e) => e.id)) : undefined;
}
