// As funções só atendem o repasse /api dos apps (F0.8): toda chamada precisa do segredo de
// repasse. O IP real e o navegador chegam em cabeçalhos que só o repasse grava.

export const CABECALHO_SEGREDO = "x-repasse-segredo";
export const CABECALHO_IP = "x-cliente-ip";
export const CABECALHO_NAVEGADOR = "x-cliente-navegador";

/** Comparação em tempo constante, para não vazar o segredo pelo tempo de resposta. */
export function segredoConfere(recebido: string | null, esperado: string): boolean {
  if (!recebido || !esperado) return false;
  const a = new TextEncoder().encode(recebido);
  const b = new TextEncoder().encode(esperado);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}

export function ipDaChamada(headers: Headers): string | null {
  const ip = headers.get(CABECALHO_IP)?.trim();
  return ip && ip.length <= 45 ? ip : null;
}

/** Tira os caracteres de controle (0 a 31 e 127). */
function semControle(texto: string): string {
  return [...texto].filter((c) => c.charCodeAt(0) > 31 && c.charCodeAt(0) !== 127).join("");
}

/** O navegador de quem chamou, gravado pelo repasse (F2.30): sem caracteres de controle, até 300. */
export function navegadorDaChamada(headers: Headers): string | null {
  const n = [...semControle(headers.get(CABECALHO_NAVEGADOR) ?? "").trim()].slice(0, 300).join("").trim();
  return n ? n : null;
}
