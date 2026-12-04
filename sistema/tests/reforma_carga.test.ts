// A carga dos parâmetros da calculadora da Reforma Tributária (F3.207; CO-13 em parte, FI-26) rodando
// no motor, sem banco. Lê o JSON da migration 1221 do jeito que reforma_parametros_json() e
// reforma_iss_json() (1220) o devolvem (taxa como texto com 8 casas, centavos como texto inteiro,
// fonte com norma, artigo e link) e confere:
//  * as chaves da 1220 são as de CHAVES_REFORMA, com o mesmo tipo;
//  * a série de 2026 a 2033 calcula sem parâmetro faltando;
//  * o cenário de referência de 2027 (e os totais de 2033) sai igual ao do conjunto de teste do
//    PR 1, porque a carga usa as mesmas premissas de CBS e IBS e as demais alíquotas da lei.
// O pgTAP 202 confere a mesma carga dentro do banco.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { calcular, calcularSerie, formatarPercentual } from "../packages/domain/src/reforma.ts";
import { Regras } from "../packages/domain/src/reforma_regras.ts";
import { CENARIO_REFERENCIA, PARAMETROS_TESTE } from "../packages/domain/src/reforma_teste_parametros.ts";
import {
  CHAVES_REFORMA, FAIXAS_ANEXO_IV, type IssMunicipio, type ParametroReforma, type ParametrosReforma, type SituacaoParametro,
} from "../packages/domain/src/reforma_tipos.ts";

const MIGRATIONS = join(import.meta.dirname, "../supabase/migrations");
const M1220 = readFileSync(join(MIGRATIONS, "1220_reforma_parametros.sql"), "utf8");
const M1221 = readFileSync(join(MIGRATIONS, "1221_reforma_parametros_carga.sql"), "utf8");

interface LinhaCarga {
  chave: string; valor: string; valeDe: string; valeAte?: string; situacao: SituacaoParametro;
  norma: string; artigo?: string; link?: string; observacao?: string;
}
interface IssCarga {
  codigoIbge: string; modalidade: "FIXO" | "PERCENTUAL"; ufmReais?: string; ufmPorMes?: number;
  valorAnualProfissionalCentavos?: number; aliquota?: string; aliquotaSimplesForaDas?: string;
  valeDe: string; valeAte?: string; situacao: SituacaoParametro; norma: string; artigo?: string; link?: string;
}
interface Carga {
  versao: number; migration: string;
  municipios: { codigoIbge: string; uf: string; nome: string }[];
  parametros: LinhaCarga[];
  iss: IssCarga[];
}

const CARGA = JSON.parse(/\$carga\$([\s\S]*?)\$carga\$/.exec(M1221)![1]!) as Carga;

/** numeric(12,8)::text: sempre 8 casas, como o banco devolve. */
const oito = (v: string) => {
  const [i, d = ""] = v.split(".");
  return `${i}.${d.padEnd(8, "0")}`;
};

const PARAMETROS: ParametrosReforma = {
  versaoId: String(CARGA.versao),
  itens: CARGA.parametros.map((l): ParametroReforma => ({
    chave: l.chave,
    valeDe: l.valeDe,
    valeAte: l.valeAte ?? null,
    valor: CHAVES_REFORMA[l.chave]?.tipo === "TAXA" ? oito(l.valor) : l.valor,
    fonte: { norma: l.norma, artigo: l.artigo ?? null, link: l.link ?? null },
    situacao: l.situacao,
    observacao: l.observacao ?? null,
  })),
};

function issDe(codigo: string): IssMunicipio[] {
  const m = CARGA.municipios.find((x) => x.codigoIbge === codigo)!;
  return CARGA.iss.filter((i) => i.codigoIbge === codigo).map((i) => ({
    origem: "PARAMETRO",
    codigoIbge: i.codigoIbge,
    nome: m.nome,
    modalidade: i.modalidade,
    ufmReais: i.ufmReais ?? null,
    ufmPorMes: i.ufmPorMes ?? null,
    valorAnualProfissionalCentavos: i.valorAnualProfissionalCentavos ?? null,
    aliquota: i.aliquota ? oito(i.aliquota) : null,
    aliquotaSimplesForaDas: i.aliquotaSimplesForaDas ? oito(i.aliquotaSimplesForaDas) : null,
    valeDe: i.valeDe,
    valeAte: i.valeAte ?? null,
    fonte: { norma: i.norma, artigo: i.artigo ?? null, link: i.link ?? null },
    situacao: i.situacao,
  }));
}

const POA = issDe("4314902");
const CENARIO = { ...CENARIO_REFERENCIA, iss: POA };
const ano2027 = calcular(CENARIO, PARAMETROS, 2027);
const teste2027 = calcular(CENARIO_REFERENCIA, PARAMETROS_TESTE, 2027);

function reg(id: string, res = ano2027) {
  const r = res.regimes.find((x) => x.id === id);
  if (!r) throw new Error(`sem o regime ${id}`);
  return r;
}
const perto = (centavos: number, reais: number, tolerancia: number) =>
  expect(Math.abs(centavos - Math.round(reais * 100))).toBeLessThanOrEqual(tolerancia);

describe("CO-13: as chaves da 1220 são as do motor", () => {
  it("CO-13: mesma lista e mesmo tipo de CHAVES_REFORMA", () => {
    const pares = (trecho: string) => [...trecho.matchAll(/\('([a-z0-9_]+)', '(TAXA|CENTAVOS)', '/g)].map((m) => [m[1]!, m[2]!] as const);
    const fixas = /insert into reforma_parametros_chaves \(chave, tipo, rotulo\) values([\s\S]*?)on conflict/.exec(M1220)![1]!;
    const faixas = /\(values ([\s\S]*?)\) k \(sufixo/.exec(M1220)![1]!;
    const daMigration: Record<string, string> = Object.fromEntries(pares(fixas));
    for (let f = 1; f <= FAIXAS_ANEXO_IV; f++) {
      for (const [sufixo, tipo] of pares(faixas)) daMigration[`simples_a4_f${f}_${sufixo}`] = tipo;
    }
    expect(daMigration).toEqual(Object.fromEntries(Object.entries(CHAVES_REFORMA).map(([k, v]) => [k, v.tipo])));
  });
});

describe("CO-13: a carga 1221 no motor", () => {
  it("CO-13: versão 1, com a migration de origem, e toda linha com fonte; lei sempre com link", () => {
    expect(CARGA.versao).toBe(1);
    expect(CARGA.migration).toBe("1221_reforma_parametros_carga.sql");
    for (const l of CARGA.parametros) {
      expect(l.norma.length).toBeGreaterThan(2);
      if (l.situacao !== "PREMISSA") expect(l.link).toMatch(/^https:\/\//);
    }
  });

  it("FI-26: a CBS e o IBS de 2029 em diante e a CBS de 2027 são premissa; o IBS de 2027-2028 é lei", () => {
    const sit = (chave: string, dia: string) =>
      CARGA.parametros.find((l) => l.chave === chave && l.valeDe <= dia && (!l.valeAte || l.valeAte >= dia))!.situacao;
    expect(sit("cbs", "2027-01-01")).toBe("PREMISSA");
    expect(sit("cbs", "2030-01-01")).toBe("PREMISSA");
    expect(sit("ibs", "2027-01-01")).toBe("LEI");
    for (const ano of [2029, 2030, 2031, 2032, 2033]) expect(sit("ibs", `${ano}-01-01`)).toBe("PREMISSA");
  });

  it("CO-13: as vigências são aceitas pelo motor (dia 1, fim de mês, sem sobreposição)", () => {
    expect(() => new Regras(PARAMETROS, POA)).not.toThrow();
  });

  it("FI-26: a série de 2026 a 2033 calcula sem parâmetro faltando", () => {
    const serie = calcularSerie(CENARIO, PARAMETROS);
    expect(serie.map((a) => a.ano)).toEqual([2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033]);
    expect(serie.every((a) => a.versaoParametros === "1")).toBe(true);
  });

  it("FI-26: mês a mês, de 2026 a 2033, a carga vale o mesmo que o conjunto de teste do cenário de referência", () => {
    const carga = new Regras(PARAMETROS, POA);
    const teste = new Regras(PARAMETROS_TESTE, CENARIO_REFERENCIA.iss);
    const diferentes: string[] = [];
    for (const chave of Object.keys(CHAVES_REFORMA)) {
      for (let ano = 2026; ano <= 2033; ano++) {
        for (let mes = 1; mes <= 12; mes++) {
          const a = carga.ler(chave, ano, mes)?.valor ?? null;
          const b = teste.ler(chave, ano, mes)?.valor ?? null;
          if (a !== b) diferentes.push(`${chave} ${mes}/${ano}`);
        }
      }
    }
    expect(diferentes).toEqual([]);
  });
});

describe("FI-26: cenário de referência de 2027 com a carga 1221 (cards com tolerância de R$ 1)", () => {
  const CARDS: [string, number, number, string, string, number][] = [
    ["SIMPLES_UNIFICADO", 243_540, 534_300, "16,9%", "37,1%", 258],
    ["SIMPLES_HIBRIDO", 290_227, 487_613, "20,2%", "33,9%", 702],
    ["PRESUMIDO", 324_078, 453_762, "22,5%", "31,5%", 728],
    ["REAL", 374_320, 403_520, "26,0%", "28,0%", 728],
  ];
  for (const [id, tributos, resultado, carga, margem, credito] of CARDS) {
    it(`FI-26: ${id} 2027 bate com a referência`, () => {
      const r = reg(id);
      perto(r.totalTributos.centavos, tributos, 100);
      perto(r.resultado.centavos, resultado, 100);
      expect(formatarPercentual(r.carga!, 1)).toBe(carga);
      expect(formatarPercentual(r.margem!, 1)).toBe(margem);
      expect(r.creditoPj100?.centavos).toBe(credito);
      // Mesmo valor, ao centavo, do conjunto de teste do PR 1.
      expect(r.totalTributos.centavos).toBe(reg(id, teste2027).totalTributos.centavos);
    });
  }

  it("FI-26: alíquotas de 2027 e o melhor regime", () => {
    expect(ano2027.versaoParametros).toBe("1");
    expect(ano2027.melhor).toBe("SIMPLES_UNIFICADO");
    expect(ano2027.aliquotas).toMatchObject({ cbs: "0.11200000", ibs: "0.00100000", combinada: "0.07910000", issMantido: "1.00000000" });
  });

  it("FI-26: a memória cita a fonte da carga (LC 239/2026 no acréscimo e lei municipal no ISS)", () => {
    const citados = reg("PRESUMIDO").memoria.flatMap((l) => l.parametros);
    expect(citados.find((c) => c.chave === "cbs")).toMatchObject({ situacao: "PREMISSA", fonte: { norma: "LC 214/2025" } });
    expect(citados.find((c) => c.chave === "reducao_127_fator")).toMatchObject({ situacao: "LEI", valor: "0.70000000" });
    expect(citados.find((c) => c.chave === "iss:4314902")?.fonte.norma).toMatch(/Porto Alegre/);
  });

  it("FI-26: 2033 com os totais da referência", () => {
    const a = calcular(CENARIO, PARAMETROS, 2033);
    for (const [id, valor] of [["SIMPLES_UNIFICADO", 243_540], ["SIMPLES_HIBRIDO", 360_921], ["PRESUMIDO", 431_536], ["REAL", 455_662]] as const) {
      perto(reg(id, a).totalTributos.centavos, valor, 100);
    }
  });
});
