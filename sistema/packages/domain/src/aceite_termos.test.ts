import { describe, expect, it } from "vitest";
import { FRASE_ACEITE_CONVITE, linkDocumento } from "./aceite_termos.ts";

describe("SC-04 aceite dos Termos", () => {
  it("SC-04 a frase do convite cabe no banco (10 a 300 caracteres)", () => {
    expect(FRASE_ACEITE_CONVITE.length).toBeGreaterThanOrEqual(10);
    expect(FRASE_ACEITE_CONVITE.length).toBeLessThanOrEqual(300);
  });

  it("SC-04 o link abre a versão fixa no site", () => {
    expect(linkDocumento("termos", 1)).toBe("https://t3jus.pro/termos/v1?de=convite");
    expect(linkDocumento("privacidade", 2)).toBe("https://t3jus.pro/privacidade/v2?de=convite");
  });
});
