// Reforma tributária no Financeiro (F3.209; FI-26), tela aprovada em
// docs/design/aprovadas/portal-reforma-tributaria (D46). Só a sócia dona vê e só com a calculadora
// ligada; o cálculo é o do motor (packages/domain) com o cenário de referência, como a api-portal
// devolveria. A API é simulada.
import { expect, test, type Page } from "@playwright/test";
import { calcularReforma } from "../../packages/domain/src/reforma_dados.ts";
import { CENARIO, FIN, LEITURA } from "../../packages/domain/src/reforma_teste_leitura.ts";
import { fixarRelogio, semViolacoes } from "./console-dados.ts";

const P = "http://localhost:3000";
const ESC = "e0000000-0000-4000-8000-0000000000a1";
const MARINA = { id: "a0000000-0000-4000-8000-000000000101", nome: "Marina Ribeiro" };
const BASE = {
  id: ESC, nome: "Ribeiro & Matos", socios: ["Marina Ribeiro"], pessoas: 7, outrosEscritorios: 0, cnpj: null, cidade: "Porto Alegre", uf: "RS",
  endereco: null, contatos: [], ultimaExportacao: null,
};
const ESC_MARINA = { ...BASE, pessoa: "Marina Ribeiro", dono: true, areas: ["COMERCIAL", "CONTRATOS", "FINANCEIRO", "JURIDICO"], funcoes: ["SOCIO"] };
const ESC_BIANCA = { ...BASE, pessoa: "Bianca Torres", dono: false, areas: ["CONTRATOS", "FINANCEIRO"], funcoes: ["EQUIPE"] };

const ACEITO = { ...CENARIO, aviso: { aceitoPor: MARINA, aceitoEm: "2026-12-02T10:10:00-03:00" } };
const CALC = calcularReforma({ ...LEITURA, cenario: ACEITO });
const SEM_AVISO = calcularReforma({ ...LEITURA, cenario: { ...CENARIO, aviso: null } });
const SETE_MESES = calcularReforma({ ...LEITURA, cenario: ACEITO, financeiro: { ...FIN, mesesComDado: 7 } });

type Resp = { status?: number; corpo: unknown };
type Pedido = { metodo: string; caminho: string; busca: string; corpo: unknown };
async function simular(page: Page, rotas: Record<string, Resp | Resp[]>) {
  const pedidos: Pedido[] = [];
  await page.route("**/api/v1/**", async (rota) => {
    const url = new URL(rota.request().url());
    const caminho = url.pathname.replace(/^\/api/, "");
    const metodo = rota.request().method();
    pedidos.push({ metodo, caminho, busca: url.search, corpo: rota.request().postDataJSON() });
    const r = rotas[`${metodo} ${caminho}${url.search}`] ?? rotas[`${metodo} ${caminho}`];
    const lista = Array.isArray(r) ? r : r ? [r] : [{ status: 404, corpo: { erro: { codigo: "NOT_FOUND" } } }];
    const vez = pedidos.filter((p) => p.caminho === caminho && p.metodo === metodo && p.busca === url.search).length - 1;
    const x = lista[Math.min(vez, lista.length - 1)]!;
    await rota.fulfill({ status: x.status ?? 200, contentType: "application/json", body: JSON.stringify(x.corpo) });
  });
  return pedidos;
}
const R = "/v1/escritorio/financeiro/reforma";
const LIGADA = { corpo: { ligada: true, podeVer: true } };
const dona = (x: Record<string, Resp | Resp[]> = {}) => ({
  "GET /v1/escritorio": { corpo: ESC_MARINA },
  [`GET ${R}/situacao`]: LIGADA,
  [`GET ${R}`]: { corpo: CALC },
  [`PUT ${R}/cenario`]: { corpo: ACEITO },
  ...x,
});
const ROTA = `${P}/financeiro/reforma-tributaria`;
const regiao = (page: Page, nome: string | RegExp) => page.getByRole("region", { name: nome, exact: true });

test.beforeEach(async ({ page }) => {
  await fixarRelogio(page, new Date("2026-12-05T10:00:00-03:00"));
});

test.describe("F3.209: Reforma tributária no Financeiro", () => {
  test("FI-26: a página aprovada: aviso, resumo, dados, comparação de 2027, transição e memória", async ({ page }, info) => {
    await simular(page, dona());
    await page.goto(ROTA);
    await expect(page.getByRole("heading", { level: 1, name: "Reforma tributária" })).toBeVisible();
    await expect(regiao(page, "É uma estimativa, não um parecer")).toContainText("Parâmetros da versão teste-referencia, de 04/12/2026.");
    const resumo = regiao(page, "Na estimativa, o Simples unificado, seu regime hoje, deixa mais para a sociedade");
    await expect(resumo).toContainText("R$ 534.300 de resultado em 2027. O segundo melhor, o Simples híbrido, deixa R$ 46.687 a menos. O Lucro Presumido, R$ 80.538 a menos.");
    await expect(resumo).toContainText("Continua na frente até 2033, em todos os anos da transição. Em 2033, a distância para o segundo chega a R$ 117.381.");
    await expect(resumo).toContainText("no unificado, o cliente empresa abate R$ 2,58 a cada R$ 100 pagos; no híbrido e no Presumido, cerca de R$ 7.");
    const fin = regiao(page, "Do seu Financeiro");
    await expect(fin).toContainText("Confira cada um: falta 1.");
    await expect(fin).toContainText("R$ 20.500,00/mês");
    await expect(fin).toContainText("2 sócios · 2 advogados não sócios · 2 empregados");
    await expect(fin.getByText("Confirmado")).toHaveCount(6);
    const inf = regiao(page, "O que você informa");
    await expect(inf.getByLabel("Regime hoje")).toHaveValue("SIMPLES_UNIFICADO");
    await expect(inf.getByLabel("Município da sede")).toHaveValue("Porto Alegre (RS) · IBGE 4314902");
    await expect(inf).toContainText("ISS fixo por profissional: 35 UFM por mês, R$ 211,44. Fonte: lei municipal.");
    await expect(inf).toContainText("Declarado por Marina Ribeiro em 02/12/2026, às 10h14.");
    const cat = regiao(page, "Despesas e fornecedores");
    await expect(cat).toContainText("1 fornecedor detalhado: Condomínio Ed. Guaíba, não contribuinte");
    await expect(cat).toContainText("Sem classificação: R$ 0,00");
    await expect(page.getByRole("button", { name: "2027", exact: true })).toHaveAttribute("aria-pressed", "true");
    const uni = regiao(page, "Unificado");
    await expect(uni).toContainText("Maior resultado em 2027");
    await expect(uni).toContainText("Seu regime hoje");
    await expect(uni).toContainText("R$ 534.300");
    await expect(uni).toContainText("Tributos iguais aos de 2026");
    await expect(uni).toContainText("R$ 2,58 a cada R$ 100");
    await expect(regiao(page, "Híbrido")).toContainText("R$ 46.687 a mais de tributos que em 2026");
    // O Lucro Real de 2026 ainda difere da referência (F3.211): o desenho tinha R$ 395.852 de tributos.
    await expect(regiao(page, "Real")).toContainText("R$ 16.133 a menos de tributos que em 2026");
    await expect(regiao(page, "No Simples, a escolha é por semestre")).toContainText("1º unificado, 2º híbrido");
    const tr = page.getByRole("table", { name: "Resultado de cada regime, ano a ano" });
    // No celular a tabela vira cartões e o cabeçalho sai: ficam as 8 linhas de 2026 a 2033.
    await expect(tr.getByRole("row")).toHaveCount(info.project.name === "celular" ? 8 : 9);
    await expect(tr.getByRole("row", { name: /2033/ })).toContainText("R$ 416.919");
    await expect(tr.getByRole("row", { name: /2029/ })).toContainText("O IBS começa a subir. O ISS cai para 90% do atual");
    await expect(page.getByRole("heading", { name: "Memória de cálculo de 2027" })).toBeVisible();
    await page.getByText("Lucro Presumido", { exact: true }).last().click();
    await expect(page.getByRole("table", { name: "Memória de cálculo: Lucro Presumido" })).toContainText("R$ 324.078,40");
    await semViolacoes(page);
  });

  test("FI-26: o ano e a unidade mudam os cartões; a memória acompanha o ano", async ({ page }) => {
    await simular(page, dona());
    await page.goto(ROTA);
    await page.getByRole("button", { name: "2033", exact: true }).click();
    await expect(regiao(page, "Híbrido")).toContainText("R$ 416.919");
    await expect(page.getByText("CBS 11,30% e IBS 18,70%")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Memória de cálculo de 2033" })).toBeVisible();
    await page.getByRole("button", { name: "% da receita" }).click();
    await expect(regiao(page, "Unificado")).toContainText("37,1%");
    await page.getByRole("button", { name: "Por mês" }).click();
    await expect(regiao(page, "Unificado")).toContainText("R$ 44.525");
  });

  test("FI-26: confirmar e ajustar a parcela de clientes PJ salvam o cenário inteiro com a versão lida", async ({ page }) => {
    const pedidos = await simular(page, dona());
    await page.goto(ROTA);
    const fin = regiao(page, "Do seu Financeiro");
    await fin.getByRole("button", { name: "Confirmar" }).click();
    await expect.poll(() => pedidos.filter((p) => p.metodo === "PUT").length).toBe(1);
    const put = pedidos.find((p) => p.metodo === "PUT")!.corpo as Record<string, unknown>;
    expect(put).toMatchObject({ versao: 3, regimeAtual: "SIMPLES_UNIFICADO", simples2027S1: "UNIFICADO", art127: [true, true, true, true, true] });
    expect(put.confirmados).toContain("PARCELA_PJ");
    await fin.getByRole("button", { name: "Ajustar" }).click();
    await fin.getByLabel("Clientes PJ, em % do recebido").fill("40");
    await fin.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect.poll(() => pedidos.filter((p) => p.metodo === "PUT").length).toBe(2);
    expect(pedidos.filter((p) => p.metodo === "PUT")[1]!.corpo).toMatchObject({ parcelaPj: "0.4000" });
  });

  test("FI-26: desmarcar uma condição do art. 127 tira a redução e salva", async ({ page }) => {
    const pedidos = await simular(page, dona());
    await page.goto(ROTA);
    await page.getByLabel("O escritório não é sócio de outra pessoa jurídica.").click();
    await expect.poll(() => pedidos.filter((p) => p.metodo === "PUT").length).toBe(1);
    expect(pedidos.find((p) => p.metodo === "PUT")!.corpo).toMatchObject({ art127: [true, true, false, true, true] });
  });

  test("FI-26: detalhar uma categoria: o fornecedor ganha a classificação própria", async ({ page }) => {
    const pedidos = await simular(page, dona({ [`PUT ${R}/classificacoes`]: { corpo: {} } }));
    await page.goto(ROTA);
    await page.getByRole("button", { name: "Detalhar Aluguel" }).click();
    const j = page.getByRole("dialog", { name: "Como Aluguel entra no cálculo" });
    await expect(j).toContainText("R$ 105.600,00 no ano, em 24 contas pagas.");
    await j.getByLabel("Tipo de Imobiliária Guaíba").selectOption("SIMPLES");
    await semViolacoes(page);
    await j.getByRole("button", { name: "Salvar" }).click();
    await expect(j).toBeHidden();
    const put = pedidos.find((p) => p.metodo === "PUT" && p.caminho === `${R}/classificacoes`)!;
    expect(put.corpo).toEqual({ nivel: "FORNECEDOR", chave: "imobiliaria guaiba", tipo: "SIMPLES", reducao: 0, creditavel: "1", pisCofins2026: false, versao: 0 });
  });

  test("FI-26: a aba aparece ao lado de Relatórios só com a calculadora ligada", async ({ page }, info) => {
    test.skip(info.project.name === "celular", "a barra de seções é a mesma; basta conferir no computador");
    await simular(page, dona());
    await page.goto(ROTA);
    const barra = page.getByRole("navigation", { name: "Seções do Financeiro" });
    await expect(barra.getByRole("link", { name: "Reforma tributária" })).toHaveAttribute("aria-current", "page");
    await expect(barra.getByRole("link")).toHaveText(["Resumo", "A receber", "A pagar", "Repasses", "Caixa", "Relatórios", "Reforma tributária"]);
  });

  test("FI-26: desligada, a aba some e o endereço direto mostra o estado desligado", async ({ page }) => {
    const pedidos = await simular(page, dona({ [`GET ${R}/situacao`]: { corpo: { ligada: false, podeVer: true } } }));
    await page.goto(ROTA);
    await expect(page.getByRole("heading", { name: "A calculadora ainda está desligada" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Ver os Relatórios" })).toHaveAttribute("href", "/financeiro/relatorios");
    await expect(page.getByRole("navigation", { name: "Seções do Financeiro" }).getByRole("link", { name: "Reforma tributária" })).toHaveCount(0);
    expect(pedidos.some((p) => p.caminho === R)).toBe(false);
    await semViolacoes(page);
  });

  test("FI-26: no primeiro uso, o aviso vem antes dos números e o aceite vai ao servidor", async ({ page }) => {
    const pedidos = await simular(page, dona({ [`GET ${R}`]: [{ corpo: SEM_AVISO }, { corpo: CALC }], [`POST ${R}/aviso`]: { corpo: ACEITO } }));
    await page.goto(ROTA);
    await expect(page.getByText("Antes de começar")).toBeVisible();
    await expect(page.getByText("R$ 534.300")).toHaveCount(0);
    await semViolacoes(page);
    await page.getByRole("button", { name: "Entendi, abrir a calculadora" }).click();
    await expect(page.getByRole("heading", { name: /Na estimativa, o Simples unificado/ })).toBeVisible();
    expect(pedidos.some((p) => p.metodo === "POST" && p.caminho === `${R}/aviso`)).toBe(true);
  });

  test("FI-26: com menos de 12 meses no Financeiro, a tela pede o RBT12 e espera para comparar", async ({ page }) => {
    const pedidos = await simular(page, dona({ [`GET ${R}`]: { corpo: SETE_MESES } }));
    await page.goto(ROTA);
    await expect(page.getByRole("heading", { name: "Falta pouco para comparar" })).toBeVisible();
    await expect(page.getByText("O Financeiro tem 7 meses com dado.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Imprimir ou salvar em PDF" }).first()).toBeDisabled();
    await semViolacoes(page);
    await page.getByLabel("RBT12, em reais").fill("1.440.000,00");
    await page.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect.poll(() => pedidos.filter((p) => p.metodo === "PUT").length).toBe(1);
    expect(pedidos.find((p) => p.metodo === "PUT")!.corpo).toMatchObject({ rbt12: 144_000_000 });
  });

  test("FI-26: quem tem o Financeiro sem ser dona não vê a calculadora nem a aba", async ({ page }) => {
    const pedidos = await simular(page, { "GET /v1/escritorio": { corpo: ESC_BIANCA } });
    await page.goto(ROTA);
    await expect(page.getByRole("heading", { level: 1, name: "A calculadora fica com a sócia dona" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Seções do Financeiro" }).getByRole("link", { name: "Reforma tributária" })).toHaveCount(0);
    expect(pedidos.some((p) => p.caminho.startsWith(R))).toBe(false);
    await semViolacoes(page);
  });
});
