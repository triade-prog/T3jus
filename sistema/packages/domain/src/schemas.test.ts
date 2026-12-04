import { describe, expect, it } from "vitest";
import { criarSenhaSchema, entrarSchema, escolherEscritorioSchema, redefinirSenhaSchema } from "./schemas.ts";

describe("contratos de entrada", () => {
  it("normaliza o e-mail", () => {
    expect(entrarSchema.parse({ email: "  Ana@Exemplo.COM ", senha: "x" }).email).toBe("ana@exemplo.com");
  });

  it("senha nova com 12 caracteres ou mais", () => {
    expect(redefinirSenhaSchema.safeParse({ tokenHash: "a".repeat(20), novaSenha: "curta" }).success).toBe(false);
    expect(redefinirSenhaSchema.safeParse({ tokenHash: "a".repeat(20), novaSenha: "uma-senha-longa" }).success).toBe(true);
  });

  it("convite pede o nome e o aceite dos Termos", () => {
    const base = { novaSenha: "uma-senha-longa", nome: " Marina " };
    expect(criarSenhaSchema.safeParse({ ...base, aceiteTermos: true }).data?.nome).toBe("Marina");
    expect(criarSenhaSchema.safeParse({ ...base, aceiteTermos: false }).success).toBe(false);
    expect(criarSenhaSchema.safeParse({ ...base, nome: "   ", aceiteTermos: true }).success).toBe(false);
  });

  it("SC-04 o convite leva as versões dos Termos e da Política que a tela mostrou: inteiras e positivas, opcionais no esquema", () => {
    const base = { novaSenha: "uma-senha-longa", nome: "Marina", aceiteTermos: true as const };
    expect(criarSenhaSchema.safeParse({ ...base, versaoTermos: 1, versaoPrivacidade: 2 }).data).toMatchObject({ versaoTermos: 1, versaoPrivacidade: 2 });
    expect(criarSenhaSchema.safeParse(base).success).toBe(true);
    for (const v of [0, -1, 1.5, "1", 1000]) {
      expect(criarSenhaSchema.safeParse({ ...base, versaoTermos: v }).success).toBe(false);
      expect(criarSenhaSchema.safeParse({ ...base, versaoPrivacidade: v }).success).toBe(false);
    }
  });

  it("escritório escolhido é um identificador, nunca um nome", () => {
    expect(escolherEscritorioSchema.safeParse({ escritorioId: "Residencial Sol" }).success).toBe(false);
  });
});
