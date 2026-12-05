// O texto de cada versão dos Termos de uso e da Política de privacidade (src/documentos/<documento>/v<N>.md),
// lido no build. Fica num módulo à parte para o Vitest poder trocar um arquivo por um de teste
// (documentos.test.ts) enquanto a versão nova ainda tem ponto a confirmar.
export const ARQUIVOS = import.meta.glob("../documentos/*/v*.md", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
