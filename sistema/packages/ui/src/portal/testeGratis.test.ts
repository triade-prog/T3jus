// O teste grátis no Portal (CO-09, F1.36): os textos das faixas, das boas-vindas e de Plano e
// faturas, com o exemplo do desenho aprovado (docs/design/aprovadas/teste-gratis, D42): Ribeiro &
// Matos, sócia dona Marina Ribeiro, dia 1 em 27/11/2026 e último dia quinta-feira, 03/12/2026.
import { describe, expect, it } from "vitest";
import { FRASE_ACEITE_ASSINATURA, travadoPeloTeste, type TestePortal } from "@t3jus/domain";
import {
  diaCurto, diaLongoPortal, diasEntre, falarCom, ladoDoPlano, linhaDosDias, mostraBoasVindas, partesFraseAceite, peSemFatura, primeiraFatura, quandoPediu,
  textoBoasVindas, tiraDoTeste, versoesVigentes,
} from "./testeGratis.ts";

type Datado = Exclude<TestePortal, { situacao: "AGUARDANDO_LIBERACAO" }>;
const COBRANCA = { comecaEm: "2026-12-04", confirmada: false, primeiraCompetencia: "2027-01-01", primeiraEmitidaEm: "2026-12-04", primeiroVencimento: "2027-01-10" };
function t(o: Partial<Datado> = {}): Datado {
  return {
    situacao: "EM_TESTE", hoje: "2026-11-27", inicio: "2026-11-27", fim: "2026-12-03", totalDias: 7, diaAtual: 1, soConsultaDesde: "2026-12-04",
    faltamDias: null, ultimoDia: false, souSocio: true, socioDono: "Marina Ribeiro", assinadaEm: null, pedido: null, podePedir: true, cobranca: COBRANCA, ...o,
  } as Datado;
}
const dia = (n: number) => `2026-${n <= 30 ? "11" : "12"}-${String(n <= 30 ? n : n - 30).padStart(2, "0")}`;
const noDia = (n: number, o: Partial<Datado> = {}) => {
  const hoje = dia(n);
  const d = n - 26;
  return t({ hoje, diaAtual: d >= 1 && d <= 7 ? d : null, faltamDias: d >= 5 && d <= 7 ? 8 - d : null, ultimoDia: d === 7, ...o });
};
const linha = (x: ReturnType<typeof tiraDoTeste>) => (x ? `${x.forte} ${x.resto}` : null);

describe("CO-09: as datas do teste no Portal", () => {
  it("dias, a data curta do herói, a longa da janela e a hora do pedido", () => {
    expect(diasEntre("2026-11-27", "2026-12-03")).toBe(7);
    expect(diaCurto("2026-12-03")).toBe("quinta, 03/12");
    expect(diaLongoPortal("2026-12-03")).toBe("Quinta-feira, 03/12/2026");
    expect(quandoPediu("2026-12-01T19:20:00Z")).toBe("01/12, às 16h20");
    expect(primeiraFatura(COBRANCA)).toBe("Janeiro de 2027 · vence em 10/01/2027");
    expect(falarCom("Marina Ribeiro")).toBe("Marina Ribeiro, quem cuida do escritório");
    expect(falarCom(null)).toBe("o sócio dono");
  });
});

describe("CO-09: a faixa do teste (desenho, inicio.html)", () => {
  it("dia 1 da sócia dona: a data, o dia e nada cobrado, com Ver o plano e Quero assinar", () => {
    const x = tiraDoTeste(noDia(27), true, "Marina Ribeiro")!;
    expect(linha(x)).toBe("Teste grátis do T3jus até quinta-feira, 03/12. Hoje é o dia 1 de 7. Nada é cobrado no teste.");
    expect(x).toMatchObject({ tipo: "teste", icone: "ampulheta", verPlano: true, quero: true, baixar: false, classe: "tg-tira" });
  });

  it("a data sempre; \"faltam N dias\" só a partir do dia 5 (decisão 2)", () => {
    expect(linha(tiraDoTeste(noDia(30), true, "Marina Ribeiro"))).toContain("Hoje é o dia 4 de 7.");
    expect(linha(tiraDoTeste(noDia(32), true, "Marina Ribeiro"))).toBe("Teste grátis do T3jus até quinta-feira, 03/12. Faltam 2 dias, contando hoje.");
  });

  it("a equipe: a mesma faixa, sem botões, com quem assina", () => {
    const x = tiraDoTeste(noDia(29, { souSocio: false, podePedir: false, cobranca: null }), false, "Larissa Costa")!;
    expect(linha(x)).toBe("Teste grátis do T3jus até quinta-feira, 03/12. Quem assina pelo escritório é Marina Ribeiro.");
    expect(x).toMatchObject({ verPlano: false, quero: false, baixar: false });
  });

  it("o sócio que não é dono pede, mas não vê o plano", () => {
    expect(tiraDoTeste(noDia(28), false, "Paulo Matos")).toMatchObject({ verPlano: false, quero: true });
  });

  it("o pedido feito: quando, e que o teste continua", () => {
    const x = tiraDoTeste(noDia(32, { pedido: { em: "2026-12-01T19:20:00Z", por: "Marina Ribeiro" }, podePedir: false }), true, "Marina Ribeiro")!;
    expect(linha(x)).toBe("Você pediu para assinar em 01/12, às 16h20. A equipe do T3jus confirma o plano com você. O teste continua até quinta-feira, 03/12.");
    expect(x).toMatchObject({ tipo: "pedido", icone: "assinar", verPlano: true, quero: false });
    expect(linha(tiraDoTeste(noDia(32, { pedido: { em: "2026-12-01T19:20:00Z", por: "Paulo Matos" }, podePedir: false }), true, "Marina Ribeiro")))
      .toMatch(/^Paulo Matos pediu para assinar/);
  });

  it("o último dia", () => {
    const x = tiraDoTeste(noDia(33), true, "Marina Ribeiro")!;
    expect(linha(x)).toBe("Hoje é o último dia do seu teste. A partir de amanhã, 04/12, o Portal fica só para consulta até a assinatura. Nada é apagado.");
    expect(x).toMatchObject({ tipo: "ultimo", classe: "tg-tira tg-t-ultimo", quero: true });
  });

  it("dia 8: só consulta para a sócia dona, com Baixar os dados e Quero assinar", () => {
    const x = tiraDoTeste(noDia(34, { situacao: "ACABOU" }), true, "Marina Ribeiro")!;
    expect(linha(x)).toBe("Portal só para consulta. O teste terminou em 03/12. Seus dados estão guardados: você vê e baixa tudo, mas ninguém cria nem muda nada.");
    expect(x).toMatchObject({ tipo: "consulta", icone: "cadeado", baixar: true, quero: true, verPlano: false });
  });

  it("dia 8 com o pedido já feito: sem o botão, com o pedido", () => {
    const x = tiraDoTeste(noDia(34, { situacao: "ACABOU", pedido: { em: "2026-12-04T12:10:00Z", por: "Marina Ribeiro" }, podePedir: false }), true, "Marina Ribeiro")!;
    expect(x.resto).toContain("Você pediu para assinar em 04/12, às 9h10; a equipe do T3jus confirma com você.");
    expect(x.quero).toBe(false);
  });

  it("dia 8 da equipe: fale com quem cuida do escritório", () => {
    const x = tiraDoTeste(noDia(34, { situacao: "ACABOU", souSocio: false, podePedir: false }), false, "Larissa Costa")!;
    expect(linha(x)).toBe(
      "Portal só para consulta. O teste do T3jus terminou em 03/12. Você continua vendo tudo. Para voltar ao normal, fale com Marina Ribeiro, quem cuida do escritório.");
    expect(x).toMatchObject({ baixar: false, quero: false });
  });

  it("o repetido: só consulta, sem o motivo (decisão 7)", () => {
    const x = tiraDoTeste({ situacao: "AGUARDANDO_LIBERACAO", hoje: "2026-12-02", souSocio: true, socioDono: "Henrique Moura", podePedir: false }, true, "Henrique Moura")!;
    expect(linha(x)).toBe("Portal só para consulta. A equipe do T3jus está liberando o seu acesso.");
    expect(x.resto).not.toMatch(/repet|outro escritório/i);
  });

  it("assinado no teste: a confirmação e a primeira fatura; depois do fim e para a equipe, sem faixa", () => {
    const ass = { situacao: "ASSINADO" as const, assinadaEm: "2026-12-02T13:00:00Z", podePedir: false, cobranca: { ...COBRANCA, confirmada: true } };
    expect(linha(tiraDoTeste(noDia(32, ass), true, "Marina Ribeiro")))
      .toBe("Assinatura confirmada em 02/12. O teste segue até quinta-feira, 03/12. A primeira fatura, de janeiro, chega em 04/12.");
    expect(tiraDoTeste(noDia(34, ass), true, "Marina Ribeiro")).toBeNull();
    expect(tiraDoTeste(noDia(32, { ...ass, souSocio: false }), false, "Larissa Costa")).toBeNull();
  });

  it("sem teste e previsto: sem faixa", () => {
    expect(tiraDoTeste(null, true, "x")).toBeNull();
    expect(tiraDoTeste(t({ situacao: "PREVISTO", inicio: null, fim: null }), true, "x")).toBeNull();
  });

  it("só consulta pelo teste: acabou ou o repetido; em teste e assinado, não", () => {
    expect(travadoPeloTeste(t({ situacao: "ACABOU" }))).toBe(true);
    expect(travadoPeloTeste({ situacao: "AGUARDANDO_LIBERACAO" })).toBe(true);
    expect(travadoPeloTeste(t())).toBe(false);
    expect(travadoPeloTeste(t({ situacao: "ASSINADO" }))).toBe(false);
    expect(travadoPeloTeste(null)).toBe(false);
  });
});

describe("CO-09: as boas-vindas do Início (decisão 8)", () => {
  const base = { dono: true, fechado: false, inicioVazio: true };
  it("só a sócia dona, no teste, até fechar ou o Início ter conteúdo; nunca depois do teste", () => {
    expect(mostraBoasVindas(noDia(27), base)).toBe(true);
    expect(mostraBoasVindas(noDia(33), base)).toBe(true);
    expect(mostraBoasVindas(noDia(27), { ...base, dono: false })).toBe(false);
    expect(mostraBoasVindas(noDia(27), { ...base, fechado: true })).toBe(false);
    expect(mostraBoasVindas(noDia(27), { ...base, inicioVazio: false })).toBe(false);
    expect(mostraBoasVindas(noDia(34, { situacao: "ACABOU" }), base)).toBe(false);
    expect(mostraBoasVindas(noDia(29, { situacao: "ASSINADO" }), base)).toBe(false);
  });

  it("o texto do dia 1 e os 7 dias, como no desenho", () => {
    const x = noDia(27) as Datado & { inicio: string; fim: string };
    const p = textoBoasVindas(x, "Ribeiro & Matos");
    expect(p.antes + p.ate + p.depois).toBe(
      "O teste da Ribeiro & Matos começou agora, no seu primeiro acesso. Ele vai até quinta-feira, 03/12: 7 dias, contando hoje. A equipe do escritório usa o Portal inteiro, e nada é cobrado.");
    expect(linhaDosDias(x)).toEqual([
      { dia: "Hoje, 27/11", texto: "O teste começa. Mandamos um e-mail com a data do fim." },
      { dia: "01/12", texto: "Lembrete: faltam 3 dias." },
      { dia: "03/12", texto: "Último dia do teste." },
      { dia: "04/12", texto: "Sem assinatura, o Portal fica só para consulta. Nada é apagado, e você baixa tudo." },
    ]);
  });

  it("nos outros dias: quando começou e quanto falta", () => {
    const x = noDia(29) as Datado & { inicio: string; fim: string };
    const p = textoBoasVindas(x, "Ribeiro & Matos");
    expect(p.antes + p.ate + p.depois).toBe(
      "O teste da Ribeiro & Matos começou em 27/11, no primeiro acesso. Ele vai até quinta-feira, 03/12: faltam 5 dias, contando hoje. A equipe do escritório usa o Portal inteiro, e nada é cobrado.");
    expect(linhaDosDias(x)[0]).toEqual({ dia: "27/11", texto: "O teste começou. Mandamos um e-mail com a data do fim." });
  });
});

describe("CO-09: Plano e faturas antes da assinatura (portal-escritorio.html)", () => {
  it("o lado do teste em cada situação, só sem faturas", () => {
    expect(ladoDoPlano(noDia(32), 0)).toBe("teste");
    expect(ladoDoPlano(noDia(32, { pedido: { em: "2026-12-01T19:20:00Z", por: "Marina Ribeiro" } }), 0)).toBe("pedido");
    expect(ladoDoPlano(noDia(32, { situacao: "ASSINADO", assinadaEm: "2026-12-02T13:00:00Z" }), 0)).toBe("assinado");
    expect(ladoDoPlano(noDia(34, { situacao: "ACABOU" }), 0)).toBe("acabou");
    expect(ladoDoPlano(noDia(34, { situacao: "ASSINADO" }), 1)).toBeNull();
    expect(ladoDoPlano({ situacao: "AGUARDANDO_LIBERACAO", hoje: "2026-12-02", souSocio: true, socioDono: null, podePedir: false }, 0)).toBeNull();
    expect(ladoDoPlano(null, 0)).toBeNull();
  });

  it("o pé sem faturas", () => {
    expect(peSemFatura("teste", noDia(32))).toBe("Nenhuma fatura ainda. Durante o teste, nada é cobrado; as faturas aparecem aqui depois da assinatura.");
    expect(peSemFatura("assinado", noDia(32))).toBe("Nenhuma fatura ainda. A primeira, de janeiro de 2027, é emitida em 04/12/2026.");
    expect(peSemFatura("acabou", noDia(34))).toBe("Nenhuma fatura. Sem assinatura, nada é cobrado.");
  });
});

describe("SC-04 a caixa do aceite no Quero assinar (F2.29, D49)", () => {
  it("SC-04 o texto da caixa é a frase gravada com o aceite, com os dois nomes à parte para os links", () => {
    const f = partesFraseAceite();
    expect(f.antes + f.termos + f.meio + f.privacidade + f.depois).toBe(FRASE_ACEITE_ASSINATURA);
    expect([f.antes, f.meio, f.depois]).toEqual(["Li e aceito os ", " em nome do escritório e li a ", "."]);
  });

  it("SC-04 as versões vêm do servidor (documentos_vigentes ou o detalhe da recusa); sem as duas, nada", () => {
    const vig = { termos: { versao: 2, vigencia: "2026-12-16", sha256: "a" }, privacidade: { versao: 1, vigencia: "2026-12-01", sha256: "b" } };
    expect(versoesVigentes(vig)).toEqual({ termos: 2, privacidade: 1 });
    expect(versoesVigentes({ motivo: "TERMOS_DESATUALIZADOS", ...vig })).toEqual({ termos: 2, privacidade: 1 });
    expect(versoesVigentes({ termos: { versao: 2 } })).toBeNull();
    expect(versoesVigentes({ termos: { versao: "2" }, privacidade: { versao: 1 } })).toBeNull();
    expect(versoesVigentes({ termos: { versao: 0 }, privacidade: { versao: 1 } })).toBeNull();
    expect(versoesVigentes(null)).toBeNull();
  });
});
