import { describe, expect, it } from "vitest";
import {
  COMO_CONFIRMOU, diaComSemana, diaMesTeste, diaSeguinte, confirmarAssinaturaSchema, contarFiltrosTeste, filtrarPorTeste, filtroTesteSchema, FILTROS_TESTE, motivoTesteSchema,
  noFiltroTeste, encerraComoTesteNaoAssinado, PRAZO_ENCERRAR_TESTE_DIAS, prazoEncerrarTeste, prorrogarTesteSchema, queroAssinarSchema, querAssinar, SITUACOES_TESTE, type TesteCarteira,
} from "./teste_gratis.ts";
import { TEXTOS_MOTIVO } from "./textos.ts";

const t = (x: Partial<TesteCarteira>): TesteCarteira => ({
  situacao: "EM_TESTE", inicio: "2026-11-27", fim: "2026-12-03", totalDias: 7, diaAtual: 6, prorrogado: false, soConsultaDesde: null, querAssinarEm: null, ...x,
});
const CARTEIRA = [
  { nome: "Ribeiro", teste: t({ querAssinarEm: "2026-12-01T19:20:00Z" }) },
  { nome: "Sucupira", teste: t({ inicio: "2026-11-24", fim: "2026-12-04", totalDias: 11, diaAtual: 9, prorrogado: true }) },
  { nome: "Ipê", teste: t({ situacao: "ACABOU", inicio: "2026-11-23", fim: "2026-11-29", diaAtual: null, soConsultaDesde: "2026-11-30", querAssinarEm: "2026-11-30T12:00:00Z" }) },
  { nome: "Assinado", teste: t({ situacao: "ASSINADO", querAssinarEm: "2026-11-28T12:00:00Z" }) },
  { nome: "Cedro", teste: t({ situacao: "PREVISTO", inicio: null, fim: null, totalDias: null, diaAtual: null }) },
  { nome: "Antigo", teste: null },
];

describe("teste grátis (CO-09)", () => {
  it("CO-09: os filtros da carteira: Em teste inclui o prorrogado; Quer assinar não inclui o já assinado", () => {
    expect(filtrarPorTeste(CARTEIRA, "EM_TESTE").map((x) => x.nome)).toEqual(["Ribeiro", "Sucupira"]);
    expect(filtrarPorTeste(CARTEIRA, "ACABOU").map((x) => x.nome)).toEqual(["Ipê"]);
    expect(filtrarPorTeste(CARTEIRA, "QUER_ASSINAR").map((x) => x.nome)).toEqual(["Ipê", "Ribeiro"]);
    expect(contarFiltrosTeste(CARTEIRA)).toEqual({ EM_TESTE: 2, ACABOU: 1, QUER_ASSINAR: 2 });
    expect(noFiltroTeste(null, "EM_TESTE")).toBe(false);
    expect(querAssinar(CARTEIRA[3]!.teste)).toBe(false);
  });
  it("CO-09: Em teste ordena pelo fim mais próximo", () => {
    const l = [{ teste: t({ fim: "2026-12-09" }) }, { teste: t({ fim: "2026-12-03" }) }];
    expect(filtrarPorTeste(l, "EM_TESTE").map((x) => x.teste.fim)).toEqual(["2026-12-03", "2026-12-09"]);
  });
  it("CO-09: o filtro da rota só aceita os três", () => {
    expect(Object.keys(FILTROS_TESTE)).toEqual(filtroTesteSchema.options);
    expect(filtroTesteSchema.safeParse("ASSINADO").success).toBe(false);
  });
  it("CO-09: prorrogar leva a versão, a data em ISO e o motivo", () => {
    expect(prorrogarTesteSchema.safeParse({ versao: 3, fim: "2026-12-08", motivo: "Sem internet na primeira semana" }).success).toBe(true);
    expect(prorrogarTesteSchema.safeParse({ versao: 3, fim: "08/12/2026", motivo: "x" }).success).toBe(false);
    expect(prorrogarTesteSchema.safeParse({ fim: "2026-12-08", motivo: "x" }).success).toBe(false);
    expect(motivoTesteSchema.safeParse({ versao: 1, motivo: "" }).success).toBe(true);
    expect(motivoTesteSchema.safeParse({ versao: 1, motivo: "x".repeat(301) }).success).toBe(false);
  });
  it("CO-09: confirmar e Quero assinar só conferem o formato; o tamanho do detalhe e do recado é do banco", () => {
    expect(confirmarAssinaturaSchema.safeParse({ versao: 2, como: "PORTAL", detalhe: "x".repeat(301) }).success).toBe(true);
    expect(confirmarAssinaturaSchema.safeParse({ como: "PORTAL", detalhe: "Ligação" }).success).toBe(false);
    const v = { versaoTermos: 1, versaoPrivacidade: 1 };
    expect(queroAssinarSchema.safeParse(v).success).toBe(true);
    expect(queroAssinarSchema.safeParse({ ...v, recado: null }).success).toBe(true);
    expect(queroAssinarSchema.safeParse({ ...v, recado: 12 }).success).toBe(false);
    // SC-04 (F2.29): as versões são obrigatórias desde o primeiro dia, inteiras e positivas.
    expect(queroAssinarSchema.safeParse({}).success).toBe(false);
    expect(queroAssinarSchema.safeParse({ recado: "Depois das 18h" }).success).toBe(false);
    expect(queroAssinarSchema.safeParse({ versaoTermos: 1 }).success).toBe(false);
    expect(queroAssinarSchema.safeParse({ ...v, versaoTermos: 0 }).success).toBe(false);
    expect(queroAssinarSchema.safeParse({ ...v, versaoPrivacidade: 1.5 }).success).toBe(false);
    expect(queroAssinarSchema.safeParse({ ...v, versaoTermos: "1" }).success).toBe(false);
  });
  it("CO-09: os nomes da tela e os motivos novos têm texto", () => {
    expect(Object.keys(COMO_CONFIRMOU)).toEqual(["PORTAL", "EMAIL", "WHATSAPP", "REUNIAO_OU_LIGACAO", "OUTRO"]);
    expect(SITUACOES_TESTE.AGUARDANDO_LIBERACAO).not.toMatch(/repetid/i);
    expect(TEXTOS_MOTIVO.QUERO_ASSINAR_FORA_DO_TESTE).toBeTruthy();
  });
  it("CO-09: as datas dos avisos do teste: o dia da semana, o dia e o mês e o dia seguinte", () => {
    expect(diaComSemana("2026-12-03")).toBe("quinta-feira, 03/12");
    expect(diaComSemana("2026-11-27")).toBe("sexta-feira, 27/11");
    expect(diaComSemana("2026-11-29")).toBe("domingo, 29/11");
    expect(diaMesTeste("2026-12-04")).toBe("04/12");
    expect(diaSeguinte("2026-12-31")).toBe("2027-01-01");
    expect(diaSeguinte("2028-02-28")).toBe("2028-02-29");
  });
});

describe("F2.23: o prazo dos Termos para encerrar o teste não assinado (CO-09)", () => {
  it("é o último dia do teste mais 30 dias, e vence no dia seguinte (D50.7)", () => {
    expect(prazoEncerrarTeste("2026-11-29", "2026-12-02")).toEqual({ prazo: "2026-12-29", vencido: false, diasVencido: 0 });
    expect(prazoEncerrarTeste("2026-11-29", "2026-12-29")).toEqual({ prazo: "2026-12-29", vencido: false, diasVencido: 0 });
    expect(prazoEncerrarTeste("2026-11-29", "2026-12-30")).toEqual({ prazo: "2026-12-29", vencido: true, diasVencido: 1 });
    expect(prazoEncerrarTeste("2026-12-03", "2027-01-03")).toEqual({ prazo: "2027-01-02", vencido: true, diasVencido: 1 });
    expect(PRAZO_ENCERRAR_TESTE_DIAS).toBe(30);
  });
  it("F1.57: só o teste sem assinatura encerra com a guarda curta (as situações da pgTAP 211)", () => {
    for (const s of ["PREVISTO", "EM_TESTE", "REPETIDO", "ACABOU"]) expect(encerraComoTesteNaoAssinado(s)).toBe(true);
    for (const s of ["ASSINADO", "DISPENSADO", "SEM_TESTE", null, undefined]) expect(encerraComoTesteNaoAssinado(s)).toBe(false);
  });
  it("F1.57: as recusas novas têm texto", () => {
    expect(TEXTOS_MOTIVO.TESTE_NAO_ACABOU).toMatch(/mudou enquanto a janela estava aberta/);
    expect(TEXTOS_MOTIVO.ENCERRAMENTO_TESTE_MARCADO).toMatch(/Desmarque o encerramento/);
  });
});
