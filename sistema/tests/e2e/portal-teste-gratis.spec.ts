// Teste grátis de 7 dias no Portal (CO-09, F1.36), telas aprovadas em
// docs/design/aprovadas/teste-gratis (D42): a faixa do teste em todas as páginas, a janela "Quero
// assinar" e o pedido feito, as boas-vindas do Início, o só consulta do dia 8 (para a sócia dona e
// para a equipe, com os botões à vista e travados), o repetido e Plano e faturas antes da
// assinatura. A API é simulada; aqui se testa a tela, a acessibilidade e o que ela manda ao servidor.
// A caixa do aceite no "Quero assinar" (F2.29, SC-04) segue o desenho D49 (docs/design/aprovadas/teste-ligar).
import { expect, test, type Page } from "@playwright/test";
import { diaIso, fixarRelogio, semViolacoes, simular } from "./console-dados.ts";

const P = "http://localhost:3000";
const hoje = diaIso();
const dia = (n: number) => diaIso(n);
const dm = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const as = (iso: string, hhmm: string) => new Date(`${iso}T${hhmm}:00-03:00`).toISOString();
// AGORA é terça-feira, 24/11/2026, 15h (console-dados.ts).
const SEMANA = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
const comSemana = (iso: string) => `${SEMANA[new Date(`${iso}T12:00:00Z`).getUTCDay()]}, ${dm(iso)}`;

const ESC = {
  id: "e0000000-0000-4000-8000-0000000000a1", nome: "Ribeiro & Matos", pessoa: "Marina Ribeiro", dono: true, areas: [] as string[],
  socios: ["Marina Ribeiro"], pessoas: 7, outrosEscritorios: 0, funcoes: ["SOCIO"], cnpj: "41276839000134", cidade: "São Paulo", uf: "SP",
  endereco: "Rua Cardeal Arcoverde, 1749", contatos: [], ultimaExportacao: null, encerramento: null,
};
const EQUIPE = { ...ESC, pessoa: "Larissa Costa", dono: false, areas: ["JURIDICO"], funcoes: ["EQUIPE"] };
const COBRANCA = (fim: string) => ({ comecaEm: dia(fimDias(fim) + 1), confirmada: false, primeiraCompetencia: "2026-12-01", primeiraEmitidaEm: dia(fimDias(fim) + 1), primeiroVencimento: "2026-12-10" });
const fimDias = (fim: string) => Math.round((Date.parse(`${fim}T12:00:00Z`) - Date.parse(`${hoje}T12:00:00Z`)) / 864e5);

/** O bloco do Portal (teste_bloco_portal, 1162): dia N de 7 hoje, para a sócia dona. */
function teste(diaAtual: number, o: Record<string, unknown> = {}) {
  const inicio = dia(1 - diaAtual);
  const fim = dia(7 - diaAtual);
  const dentro = diaAtual >= 1 && diaAtual <= 7;
  return {
    situacao: diaAtual > 7 ? "ACABOU" : "EM_TESTE", hoje, inicio, fim, totalDias: 7, diaAtual: dentro ? diaAtual : null, soConsultaDesde: dia(8 - diaAtual),
    faltamDias: dentro && diaAtual >= 5 ? 8 - diaAtual : null, ultimoDia: diaAtual === 7, souSocio: true, socioDono: "Marina Ribeiro", assinadaEm: null,
    pedido: null, podePedir: true, cobranca: COBRANCA(fim), ...o,
  };
}
const cobranca = (t: unknown) => ({ soConsultaDesde: null, socioDono: "Marina Ribeiro", veFaturas: true, atraso: null, teste: t });
const RESUMO_VAZIO = { areas: [], dono: true, pedem: {}, total: 0, compromissos: 0, proximoCompromisso: null };
const IMPLANTACAO = { hoje, socio: false, seuTreino: null, implantacao: { estado: "ABERTA", prazoAte: dia(29), concluidaEm: null, responsavel: { nome: "Rafael Teles" } } };
const ASSINATURA = {
  plano: "Escritório", precoCentavos: 49000, pessoasIncluidas: 8, pessoasAtivas: 7, pessoaAMaisCentavos: 3900, diaVencimento: 10, forma: "PIX",
  emailCobranca: "marina@ribeiromatos.exemplo.com.br", inicioCobranca: null, soConsultaDesde: null, atrasoDias: null,
};
const faturas = (t: unknown) => ({ hoje, assinatura: ASSINATURA, faturas: [], carne: null, teste: t });

/** As versões em vigor (documentos_vigentes, GET /v1/sessao/documentos). */
const vigentes = (termos = 1, privacidade = 1) => ({
  termos: { versao: termos, vigencia: "2026-12-01", sha256: "a".repeat(64) },
  privacidade: { versao: privacidade, vigencia: "2026-12-01", sha256: "b".repeat(64) },
});
// A frase da caixa (FRASE_ACEITE_ASSINATURA, DC22). No nome acessível, cada link leva "(abre em nova
// aba)"; sem as versões (carregando ou falha), os nomes ficam sem link.
const FRASE = /^Li e aceito os Termos de uso( \(abre em nova aba\))? em nome do escritório e li a Política de privacidade( \(abre em nova aba\) )?\.$/;

type Rotas = Parameters<typeof simular>[1];
function rotas(esc: unknown, extra: Rotas = {}): Rotas {
  return {
    "/v1/escritorio": { corpo: esc },
    "/v1/escritorio/inicio/resumo": { corpo: RESUMO_VAZIO },
    "/v1/escritorio/implantacao": { corpo: IMPLANTACAO },
    "/v1/escritorio/avisos": { corpo: { novos: 0, total: 0, itens: [] } },
    "/v1/sessao/documentos": { corpo: vigentes() },
    ...extra,
  };
}

test.beforeEach(async ({ page }) => {
  await fixarRelogio(page);
});

const faixa = (page: Page) => page.getByRole("note", { name: "Teste grátis" });

test.describe("Portal: o teste grátis no Início e a faixa", () => {
  test("dia 1 da sócia dona: a faixa, o herói e as boas-vindas, sem violações; fechar some de vez", async ({ page }) => {
    const t = teste(1);
    await simular(page, rotas({ ...ESC, cobranca: cobranca(t) }));
    await page.goto(P);
    const f = faixa(page);
    await expect(f).toContainText(`Teste grátis do T3jus até ${comSemana(t.fim)}. Hoje é o dia 1 de 7. Nada é cobrado no teste.`);
    await expect(f.getByRole("link", { name: "Ver o plano" })).toHaveAttribute("href", "/meu-escritorio#plano");
    await expect(f.getByRole("button", { name: "Quero assinar" })).toBeVisible();
    await expect(page.locator(".hero").getByText("dias de teste")).toBeVisible();
    await expect(page.locator(".hero").getByText(`até ${comSemana(t.fim).replace("-feira", "")}`)).toBeVisible();
    await expect(page.locator(".hero").getByRole("link", { name: "Convidar a equipe" })).toHaveAttribute("href", "/equipe");
    const boas = page.getByRole("region", { name: "Boas-vindas ao T3jus, Marina." });
    await expect(boas).toContainText("Teste grátis · dia 1 de 7");
    await expect(boas).toContainText(`O teste da Ribeiro & Matos começou agora, no seu primeiro acesso. Ele vai até ${comSemana(t.fim)}: 7 dias, contando hoje.`);
    await expect(boas).toContainText("Rafael Teles");
    await expect(boas.getByText(`Hoje, ${dm(hoje)}`)).toBeVisible();
    await expect(boas.getByText("Lembrete: faltam 3 dias.")).toBeVisible();
    await expect(page.getByText("As suas áreas ainda estão vazias.")).toBeVisible();
    for (const b of await page.locator(".tg-tira .btn, .tg-tira .tg-link, .tg-boas .btn, .tg-boas .fechar").all()) {
      const caixa = await b.boundingBox();
      expect(caixa!.height).toBeGreaterThanOrEqual(44);
    }
    await semViolacoes(page);

    await boas.getByRole("button", { name: "Fechar as boas-vindas" }).click();
    await expect(boas).toHaveCount(0);
    await expect(page.locator("#conteudo")).toBeFocused();
    await page.reload();
    await expect(faixa(page)).toBeVisible();
    await expect(page.getByRole("region", { name: /Boas-vindas/ })).toHaveCount(0);
  });

  test("Quero assinar: a janela, o recado, o pedido e a faixa do pedido feito", async ({ page }) => {
    const t = teste(6);
    const pedido = { em: as(hoje, "15:00"), por: "Marina Ribeiro" };
    const depois = { ...t, pedido, podePedir: false };
    const pedidos = await simular(page, rotas({ ...ESC, cobranca: cobranca(t) }, {
      "/v1/escritorio/faturas": { corpo: faturas(t) },
      "POST /v1/escritorio/assinatura/quero-assinar": { corpo: { novo: true, teste: depois } },
    }));
    // Depois do pedido, o escritório vem com o pedido.
    await page.route("**/api/v1/escritorio", async (r) => {
      if (pedidos.some((p) => p.caminho === "/v1/escritorio/assinatura/quero-assinar")) {
        await r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ...ESC, cobranca: cobranca(depois) }) });
      } else await r.fallback();
    });
    await page.goto(P);
    await expect(faixa(page)).toContainText(`Teste grátis do T3jus até ${comSemana(t.fim)}. Faltam 2 dias, contando hoje.`);
    await faixa(page).getByRole("button", { name: "Quero assinar" }).click();
    const j = page.getByRole("dialog", { name: "Quero assinar o T3jus" });
    await expect(j).toBeVisible();
    await expect(j).toContainText("Você pede, e a equipe do T3jus confirma a assinatura com você.");
    await expect(j).toContainText("Escritório · R$ 490,00 por mês");
    await expect(j).toContainText(`${comSemana(t.fim).charAt(0).toUpperCase()}${comSemana(t.fim).slice(1)}/2026`);
    await expect(j).toContainText("Dezembro de 2026 · vence em 10/12/2026");
    await expect(j).toContainText("Rafael Teles confirma com você o plano, a forma de pagamento e o e-mail das faturas.");
    await expect(j).toContainText(`A cobrança começa no dia seguinte ao fim, ${dm(t.soConsultaDesde)}.`);
    const recado = j.getByRole("textbox", { name: "Recado para a equipe (opcional)" });
    await expect(recado).toBeFocused();
    // A caixa do aceite (D49.1): a frase gravada com o aceite, os links da versão em vigor em aba nova
    // e sem a marca do convite, e a linha "Em vigor".
    const caixa = j.getByRole("checkbox", { name: FRASE });
    await expect(caixa).not.toBeChecked();
    await expect(j.getByRole("link", { name: "Termos de uso (abre em nova aba)" })).toHaveAttribute("href", "https://t3jus.pro/termos/v1");
    await expect(j.getByRole("link", { name: "Política de privacidade (abre em nova aba)" })).toHaveAttribute("href", "https://t3jus.pro/privacidade/v1");
    await expect(j.getByRole("link", { name: /Termos de uso/ })).toHaveAttribute("target", "_blank");
    await expect(j).toContainText("Em vigor: Termos de uso, versão 1 · Política de privacidade, versão 1");
    await semViolacoes(page);
    await recado.fill("De manhã, antes das 11h.");
    // D49.3: sem marcar, o erro preso à caixa e o foco nela; nada é enviado.
    await j.getByRole("button", { name: "Enviar o pedido" }).click();
    await expect(j.getByText("Marque a caixa para enviar o pedido.")).toBeVisible();
    await expect(caixa).toBeFocused();
    await expect(caixa).toHaveAttribute("aria-invalid", "true");
    expect(pedidos.filter((p) => p.metodo === "POST")).toHaveLength(0);
    await semViolacoes(page);
    await caixa.check();
    await expect(j.getByText("Marque a caixa para enviar o pedido.")).toHaveCount(0);
    await j.getByRole("button", { name: "Enviar o pedido" }).click();
    await expect(j).toBeHidden();
    await expect(page.getByRole("status").filter({ hasText: "Pedido enviado." })).toContainText(
      `A equipe do T3jus vai falar com você para confirmar o plano. O teste continua até ${comSemana(t.fim)}.`);
    expect(pedidos.find((p) => p.metodo === "POST")?.corpo).toEqual({ recado: "De manhã, antes das 11h.", versaoTermos: 1, versaoPrivacidade: 1 });
    await expect(faixa(page)).toContainText(`Você pediu para assinar em ${dm(hoje)}, às 15h00. A equipe do T3jus confirma o plano com você.`);
    await expect(faixa(page).getByRole("button", { name: "Quero assinar" })).toHaveCount(0);
    await semViolacoes(page);
  });

  test("o pedido recusado: o motivo do servidor na janela, sem fechar, com a caixa marcada (D49.7)", async ({ page }) => {
    const t = teste(3);
    await simular(page, rotas({ ...ESC, cobranca: cobranca(t) }, {
      "/v1/escritorio/faturas": { corpo: faturas(t) },
      "POST /v1/escritorio/assinatura/quero-assinar": { status: 422, corpo: { erro: { codigo: "VALIDATION_ERROR", detalhes: { motivo: "JA_ASSINADO" } } } },
    }));
    await page.goto(P);
    await faixa(page).getByRole("button", { name: "Quero assinar" }).click();
    const j = page.getByRole("dialog", { name: "Quero assinar o T3jus" });
    await j.getByRole("checkbox", { name: FRASE }).check();
    await j.getByRole("button", { name: "Enviar o pedido" }).click();
    await expect(j.getByRole("alert")).toContainText("A assinatura deste escritório já foi confirmada.");
    await expect(j).toBeVisible();
    await expect(j.getByRole("checkbox", { name: FRASE })).toBeChecked();
  });

  test("a versão mudou com a janela aberta: links novos, a caixa desmarcada e o recado guardado (D49.5)", async ({ page }) => {
    const t = teste(6);
    const novas = vigentes(2, 2);
    const pedidos = await simular(page, rotas({ ...ESC, cobranca: cobranca(t) }, {
      "/v1/escritorio/faturas": { corpo: faturas(t) },
      "POST /v1/escritorio/assinatura/quero-assinar": [
        { status: 422, corpo: { erro: { codigo: "VALIDATION_ERROR", detalhes: { motivo: "TERMOS_DESATUALIZADOS", ...novas } } } },
        { corpo: { novo: true, teste: { ...t, pedido: { em: as(hoje, "15:00"), por: "Marina Ribeiro" }, podePedir: false } } },
      ],
    }));
    await page.goto(P);
    await faixa(page).getByRole("button", { name: "Quero assinar" }).click();
    const j = page.getByRole("dialog", { name: "Quero assinar o T3jus" });
    const caixa = j.getByRole("checkbox", { name: FRASE });
    await j.getByRole("textbox", { name: "Recado para a equipe (opcional)" }).fill("Depois das 14h.");
    await caixa.check();
    await j.getByRole("button", { name: "Enviar o pedido" }).click();
    await expect(j.getByRole("alert")).toContainText(
      "Os Termos de uso ou a Política de privacidade mudaram enquanto esta janela estava aberta. Leia a versão nova nos links abaixo e marque a caixa de novo.");
    await expect(caixa).not.toBeChecked();
    await expect(j.getByRole("link", { name: /Termos de uso/ })).toHaveAttribute("href", "https://t3jus.pro/termos/v2");
    await expect(j.getByRole("link", { name: /Política de privacidade/ })).toHaveAttribute("href", "https://t3jus.pro/privacidade/v2");
    await expect(j).toContainText("Versão novaEm vigor: Termos de uso, versão 2 · Política de privacidade, versão 2");
    await expect(j.getByRole("textbox", { name: "Recado para a equipe (opcional)" })).toHaveValue("Depois das 14h.");
    await semViolacoes(page);
    await caixa.check();
    await j.getByRole("button", { name: "Enviar o pedido" }).click();
    await expect(j).toBeHidden();
    expect(pedidos.filter((p) => p.metodo === "POST").map((p) => p.corpo)).toEqual([
      { recado: "Depois das 14h.", versaoTermos: 1, versaoPrivacidade: 1 },
      { recado: "Depois das 14h.", versaoTermos: 2, versaoPrivacidade: 2 },
    ]);
  });

  test("não deu para carregar as versões: a caixa e o envio indisponíveis até Tentar de novo (D49.6)", async ({ page }) => {
    const t = teste(6);
    const pedidos = await simular(page, rotas({ ...ESC, cobranca: cobranca(t) }, {
      "/v1/escritorio/faturas": { corpo: faturas(t) },
      "/v1/sessao/documentos": [{ status: 500, corpo: { erro: { codigo: "INTERNAL" } } }, { corpo: vigentes() }],
    }));
    await page.goto(P);
    await faixa(page).getByRole("button", { name: "Quero assinar" }).click();
    const j = page.getByRole("dialog", { name: "Quero assinar o T3jus" });
    await expect(j.getByRole("alert")).toContainText("Não deu para carregar os Termos de uso e a Política de privacidade.");
    await expect(j.getByRole("alert")).toContainText("Sem eles, o pedido não pode ser enviado. O recado que você escreveu continua aqui.");
    await expect(j.getByRole("checkbox", { name: FRASE })).toBeDisabled();
    await expect(j.getByRole("link", { name: /Termos de uso/ })).toHaveCount(0);
    const enviar = j.getByRole("button", { name: "Enviar o pedido" });
    await expect(enviar).toHaveAttribute("aria-disabled", "true");
    await enviar.click({ force: true });
    expect(pedidos.filter((p) => p.metodo === "POST")).toHaveLength(0);
    await semViolacoes(page);
    await j.getByRole("button", { name: "Tentar de novo" }).click();
    await expect(j.getByRole("checkbox", { name: FRASE })).toBeEnabled();
    await expect(j).toContainText("Em vigor: Termos de uso, versão 1 · Política de privacidade, versão 1");
    await expect(enviar).not.toHaveAttribute("aria-disabled", "true");
    await expect(j.getByRole("alert")).toHaveCount(0);
  });

  test("a equipe no teste: a faixa sem botões e com quem assina; sem boas-vindas", async ({ page }) => {
    const t = { ...teste(3), souSocio: false, podePedir: false, pedido: null, cobranca: null };
    await simular(page, rotas({ ...EQUIPE, cobranca: { ...cobranca(t), veFaturas: false } }));
    await page.goto(P);
    await expect(faixa(page)).toContainText(`Teste grátis do T3jus até ${comSemana(t.fim)}. Quem assina pelo escritório é Marina Ribeiro.`);
    await expect(faixa(page).getByRole("button")).toHaveCount(0);
    await expect(faixa(page).getByRole("link")).toHaveCount(0);
    await expect(page.getByRole("region", { name: /Boas-vindas/ })).toHaveCount(0);
    await semViolacoes(page);
  });

  test("o último dia", async ({ page }) => {
    const t = teste(7);
    await simular(page, rotas({ ...ESC, cobranca: cobranca(t) }));
    await page.goto(P);
    await expect(faixa(page)).toContainText(`Hoje é o último dia do seu teste. A partir de amanhã, ${dm(dia(1))}, o Portal fica só para consulta até a assinatura. Nada é apagado.`);
    await semViolacoes(page);
  });
});

test.describe("Portal: só consulta depois do teste", () => {
  test("dia 8 da sócia dona: a faixa, os atalhos do só consulta e os botões travados à vista", async ({ page }) => {
    const t = teste(8);
    await simular(page, rotas({ ...ESC, cobranca: cobranca(t) }, { "/v1/escritorio/clientes": { corpo: { comercial: true, clientes: [] } } }));
    await page.goto(P);
    const f = faixa(page);
    await expect(f).toContainText(`Portal só para consulta. O teste terminou em ${dm(t.fim)}. Seus dados estão guardados: você vê e baixa tudo, mas ninguém cria nem muda nada.`);
    await expect(f.getByRole("link", { name: "Baixar os dados" })).toHaveAttribute("href", "/meu-escritorio?exportar=1");
    await expect(f.getByRole("button", { name: "Quero assinar" })).toBeVisible();
    const heroi = page.locator(".hero .dir");
    await expect(heroi).toContainText("Só consulta");
    await expect(heroi.getByRole("button", { name: "Quero assinar" })).toBeVisible();
    await expect(page.getByRole("region", { name: /Boas-vindas/ })).toHaveCount(0);
    await semViolacoes(page);

    // Em Clientes, "Novo cliente" continua à vista, travado (decisão 3).
    await page.goto(`${P}/clientes`);
    const novo = page.getByRole("link", { name: "Novo cliente" }).first();
    await expect(novo).toBeVisible();
    await expect(novo).toHaveAttribute("aria-disabled", "true");
    // O Playwright não clica no que tem aria-disabled; o clique forçado confere que a tela não segue.
    await novo.click({ force: true });
    await expect(page).toHaveURL(`${P}/clientes`);
    await semViolacoes(page);
  });

  test("dia 8 da equipe: fale com quem cuida do escritório", async ({ page }) => {
    const t = { ...teste(8), souSocio: false, podePedir: false, cobranca: null };
    await simular(page, rotas({ ...EQUIPE, cobranca: { ...cobranca(t), veFaturas: false } }));
    await page.goto(P);
    await expect(faixa(page)).toContainText(
      `Portal só para consulta. O teste do T3jus terminou em ${dm(t.fim)}. Você continua vendo tudo. Para voltar ao normal, fale com Marina Ribeiro, quem cuida do escritório.`);
    await expect(faixa(page).getByRole("button")).toHaveCount(0);
    await expect(page.locator(".hero .dir")).toContainText("Você continua vendo tudo. Para voltar a criar e mudar, fale com Marina Ribeiro, quem cuida do escritório.");
    await semViolacoes(page);
  });

  test("o teste repetido: só consulta, sem o motivo (decisão 7)", async ({ page }) => {
    const t = { situacao: "AGUARDANDO_LIBERACAO", hoje, souSocio: true, socioDono: "Henrique Moura", podePedir: false };
    await simular(page, rotas({ ...ESC, pessoa: "Henrique Moura", socios: ["Henrique Moura"], cobranca: cobranca(t) }));
    await page.goto(P);
    await expect(faixa(page)).toHaveText("Portal só para consulta. A equipe do T3jus está liberando o seu acesso.");
    await expect(page.getByText(/repetid|outro escritório/i)).toHaveCount(0);
    await semViolacoes(page);
  });
});

test.describe("Portal: Plano e faturas antes da assinatura", () => {
  async function abrir(page: Page, t: unknown, url = `${P}/meu-escritorio`) {
    await simular(page, rotas({ ...ESC, cobranca: cobranca(t) }, { "/v1/escritorio/faturas": { corpo: faturas(t) } }));
    await page.goto(url);
    return page.getByRole("region", { name: "Plano e faturas" });
  }

  test("em teste: o plano preparado, o teste, a primeira fatura e Quero assinar", async ({ page }) => {
    const t = teste(6);
    const folha = await abrir(page, t);
    await expect(folha).toContainText("Plano preparado pela equipe do T3jus");
    await expect(folha).toContainText("R$ 490,00por mês");
    await expect(folha).toContainText("Até 8 pessoas, com todas as áreas. Hoje são 7.");
    await expect(folha).toContainText(`Até ${comSemana(t.fim)}`);
    await expect(folha).toContainText("Faltam 2 dias, contando hoje. Nada é cobrado no teste.");
    await expect(folha).toContainText(`Se assinar, a cobrança começa em ${dm(t.soConsultaDesde)}/2026, e a primeira fatura é a de dezembro de 2026, com vencimento em 10/12/2026.`);
    await expect(folha.getByRole("button", { name: "Quero assinar" })).toBeVisible();
    await expect(folha.getByRole("link", { name: "Falar com o T3jus" })).toBeVisible();
    await expect(folha).toContainText("Nenhuma fatura ainda. Durante o teste, nada é cobrado; as faturas aparecem aqui depois da assinatura.");
    await semViolacoes(page);
  });

  test("o pedido enviado e a assinatura confirmada", async ({ page }) => {
    const pedido = { em: as(dia(-1), "16:20"), por: "Marina Ribeiro" };
    let folha = await abrir(page, teste(6, { pedido, podePedir: false }));
    await expect(folha).toContainText("Pedido enviado");
    await expect(folha).toContainText(`Você pediu para assinar em ${dm(dia(-1))}, às 16h20. A equipe do T3jus confirma com você o plano`);
    await expect(faixa(page)).toContainText(`Você pediu para assinar em ${dm(dia(-1))}, às 16h20.`);
    await semViolacoes(page);

    const t = teste(6, { situacao: "ASSINADO", assinadaEm: as(hoje, "09:52"), podePedir: false });
    folha = await abrir(page, t);
    await expect(folha).toContainText(`Confirmada em ${dm(hoje)}`);
    await expect(folha).toContainText(`A primeira fatura, de dezembro de 2026, no valor de R$ 490,00, chega por e-mail em ${dm(t.soConsultaDesde)} e vence em 10/12/2026.`);
    await expect(faixa(page)).toContainText(`Assinatura confirmada em ${dm(hoje)}.`);
    await semViolacoes(page);
  });

  test("dia 8: o teste terminou, nenhum dado apagado, e Baixar os dados abre a exportação", async ({ page }) => {
    const t = teste(8);
    const folha = await abrir(page, t, `${P}/meu-escritorio?exportar=1`);
    await expect(page.getByRole("dialog", { name: /Exportar os dados/ })).toBeVisible();
    await page.getByRole("dialog", { name: /Exportar os dados/ }).getByRole("button", { name: "Cancelar" }).click();
    await expect(folha).toContainText(`O teste terminou em ${dm(t.fim)}`);
    await expect(folha).toContainText("Nenhum dado foi apagado.");
    await expect(folha).toContainText("Nenhuma fatura. Sem assinatura, nada é cobrado.");
    await expect(page.getByText(`Só consulta desde ${dm(t.soConsultaDesde)}, porque o teste terminou sem assinatura.`)).toBeVisible();
    await semViolacoes(page);
  });
});
