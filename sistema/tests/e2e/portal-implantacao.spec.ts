// Implantação assistida no Portal (F1.48, CO-08), desenho aprovado D43 em
// docs/design/aprovadas/console-implantacao (portal-escritorio.html e portal-inicio.html, estados
// pt-*): Escritório › Implantação dos sócios (em andamento, concluída e erro), o cartão do Início
// (sócia, pessoa sem treino e pessoa treinada) e Plano e faturas com a implantação (isenta, Pagar
// e cobrada). A API é simulada; aqui se testa a tela, a acessibilidade e o que ela pede.
import { expect, test, type Page } from "@playwright/test";
import { fixarRelogio, semViolacoes, simular } from "./console-dados.ts";

const P = "http://localhost:3000";
test.beforeEach(async ({ page }) => { await fixarRelogio(page); });

const BASE = {
  id: "e0000000-0000-4000-8000-0000000000a8", nome: "Cedro & Lima", socios: ["Renata Lima"], pessoas: 6, outrosEscritorios: 0,
  cnpj: "22914870000109", cidade: "Recife", uf: "PE", endereco: "Rua da Aurora, 295", contatos: [], ultimaExportacao: null, encerramento: null,
  cobranca: { soConsultaDesde: null, socioDono: "Renata Lima", veFaturas: true, atraso: null },
};
const RENATA = { ...BASE, pessoa: "Renata Lima", dono: true, areas: [], funcoes: ["SOCIO"] };
const TIAGO = { ...BASE, pessoa: "Tiago Ramos", dono: false, areas: ["JURIDICO"], funcoes: ["EQUIPE"],
  cobranca: { ...BASE.cobranca, veFaturas: false } };

const pessoa = (id: number, nome: string, funcao: "SOCIO" | "EQUIPE", areas: string[], aceitou: boolean, treino: null | [string, string, number], voce = false) => ({
  id: `p0000000-0000-4000-8000-00000000000${id}`, nome, funcao, areas, voce,
  convite: { aceitou, convidadaEm: "2026-11-21T10:00:00-03:00" },
  treino: treino ? { treinada: true, dia: treino[0], forma: treino[1], duracaoMin: treino[2] } : { treinada: false },
});
const PESSOAS = [
  pessoa(1, "Renata Lima", "SOCIO", [], true, ["2026-11-18", "VIDEO", 90], true),
  pessoa(2, "Paulo Cedro", "SOCIO", [], true, ["2026-11-18", "VIDEO", 90]),
  pessoa(3, "Joana Freitas", "EQUIPE", [], true, ["2026-11-21", "PRESENCIAL", 120]),
  pessoa(4, "Juliana Prado", "EQUIPE", ["CONTRATOS", "JURIDICO"], true, ["2026-11-21", "PRESENCIAL", 120]),
  pessoa(5, "Tiago Ramos", "EQUIPE", ["JURIDICO"], true, null),
  pessoa(6, "Diego Alves", "EQUIPE", ["JURIDICO"], false, null),
];
const IMPL = {
  numero: 1, estado: "ABERTA", abertaEm: "2026-11-16", prazoAte: "2026-12-16", nome: "Implantação assistida", condicao: "ISENTA",
  condicaoTexto: "Oferta de lançamento", responsavel: { nome: "Rafael Teles" }, concluidaEm: null, resumo: null, concluidaPor: null,
};
const SITUACAO = {
  socioEntrou: { entrou: true, dia: "2026-11-16", voce: true },
  importacao: { concluida: true, em: "2026-11-19T10:00:00-03:00", origem: "ASTREA" },
  whatsapp: { ligado: false, desde: null },
  pessoas: PESSOAS, treinadas: 4, total: 6, diasAtePrazo: 22,
};
const SOCIA = { hoje: "2026-11-24", socio: true, seuTreino: { dia: "2026-11-18", forma: "VIDEO", duracaoMin: 90, temas: ["CLIENTES"], dadoPor: "Rafael Teles" },
  implantacao: IMPL, situacao: SITUACAO };
const CONCLUIDA = { ...SOCIA, implantacao: { ...IMPL, estado: "CONCLUIDA", concluidaEm: "2026-12-07T15:00:00-03:00", concluidaPor: "Rafael Teles",
  resumo: "Treinamos as 6 pessoas do escritório em 4 encontros. A planilha do Astrea entrou e o WhatsApp foi ligado em 04/12." },
  situacao: { ...SITUACAO, whatsapp: { ligado: true, desde: "2026-12-04T10:00:00-03:00" }, diasAtePrazo: null,
    pessoas: PESSOAS.map((p) => ({ ...p, convite: { ...p.convite, aceitou: true }, treino: p.treino.treinada ? p.treino : { treinada: true, dia: "2026-12-01", forma: "VIDEO", duracaoMin: 45 } })),
    treinadas: 6 } };

const VAZIO_FATURAS = { hoje: "2026-11-24", assinatura: null, faturas: [], carne: null, implantacao: null };

async function escritorio(page: Page, implantacao: Parameters<typeof simular>[1][string], faturas: unknown = VAZIO_FATURAS) {
  const pedidos = await simular(page, {
    "/v1/escritorio": { corpo: RENATA },
    "/v1/escritorio/implantacao": implantacao,
    "/v1/escritorio/faturas": { corpo: faturas },
  });
  await page.goto(`${P}/meu-escritorio`);
  return pedidos;
}

test.describe("F1.48: Escritório › Implantação (sócios)", () => {
  test("em andamento: prazo, quem acompanha, o diferencial, o que já aconteceu e o treino de cada pessoa", async ({ page }) => {
    const pedidos = await escritorio(page, { corpo: SOCIA });
    const folha = page.getByRole("region", { name: "Implantação assistida" });
    await expect(folha).toContainText("Nos primeiros 30 dias, a equipe T3jus treina todas as pessoas do escritório e acompanha o uso.");
    await expect(folha).toContainText("Em andamento");
    await expect(folha).toContainText("até 16/12/2026");
    await expect(folha).toContainText("faltam 22 dias · começou em 16/11");
    await expect(folha).toContainText("Rafael Teles");
    await expect(folha.getByRole("link", { name: "Falar com Rafael" })).toHaveAttribute("href", "/ajuda");
    await expect(folha).toContainText("Sem custo para o escritório, na oferta de lançamento do T3jus. O valor e a isenção aparecem em Plano e faturas.");
    // O diferencial: todas as pessoas, o uso acompanhado, sem retrabalho e quem chega depois.
    const inclui = folha.getByRole("list", { name: "O que a implantação assistida inclui" });
    await expect(inclui.getByRole("listitem")).toHaveCount(4);
    await expect(inclui).toContainText("Não é uma videochamada só.");
    await expect(inclui).toContainText("Quem chega depois também");
    await expect(inclui).toContainText("Pessoa que entrar no escritório depois recebe o treino, sem custo.");
    // O que já aconteceu, com os atalhos.
    await expect(folha).toContainText("Você entrou no Portal");
    await expect(folha).toContainText("Em 16/11/2026. A implantação começou aqui.");
    await expect(folha).toContainText("Do Astrea, em 19/11/2026.");
    await expect(folha.getByRole("link", { name: "Ver a importação" })).toHaveAttribute("href", "/clientes/importacoes");
    await expect(folha.getByRole("link", { name: "Ligar o WhatsApp" })).toHaveAttribute("href", "/meu-escritorio/whatsapp");
    await expect(folha).toContainText("5 de 6 pessoas entraram");
    await expect(folha).toContainText("Diego Alves ainda não aceitou o convite.");
    await expect(folha.getByRole("link", { name: "Ir para Equipe" })).toHaveAttribute("href", "/equipe");
    // O treino de cada pessoa: sem a data em que entrou no Portal, só se aceitou o convite.
    await expect(folha).toContainText("4 de 6pessoas treinadas");
    const lista = folha.getByRole("list", { name: "Treino de cada pessoa" });
    await expect(lista.getByRole("listitem")).toHaveCount(6);
    await expect(lista.getByRole("listitem").filter({ hasText: "Renata Lima" })).toContainText("você");
    await expect(lista.getByRole("listitem").filter({ hasText: "Juliana Prado" })).toContainText("Equipe · Contratos e Jurídico");
    await expect(lista.getByRole("listitem").filter({ hasText: "Juliana Prado" })).toContainText("21/11 · presencial, 2h");
    await expect(lista.getByRole("listitem").filter({ hasText: "Tiago Ramos" })).toContainText("Rafael combina o horário com a pessoa");
    await expect(lista.getByRole("listitem").filter({ hasText: "Diego Alves" })).toContainText("Ainda não entrou");
    await expect(lista.getByRole("listitem").filter({ hasText: "Diego Alves" })).toContainText("Primeiro, a pessoa precisa aceitar o convite");
    await expect(folha).not.toContainText("entrou em");
    await expect(folha).not.toContainText("R$");
    await expect(folha).toContainText("Só os sócios veem esta parte. Cada pessoa vê o próprio treino no Início.");
    // O escritório vem da sessão: a tela pede só o caminho, sem escritório.
    expect(pedidos.filter((p) => p.caminho === "/v1/escritorio/implantacao")).toEqual([{ metodo: "GET", caminho: "/v1/escritorio/implantacao", corpo: null }]);
    // Alvos de 44 px nos atalhos e no botão.
    for (const nome of ["Ver a importação", "Ligar o WhatsApp", "Ir para Equipe", "Falar com Rafael"]) {
      const caixa = await folha.getByRole("link", { name: nome }).boundingBox();
      expect(caixa!.height).toBeGreaterThanOrEqual(44);
    }
    await semViolacoes(page);
  });

  test("concluída: a data, o resumo da equipe T3jus e quem chega depois também é treinado", async ({ page }) => {
    await escritorio(page, { corpo: CONCLUIDA });
    const folha = page.getByRole("region", { name: "Implantação assistida" });
    await expect(folha).toContainText("Concluída. Quem entrar no escritório daqui para a frente também recebe o treino.");
    await expect(folha).toContainText("em 07/12/2026");
    await expect(folha).toContainText("9 dias antes do prazo");
    await expect(folha).toContainText("Quem acompanhou");
    await expect(folha).toContainText("Resumo da equipe T3jus");
    await expect(folha).toContainText("Treinamos as 6 pessoas do escritório em 4 encontros.");
    await expect(folha).toContainText("Rafael Teles · 07/12/2026");
    await expect(folha).toContainText("Toda a equipe entrou");
    await expect(folha).toContainText("6 de 6pessoas treinadas");
    await expect(folha.getByRole("list", { name: "O que a implantação assistida inclui" })).toHaveCount(0);
    await semViolacoes(page);
  });

  test("erro: só a folha falha, com o código para o suporte, e Tentar de novo carrega", async ({ page }) => {
    await escritorio(page, [{ status: 500, corpo: { erro: { codigo: "INTERNAL_ERROR" } } }, { corpo: SOCIA }]);
    const folha = page.getByRole("region", { name: "Implantação assistida" });
    await expect(folha).toContainText("Não deu para carregar a implantação");
    await expect(folha).toContainText("Só esta parte falhou; o resto do Portal funciona.");
    await expect(folha).toContainText("Código para o suporte: INTERNAL_ERROR");
    await expect(page.getByRole("region", { name: "Dados do escritório" })).toBeVisible();
    await semViolacoes(page);
    await folha.getByRole("button", { name: "Tentar de novo" }).click();
    await expect(folha).toContainText("4 de 6pessoas treinadas");
  });

  test("a pessoa da equipe não vê a folha nem pede a implantação na página Escritório", async ({ page }) => {
    const pedidos = await simular(page, { "/v1/escritorio": { corpo: TIAGO } });
    await page.goto(`${P}/meu-escritorio`);
    await expect(page.getByRole("region", { name: "Dados do escritório" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Implantação assistida" })).toHaveCount(0);
    expect(pedidos.some((p) => p.caminho === "/v1/escritorio/implantacao")).toBe(false);
  });
});

test.describe("F1.48: o cartão da implantação no Início", () => {
  async function inicio(page: Page, esc: unknown, implantacao: unknown) {
    await simular(page, {
      "/v1/escritorio": { corpo: esc },
      "/v1/escritorio/inicio/resumo": { corpo: { areas: [], dono: false, pedem: {}, total: 0, compromissos: 0, proximoCompromisso: null } },
      "/v1/escritorio/implantacao": { corpo: implantacao },
    });
    await page.goto(P);
  }

  test("sócia: quem acompanha, o prazo, X de Y e o que falta", async ({ page }) => {
    await inicio(page, RENATA, SOCIA);
    const c = page.getByRole("region", { name: "A equipe T3jus está treinando o escritório." });
    await expect(c).toContainText("Implantação assistida · faltam 22 dias");
    await expect(c).toContainText("Rafael Teles acompanha vocês até 16/12/2026. Já são 4 de 6 pessoas treinadas, você inclusive.");
    await expect(c.getByRole("list", { name: "O que falta" })).toContainText("Treinar Tiago Ramos; Diego Alves ainda não aceitou o convite");
    await expect(c.getByRole("list", { name: "O que falta" })).toContainText("Ligar o WhatsApp do escritório");
    await expect(c.getByRole("link", { name: "Ver a implantação" })).toHaveAttribute("href", "/meu-escritorio#implantacao");
    await semViolacoes(page);
  });

  test("pessoa sem treino: o treino ainda vai ser marcado, sem custo", async ({ page }) => {
    await inicio(page, TIAGO, { hoje: "2026-11-24", socio: false, seuTreino: null,
      implantacao: { estado: "ABERTA", prazoAte: "2026-12-16", concluidaEm: null, responsavel: { nome: "Rafael Teles" } } });
    const c = page.getByRole("region", { name: "Seu treino ainda vai ser marcado." });
    await expect(c).toContainText("Rafael Teles, da equipe T3jus, vai combinar um horário com você, por vídeo, no escritório ou por telefone, sem custo.");
    await expect(c).toContainText("a Ajuda tem os primeiros passos do Jurídico.");
    await expect(c.getByRole("link", { name: "Falar com Rafael" })).toHaveAttribute("href", "/ajuda");
    await expect(page.getByRole("region", { name: "A equipe T3jus está treinando o escritório." })).toHaveCount(0);
    await semViolacoes(page);
  });

  test("quem chega depois da conclusão também vê o treino a marcar", async ({ page }) => {
    await inicio(page, TIAGO, { hoje: "2026-12-20", socio: false, seuTreino: null,
      implantacao: { estado: "CONCLUIDA", prazoAte: "2026-12-16", concluidaEm: "2026-12-07T15:00:00-03:00", responsavel: { nome: "Rafael Teles" } } });
    await expect(page.getByRole("region", { name: "Seu treino ainda vai ser marcado." })).toBeVisible();
  });

  test("pessoa treinada: quando, como, com quem e o que cobriu", async ({ page }) => {
    await inicio(page, { ...TIAGO, pessoa: "Joana Freitas", areas: [] }, { hoje: "2026-11-24", socio: false,
      seuTreino: { dia: "2026-11-21", forma: "PRESENCIAL", duracaoMin: 120, temas: ["DOCUMENTOS", "AGENDA", "JURIDICO", "CONVERSAS"], dadoPor: "Rafael Teles" },
      implantacao: { estado: "ABERTA", prazoAte: "2026-12-16", concluidaEm: null, responsavel: { nome: "Rafael Teles" } } });
    const c = page.getByRole("region", { name: "Você recebeu o treino em 21/11." });
    await expect(c).toContainText("Presencial, 2h, com Rafael Teles: Conversas, Agenda, Jurídico e Documentos.");
    await expect(c).toContainText("Rafael continua acompanhando o escritório até 16/12.");
    await semViolacoes(page);
  });

  test("sem implantação, ou com erro, o Início fica como era", async ({ page }) => {
    await inicio(page, TIAGO, { hoje: "2026-11-24", socio: false, seuTreino: null, implantacao: null });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator(".ia-cartao, .ia-seu")).toHaveCount(0);
  });
});

test.describe("F1.48: Plano e faturas com a implantação (sócio dono)", () => {
  const MENSAL = 49900;
  const ITENS_ISENTA = [
    { tipo: "MENSALIDADE", descricao: "Mensalidade do plano Escritório, janeiro de 2027", quantidade: 1, valorCentavos: MENSAL },
    { tipo: "DESCONTO", descricao: "Desconto de entrada (20% da mensalidade)", quantidade: 1, valorCentavos: -9980 },
    { tipo: "IMPLANTACAO", descricao: "Implantação assistida · treino de toda a equipe e acompanhamento por 30 dias", quantidade: 1, valorCentavos: 149000 },
    { tipo: "ISENCAO", descricao: "Isenção da implantação · Oferta de lançamento", quantidade: 1, valorCentavos: -149000 },
  ];
  const fatura = (itens: typeof ITENS_ISENTA, total: number) => ({
    id: "f0000000-0000-4000-8000-000000000a01", numero: 4, competencia: "2027-01-01", vencimento: "2027-01-10", plano: "Escritório", forma: "PIX",
    totalCentavos: total, situacao: "A_VENCER", atrasoDias: null, pagaEm: null, formaPaga: null, baixa: null, canceladaEm: null, emitidaEm: "2026-12-07T12:00:00Z",
    pessoasAtivas: 6, versao: 1, parcela: null, pagamento: { pixCopiaCola: null, linhaBoleto: null, disponivel: false }, itens,
  });
  const ASSINATURA = {
    plano: "Escritório", precoCentavos: MENSAL, pessoasIncluidas: 8, pessoasAtivas: 6, pessoaAMaisCentavos: 6900, diaVencimento: 10, forma: "PIX",
    emailCobranca: "financeiro@cedrolima.exemplo.com.br", inicioCobranca: "2027-01-01", soConsultaDesde: null, atrasoDias: null,
  };
  const implCobranca = (condicao: "ISENTA" | "COBRADA") => ({
    id: "i1", numero: 1, estado: "CONCLUIDA", nome: "Implantação assistida", descricao: "treino de toda a equipe e acompanhamento por 30 dias",
    condicao, condicaoTexto: condicao === "ISENTA" ? "Oferta de lançamento" : null, naFatura: true, faturada: true,
    faturaId: "f0000000-0000-4000-8000-000000000a01", faturaNumero: 4, faturaCompetencia: "2027-01-01", naPrimeiraFatura: false, valorCentavos: 149000,
  });

  test("isenta: a linha da implantação, os itens da 1ª fatura e a janela de pagar", async ({ page }) => {
    await escritorio(page, { corpo: CONCLUIDA }, { hoje: "2026-12-08", assinatura: ASSINATURA, faturas: [fatura(ITENS_ISENTA, 39920)], carne: null, implantacao: implCobranca("ISENTA") });
    const folha = page.getByRole("region", { name: "Plano e faturas" });
    await expect(folha).toContainText("Implantação assistida");
    await expect(folha).toContainText("Isenta · Oferta de lançamento");
    await expect(folha).toContainText("Vale R$ 1.490,00 e sai sem custo: a 1ª fatura traz o valor e a isenção, que somam zero. Inclui o treino de todas as pessoas e o acompanhamento por 30 dias.");
    const itens = folha.getByRole("table", { name: "O que vem na fatura de janeiro, a 1ª" });
    await expect(itens.getByRole("row")).toHaveCount(6);
    await expect(itens.getByRole("row").nth(3)).toContainText("ImplantaçãoImplantação assistida · treino de toda a equipe e acompanhamento por 30 dias");
    await expect(itens.getByRole("row").nth(3)).toContainText("R$ 1.490,00");
    await expect(itens.getByRole("row").nth(4)).toContainText("IsençãoIsenção da implantação · Oferta de lançamento");
    await expect(itens.getByRole("row").nth(4)).toContainText("R$ 1.490,00");
    await expect(itens.getByRole("row").last()).toContainText("R$ 399,20");
    await expect(itens).not.toContainText("Desconto de implantação");
    // A folha Implantação fica sem valores; o valor está só aqui.
    await expect(page.getByRole("region", { name: "Implantação assistida" })).not.toContainText("R$");
    await semViolacoes(page);

    await folha.getByRole("button", { name: "Pagar", exact: true }).click();
    const janela = page.getByRole("dialog", { name: "Pagar a fatura de janeiro" });
    await expect(janela).toContainText("Isenção da implantação · Oferta de lançamento");
    await expect(janela).toContainText("R$ 399,20");
    await semViolacoes(page);
  });

  test("cobrada: à vista na 1ª fatura, numa linha só", async ({ page }) => {
    await escritorio(page, { corpo: CONCLUIDA }, { hoje: "2026-12-08", assinatura: ASSINATURA, faturas: [fatura(ITENS_ISENTA.slice(0, 3), 188920)], carne: null,
      implantacao: implCobranca("COBRADA") });
    const folha = page.getByRole("region", { name: "Plano e faturas" });
    await expect(folha).toContainText("À vista na 1ª fatura");
    await expect(folha).toContainText("R$ 1.490,00, uma vez só, na fatura de janeiro, por Pix ou boleto.");
    const itens = folha.getByRole("table", { name: "O que vem na fatura de janeiro, a 1ª" });
    await expect(itens.getByRole("row")).toHaveCount(5);
    await expect(itens).not.toContainText("Isenção");
    await expect(itens.getByRole("row").last()).toContainText("R$ 1.889,20");
    await semViolacoes(page);
  });
});
