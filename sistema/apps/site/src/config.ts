// Chaves do site. Mude aqui quando a situação mudar.

/**
 * O formulário de demonstração pode ir ao ar?
 * Decisão da Carol (21/11/2026): o formulário de demonstração só vai ao ar
 * depois da política revisada. A política já está em /privacidade (F2.4), mas a chave
 * espera a caixa de autorização na versão 2 (P8, por migration). Enquanto for false,
 * a página Demonstração mostra o contato por e-mail no lugar do formulário.
 * Os links do rodapé para os Termos e a Política não dependem desta chave.
 */
export const privacidadePronta = false;

export const SITE = "https://t3jus.pro";
export const CONTATO = "contato@t3jus.pro";
export const APP = "https://app.t3jus.pro";

/**
 * Data em que a versão 1 dos Termos de uso e da Política de privacidade passa a valer (F2.4),
 * por extenso, como aprovado pela Carol em 29/11/2026. É a data da publicação: confira no merge.
 * Uma versão nova leva a própria data no cabeçalho do arquivo (vigencia: ...).
 */
export const documentosVigencia = "1º de dezembro de 2026";
