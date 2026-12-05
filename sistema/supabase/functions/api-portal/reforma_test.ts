// Calculadora da Reforma Tributária no Portal (F3.208; FI-26): as rotas mandam ao banco a pessoa e o
// escritório da sessão, nunca os do pedido; a leitura vira o cálculo do motor (2026 a 2033, com a
// memória); a chave desligada e a sócia que não é dona chegam como o banco recusa (FORBIDDEN com o
// motivo); os corpos são conferidos antes do banco.
import { assert, assertEquals } from "@std/assert";
import type { ClassificacaoReforma, LeituraReforma } from "@t3jus/domain";
import { CENARIO_REFERENCIA, ISS_PORTO_ALEGRE, PARAMETROS_TESTE } from "../../../packages/domain/src/reforma_teste_parametros.ts";
import { criarApiPortal } from "./app.ts";
import { adminFalso, arquivosFalsos, authFalso, bancoFalso, cookieDe, erro, erroBanco, limitesFalsos, pedido } from "../_shared/teste_util.ts";

const MARINA = "2d9e5b2a-7f3c-4e4d-9a0b-3c4d5e6f7a8b";
const RIBEIRO = "3e0f6c3b-8a4d-4f5e-8b1c-4d5e6f7a8b9c";
const IPE = "4f1a7d4c-9b5e-4a6f-9c2d-5e6f7a8b9c0d";
const ENTRAR = { email: "marina@exemplo.invalid", senha: "senha-da-socia" };
const ano = (reais: number) => reais * 100 * 12;
const EMISSAO = "5a2b8e5d-0c6f-4b70-8d3e-6f7a8b9c0d1e";

// O Financeiro do cenário de referência, como portal_reforma (1223) devolve.
const LEITURA: LeituraReforma = {
  hoje: "2026-12-05",
  financeiro: {
    periodo: { de: "2025-12-01", ate: "2026-11-30" }, receitaServico: 144_000_000, multaJuros: 0, mesesComDado: 12, meses: [],
    receitaPj: 93_600_000, parcelaPj: "0.65000000",
    despesas: [
      { categoria: "ALUGUEL", valor: ano(8800), contas: 24, semFornecedor: 0, fornecedores: [
        { chave: "imobiliaria guaiba", nome: "Imobiliária Guaíba", valor: ano(7000) }, { chave: "condominio", nome: "Condomínio", valor: ano(1800) }] },
      { categoria: "FORNECEDORES", valor: ano(7600), contas: 96, semFornecedor: ano(4200), fornecedores: [
        { chave: "contabil agil", nome: "Contábil Ágil", valor: ano(2200) }, { chave: "limpeza", nome: "Limpeza", valor: ano(1200) }] },
      { categoria: "TAXAS", valor: 0, contas: 0, semFornecedor: 0, fornecedores: [] },
      { categoria: "OUTRAS", valor: ano(4100), contas: 24, semFornecedor: 0, fornecedores: [
        { chave: "ciee", nome: "CIEE", valor: ano(3000) }, { chave: "oab", nome: "OAB", valor: ano(1100) }] },
    ],
    folhaAnual: 25_200_000, folhaMensal: 2_100_000, proLaboreAnual: 14_400_000, proLaboreMensal: 1_200_000,
    pessoas: { socios: 2, advogadosNaoSocios: 2, empregados: 2 },
    municipioSugerido: { codigoIbge: "4314902", uf: "RS", nome: "Porto Alegre", temIss: true },
  },
  cenario: {
    versao: 2, regimeAtual: "SIMPLES_UNIFICADO", simples2027S1: "UNIFICADO", municipioIbge: "4314902", iss: null,
    socios: null, advogadosNaoSocios: null, empregados: null, folhaMensal: null, proLaboreMensal: null, parcelaPj: null, rbt12: null,
    receitaExtraordinaria: 0, acrescimoPresuncao: true, confirmados: ["RECEITA"],
    art127: { condicoes: [true, true, true, true, true], declaradoPor: { id: MARINA, nome: "Marina Ribeiro" }, declaradoEm: "2026-12-02T10:14:00-03:00" },
    aviso: null, atualizadoPor: null, atualizadoEm: "2026-12-02T10:14:00-03:00",
  },
  classificacoes: [
    ...["condominio", "ciee", "oab"].map((chave): ClassificacaoReforma => ({ nivel: "FORNECEDOR", chave, tipo: "NAO_CONTRIBUINTE", reducao: 0, creditavel: "0", pisCofins2026: false, versao: 1 })),
    ...["contabil agil", "limpeza"].map((chave): ClassificacaoReforma => ({ nivel: "FORNECEDOR", chave, tipo: "SIMPLES", reducao: 0, creditavel: "1", pisCofins2026: false, versao: 1 })),
  ],
  municipio: { codigoIbge: "4314902", uf: "RS", nome: "Porto Alegre", temIss: true },
  parametros: { ...PARAMETROS_TESTE, publicadaEm: "2026-12-04" },
  iss: [ISS_PORTO_ALEGRE],
};

function montar(opcoes: { desligada?: boolean; naoDono?: boolean; leitura?: LeituraReforma } = {}) {
  const sessoes = new Map<string, string>();
  const falso = authFalso([{ id: MARINA, email: ENTRAR.email, senha: ENTRAR.senha }]);
  const recusar = () => {
    if (opcoes.naoDono) erroBanco("TC401", { motivo: "SO_SOCIO_DONO" });
    if (opcoes.desligada) erroBanco("TC401", { motivo: "REFORMA_DESLIGADA" });
  };
  const db = bancoFalso({
    acesso_portal: (a) => a.p_pessoa === MARINA,
    registrar_acesso: () => 1,
    ...limitesFalsos({ login: 5, autenticador: 10, recuperacao: 3 }),
    meus_escritorios: () => [{ escritorio_id: RIBEIRO, nome: "Ribeiro & Matos Advocacia", funcoes: ["SOCIO"] }],
    escolher_escritorio: (a) => {
      if (a.p_escritorio !== RIBEIRO) erroBanco("TC401");
      sessoes.set(String(a.p_sessao), String(a.p_escritorio));
      return null;
    },
    escritorio_da_sessao: (a) => sessoes.get(String(a.p_sessao)) ?? null,
    portal_reforma_situacao: () => ({ ligada: !opcoes.desligada, podeVer: !opcoes.naoDono }),
    portal_reforma: () => {
      recusar();
      return opcoes.leitura ?? LEITURA;
    },
    portal_reforma_emitir: (a) => {
      recusar();
      return { id: EMISSAO, numero: 1, versaoParametros: { numero: (a.p_dados as { versaoParametros: number }).versaoParametros } };
    },
    portal_reforma_emissoes: () => {
      recusar();
      return { versaoAtual: { numero: 2, publicadaEm: "2026-12-20" }, emissoes: [] };
    },
    portal_reforma_emissao: (a) => {
      recusar();
      if (a.p_id !== EMISSAO) erroBanco("TC404");
      return { id: EMISSAO, numero: 1 };
    },
    portal_reforma_municipios: (a) => {
      recusar();
      if (a.p_uf === "XX") erroBanco("TC422", { campos: ["uf"] });
      return [{ codigoIbge: "4314902", uf: "RS", nome: "Porto Alegre", temIss: true }];
    },
    portal_reforma_cenario_salvar: (a) => {
      recusar();
      const d = a.p_dados as { versao: number };
      if (d.versao !== 2) erroBanco("TC409", { versao: 2, atual: {} });
      return { ...LEITURA.cenario, versao: 3 };
    },
    portal_reforma_aviso_aceitar: () => ({ ...LEITURA.cenario, aviso: { aceitoPor: { id: MARINA, nome: "Marina Ribeiro" }, aceitoEm: "2026-12-05T10:00:00-03:00" } }),
    portal_reforma_classificacao_salvar: (a) => ({ ...(a.p_dados as object), versao: 1 }),
    portal_reforma_classificacao_remover: (a) => ({ nivel: (a.p_dados as { nivel: string }).nivel, chave: (a.p_dados as { chave: string }).chave }),
  });
  const app = criarApiPortal("segredo-de-repasse-de-teste", {
    banco: db.banco, auth: falso.auth, urlApp: "https://portal.exemplo", admin: adminFalso({}).admin, arquivos: arquivosFalsos().arquivos,
  });
  return { pedir: pedido(app, "api-portal"), ...db };
}

async function noEscritorio(m: ReturnType<typeof montar>) {
  const cookie = cookieDe(await m.pedir("/v1/auth/entrar", { corpo: ENTRAR }));
  await m.pedir("/v1/sessao/escritorio", { metodo: "PUT", corpo: { escritorioId: RIBEIRO }, cookie });
  return cookie;
}

const BASE = "/v1/escritorio/financeiro/reforma";

Deno.test("FI-26: a leitura vem do escritório da sessão e volta com o cálculo de 2026 a 2033 e a memória", async () => {
  const m = montar();
  const cookie = await noEscritorio(m);
  const r = await m.pedir(`${BASE}?escritorioId=${IPE}`, { cookie });
  assertEquals(r.status, 200);
  assertEquals(m.chamadas.find((c) => c.funcao === "portal_reforma")?.args, { p_pessoa: MARINA, p_escritorio: RIBEIRO });
  const d = await r.json();
  assertEquals(d.pendencias, []);
  assertEquals(d.erro, null);
  assertEquals(d.resultado.map((a: { ano: number }) => a.ano), [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033]);
  const de2027 = d.resultado[1];
  assertEquals(de2027.melhor, "SIMPLES_UNIFICADO");
  const presumido = de2027.regimes.find((g: { id: string }) => g.id === "PRESUMIDO");
  assertEquals(Math.round(presumido.totalTributos.centavos / 100), 324078);
  assert(presumido.memoria.length > 5, "a memória vai junto");
  assertEquals(d.parametros, { versaoId: "teste-referencia", publicadaEm: "2026-12-04" });
  assertEquals("itens" in d.parametros, false);
  assertEquals(d.faltaConfirmar, ["RBT12", "DESPESAS", "FOLHA", "PRO_LABORE", "PESSOAS", "PARCELA_PJ"]);
});

Deno.test("FI-26: com a chave desligada, a calculadora responde FORBIDDEN com REFORMA_DESLIGADA; a situação diz que a aba não aparece", async () => {
  const m = montar({ desligada: true });
  const cookie = await noEscritorio(m);
  const r = await m.pedir(BASE, { cookie });
  assertEquals(r.status, 403);
  assertEquals(await erro(r), { codigo: "FORBIDDEN", detalhes: { motivo: "REFORMA_DESLIGADA" } });
  assertEquals(await (await m.pedir(`${BASE}/situacao`, { cookie })).json(), { ligada: false, podeVer: true });
  const s = await m.pedir(`${BASE}/cenario`, { metodo: "PUT", corpo: { versao: 2 }, cookie });
  assertEquals((await erro(s)).detalhes, { motivo: "REFORMA_DESLIGADA" });
});

Deno.test("FI-26: quem não é a sócia dona recebe SO_SOCIO_DONO (DC20)", async () => {
  const m = montar({ naoDono: true });
  const cookie = await noEscritorio(m);
  assertEquals((await erro(await m.pedir(BASE, { cookie }))).detalhes, { motivo: "SO_SOCIO_DONO" });
  assertEquals((await erro(await m.pedir(`${BASE}/municipios?uf=RS`, { cookie }))).detalhes, { motivo: "SO_SOCIO_DONO" });
});

Deno.test("FI-26: salvar o cenário manda o corpo conferido, sem o escritório nem a distribuição de lucros", async () => {
  const m = montar();
  const cookie = await noEscritorio(m);
  const corpo = { versao: 2, regimeAtual: "PRESUMIDO", folhaMensal: 2_200_000, art127: [true, true, true, true, true],
    escritorioId: IPE, p_pessoa: "outra", distribuicaoMensal: 5_000_000, declaradoPor: "outra" };
  const r = await m.pedir(`${BASE}/cenario`, { metodo: "PUT", corpo, cookie });
  assertEquals(r.status, 200);
  assertEquals(m.chamadas.find((c) => c.funcao === "portal_reforma_cenario_salvar")?.args, {
    p_pessoa: MARINA, p_escritorio: RIBEIRO,
    p_dados: { versao: 2, regimeAtual: "PRESUMIDO", folhaMensal: 2_200_000, art127: [true, true, true, true, true] },
  });
  assertEquals((await r.json()).versao, 3);
});

Deno.test("FI-26: campos errados voltam antes do banco; versão velha volta como conflito", async () => {
  const m = montar();
  const cookie = await noEscritorio(m);
  const e = await erro(await m.pedir(`${BASE}/cenario`, { metodo: "PUT", corpo: { versao: 2, parcelaPj: "1.5", art127: [true], regimeAtual: "MEI" }, cookie }));
  assertEquals(e.codigo, "VALIDATION_ERROR");
  assertEquals(new Set((e.detalhes as { campos: string[] }).campos), new Set(["parcelaPj", "art127", "regimeAtual"]));
  assertEquals(m.chamadas.some((c) => c.funcao === "portal_reforma_cenario_salvar"), false);
  const c = await m.pedir(`${BASE}/cenario`, { metodo: "PUT", corpo: { versao: 1 }, cookie });
  assertEquals(c.status, 409);
});

Deno.test("FI-26: aviso, classificação e municípios usam o escritório da sessão", async () => {
  const m = montar();
  const cookie = await noEscritorio(m);
  assertEquals((await m.pedir(`${BASE}/aviso`, { metodo: "POST", corpo: { escritorioId: IPE }, cookie })).status, 200);
  const cl = { nivel: "FORNECEDOR", chave: "Contábil Ágil", tipo: "SIMPLES", reducao: 0, creditavel: "1", pisCofins2026: false, versao: 0 };
  assertEquals((await m.pedir(`${BASE}/classificacoes`, { metodo: "PUT", corpo: cl, cookie })).status, 200);
  assertEquals((await erro(await m.pedir(`${BASE}/classificacoes`, { metodo: "PUT", corpo: { ...cl, reducao: 50 }, cookie }))).detalhes, { campos: ["reducao"] });
  assertEquals((await m.pedir(`${BASE}/classificacoes/remover`, { metodo: "POST", corpo: { nivel: "FORNECEDOR", chave: "contabil agil", versao: 1 }, cookie })).status, 200);
  assertEquals(await (await m.pedir(`${BASE}/municipios?uf=RS`, { cookie })).json(), [{ codigoIbge: "4314902", uf: "RS", nome: "Porto Alegre", temIss: true }]);
  for (const f of ["portal_reforma_aviso_aceitar", "portal_reforma_classificacao_salvar", "portal_reforma_classificacao_remover", "portal_reforma_municipios"]) {
    const a = m.chamadas.find((c) => c.funcao === f)!.args;
    assertEquals([a.p_pessoa, a.p_escritorio], [MARINA, RIBEIRO], f);
  }
});

Deno.test("FI-26: sem login ou sem escritório escolhido, a calculadora não abre", async () => {
  const m = montar();
  assertEquals((await erro(await m.pedir(BASE))).codigo, "UNAUTHORIZED");
  const cookie = cookieDe(await m.pedir("/v1/auth/entrar", { corpo: ENTRAR }));
  assertEquals((await erro(await m.pedir(BASE, { cookie }))).codigo, "ESCRITORIO_REQUIRED");
  assertEquals(m.chamadas.some((c) => c.funcao === "portal_reforma"), false);
});

// O cenário direto do motor e o da leitura dão o mesmo Presumido (sanidade do teste acima).
Deno.test("FI-26: o conjunto de teste é o cenário de referência do motor", () => {
  assertEquals(CENARIO_REFERENCIA.receitaServicoCentavos, LEITURA.financeiro.receitaServico);
});

// ---------------------------------------------------------------------------------------
// O relatório emitido (F3.210; 1224).

const LEITURA_V1: LeituraReforma = { ...LEITURA, parametros: { ...PARAMETROS_TESTE, versaoId: "1", publicadaEm: "2026-12-04" } };

Deno.test("FI-26: emitir lê os dados de agora, roda o motor no servidor e ignora o resultado vindo do navegador", async () => {
  const m = montar({ leitura: LEITURA_V1 });
  const cookie = await noEscritorio(m);
  const falso = { escritorioId: IPE, versaoParametros: 9, resultado: [{ ano: 2027, melhor: "REAL" }] };
  const r = await m.pedir(`${BASE}/emissoes`, { metodo: "POST", corpo: falso, cookie });
  assertEquals(r.status, 201);
  assertEquals((await r.json()).numero, 1);
  const a = m.chamadas.find((c) => c.funcao === "portal_reforma_emitir")!.args;
  assertEquals([a.p_pessoa, a.p_escritorio], [MARINA, RIBEIRO]);
  const d = a.p_dados as { versaoCenario: number; versaoParametros: number; versaoMotor: string; entradas: Record<string, unknown>; resultado: { ano: number; melhor: string; versaoParametros: string }[] };
  assertEquals([d.versaoCenario, d.versaoParametros, d.versaoMotor], [2, 1, "reforma-1.0.0"]);
  assertEquals(d.resultado.map((x) => x.ano), [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033]);
  assertEquals(d.resultado[1]!.melhor, "SIMPLES_UNIFICADO");
  assert(d.resultado.every((x) => x.versaoParametros === "1"));
  assertEquals(Object.keys(d.entradas).sort(), ["cenario", "classificacoes", "entrada", "financeiro", "hoje", "iss", "municipio", "origens"]);
  assertEquals("parametros" in d.entradas, false);
});

Deno.test("FI-26: acima de 5% sem classificação, o servidor não emite nem chama o banco", async () => {
  const sem: ClassificacaoReforma = { nivel: "CATEGORIA", chave: "FORNECEDORES", tipo: "SEM_CLASSIFICACAO", reducao: 0, creditavel: "0", pisCofins2026: false, versao: 1 };
  const m = montar({ leitura: { ...LEITURA_V1, classificacoes: [...LEITURA_V1.classificacoes, sem] } });
  const cookie = await noEscritorio(m);
  const e = await erro(await m.pedir(`${BASE}/emissoes`, { metodo: "POST", corpo: {}, cookie }));
  assertEquals(e, { codigo: "VALIDATION_ERROR", detalhes: { motivo: "SEM_CLASSIFICACAO" } });
  assertEquals(m.chamadas.some((c) => c.funcao === "portal_reforma_emitir"), false);
});

Deno.test("FI-26: com dado faltando, não emite e diz o que falta", async () => {
  const m = montar({ leitura: { ...LEITURA_V1, cenario: { ...LEITURA_V1.cenario!, regimeAtual: null } } });
  const cookie = await noEscritorio(m);
  const e = await erro(await m.pedir(`${BASE}/emissoes`, { metodo: "POST", corpo: {}, cookie }));
  assertEquals(e, { codigo: "VALIDATION_ERROR", detalhes: { motivo: "PENDENCIAS", pendencias: ["REGIME"] } });
});

Deno.test("FI-26: a lista e o reabrir usam o escritório da sessão; id inválido nem chega ao banco", async () => {
  const m = montar();
  const cookie = await noEscritorio(m);
  assertEquals((await (await m.pedir(`${BASE}/emissoes?escritorioId=${IPE}`, { cookie })).json()).versaoAtual.numero, 2);
  assertEquals((await m.pedir(`${BASE}/emissoes/${EMISSAO.toUpperCase()}`, { cookie })).status, 200);
  assertEquals(m.chamadas.find((c) => c.funcao === "portal_reforma_emissao")!.args, { p_pessoa: MARINA, p_escritorio: RIBEIRO, p_id: EMISSAO });
  assertEquals((await erro(await m.pedir(`${BASE}/emissoes/nao-e-id`, { cookie }))).codigo, "NOT_FOUND");
  assertEquals(m.chamadas.filter((c) => c.funcao === "portal_reforma_emissao").length, 1);
  assertEquals(m.chamadas.find((c) => c.funcao === "portal_reforma_emissoes")!.args, { p_pessoa: MARINA, p_escritorio: RIBEIRO });
});

Deno.test("FI-26: com a chave desligada, emitir e reabrir recusam com REFORMA_DESLIGADA", async () => {
  const m = montar({ desligada: true });
  const cookie = await noEscritorio(m);
  assertEquals((await erro(await m.pedir(`${BASE}/emissoes`, { metodo: "POST", corpo: {}, cookie }))).detalhes, { motivo: "REFORMA_DESLIGADA" });
  assertEquals((await erro(await m.pedir(`${BASE}/emissoes/${EMISSAO}`, { cookie }))).detalhes, { motivo: "REFORMA_DESLIGADA" });
});
