// Textos e contas da implantação assistida no Portal (F1.48, CO-08). Desenho aprovado D43 em
// docs/design/aprovadas/console-implantacao (portal-escritorio.html e portal-inicio.html, estados
// pt-*). Nada aqui decide quem vê o quê: o banco (portal_implantacao, 1185) já manda só o que a
// pessoa pode ver.

import {
  AREAS_PORTAL, diaBrasilia, FORMAS_TREINO, TEMAS_TREINO,
  type AreaPortal, type FormaTreino, type PessoaImplantacaoPortal, type PortalImplantacao, type TemaTreino,
} from "@t3jus/domain";

/** O diferencial, nas palavras do desenho (NOTAS.md, decisão 3). */
export const DIFERENCIAL_IMPLANTACAO = [
  { icone: "pessoas", titulo: "Todas as pessoas treinadas", texto: "Cada pessoa do escritório, em grupo ou uma a uma, por vídeo, no escritório ou por telefone. Não é uma videochamada só." },
  { icone: "olho", titulo: "Uso acompanhado", texto: "Nos primeiros 30 dias, a equipe T3jus acompanha como o escritório usa o Portal e chama quem travou." },
  { icone: "baixar", titulo: "Mudança sem retrabalho", texto: "Ajuda para trazer os clientes do sistema antigo e ligar o WhatsApp do escritório." },
  { icone: "pessoa-mais", titulo: "Quem chega depois também", texto: "Pessoa que entrar no escritório depois recebe o treino, sem custo." },
] as const;

/** "16/12/2026" (ou "16/12" com `curta`). */
export function dataBrCurta(iso: string, curta = false): string {
  const [a, m, d] = iso.slice(0, 10).split("-");
  return curta ? `${d}/${m}` : `${d}/${m}/${a}`;
}

/** Dias entre dois dias ISO (b − a). */
export function diasEntre(a: string, b: string): number {
  return Math.round((Date.parse(`${b.slice(0, 10)}T00:00:00Z`) - Date.parse(`${a.slice(0, 10)}T00:00:00Z`)) / 86_400_000);
}

/** "faltam 19 dias", "falta 1 dia", "vence hoje", "passou há 5 dias". */
export function textoDias(n: number): string {
  if (n > 1) return `faltam ${n} dias`;
  if (n === 1) return "falta 1 dia";
  if (n === 0) return "vence hoje";
  return n === -1 ? "passou há 1 dia" : `passou há ${-n} dias`;
}

/** A cor do disco do prazo: mais de 7 dias, até 7 dias, no dia ou depois. */
export function discoPrazo(n: number): "im-d-ok" | "im-d-atencao" | "im-d-urg" {
  if (n > 7) return "im-d-ok";
  return n > 0 ? "im-d-atencao" : "im-d-urg";
}

/** "45 min", "1h", "1h30", "2h". */
export function duracaoTreino(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`;
}

/** "vídeo", "presencial", "telefone". */
export function formaMinuscula(f: FormaTreino): string {
  return FORMAS_TREINO[f].toLowerCase();
}

/** "18/11 · vídeo, 1h30" (a linha do treino de cada pessoa). */
export function linhaTreino(t: { dia: string; forma: FormaTreino; duracaoMin: number }): string {
  return `${dataBrCurta(t.dia, true)} · ${formaMinuscula(t.forma)}, ${duracaoTreino(t.duracaoMin)}`;
}

/** "A", "A e B", "A, B e C". */
export function juntar(nomes: readonly string[]): string {
  if (nomes.length <= 1) return nomes.join("");
  return `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}`;
}

/** Os temas do treino pelos nomes do Portal, na ordem do menu. */
export function nomesTemas(temas: readonly TemaTreino[]): string {
  const ordem = Object.keys(TEMAS_TREINO) as TemaTreino[];
  return juntar([...temas].sort((a, b) => ordem.indexOf(a) - ordem.indexOf(b)).map((t) => TEMAS_TREINO[t] ?? t));
}

export const primeiro = (nome: string) => nome.trim().split(/\s+/)[0] ?? nome;

/** "Sócio · vê tudo", "Equipe · Jurídico e Contratos", "Equipe · partes comuns" (sem gênero nem cargo, que o Portal não guarda). */
export function papelPessoa(p: Pick<PessoaImplantacaoPortal, "funcao" | "areas">): string {
  if (p.funcao === "SOCIO") return "Sócio · vê tudo";
  const nomes = p.areas.map((a) => AREAS_PORTAL[a as AreaPortal] ?? a);
  return nomes.length ? `Equipe · ${juntar(nomes)}` : "Equipe · partes comuns";
}

/** "Planilha", "Do Astrea", "Planilha do ADVBOX". */
export function origemImportacao(o: string | null): string {
  if (o === "ASTREA") return "Do Astrea";
  if (o === "ADVBOX_PLANILHA") return "Planilha do ADVBOX";
  return "Planilha";
}

/** A condição, para o sócio (sem valor: o valor e a isenção ficam em Plano e faturas). */
export function custoImplantacao(condicao: "ISENTA" | "COBRADA", texto: string | null): { forte: string; resto: string } {
  if (condicao === "COBRADA") return { forte: "À vista na 1ª fatura", resto: ", por Pix ou boleto." };
  const t = texto?.trim();
  return { forte: "Sem custo para o escritório", resto: t ? `, na ${t.charAt(0).toLowerCase()}${t.slice(1)} do T3jus.` : "." };
}

type Socio = Extract<PortalImplantacao, { socio: true }>;
type Situacao = NonNullable<Socio["situacao"]>;

/** O que falta, no cartão dos sócios no Início: quem treinar, quem não aceitou e o WhatsApp. */
export function oQueFalta(s: Situacao): { icone: "relogio" | "whats" | "baixar"; texto: string }[] {
  const semTreino = s.pessoas.filter((p) => p.convite.aceitou && !p.treino.treinada).map((p) => p.nome);
  const semConvite = s.pessoas.filter((p) => !p.convite.aceitou).map((p) => p.nome);
  const partes: string[] = [];
  if (semTreino.length) partes.push(`Treinar ${juntar(semTreino)}`);
  if (semConvite.length) partes.push(`${juntar(semConvite)} ainda não ${semConvite.length === 1 ? "aceitou" : "aceitaram"} o convite`);
  const r: { icone: "relogio" | "whats" | "baixar"; texto: string }[] = [];
  if (partes.length) r.push({ icone: "relogio", texto: partes.join("; ") });
  if (!s.whatsapp.ligado) r.push({ icone: "whats", texto: "Ligar o WhatsApp do escritório" });
  if (!s.importacao.concluida) r.push({ icone: "baixar", texto: "Trazer os clientes do sistema antigo" });
  return r;
}

/** Quantos dias antes (positivo) ou depois do prazo a implantação foi concluída. */
export function antesDoPrazo(concluidaEm: string, prazoAte: string): string {
  const n = diasEntre(diaBrasilia(concluidaEm), prazoAte);
  if (n > 1) return `${n} dias antes do prazo`;
  if (n === 1) return "1 dia antes do prazo";
  if (n === 0) return "no dia do prazo";
  return n === -1 ? "1 dia depois do prazo" : `${-n} dias depois do prazo`;
}

/** Qual cartão do Início a pessoa vê: o dos sócios, "Seu treino" a marcar, "Seu treino" feito, ou nenhum. */
export function cartaoDoInicio(d: PortalImplantacao): "socio" | "sem-treino" | "treinada" | null {
  const i = d.implantacao;
  if (!i || i.estado === "CANCELADA") return null;
  if (d.socio && i.estado === "ABERTA" && d.situacao) return "socio";
  if (!d.seuTreino) return "sem-treino";
  return i.estado === "ABERTA" ? "treinada" : null;
}
