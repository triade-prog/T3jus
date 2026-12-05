// Calculadora da Reforma Tributária no Financeiro (F3.208; FI-26). Só a sócia dona (DC20) e só com a
// chave reforma_ligada (desligada, FORBIDDEN com o motivo REFORMA_DESLIGADA). O banco
// (1222_reforma_cenarios.sql e 1223_reforma_dados_financeiro.sql) confere quem pode, lê o Financeiro
// e os parâmetros em vigor e grava o cenário; aqui a leitura vira a entrada do motor
// (packages/domain/src/reforma_dados.ts) e a resposta leva a série de 2026 a 2033 com a memória.
// O escritório vem sempre da sessão; o que vier no pedido é ignorado. O cálculo não grava nada.
// O relatório emitido (F3.210; 1224_reforma_emissoes.sql): o servidor lê os dados de agora, roda o
// motor e grava a emissão com o retrato; o resultado nunca vem do navegador. Reabrir lê o retrato.

import type { Context, Hono } from "hono";
import {
  calcularReforma, classificacaoReformaSchema, ErroDominio, montarEmissaoReforma, removerClassificacaoReformaSchema, salvarCenarioReformaSchema,
  type CalculoReforma, type EmissaoReforma, type EmissaoReformaResumo, type EmissoesReforma, type CenarioInformado, type ClassificacaoReforma, type LeituraReforma, type MunicipioReforma, type SituacaoReforma,
} from "@t3jus/domain";
import { lerCorpo } from "../_shared/validar.ts";
import type { DepsPortal, VarsPortal } from "./app.ts";

export function rotasReforma(app: Hono<VarsPortal>, deps: DepsPortal) {
  const quem = (c: Context<VarsPortal>) => ({ p_pessoa: c.get("sessao").pessoaId, p_escritorio: c.get("escritorioId") });
  const base = "/v1/escritorio/financeiro/reforma";

  // Se a aba aparece: a chave e se a pessoa é a sócia dona. Não recusa com a chave desligada.
  app.get(`${base}/situacao`, async (c) => c.json(await deps.banco.rpc<SituacaoReforma>("portal_reforma_situacao", quem(c))));

  // Os dados, o que o escritório informou e o cálculo de 2026 a 2033, com a memória.
  app.get(base, async (c) => {
    const leitura = await deps.banco.rpc<LeituraReforma>("portal_reforma", quem(c));
    return c.json<CalculoReforma>(calcularReforma(leitura));
  });

  // Os municípios do IBGE para a escolha, por UF.
  app.get(`${base}/municipios`, async (c) =>
    c.json(await deps.banco.rpc<MunicipioReforma[]>("portal_reforma_municipios", { ...quem(c), p_uf: c.req.query("uf") ?? null })));

  // Salva o que o escritório informa (o cenário inteiro, com a versão lida; 0 cria).
  app.put(`${base}/cenario`, async (c) => {
    const d = await lerCorpo(c, salvarCenarioReformaSchema);
    return c.json(await deps.banco.rpc<CenarioInformado>("portal_reforma_cenario_salvar", { ...quem(c), p_dados: d }));
  });

  // O aviso do primeiro uso (estimativa, sem lucros distribuídos), aceito pela sócia dona.
  app.post(`${base}/aviso`, async (c) => c.json(await deps.banco.rpc<CenarioInformado>("portal_reforma_aviso_aceitar", quem(c))));

  // Classifica uma categoria ou detalha um fornecedor; remover volta ao padrão.
  app.put(`${base}/classificacoes`, async (c) => {
    const d = await lerCorpo(c, classificacaoReformaSchema);
    return c.json(await deps.banco.rpc<ClassificacaoReforma>("portal_reforma_classificacao_salvar", { ...quem(c), p_dados: d }));
  });
  app.post(`${base}/classificacoes/remover`, async (c) => {
    const d = await lerCorpo(c, removerClassificacaoReformaSchema);
    return c.json(await deps.banco.rpc<{ nivel: string; chave: string }>("portal_reforma_classificacao_remover", { ...quem(c), p_dados: d }));
  });

  // Emite o relatório: lê os dados de agora, roda o motor aqui e grava o retrato com o resultado.
  // O corpo do pedido é ignorado. O banco confere de novo a versão, o cenário e a trava dos 5%.
  app.post(`${base}/emissoes`, async (c) => {
    const leitura = await deps.banco.rpc<LeituraReforma>("portal_reforma", quem(c));
    const corpo = montarEmissaoReforma(leitura);
    return c.json(await deps.banco.rpc<EmissaoReformaResumo>("portal_reforma_emitir", { ...quem(c), p_dados: corpo }, 20000), 201);
  });

  // As emissões anteriores e a versão dos parâmetros em vigor (para o aviso de parâmetros novos).
  app.get(`${base}/emissoes`, async (c) => c.json(await deps.banco.rpc<EmissoesReforma>("portal_reforma_emissoes", quem(c))));

  // Uma emissão, para reabrir igual ao emitido (o retrato guardado, sem recalcular).
  app.get(`${base}/emissoes/:id`, async (c) => {
    const id = c.req.param("id");
    if (!UUID.test(id)) throw new ErroDominio("NOT_FOUND");
    return c.json(await deps.banco.rpc<EmissaoReforma>("portal_reforma_emissao", { ...quem(c), p_id: id.toLowerCase() }));
  });
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
