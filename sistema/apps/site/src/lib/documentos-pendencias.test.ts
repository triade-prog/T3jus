// Os pontos a confirmar que ainda estão na Política v2 (F2.28 e F2.32: o provedor da caixa de e-mail
// e o Grupo Tríade, à espera da resposta da Carol) fazem a montagem falhar, e a build do site com ela,
// de propósito: nenhum ponto a confirmar vai ao ar. Este teste confere que a falha vem só deles.
// Quando a Carol responder e o v2.md for preenchido (com o sha-256 novo na migration 1215), este
// teste falha: apague-o, junto com o pendencias-teste.ts e o vi.mock do documentos.test.ts.
import { describe, expect, it } from "vitest";
import { ARQUIVOS } from "./arquivos";
import { documento } from "./documentos";
import { PENDENCIAS, semPendencias } from "./pendencias-teste";

describe("SC-04 pontos a confirmar da Política v2 (F2.28, F2.32)", () => {
  it("SC-04 a montagem da Política v2 falha só pelos pontos a confirmar que esperam a Carol", () => {
    expect(() => documento("privacidade")).toThrow(/\[A CONFIRMAR/);
    const bruto = ARQUIVOS["../documentos/privacidade/v2.md"]!;
    expect(PENDENCIAS.every(([re]) => bruto.match(re)?.length === 1)).toBe(true);
    expect(semPendencias(bruto).replace(/<!--[\s\S]*?-->/g, "")).not.toContain("[A CONFIRMAR");
  });

  it("SC-04 os Termos v2 e as duas versões 1 montam sem pendência", () => {
    for (const [doc, v] of [["termos", 2], ["termos", 1], ["privacidade", 1]] as const) expect(() => documento(doc, v)).not.toThrow();
  });
});
