import { describe, expect, it } from "vitest";
import { FRASE_ACEITE_ASSINATURA, FRASE_ACEITE_CONVITE, linkDocumento } from "./aceite_termos.ts";

describe("SC-04 aceite dos Termos", () => {
  it("SC-04 a frase do convite cabe no banco (10 a 300 caracteres)", () => {
    expect(FRASE_ACEITE_CONVITE.length).toBeGreaterThanOrEqual(10);
    expect(FRASE_ACEITE_CONVITE.length).toBeLessThanOrEqual(300);
  });

  it("SC-04 o link abre a versão fixa no site", () => {
    expect(linkDocumento("termos", 1)).toBe("https://t3jus.pro/termos/v1?de=convite");
    expect(linkDocumento("privacidade", 2)).toBe("https://t3jus.pro/privacidade/v2?de=convite");
  });

  it("SC-04 a frase do Quero assinar é a aprovada (DC22) e cabe no banco", () => {
    expect(FRASE_ACEITE_ASSINATURA).toBe("Li e aceito os Termos de uso em nome do escritório e li a Política de privacidade.");
    expect(FRASE_ACEITE_ASSINATURA.length).toBeGreaterThanOrEqual(10);
    expect(FRASE_ACEITE_ASSINATURA.length).toBeLessThanOrEqual(300);
  });

  it("SC-04 o link do Quero assinar vai sem a marca do convite", () => {
    expect(linkDocumento("termos", 1, null)).toBe("https://t3jus.pro/termos/v1");
    expect(linkDocumento("privacidade", 3, null)).toBe("https://t3jus.pro/privacidade/v3");
  });
});
