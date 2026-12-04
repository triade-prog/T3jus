// Calculadora da Reforma Tributária (FI-26): Lucro Real. Mesmo consumo do Presumido (com o
// PIS/Cofins não cumulativo na base de 2026). O lucro é a receita sem IBS/CBS, mais os juros,
// menos ISS, PIS/Cofins, contribuição patronal, folha, pró-labore, FGTS e as compras sem os
// créditos. IRPJ (com adicional) e CSLL só sobre lucro positivo; prejuízo sem compensação na v1.

import { consumoRegular, type Contexto, type Despesas, type RegimeInterno } from "./reforma_base.ts";
import { irpjCsll, patronalRegular } from "./reforma_presumido.ts";
import { reais } from "./reforma_regras.ts";

export function real(ctx: Contexto, d: Despesas): RegimeInterno {
  const { mem } = ctx;
  const c = consumoRegular(ctx, true);
  const patronal = patronalRegular(ctx, d);
  const comprasDedutiveis = mem.dinheiro({
    rotulo: "Compras dedutíveis",
    formula: "compras − créditos de IBS/CBS − créditos de PIS/Cofins",
    valores: [reais(d.compras), reais(c.creditos), reais(c.pisCofinsCredito)],
  }, d.compras - c.creditos - c.pisCofinsCredito);
  const lucro = mem.dinheiro({
    rotulo: "Lucro Real apurado",
    formula: "receita sem IBS/CBS + juros e multa − ISS − PIS/Cofins (débito) − INSS patronal − folha − pró-labore − FGTS − compras dedutíveis",
    valores: [reais(c.base), reais(c.jurosLiquidos), reais(c.iss), reais(c.pisCofinsDebito), reais(patronal), reais(d.folha), reais(d.proLabore), reais(d.fgts), reais(comprasDedutiveis)],
  }, c.base + c.jurosLiquidos - c.iss - c.pisCofinsDebito - patronal - d.folha - d.proLabore - d.fgts - comprasDedutiveis);
  let irpj = 0n;
  let adicional = 0n;
  let csll = 0n;
  if (lucro > 0n) {
    ({ irpj, adicional, csll } = irpjCsll(ctx, lucro, lucro));
  } else {
    mem.texto({ rotulo: "IRPJ e CSLL", formula: "lucro negativo ou zero" }, "sem IRPJ e CSLL; o prejuízo não é compensado na v1");
  }
  const tributos = [{ chave: "iss", rotulo: "ISS", valor: c.iss }];
  if (c.creditoGerado !== null) tributos.push({ chave: "ibs_cbs", rotulo: "IBS/CBS líquido", valor: c.liquido });
  if (c.pisCofinsDebito > 0n) tributos.push({ chave: "pis_cofins", rotulo: "PIS/Cofins", valor: c.pisCofins });
  tributos.push(
    { chave: "irpj", rotulo: "IRPJ", valor: irpj },
    { chave: "irpj_adicional", rotulo: "Adicional do IRPJ", valor: adicional },
    { chave: "csll", rotulo: "CSLL", valor: csll },
    { chave: "inss_patronal", rotulo: "INSS patronal", valor: patronal },
  );
  return {
    id: "REAL",
    regime: "REAL",
    rotulo: "Lucro Real",
    semestres: null,
    elegivel: true,
    motivo: null,
    bases: { servico: c.base, lucro, comprasDedutiveis },
    debitos: { ibsCbs: c.debito, ibsCbsJuros: c.debitoJuros, pisCofins: c.pisCofinsDebito },
    creditos: { compras: c.creditos, pisCofins: c.pisCofinsCredito },
    tributos,
    saldo: c.saldo,
    creditoGerado: c.creditoGerado,
    mem,
  };
}
