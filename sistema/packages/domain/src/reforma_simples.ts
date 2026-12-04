// Calculadora da Reforma Tributária (FI-26): Simples Nacional, Anexo IV da LC 123/2006, com a
// escolha por semestre (unificado ou híbrido). Cada semestre usa metade da receita, da folha e
// das compras; o RBT12 da alíquota efetiva é o do ano (premissa da v1). O unificado paga o DAS
// cheio; o híbrido paga o DAS sem PIS/Cofins sobre a base do serviço e o IBS/CBS por fora, com
// créditos. A redução do art. 127 nunca vale no DAS. A CPP e o RAT ficam fora do DAS no Anexo IV.

import {
  CHAVES_CONSUMO, aplicarPorVigencia, blocoIbsCbs, comprasNoPeriodo, fatia, type Contexto, type RegimeInterno,
} from "./reforma_base.ts";
import { ESCALA, aplicar, dividir, lerTaxa, maior, multiplicarTaxas, reais, taxaPercentual, type Periodo } from "./reforma_regras.ts";
import { ErroReforma, FAIXAS_ANEXO_IV, TRIBUTOS_PARTILHA, type EscolhaSimples, type ParametroCitado } from "./reforma_tipos.ts";

type Partilha = Record<(typeof TRIBUTOS_PARTILHA)[number], bigint>;

const CHAVES_SIMPLES: string[] = [
  ...CHAVES_CONSUMO, "simples_sublimite", "simples_teto", "simples_iss_teto_efetivo", "cpp", "rat",
  ...Array.from({ length: FAIXAS_ANEXO_IV }, (_, i) => ["limite", "nominal", "deduzir", ...TRIBUTOS_PARTILHA].map((k) => `simples_a4_f${i + 1}_${k}`)).flat(),
];

interface Tabela {
  faixa: number;
  efetiva: bigint;
  /** Alíquota efetiva de cada tributo (efetiva × partilha, com o teto do ISS). */
  efetivas: Partilha;
}

/** Faixa e alíquota efetiva do Anexo IV: (RBT12 × nominal − parcela a deduzir) / RBT12. */
export function tabelaAnexoIV(ctx: Contexto, p: Periodo): Tabela {
  const { regras, ano, mem, cen } = ctx;
  const ler = (k: string) => regras.exigir(k, ano, p.mesIni);
  let faixa = FAIXAS_ANEXO_IV;
  for (let f = 1; f <= FAIXAS_ANEXO_IV; f++) {
    if (cen.rbt12 <= ler(`simples_a4_f${f}_limite`).valor) {
      faixa = f;
      break;
    }
  }
  const nominal = ler(`simples_a4_f${faixa}_nominal`);
  const deduzir = ler(`simples_a4_f${faixa}_deduzir`);
  let efetiva: bigint;
  if (cen.rbt12 === 0n) {
    efetiva = mem.taxa({
      rotulo: "Alíquota efetiva do Simples",
      formula: "RBT12 zero: a alíquota nominal da 1ª faixa",
      valores: [`nominal = ${taxaPercentual(nominal.valor)}`],
      periodo: p.nome,
      parametros: [regras.citar(nominal)],
    }, nominal.valor);
  } else {
    efetiva = mem.taxa({
      rotulo: `Alíquota efetiva do Simples (Anexo IV, faixa ${faixa})`,
      formula: "(RBT12 × nominal − parcela a deduzir) / RBT12",
      valores: [`RBT12 = ${reais(cen.rbt12)}`, `nominal = ${taxaPercentual(nominal.valor)}`, `parcela a deduzir = ${reais(deduzir.valor)}`],
      periodo: p.nome,
      parametros: [regras.citar(nominal), regras.citar(deduzir)],
    }, dividir(cen.rbt12 * nominal.valor - deduzir.valor * ESCALA, cen.rbt12));
  }
  const partilha = {} as Partilha;
  const efetivas = {} as Partilha;
  const citados: ParametroCitado[] = [];
  for (const tr of TRIBUTOS_PARTILHA) {
    const l = ler(`simples_a4_f${faixa}_${tr}`);
    partilha[tr] = l.valor;
    efetivas[tr] = multiplicarTaxas(efetiva, l.valor);
    citados.push(regras.citar(l));
  }
  const teto = ler("simples_iss_teto_efetivo");
  if (efetivas.iss > teto.valor) {
    const excesso = efetivas.iss - teto.valor;
    const resto = ESCALA - partilha.iss;
    for (const tr of TRIBUTOS_PARTILHA) if (tr !== "iss") efetivas[tr] += dividir(excesso * partilha[tr], resto);
    efetivas.iss = teto.valor;
    citados.push(regras.citar(teto));
  }
  mem.texto({
    rotulo: "Partilha efetiva do DAS",
    formula: "alíquota efetiva × partilha da faixa (ISS efetivo até simples_iss_teto_efetivo, o excesso vai aos tributos federais)",
    valores: TRIBUTOS_PARTILHA.map((tr) => `${tr.toUpperCase()} = ${taxaPercentual(efetivas[tr])}`),
    periodo: p.nome,
    parametros: citados,
  }, TRIBUTOS_PARTILHA.map((tr) => `${tr.toUpperCase()} ${taxaPercentual(efetivas[tr])}`).join("; "));
  return { faixa, efetiva, efetivas };
}

function issForaDoDas(ctx: Contexto, p: Periodo): bigint {
  const r = ctx.regras.issNoMes(ctx.ano, p.mesIni);
  if (r.aliquotaSimplesForaDas === null || r.aliquotaSimplesForaDas === undefined) {
    throw new ErroReforma("ISS_FALTANDO", `Falta a alíquota do ISS do Simples fora do DAS de ${r.nome} (RBT12 acima do sublimite)`);
  }
  return lerTaxa(r.aliquotaSimplesForaDas, "aliquotaSimplesForaDas");
}

const NOMES: Record<EscolhaSimples, string> = { UNIFICADO: "unificado", HIBRIDO: "híbrido" };

export function simples(ctx: Contexto, s1: EscolhaSimples, s2: EscolhaSimples): RegimeInterno {
  const { regras, ano, mem, cen } = ctx;
  const teto = regras.exigir("simples_teto", ano, 1);
  const sublimite = regras.exigir("simples_sublimite", ano, 1);
  const elegivel = cen.rbt12 <= teto.valor;
  const acimaSub = cen.rbt12 > sublimite.valor;
  mem.dinheiro({
    rotulo: "RBT12",
    formula: cen.rbt12Origem === "RECEITA_DO_ANO" ? "não informado: a receita do ano (sem juros e multa)" : `origem: ${cen.rbt12Origem === "FINANCEIRO" ? "Financeiro" : "informado pelo escritório"}`,
    valores: [`sublimite = ${reais(sublimite.valor)}`, `teto = ${reais(teto.valor)}`],
    parametros: [regras.citar(sublimite), regras.citar(teto)],
  }, cen.rbt12);
  if (!elegivel) mem.texto({ rotulo: "Elegibilidade", formula: "RBT12 ≤ simples_teto" }, "fora do Simples: RBT12 acima do teto");
  else if (acimaSub) mem.texto({ rotulo: "Sublimite", formula: "RBT12 > simples_sublimite" }, "ISS fora do DAS, pela alíquota do município");

  let das = 0n;
  let issFora = 0n;
  let debito = 0n;
  let debitoJuros = 0n;
  let creditos = 0n;
  let cpp = 0n;
  let base = 0n;
  let creditoGerado: bigint | null = null;
  let temIbsPorFora = false;
  const somarGerado = (v: bigint) => {
    creditoGerado = (creditoGerado ?? 0n) + v;
  };

  for (const [sem, escolha, ini, fim] of [[1, s1, 1, 6], [2, s2, 7, 12]] as const) {
    mem.texto({ rotulo: `${sem}º semestre`, formula: "escolha do semestre", periodo: `${sem}º semestre` }, NOMES[escolha]);
    for (const p of regras.periodos(ano, CHAVES_SIMPLES, ini, fim, true)) {
      const receita = mem.dinheiro({ rotulo: "Receita do período", formula: "receita do ano × meses / 12", periodo: p.nome }, fatia(cen.receita, p.mesIni, p.mesFim));
      const tab = tabelaAnexoIV(ctx, p);
      const mantido = regras.exigir("iss_mantido", ano, p.mesIni);
      const reforma = regras.temReforma(ano, p.mesIni);
      if (escolha === "UNIFICADO" || !reforma) {
        if (escolha === "HIBRIDO") {
          mem.texto({ rotulo: "Simples híbrido", formula: "sem CBS vigente no período", periodo: p.nome }, "sem IBS/CBS por fora: igual ao unificado");
        }
        das += mem.dinheiro({
          rotulo: "DAS",
          formula: "receita × alíquota efetiva",
          valores: [reais(receita), taxaPercentual(tab.efetiva)],
          periodo: p.nome,
        }, aplicar(receita, tab.efetiva));
        base += receita;
        if (acimaSub) {
          const a = multiplicarTaxas(issForaDoDas(ctx, p), mantido.valor);
          issFora += mem.dinheiro({ rotulo: "ISS fora do DAS", formula: "receita × alíquota do Simples fora do DAS × iss_mantido", valores: [reais(receita), taxaPercentual(a)], periodo: p.nome, parametros: [regras.citar(mantido)] }, aplicar(receita, a));
        }
        if (reforma) {
          const parte = tab.efetivas.pis + tab.efetivas.cofins + multiplicarTaxas(tab.efetivas.iss, ESCALA - mantido.valor);
          somarGerado(mem.dinheiro({
            rotulo: "Crédito gerado ao cliente PJ",
            formula: "receita × (PIS + Cofins efetivos + ISS efetivo × (1 − iss_mantido)) do DAS",
            valores: [reais(receita), taxaPercentual(parte)],
            periodo: p.nome,
            parametros: [regras.citar(mantido)],
          }, aplicar(receita, parte)));
        }
      } else {
        const juros = fatia(cen.juros, p.mesIni, p.mesFim);
        const aIss = acimaSub ? multiplicarTaxas(issForaDoDas(ctx, p), mantido.valor) : multiplicarTaxas(tab.efetivas.iss, mantido.valor);
        mem.taxa({
          rotulo: acimaSub ? "Alíquota do ISS fora do DAS" : "ISS no DAS (parte da alíquota efetiva)",
          formula: acimaSub ? "alíquota do Simples fora do DAS × iss_mantido" : "ISS efetivo do DAS × iss_mantido",
          valores: [`iss_mantido = ${taxaPercentual(mantido.valor)}`],
          periodo: p.nome,
          parametros: [regras.citar(mantido)],
        }, aIss);
        const b = blocoIbsCbs(ctx, p, receita, juros, { fixo: 0n, aliquota: aIss }, comprasNoPeriodo(p));
        const retido = mem.taxa({
          rotulo: "Alíquota do DAS no híbrido (sem PIS/Cofins)",
          formula: "IRPJ + CSLL + ISS × iss_mantido, efetivos",
          valores: [taxaPercentual(tab.efetivas.irpj), taxaPercentual(tab.efetivas.csll), taxaPercentual(multiplicarTaxas(tab.efetivas.iss, mantido.valor))],
          periodo: p.nome,
        }, tab.efetivas.irpj + tab.efetivas.csll + multiplicarTaxas(tab.efetivas.iss, mantido.valor));
        das += mem.dinheiro({ rotulo: "DAS pago", formula: "B × alíquota do DAS no híbrido", valores: [reais(b.base), taxaPercentual(retido)], periodo: p.nome }, aplicar(b.base, retido));
        if (acimaSub) issFora += b.iss;
        base += b.base;
        debito += b.debito;
        debitoJuros += b.debitoJuros;
        creditos += b.creditos;
        somarGerado(b.debito);
        temIbsPorFora = true;
      }
      const folha = fatia(cen.folhaAnual, p.mesIni, p.mesFim);
      const pl = fatia(cen.proLaboreAnual, p.mesIni, p.mesFim);
      cpp += aplicarPorVigencia(ctx, { rotulo: "CPP sobre folha e pró-labore", base: folha + pl, nomeBase: "folha + pró-labore", chave: "cpp", de: p.mesIni, ate: p.mesFim });
      cpp += aplicarPorVigencia(ctx, { rotulo: "RAT sobre a folha", base: folha, nomeBase: "folha", chave: "rat", de: p.mesIni, ate: p.mesFim });
    }
  }

  const tributos = [{ chave: "das", rotulo: s1 === "UNIFICADO" && s2 === "UNIFICADO" ? "DAS" : "DAS pago", valor: das }];
  if (issFora > 0n) tributos.push({ chave: "iss", rotulo: "ISS fora do DAS", valor: issFora });
  let liquido = 0n;
  let saldo = 0n;
  if (temIbsPorFora) {
    const total = debito + debitoJuros;
    liquido = mem.dinheiro({ rotulo: "IBS/CBS líquido por fora do DAS", formula: "débitos − créditos (nunca negativo)", valores: [reais(total), reais(creditos)] }, maior(0n, total - creditos));
    if (creditos > total) saldo = mem.dinheiro({ rotulo: "Saldo credor de IBS/CBS", formula: "créditos − débitos", valores: [reais(creditos), reais(total)] }, creditos - total);
    tributos.push({ chave: "ibs_cbs", rotulo: "IBS/CBS líquido", valor: liquido });
  }
  tributos.push({ chave: "cpp", rotulo: "CPP e RAT (fora do DAS)", valor: cpp });

  const id = s1 === s2 ? (s1 === "UNIFICADO" ? "SIMPLES_UNIFICADO" : "SIMPLES_HIBRIDO") : `SIMPLES_${s1}_${s2}`;
  const rotulo = s1 === s2 ? `Simples ${NOMES[s1]}` : `Simples: 1º semestre ${NOMES[s1]}, 2º ${NOMES[s2]}`;
  return {
    id,
    regime: s1 === "UNIFICADO" && s2 === "UNIFICADO" ? "SIMPLES_UNIFICADO" : "SIMPLES_HIBRIDO",
    rotulo,
    semestres: { s1, s2 },
    elegivel,
    motivo: elegivel ? null : `RBT12 acima do teto do Simples (${reais(teto.valor)})`,
    bases: { servico: base, rbt12: cen.rbt12 },
    debitos: { ibsCbs: debito, ibsCbsJuros: debitoJuros },
    creditos: { compras: creditos },
    tributos,
    saldo,
    creditoGerado,
    mem,
  };
}
