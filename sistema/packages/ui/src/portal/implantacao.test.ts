// F1.48 (CO-08): os textos e as contas da implantação assistida no Portal, como no desenho D43.
import { describe, expect, it } from "vitest";
import type { PortalImplantacao } from "@t3jus/domain";
import {
  antesDoPrazo, cartaoDoInicio, custoImplantacao, DIFERENCIAL_IMPLANTACAO, discoPrazo, duracaoTreino, juntar, linhaTreino, nomesTemas, oQueFalta, origemImportacao,
  papelPessoa, textoDias,
} from "./implantacao.ts";

type Socio = Extract<PortalImplantacao, { socio: true }>;
const pessoa = (nome: string, aceitou: boolean, treinada: boolean) => ({
  id: nome, nome, funcao: "EQUIPE" as const, areas: ["JURIDICO"], voce: false,
  convite: { aceitou, convidadaEm: "2026-11-25T10:00:00-03:00" },
  treino: treinada ? { treinada: true as const, dia: "2026-11-24", forma: "PRESENCIAL" as const, duracaoMin: 120 } : { treinada: false as const },
});
const situacao = (over: Partial<NonNullable<Socio["situacao"]>> = {}): NonNullable<Socio["situacao"]> => ({
  socioEntrou: { entrou: true, dia: "2026-11-16", voce: true },
  importacao: { concluida: true, em: "2026-11-19T10:00:00-03:00", origem: "ASTREA" },
  whatsapp: { ligado: false, desde: null },
  pessoas: [pessoa("Juliana Prado", true, true), pessoa("Tiago Ramos", true, false), pessoa("Diego Alves", false, false)],
  treinadas: 1, total: 3, diasAtePrazo: 19, ...over,
});
const impl = { numero: 1, estado: "ABERTA" as const, abertaEm: "2026-11-16", prazoAte: "2026-12-16", nome: "Implantação assistida", condicao: "ISENTA" as const,
  condicaoTexto: "Oferta de lançamento", responsavel: { nome: "Rafael Teles" }, concluidaEm: null, resumo: null, concluidaPor: null };

describe("F1.48 · CO-08: implantação assistida no Portal", () => {
  it("o diferencial: todas as pessoas, o uso acompanhado e quem chega depois, sem custo", () => {
    const t = DIFERENCIAL_IMPLANTACAO.map((x) => `${x.titulo}: ${x.texto}`).join(" ");
    expect(t).toContain("Não é uma videochamada só");
    expect(t).toContain("acompanha como o escritório usa o Portal");
    expect(t).toContain("Quem chega depois também: Pessoa que entrar no escritório depois recebe o treino, sem custo.");
  });

  it("os dias até o prazo e a cor do disco", () => {
    expect([19, 1, 0, -1, -5].map(textoDias)).toEqual(["faltam 19 dias", "falta 1 dia", "vence hoje", "passou há 1 dia", "passou há 5 dias"]);
    expect([19, 8, 7, 1, 0, -3].map(discoPrazo)).toEqual(["im-d-ok", "im-d-ok", "im-d-atencao", "im-d-atencao", "im-d-urg", "im-d-urg"]);
  });

  it("a linha do treino: dia, forma e duração", () => {
    expect([15, 45, 60, 90, 120].map(duracaoTreino)).toEqual(["15 min", "45 min", "1h", "1h30", "2h"]);
    expect(linhaTreino({ dia: "2026-11-18", forma: "VIDEO", duracaoMin: 90 })).toBe("18/11 · vídeo, 1h30");
    expect(nomesTemas(["DOCUMENTOS", "AGENDA", "JURIDICO", "CONVERSAS"])).toBe("Conversas, Agenda, Jurídico e Documentos");
    expect(juntar(["A"])).toBe("A");
  });

  it("o papel de cada pessoa, sem gênero nem cargo", () => {
    expect(papelPessoa({ funcao: "SOCIO", areas: [] })).toBe("Sócio · vê tudo");
    expect(papelPessoa({ funcao: "EQUIPE", areas: ["JURIDICO", "CONTRATOS"] })).toBe("Equipe · Jurídico e Contratos");
    expect(papelPessoa({ funcao: "EQUIPE", areas: [] })).toBe("Equipe · partes comuns");
  });

  it("a condição sem valor: isenta na oferta de lançamento ou à vista na 1ª fatura", () => {
    expect(custoImplantacao("ISENTA", "Oferta de lançamento")).toEqual({ forte: "Sem custo para o escritório", resto: ", na oferta de lançamento do T3jus." });
    expect(custoImplantacao("COBRADA", null).forte).toBe("À vista na 1ª fatura");
    expect(origemImportacao("ASTREA")).toBe("Do Astrea");
  });

  it("o que falta no cartão dos sócios: quem treinar, quem não aceitou e o WhatsApp", () => {
    expect(oQueFalta(situacao()).map((x) => x.texto)).toEqual([
      "Treinar Tiago Ramos; Diego Alves ainda não aceitou o convite",
      "Ligar o WhatsApp do escritório",
    ]);
    expect(oQueFalta(situacao({ pessoas: [pessoa("Ana", true, true)], whatsapp: { ligado: true, desde: null } }))).toEqual([]);
  });

  it("concluída antes ou depois do prazo, no dia de Brasília", () => {
    expect(antesDoPrazo("2026-12-07T15:00:00-03:00", "2026-12-16")).toBe("9 dias antes do prazo");
    expect(antesDoPrazo("2026-12-17T01:30:00+00:00", "2026-12-16")).toBe("no dia do prazo");
    expect(antesDoPrazo("2026-12-18T12:00:00-03:00", "2026-12-16")).toBe("2 dias depois do prazo");
  });

  it("qual cartão do Início cada pessoa vê", () => {
    const socio: PortalImplantacao = { hoje: "2026-11-27", socio: true, seuTreino: null, implantacao: impl, situacao: situacao() };
    expect(cartaoDoInicio(socio)).toBe("socio");
    expect(cartaoDoInicio({ ...socio, implantacao: { ...impl, estado: "CONCLUIDA" } })).toBe("sem-treino");
    expect(cartaoDoInicio({ ...socio, implantacao: null })).toBeNull();
    const equipe = (treino: boolean, estado: "ABERTA" | "CONCLUIDA" | "CANCELADA"): PortalImplantacao => ({
      hoje: "2026-11-27", socio: false,
      seuTreino: treino ? { dia: "2026-11-24", forma: "PRESENCIAL", duracaoMin: 120, temas: ["AGENDA"], dadoPor: "Rafael Teles" } : null,
      implantacao: { estado, prazoAte: "2026-12-16", concluidaEm: null, responsavel: { nome: "Rafael Teles" } },
    });
    expect(cartaoDoInicio(equipe(false, "ABERTA"))).toBe("sem-treino");
    expect(cartaoDoInicio(equipe(true, "ABERTA"))).toBe("treinada");
    // Quem chega depois também é treinado (DC14): depois da conclusão, quem não tem treino ainda vê o cartão.
    expect(cartaoDoInicio(equipe(false, "CONCLUIDA"))).toBe("sem-treino");
    expect(cartaoDoInicio(equipe(true, "CONCLUIDA"))).toBeNull();
    expect(cartaoDoInicio(equipe(false, "CANCELADA"))).toBeNull();
  });
});
