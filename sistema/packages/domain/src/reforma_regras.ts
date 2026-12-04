// Calculadora da Reforma Tributária (FI-26): aritmética e leitura dos parâmetros por data.
// Dinheiro em centavos BigInt; taxas em inteiros de 10⁻⁸ (iguais ao numeric(12,8) do banco).
// Arredondamento meio para cima (o meio se afasta do zero), em centavos, uma vez por linha.

import {
  CHAVES_REFORMA, ErroReforma, type IssMunicipio, type ParametroCitado, type ParametroReforma, type ParametrosReforma, type TaxaEntrada,
} from "./reforma_tipos.ts";

export const ESCALA = 100_000_000n;
export const UM = ESCALA;

/** n / d com o meio para cima (afastando do zero). */
export function dividir(n: bigint, d: bigint): bigint {
  if (d === 0n) throw new ErroReforma("DIVISAO_POR_ZERO", "Divisão por zero no cálculo");
  const negativo = n < 0n !== d < 0n;
  const an = n < 0n ? -n : n;
  const ad = d < 0n ? -d : d;
  const q = (2n * an + ad) / (2n * ad);
  return negativo ? -q : q;
}

/** Valor em centavos × taxa, arredondado em centavos. */
export function aplicar(centavos: bigint, taxa: bigint): bigint {
  return dividir(centavos * taxa, ESCALA);
}

/** Produto de duas taxas, arredondado em 10⁻⁸. */
export function multiplicarTaxas(a: bigint, b: bigint): bigint {
  return dividir(a * b, ESCALA);
}

export function menor(a: bigint, b: bigint): bigint {
  return a < b ? a : b;
}
export function maior(a: bigint, b: bigint): bigint {
  return a > b ? a : b;
}

/** Lê "0.112", "0,112" ou 0.112 sem passar por ponto flutuante; mais de 8 casas é recusado. */
export function lerTaxa(valor: TaxaEntrada, campo = "taxa"): bigint {
  const texto = typeof valor === "number" ? numeroEmTexto(valor) : valor.trim().replace(",", ".");
  const m = /^(-)?(\d+)(?:\.(\d{1,8}))?$/.exec(texto);
  if (!m) throw new ErroReforma("TAXA_INVALIDA", `Taxa inválida em ${campo}: ${String(valor)}`, { campo });
  const v = BigInt(m[2]!) * ESCALA + BigInt((m[3] ?? "").padEnd(8, "0"));
  return m[1] ? -v : v;
}

function numeroEmTexto(n: number): string {
  if (!Number.isFinite(n)) return "x";
  // toFixed(8) devolve o decimal mais curto que representa o número até 8 casas.
  return n.toFixed(8).replace(/\.?0+$/, "") || "0";
}

/** 7910000n → "0.07910000" (como o numeric(12,8)). */
export function taxaTexto(t: bigint): string {
  const neg = t < 0n;
  const a = neg ? -t : t;
  return `${neg ? "-" : ""}${a / ESCALA}.${(a % ESCALA).toString().padStart(8, "0")}`;
}

/** 7910000n → "7,91%". */
export function taxaPercentual(t: bigint): string {
  const neg = t < 0n;
  const a = neg ? -t : t;
  const inteiro = a / 1_000_000n;
  const casas = (a % 1_000_000n).toString().padStart(6, "0").replace(/0+$/, "");
  return `${neg ? "-" : ""}${inteiro}${casas ? `,${casas}` : ""}%`;
}

/** 144000000n → "R$ 1.440.000,00". */
export function reais(centavos: bigint): string {
  const neg = centavos < 0n;
  const a = neg ? -centavos : centavos;
  const inteiro = (a / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${neg ? "-" : ""}R$ ${inteiro},${(a % 100n).toString().padStart(2, "0")}`;
}

export function centavos(valor: number, campo: string): bigint {
  if (!Number.isSafeInteger(valor)) throw new ErroReforma("VALOR_INVALIDO", `Valor em centavos precisa ser inteiro em ${campo}`, { campo });
  return BigInt(valor);
}

/** Parte de um valor anual que cabe nos meses mesIni..mesFim: as partes de uma partição somam o ano exato. */
export function parteDoAno(valorAnual: bigint, mesIni: number, mesFim: number): bigint {
  return dividir(valorAnual * BigInt(mesFim), 12n) - dividir(valorAnual * BigInt(mesIni - 1), 12n);
}

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export function nomePeriodo(mesIni: number, mesFim: number): string {
  return mesIni === mesFim ? MESES[mesIni - 1]! : `${MESES[mesIni - 1]} a ${MESES[mesFim - 1]}`;
}

export interface Periodo {
  mesIni: number;
  mesFim: number;
  meses: number;
  /** Nulo quando o período é o ano inteiro. */
  nome: string | null;
}

interface ItemLido {
  valor: bigint;
  item: ParametroReforma;
}

function primeiroDia(ano: number, mes: number): string {
  return `${ano}-${String(mes).padStart(2, "0")}-01`;
}

function ultimoDiaDoMes(data: string): boolean {
  const [a, m, d] = data.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(a, m, 0)).getUTCDate() === d;
}

const DATA = /^\d{4}-\d{2}-\d{2}$/;

function conferirVigencia(valeDe: string, valeAte: string | null, onde: string): void {
  if (!DATA.test(valeDe) || !valeDe.endsWith("-01")) {
    throw new ErroReforma("VIGENCIA_INVALIDA", `A vigência de ${onde} precisa começar no dia 1 de um mês`, { onde });
  }
  if (valeAte !== null && (!DATA.test(valeAte) || !ultimoDiaDoMes(valeAte) || valeAte < valeDe)) {
    throw new ErroReforma("VIGENCIA_INVALIDA", `A vigência de ${onde} precisa terminar no último dia de um mês, depois do início`, { onde });
  }
}

function valeNoMes(v: { valeDe: string; valeAte: string | null }, ano: number, mes: number): boolean {
  const d = primeiroDia(ano, mes);
  return v.valeDe <= d && (v.valeAte === null || v.valeAte >= d);
}

/**
 * Os parâmetros de uma versão, lidos por mês. O cálculo é anual, mas cada parâmetro vale pelos
 * meses da sua vigência; a mudança no meio do ano parte o ano em períodos (plano, seção 3).
 */
export class Regras {
  readonly versaoId: string;
  private readonly porChave = new Map<string, ItemLido[]>();
  private readonly iss: readonly IssMunicipio[];

  constructor(parametros: ParametrosReforma, iss: readonly IssMunicipio[]) {
    this.versaoId = parametros.versaoId;
    for (const item of parametros.itens) {
      const def = CHAVES_REFORMA[item.chave];
      if (!def) throw new ErroReforma("PARAMETRO_DESCONHECIDO", `Parâmetro desconhecido: ${item.chave}`, { chave: item.chave });
      conferirVigencia(item.valeDe, item.valeAte, item.chave);
      const valor = def.tipo === "TAXA" ? lerTaxa(item.valor, item.chave) : lerCentavosParametro(item.valor, item.chave);
      const lista = this.porChave.get(item.chave) ?? [];
      for (const outro of lista) {
        const fimA = item.valeAte ?? "9999-12-31";
        const fimB = outro.item.valeAte ?? "9999-12-31";
        if (item.valeDe <= fimB && outro.item.valeDe <= fimA) {
          throw new ErroReforma("VIGENCIA_SOBREPOSTA", `Vigências sobrepostas em ${item.chave}`, { chave: item.chave });
        }
      }
      lista.push({ valor, item });
      this.porChave.set(item.chave, lista);
    }
    for (const r of iss) conferirVigencia(r.valeDe, r.valeAte, `ISS de ${r.nome}`);
    this.iss = iss;
  }

  ler(chave: string, ano: number, mes: number): ItemLido | null {
    return this.porChave.get(chave)?.find((l) => valeNoMes(l.item, ano, mes)) ?? null;
  }

  /** O valor vigente no mês; faltando, erro claro com a chave e o mês. */
  exigir(chave: string, ano: number, mes: number): ItemLido {
    const l = this.ler(chave, ano, mes);
    if (!l) {
      throw new ErroReforma("PARAMETRO_FALTANDO", `Falta o parâmetro ${chave} (${CHAVES_REFORMA[chave]?.rotulo ?? chave}) em ${String(mes).padStart(2, "0")}/${ano}`, { chave, ano, mes });
    }
    return l;
  }

  issNoMes(ano: number, mes: number): IssMunicipio {
    const r = this.iss.find((i) => valeNoMes(i, ano, mes));
    if (!r) throw new ErroReforma("ISS_FALTANDO", `Falta o ISS do município em ${String(mes).padStart(2, "0")}/${ano}: escolha o município ou informe a modalidade e o valor`, { ano, mes });
    return r;
  }

  /** O ano tem IBS/CBS neste mês? Sem CBS, o mês é da regra de antes (PIS/Cofins). */
  temReforma(ano: number, mes: number): boolean {
    return this.ler("cbs", ano, mes) !== null;
  }

  /**
   * Parte mesIni..mesFim em períodos em que nenhuma das chaves (nem o ISS, se pedido) muda.
   * Chave sem vigência no mês entra como "ausente": quem usa confere com `exigir`.
   */
  periodos(ano: number, chaves: readonly string[], mesIni = 1, mesFim = 12, comIss = false): Periodo[] {
    const assinatura = (mes: number) => {
      const partes = chaves.map((k) => {
        const l = this.ler(k, ano, mes);
        return l ? `${l.item.valeDe}` : "-";
      });
      if (comIss) partes.push(this.iss.find((i) => valeNoMes(i, ano, mes))?.valeDe ?? "-");
      return partes.join("|");
    };
    const r: Periodo[] = [];
    let ini = mesIni;
    for (let m = mesIni + 1; m <= mesFim + 1; m++) {
      if (m > mesFim || assinatura(m) !== assinatura(ini)) {
        r.push({ mesIni: ini, mesFim: m - 1, meses: m - ini, nome: null });
        ini = m;
      }
    }
    const anoInteiro = r.length === 1 && mesIni === 1 && mesFim === 12;
    return r.map((p) => ({ ...p, nome: anoInteiro ? null : nomePeriodo(p.mesIni, p.mesFim) }));
  }

  citar(l: ItemLido): ParametroCitado {
    const def = CHAVES_REFORMA[l.item.chave]!;
    return {
      chave: l.item.chave,
      valor: def.tipo === "TAXA" ? taxaTexto(l.valor) : l.valor.toString(),
      valeDe: l.item.valeDe,
      valeAte: l.item.valeAte,
      fonte: l.item.fonte,
      situacao: l.item.situacao,
    };
  }
}

function lerCentavosParametro(valor: TaxaEntrada, chave: string): bigint {
  const texto = typeof valor === "number" ? String(valor) : valor.trim();
  if (!/^-?\d+$/.test(texto)) throw new ErroReforma("VALOR_INVALIDO", `O parâmetro ${chave} é em centavos inteiros`, { chave });
  return BigInt(texto);
}

export function citarIss(r: IssMunicipio, valor: string): ParametroCitado {
  return { chave: `iss:${r.codigoIbge ?? "informado"}`, valor, valeDe: r.valeDe, valeAte: r.valeAte, fonte: r.fonte, situacao: r.situacao };
}
