// Teste grátis no Console (CO-09, F1.35): os textos das telas aprovadas em
// docs/design/aprovadas/teste-gratis (carteira e ficha), com os exemplos do desenho (02/12/2026).
import { describe, expect, it } from "vitest";
import type { TesteCarteira, TesteConsole } from "@t3jus/domain";
import { agruparPorDia, cursorMaisAntigo, fraseDoEvento, type EventoHistorico } from "./historico.ts";
import { faltamInformacoes } from "./TesteGratis.tsx";
import {
  antesDepois, diaLongo, diasDoTeste, fimNovoValido, linhasAvisos, noDia, selosCarteira, selosFicha, tarefasDoTeste,
} from "./teste.ts";

const HOJE = "2026-12-02";
const tc = (x: Partial<TesteCarteira>): TesteCarteira => ({
  situacao: "EM_TESTE", inicio: "2026-11-27", fim: "2026-12-03", totalDias: 7, diaAtual: 6, prorrogado: false, soConsultaDesde: null, querAssinarEm: null, ...x,
});

// Ribeiro & Matos: primeiro acesso em 27/11 às 23h40, dia 6 de 7 (o exemplo do desenho).
const RIBEIRO: TesteConsole = {
  situacao: "EM_TESTE", primeiroAcessoEm: "2026-11-28T02:40:00Z", diaUm: "2026-11-27", inicio: "2026-11-27", fim: "2026-12-03", soConsultaDesde: "2026-12-04",
  totalDias: 7, diaAtual: 6, versao: 3, repetidoEm: null, dispensa: null, liberacao: null, confirmacao: null, hoje: HOJE, comTeste: true,
  cadastradoEm: "2026-11-10T12:00:00Z", faltamDias: 2, diasSoConsulta: null, fimOriginal: "2026-12-03", prorrogado: false, seEntrarHojeVaiAte: null,
  socioDono: { id: "m", nome: "Marina Ribeiro" }, primeiroAcesso: { em: "2026-11-28T02:40:00Z", porId: "m", por: "Marina Ribeiro" }, prorrogacoes: [],
  testeAnterior: null, pedido: null, assinaturaPreparada: true,
  cobranca: { comecaEm: "2026-12-04", confirmada: false, primeiraCompetencia: "2027-01-01", primeiraEmitidaEm: "2026-12-04", primeiroVencimento: "2027-01-10" },
  avisosPrevistos: [
    { tipo: "TESTE_COMECOU", dia: "2026-11-27", sai: true, envio: { situacao: "ENVIADO", em: "2026-11-28T02:40:00Z", motivo: null } },
    { tipo: "TESTE_ACABANDO", dia: "2026-12-01", sai: true, envio: { situacao: "ENVIADO", em: "2026-12-01T11:00:00Z", motivo: null } },
    { tipo: "TESTE_ULTIMO_DIA", dia: "2026-12-03", sai: true, envio: null },
    { tipo: "TESTE_ACABOU", dia: "2026-12-04", sai: true, envio: null },
  ],
  avisosEnviados: [],
  acoes: { prorrogar: true, liberar: false, dispensar: true, confirmar: true },
};

describe("CO-09: os selos do teste", () => {
  it("na carteira: previsto, dia N de 7, prorrogado com o fim, acabou, repetido e quer assinar", () => {
    expect(selosCarteira(tc({ situacao: "PREVISTO" })).map((s) => s.texto)).toEqual(["Teste previsto"]);
    expect(selosCarteira(tc({ querAssinarEm: "2026-12-01T19:20:00Z" })).map((s) => s.texto)).toEqual(["Em teste · dia 6 de 7", "Quer assinar"]);
    expect(selosCarteira(tc({ prorrogado: true, fim: "2026-12-04", totalDias: 11, diaAtual: 9 }))[0]).toEqual({ classe: "selo selo-teste", icone: "mais-dias", texto: "Em teste · até 04/12" });
    expect(selosCarteira(tc({ situacao: "ACABOU", fim: "2026-11-29" }))[0]!.texto).toBe("Teste acabou em 29/11");
    expect(selosCarteira(tc({ situacao: "REPETIDO" }))[0]!.texto).toBe("Teste repetido · decidir");
    expect(selosCarteira(tc({ situacao: "ASSINADO" }))).toEqual([]);
    expect(selosCarteira(null)).toEqual([]);
  });
  it("na ficha: o prorrogado diz o dia, o acabado diz sem assinar, o assinado diz até quando", () => {
    expect(selosFicha({ ...RIBEIRO, prorrogado: true, diaAtual: 9, totalDias: 11 }).map((s) => s.texto)).toEqual(["Em teste · dia 9 de 11, prorrogado"]);
    expect(selosFicha({ ...RIBEIRO, situacao: "ACABOU", fim: "2026-11-29" })[0]!.texto).toBe("Teste acabou em 29/11 · sem assinar");
    expect(selosFicha({ ...RIBEIRO, situacao: "ASSINADO" })[0]!.texto).toBe("Assinado · teste até 03/12");
    expect(selosFicha({ ...RIBEIRO, situacao: "DISPENSADO" })[0]!.texto).toBe("Teste dispensado");
    expect(selosFicha({ ...RIBEIRO, situacao: "SEM_TESTE" })).toEqual([]);
  });
});

describe("CO-09: Pedem você agora", () => {
  const c = (nome: string, teste: TesteCarteira, funcoes = ["ADMINISTRACAO"]) => ({ id: nome, nome, funcoes, teste });
  it("confirmar o pedido primeiro, depois decidir o acabado e o repetido; o Financeiro só confirma", () => {
    const lista = [
      c("Ingá Advocacia", tc({ situacao: "REPETIDO", inicio: null, fim: null })),
      c("Ipê Advocacia", tc({ situacao: "ACABOU", fim: "2026-11-29" })),
      c("Ribeiro & Matos", tc({ querAssinarEm: "2026-12-01T19:20:00Z" })),
    ];
    expect(tarefasDoTeste(lista, HOJE)).toEqual([
      { clienteId: "Ribeiro & Matos", titulo: "Confirmar a assinatura da Ribeiro & Matos", detalhe: "Pediu ontem, 16h20 · teste até 03/12" },
      { clienteId: "Ipê Advocacia", titulo: "Decidir o teste da Ipê Advocacia", detalhe: "Acabou em 29/11 sem assinar" },
      { clienteId: "Ingá Advocacia", titulo: "Decidir o teste repetido da Ingá Advocacia", detalhe: "Só consulta até a decisão" },
    ]);
    expect(tarefasDoTeste(lista.map((x) => ({ ...x, funcoes: ["FINANCEIRO"] })), HOJE).map((t) => t.titulo)).toEqual(["Confirmar a assinatura da Ribeiro & Matos"]);
    expect(tarefasDoTeste(lista.map((x) => ({ ...x, funcoes: ["IMPLANTACAO"] })), HOJE)).toEqual([]);
  });
});

describe("CO-09: o quadro do teste", () => {
  it("as datas por extenso", () => {
    expect(diaLongo("2026-12-03")).toBe("Quinta-feira, 03/12/2026");
    expect(noDia("2026-11-29")).toBe("no domingo, 29/11");
    expect(noDia("2026-12-03")).toBe("na quinta-feira, 03/12");
  });
  it("a tira dos dias: passou, hoje, falta; o dia a mais da prorrogação; o só consulta depois do fim", () => {
    expect(diasDoTeste(RIBEIRO).map((d) => d.estado)).toEqual(["passou", "passou", "passou", "passou", "passou", "hoje", "falta"]);
    const suc = diasDoTeste({ inicio: "2026-11-24", fim: "2026-12-04", fimOriginal: "2026-11-30", hoje: HOJE });
    expect(suc).toHaveLength(11);
    expect(suc.filter((d) => d.extra).map((d) => d.n)).toEqual([8, 9, 10, 11]);
    const ipe = diasDoTeste({ inicio: "2026-11-23", fim: "2026-11-29", fimOriginal: "2026-11-29", hoje: HOJE });
    expect(ipe.filter((d) => d.estado === "depois").map((d) => d.data)).toEqual(["2026-11-30", "2026-12-01", "2026-12-02"]);
  });
  it("os avisos à sócia dona, como no desenho", () => {
    expect(linhasAvisos(RIBEIRO)).toEqual([
      { feito: true, rotulo: "Dia 1", texto: "27/11, 23h40 · e-mail e sino: “Seu teste vai até quinta-feira, 03/12.”" },
      { feito: true, rotulo: "Dia 5", texto: "01/12, 8h · e-mail e sino: faltam 3 dias, com “Quero assinar”" },
      { feito: false, rotulo: "Dia 7", texto: "03/12, 8h · “Hoje é o último dia do seu teste.”" },
      { feito: false, rotulo: "Dia 8", texto: "04/12, 8h · “O teste terminou. Seus dados estão guardados.” Só sai sem assinatura." },
    ]);
  });
  it("assinado: o último dia e o fim não saem mais; descartado diz o motivo", () => {
    const assinado = { ...RIBEIRO, situacao: "ASSINADO" as const, avisosPrevistos: RIBEIRO.avisosPrevistos.map((a, i) => (i > 1 ? { ...a, sai: false } : a)) };
    expect(linhasAvisos(assinado).at(-1)).toEqual({ feito: false, rotulo: "Dia 7 e dia 8", texto: "não saem mais, porque a assinatura foi confirmada." });
    const desc = { ...RIBEIRO, avisosPrevistos: [{ ...RIBEIRO.avisosPrevistos[2]!, envio: { situacao: "DESCARTADO" as const, em: "2026-12-04T03:00:00Z", motivo: "O dia do aviso passou sem o envio." } }] };
    expect(linhasAvisos(desc)[0]!.texto).toBe("não saiu: o dia do aviso passou sem o envio. O motivo está no histórico.");
  });
  it("prorrogado: os de antes, o que saiu de novo e os que faltam juntos", () => {
    const suc: TesteConsole = {
      ...RIBEIRO, inicio: "2026-11-24", fim: "2026-12-04", fimOriginal: "2026-11-30", prorrogado: true,
      avisosPrevistos: [
        { tipo: "TESTE_COMECOU", dia: "2026-11-24", sai: true, envio: { situacao: "ENVIADO", em: "2026-11-24T12:05:00Z", motivo: null } },
        { tipo: "TESTE_ACABANDO", dia: "2026-12-02", sai: true, envio: { situacao: "ENVIADO", em: "2026-12-02T11:00:00Z", motivo: null } },
        { tipo: "TESTE_ULTIMO_DIA", dia: "2026-12-04", sai: true, envio: null },
        { tipo: "TESTE_ACABOU", dia: "2026-12-05", sai: true, envio: null },
      ],
      avisosEnviados: [
        { tipo: "TESTE_COMECOU", fim: "2026-11-30", situacao: "ENVIADO", em: "2026-11-24T12:05:00Z", motivo: null },
        { tipo: "TESTE_ACABANDO", fim: "2026-11-30", situacao: "ENVIADO", em: "2026-11-28T11:00:00Z", motivo: null },
        { tipo: "TESTE_ULTIMO_DIA", fim: "2026-11-30", situacao: "ENVIADO", em: "2026-11-30T11:00:00Z", motivo: null },
        { tipo: "TESTE_ACABANDO", fim: "2026-12-04", situacao: "ENVIADO", em: "2026-12-02T11:00:00Z", motivo: null },
      ],
    };
    expect(linhasAvisos(suc)).toEqual([
      { feito: true, rotulo: "Dia 1", texto: "24/11, 9h05 · e-mail e sino" },
      { feito: true, rotulo: "Dia 5", texto: "28/11, 8h · faltam 3 dias" },
      { feito: true, rotulo: "Dia 7", texto: "30/11, 8h · último dia, antes da prorrogação" },
      { feito: true, rotulo: "De novo, para a data nova", texto: "hoje, 02/12, 8h · “Seu teste vai até sexta-feira, 04/12.”" },
      { feito: false, rotulo: "Último dia", texto: "04/12, 8h · e fim · 05/12, 8h, só sem assinatura" },
    ]);
  });
  it("prorrogar: depois do último dia e não antes de hoje; o antes e o depois", () => {
    expect(fimNovoValido("2026-12-08", RIBEIRO)).toBe(true);
    expect(fimNovoValido("2026-12-03", RIBEIRO)).toBe(false);
    expect(fimNovoValido(null, RIBEIRO)).toBe(false);
    expect(fimNovoValido("2026-12-01", { fim: "2026-11-29", hoje: HOJE })).toBe(false);
    expect(antesDepois(RIBEIRO, "2026-12-08")).toEqual({
      hoje: { dia: "03/12", semana: "quinta-feira", total: 7 }, novo: { dia: "08/12", semana: "terça-feira", total: 12 }, acabando: "06/12", cobranca: "09/12/2026",
    });
  });
  it("o resumo dos erros das janelas", () => {
    expect(faltamInformacoes(1)).toEqual({ titulo: "Falta uma informação.", texto: "Confira o campo destacado." });
    expect(faltamInformacoes(2)).toEqual({ titulo: "Faltam duas informações.", texto: "Confira os campos destacados." });
  });
});

describe("CO-09: o teste no histórico", () => {
  const ev = (acao: string, dados: Record<string, unknown>, autor: string | null = null, interno = true): EventoHistorico => ({
    id: 1, ocorridoEm: "2026-12-01T19:20:00Z", autor: autor ? { id: "p", nome: autor } : null, acao, entidade: "testes_gratis", entidadeId: "t", dados, interno,
  });
  const nomes = (id: string) => (id === "m" ? "Marina Ribeiro" : null);
  it("o começo no primeiro acesso e o pedido para assinar", () => {
    expect(fraseDoEvento(ev("teste.comecou", { inicio: "2026-11-27", fim: "2026-12-03", origem: "PRIMEIRO_ACESSO" }, "Marina Ribeiro", false))).toEqual({
      quem: null, ponto: "sis", fez: "começou o teste grátis no primeiro acesso de Marina Ribeiro",
      detalhe: "Dia 1: 27/11. Último dia: 03/12. Só consulta a partir de 04/12, à 0h, se não assinar.",
    });
    expect(fraseDoEvento(ev("teste.quer_assinar", { situacao: "EM_TESTE", fim: "2026-12-03", com_recado: false }, "Marina Ribeiro"))).toEqual({
      quem: "Marina Ribeiro", ponto: "forte", fez: "apertou “Quero assinar”, pelo Portal",
      detalhe: "O sino avisou Administração, Implantação e Financeiro. O teste vai até 03/12.",
    });
  });
  it("os avisos: o enviado com quem recebeu, o descartado pela rotina", () => {
    expect(fraseDoEvento(ev("teste.aviso_enviado", { tipo: "TESTE_COMECOU", fim: "2026-12-03", pessoa_id: "m" }), nomes)).toEqual({
      quem: null, ponto: "sis", fez: "mandou o aviso do dia 1 a Marina Ribeiro, por e-mail e no sino", detalhe: "“Seu teste vai até quinta-feira, 03/12.”",
    });
    expect(fraseDoEvento(ev("teste.aviso_descartado", { tipo: "TESTE_ULTIMO_DIA", fim: "2026-11-29", motivo: "JANELA" }))).toEqual({
      quem: null, ponto: "sis", fez: "descartou o aviso do último dia",
      detalhe: "A rotina das 8h não rodou em 29/11. Um aviso que perde o dia dele não sai depois: nunca sai “hoje é o último dia” no dia 8.",
    });
  });
  it("prorrogar, dispensar e confirmar, com o motivo", () => {
    expect(fraseDoEvento(ev("teste.prorrogado", { fim_antes: "2026-11-30", fim_novo: "2026-12-04", motivo: "Obra." }, "Carol Andrade"))).toEqual({
      quem: "Carol Andrade", ponto: "forte", fez: "prorrogou o teste de 30/11 para 04/12", detalhe: "“Obra.”",
    });
    expect(fraseDoEvento(ev("teste.dispensado", { motivo: "Piloto." }, "Carol Andrade")).fez).toBe("dispensou o teste grátis");
    expect(fraseDoEvento(ev("assinatura.confirmada", { como: "PORTAL", detalhe: "Ligação.", cobranca_comeca_em: "2026-12-04" }, "Carol Andrade")).detalhe)
      .toBe("Pediu no Portal (Quero assinar) · “Ligação.” · A cobrança começa em 04/12/2026.");
  });
  it("F1.52: preparou a assinatura, com o Pix do desenho; outra forma não é citada", () => {
    expect(fraseDoEvento(ev("teste.assinatura_preparada", { plano: "Escritório", dia: 10, forma: "PIX" }, "Carol Andrade"))).toEqual({
      quem: "Carol Andrade", fez: "preparou a assinatura", detalhe: "Plano Escritório, todo dia 10, Pix. Ainda sem confirmação.",
    });
    expect(fraseDoEvento(ev("teste.assinatura_preparada", { plano: "Escritório", dia: 5, forma: "BOLETO" }, "Carol Andrade")).detalhe)
      .toBe("Plano Escritório, todo dia 5. Ainda sem confirmação.");
    expect(fraseDoEvento(ev("teste.assinatura_preparada", { plano: "Plano Sócio", dia: 10, forma: "CARNE" }, "Carol Andrade")).detalhe)
      .toBe("Plano Sócio, todo dia 10. Ainda sem confirmação.");
  });
  it("F1.52: o Portal só para consulta e o sino da equipe no dia 8", () => {
    expect(fraseDoEvento(ev("teste.acabou", { inicio: "2026-11-23", fim: "2026-11-29", so_consulta_desde: "2026-11-30" }), nomes, "Ipê")).toEqual({
      quem: null, ponto: "sis", fez: "deixou o Portal da Ipê só para consulta",
      detalhe: "O teste acabou em 29/11 sem assinatura. Ninguém do escritório cria nem muda nada; a leitura e a exportação continuam.",
    });
    expect(fraseDoEvento(ev("teste.acabou", { fim: "2026-11-29" })).fez).toBe("deixou o Portal só para consulta");
    expect(fraseDoEvento(ev("teste.sino_equipe", { tipo: "TESTE_ACABOU", fim: "2026-11-29", pessoas: 2, proposta: "ENCERRAR" }))).toEqual({
      quem: null, ponto: "sis", fez: "avisou a Administração e a Implantação no sino",
      detalhe: "Proposta: encerrar como fim de contrato, com o motivo “teste não assinado”.",
    });
    expect(fraseDoEvento(ev("teste.sino_equipe", { tipo: "TESTE_ACABANDO" })).fez).toBe("registrou uma ação");
  });
  it("F1.52: o aviso do dia 5 diz se a assinatura estava preparada e quantos dias faltavam", () => {
    const dia5 = (extra: Record<string, unknown>) => fraseDoEvento(ev("teste.aviso_enviado", { tipo: "TESTE_ACABANDO", fim: "2026-12-03", pessoa_id: "m", ...extra }), nomes);
    expect(dia5({ assinatura_preparada: true, faltam_dias: 3 })).toEqual({
      quem: null, ponto: "sis", fez: "mandou o aviso do dia 5 a Marina Ribeiro, por e-mail e no sino", detalhe: "Faltam 3 dias. A assinatura já estava preparada.",
    });
    expect(dia5({ assinatura_preparada: false, faltam_dias: 3 }).detalhe).toBe("Faltam 3 dias. A assinatura não estava preparada.");
    expect(dia5({ assinatura_preparada: false, faltam_dias: 2 }).detalhe).toBe("Faltam 2 dias. A assinatura não estava preparada.");
    expect(dia5({}).detalhe).toBe("Faltam 3 dias.");
  });
});

describe("F1.52: a ordem do histórico na tela", () => {
  const e = (id: number, ocorridoEm: string): EventoHistorico => ({ id, ocorridoEm, autor: null, acao: "teste.acabou", entidade: "testes_gratis", entidadeId: "t", dados: {} });
  // Como o servidor manda: por id decrescente. O "só consulta" (id 12) foi gravado às 8h com a hora da 0h.
  const lista = [e(13, "2026-11-30T11:00:00Z"), e(12, "2026-11-30T03:00:00Z"), e(11, "2026-11-30T10:00:00Z"), e(10, "2026-11-30T10:00:00Z"), e(9, "2026-11-29T15:00:00Z")];
  it("ordena pela hora, com o id no empate, sem repetir o dia", () => {
    const g = agruparPorDia(lista);
    expect(g.map((x) => x.dia)).toEqual(["30/11/2026", "29/11/2026"]);
    expect(g[0]!.eventos.map((x) => x.id)).toEqual([13, 11, 10, 12]);
  });
  it("o dia que a rotina recuperou não abre dois títulos", () => {
    const g = agruparPorDia([e(20, "2026-12-11T11:00:00Z"), e(19, "2026-12-08T03:00:00Z"), e(18, "2026-12-07T11:00:00Z"), e(17, "2026-12-08T02:00:00Z")]);
    expect(g.map((x) => x.dia)).toEqual(["11/12/2026", "08/12/2026", "07/12/2026"]);
    expect(new Set(g.map((x) => x.dia)).size).toBe(g.length);
  });
  it("não muda a lista carregada, e o cursor é o menor id", () => {
    agruparPorDia(lista);
    expect(lista.map((x) => x.id)).toEqual([13, 12, 11, 10, 9]);
    expect(cursorMaisAntigo([e(30, "2026-12-08T03:00:00Z"), e(31, "2026-12-11T11:00:00Z"), e(29, "2026-12-07T11:00:00Z")])).toBe(29);
    expect(cursorMaisAntigo([])).toBeUndefined();
  });
});
