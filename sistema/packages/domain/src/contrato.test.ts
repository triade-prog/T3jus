import { describe, expect, it } from "vitest";
import { dataDigitada, datasDoFim, encerrarContratoT3jusSchema, somarDias } from "./contrato.ts";

describe("fim do contrato (F0.14)", () => {
  it("as datas do exemplo aprovado: fim em 19/11/2026", () => {
    expect(datasDoFim("2026-11-19")).toEqual({
      fimEm: "2026-11-19",
      consultaAte: "2026-12-18",
      acessoFechaEm: "2026-12-19",
      entradasAte: "2027-03-19",
      registrosAte: "2027-06-18",
      guardaAte: "2031-11-19",
    });
  });
  it("F1.51: o teste não assinado tem a guarda curta, 12 meses depois de o acesso fechar (as datas da pgTAP 198)", () => {
    expect(datasDoFim("2026-12-01", { testeNaoAssinado: true }).guardaAte).toBe("2027-12-31");
    expect(datasDoFim("2026-12-01", { testeNaoAssinado: false }).guardaAte).toBe("2031-12-01");
    expect(datasDoFim("2026-12-02", { testeNaoAssinado: true })).toEqual({
      fimEm: "2026-12-02", consultaAte: "2026-12-31", acessoFechaEm: "2027-01-01", entradasAte: "2027-04-01",
      registrosAte: "2027-06-30", guardaAte: "2028-01-01",
    });
  });
  it("F1.51: 29/02 e 31/01 não dão data que não existe (as mesmas contas da pgTAP 211)", () => {
    expect(datasDoFim("2028-02-29").guardaAte).toBe("2033-02-28");
    expect(datasDoFim("2028-02-29", { testeNaoAssinado: true }).guardaAte).toBe("2029-03-30");
    expect(datasDoFim("2027-01-31", { testeNaoAssinado: true }).guardaAte).toBe("2028-03-02");
  });
  it("a guarda curta nunca passa da de 5 anos", () => {
    expect(datasDoFim("2026-12-01", { testeNaoAssinado: true, guardaTesteMeses: 100 }).guardaAte).toBe("2031-12-01");
  });
  it("lê a data digitada e recusa a que não existe", () => {
    expect(dataDigitada("19/11/2026")).toBe("2026-11-19");
    expect(dataDigitada("31/02/2026")).toBeNull();
    expect(dataDigitada("2026-11-19")).toBeNull();
  });
  it("soma dias atravessando o ano", () => {
    expect(somarDias("2026-12-31", 1)).toBe("2027-01-01");
  });
  it("o pedido de encerrar exige data, motivo e o nome", () => {
    expect(encerrarContratoT3jusSchema.safeParse({ versao: 1, fimEm: "2026-11-19", motivo: " ", nomeConfirmado: "x" }).success).toBe(false);
    expect(encerrarContratoT3jusSchema.safeParse({ versao: 1, fimEm: "2026-11-19", motivo: "Distrato", nomeConfirmado: "Cedro" }).success).toBe(true);
  });
});
