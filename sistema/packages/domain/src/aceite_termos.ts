// O aceite dos Termos de uso e da Política de privacidade (F2.14; SC-04, PT-20). A frase é a que a
// tela mostra ao lado da caixa e a que o servidor manda guardar com o aceite: muda aqui, num lugar
// só (a frase nova do convite, F2.21, muda esta constante e o aceite seguinte já guarda a nova).

/** A frase da caixa do convite, guardada em cada aceite (aceites_documentos.frase). */
export const FRASE_ACEITE_CONVITE = "Li e aceito os Termos de uso e a Política de privacidade.";

export type DocumentoAceite = "termos" | "privacidade";

export interface VersaoVigente {
  versao: number;
  /** AAAA-MM-DD. */
  vigencia: string;
  sha256: string;
}

/** O que documentos_vigentes() devolve e o abrir do convite repassa. */
export type DocumentosVigentes = Record<DocumentoAceite, VersaoVigente>;

/** A página fixa de uma versão no site, com a marca de quem abriu (o site mostra o aviso do convite). */
export function linkDocumento(doc: DocumentoAceite, versao: number, de = "convite"): string {
  return `https://t3jus.pro/${doc}/v${versao}?de=${de}`;
}
