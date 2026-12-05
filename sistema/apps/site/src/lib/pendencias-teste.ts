// Só para os testes (documentos.test.ts): troca os pontos a confirmar da Política v2 que esperam a
// resposta da Carol (o provedor da caixa de e-mail e o Grupo Tríade, F2.28 e F2.32) pelo texto da v1,
// para o resto do documento ser conferido. Um ponto a confirmar que não esteja aqui continua no texto
// e derruba o teste, como derruba a build. Quando a Carol responder e o v2.md for preenchido, apague
// este arquivo, o vi.mock do documentos.test.ts e o documentos-pendencias.test.ts.
export const PENDENCIAS: [RegExp, string][] = [
  [/\[A CONFIRMAR: nome do provedor da caixa de e-mail do T3jus\]/g, "Provedor da caixa de e-mail do T3jus"],
  [/\[A CONFIRMAR: onde o provedor trata os dados[^\]]*\]/g, "O T3jus está conferindo o local com o provedor e vai indicá-lo aqui"],
  [/\[A CONFIRMAR: compartilhamento com o Grupo Tríade\.[^\]]*\]/g, "O T3jus não compartilha dados com as outras empresas do Grupo Tríade."],
];

export function semPendencias(texto: string): string {
  return PENDENCIAS.reduce((t, [re, troca]) => t.replace(re, troca), texto);
}
