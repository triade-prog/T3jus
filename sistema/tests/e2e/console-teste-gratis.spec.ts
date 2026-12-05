// Teste grátis de 7 dias no Console (CO-09, F1.35), telas aprovadas em
// docs/design/aprovadas/teste-gratis (D42): a situação e os filtros na carteira, o quadro do teste
// na aba Assinatura, as janelas de prorrogar, liberar, dispensar e confirmar a assinatura, o que o
// Financeiro vê, e o histórico e as notas. A API é simulada; aqui se testa a tela, a
// acessibilidade e o que ela manda ao servidor.
import { expect, test, type Page } from "@playwright/test";
import { C, CA, CLIENTES, diaIso, ficha, fixarRelogio, PERMISSOES, semViolacoes, SESSAO, simular, socio } from "./console-dados.ts";

const hoje = diaIso();
const dia = (n: number) => diaIso(n);
const dm = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const br = (iso: string) => `${dm(iso)}/${iso.slice(0, 4)}`;
const as = (iso: string, hhmm: string) => new Date(`${iso}T${hhmm}:00-03:00`).toISOString();

const RIBEIRO = { ...CLIENTES[2]!, funcoes: ["ADMINISTRACAO"] };
const CEDRO = CLIENTES[1]!;
const ADM_PERM = [...PERMISSOES, "console.historico.ver", "console.teste.ver", "console.teste.prorrogar", "console.teste.liberar", "console.teste.dispensar", "console.assinatura.confirmar", "console.contrato.encerrar"];
const FIN_PERM = ["console.ficha.ver", "console.notas.ver", "console.teste.ver", "console.assinatura.confirmar"];
const FIN = { ...SESSAO, pessoaId: "c0000000-0000-4000-8000-000000000009", nome: "Fábio Neves", funcoes: ["FINANCEIRO"], acoes: ["console.cobranca.ver"] };
const MARINA = RIBEIRO.socios[0]!;

/** O bloco do teste (teste_bloco_console, 1162 e 1163), em teste no dia 6 de 7. */
function bloco(o: Record<string, unknown> = {}) {
  return {
    situacao: "EM_TESTE", primeiroAcessoEm: as(dia(-5), "23:40"), diaUm: dia(-5), inicio: dia(-5), fim: dia(1), soConsultaDesde: dia(2), totalDias: 7, diaAtual: 6,
    versao: 3, repetidoEm: null, dispensa: null, liberacao: null, confirmacao: null, hoje, comTeste: true, cadastradoEm: as(dia(-14), "10:00"),
    faltamDias: 2, diasSoConsulta: null, fimOriginal: dia(1), prorrogado: false, seEntrarHojeVaiAte: null,
    socioDono: { id: MARINA.pessoaId, nome: MARINA.nome }, primeiroAcesso: { em: as(dia(-5), "23:40"), porId: MARINA.pessoaId, por: MARINA.nome },
    prorrogacoes: [], testeAnterior: null, pedido: null, assinaturaPreparada: true,
    cobranca: { comecaEm: dia(2), confirmada: false, primeiraCompetencia: "2027-01-01", primeiraEmitidaEm: dia(2), primeiroVencimento: "2027-01-10" },
    avisosPrevistos: [
      { tipo: "TESTE_COMECOU", dia: dia(-5), sai: true, envio: { situacao: "ENVIADO", em: as(dia(-5), "23:40"), motivo: null } },
      { tipo: "TESTE_ACABANDO", dia: dia(-1), sai: true, envio: { situacao: "ENVIADO", em: as(dia(-1), "08:00"), motivo: null } },
      { tipo: "TESTE_ULTIMO_DIA", dia: dia(1), sai: true, envio: null },
      { tipo: "TESTE_ACABOU", dia: dia(2), sai: true, envio: null },
    ],
    avisosEnviados: [],
    acoes: { prorrogar: true, liberar: false, dispensar: true, confirmar: true },
    ...o,
  };
}

const PEDIDO = { em: as(dia(-1), "16:20"), porId: MARINA.pessoaId, por: MARINA.nome, recado: null };

function assinatura(teste: unknown, o: { preparada?: boolean; valores?: boolean } = {}) {
  return {
    hoje, valores: o.valores ?? true, estagio: "IMPLANTACAO", contrato: "ABERTO", permissoes: { editar: o.valores ?? true, soConsulta: false }, pessoasAtivas: 3,
    emailSugerido: null, cnpjSugerido: null, pessoaAMaisCentavos: 3900,
    planos: [{ id: "b0000000-0000-4000-8000-000000000001", nome: "Escritório", precoCentavos: 49000, pessoasIncluidas: 8, previa: null }],
    assinatura: o.preparada === false ? null : {
      id: "a1000000-0000-4000-8000-000000000002", versao: 2, plano: { id: "b0000000-0000-4000-8000-000000000001", nome: "Escritório", arquivado: false }, pessoasIncluidas: 8,
      diaVencimento: 10, forma: "PIX", inicioCobranca: null, primeiraCompetencia: null, situacao: "SEM_COBRANCA", atrasoDias: null, soConsultaDesde: null,
      avisoPortal: false, proporConsulta: false,
      ...(o.valores === false ? {} : {
        precoCentavos: 49000, precoDoPlanoHojeCentavos: 49000, emailCobranca: "marina@ribeiromatos.exemplo.com.br", cnpjNota: null, enderecoCobranca: null,
        parcelasPorCarne: null, desconto: null, soConsulta: null, abertas: { faturas: 0, totalCentavos: 0 }, carne: null, faturas: [],
        mudancas: [{ id: 1, acao: "assinatura.preparada", dados: { plano: "Escritório", dia: 10, forma: "PIX" }, em: as(dia(-3), "11:30"), autor: { id: CA.pessoaId, nome: CA.nome } }],
      }),
    },
    teste,
  };
}

function rotas(teste: unknown, o: { perm?: string[]; sessao?: unknown; cliente?: typeof RIBEIRO; preparada?: boolean; valores?: boolean } = {}, extra: Record<string, unknown> = {}) {
  const c = o.cliente ?? RIBEIRO;
  return {
    "/v1/sessao": { corpo: o.sessao ?? SESSAO },
    [`/v1/clientes/${c.id}`]: { corpo: ficha(c, o.perm ?? ADM_PERM) },
    [`/v1/clientes/${c.id}/notas`]: { corpo: { notas: [] } },
    [`/v1/clientes/${c.id}/assinatura`]: { corpo: assinatura(teste, o) },
    ...extra,
  } as Parameters<typeof simular>[1];
}

async function abrir(page: Page, c = RIBEIRO, aba = "assinatura") {
  await page.goto(`${C}/clientes/${c.id}/${aba}`);
  if (aba === "assinatura") await expect(page.getByText("Teste grátis de 7 dias")).toBeVisible();
}

// O relógio do navegador fica em AGORA, o mesmo instante de onde os dados contam (F3.164).
test.beforeEach(async ({ page }) => { await fixarRelogio(page); });

test.describe("Console: teste grátis na carteira", () => {
  const t = (o: Record<string, unknown>) => ({ situacao: "EM_TESTE", inicio: dia(-5), fim: dia(1), totalDias: 7, diaAtual: 6, prorrogado: false, soConsultaDesde: null, querAssinarEm: null, ...o });
  const LISTA = [
    { ...CLIENTES[0]!, teste: t({ situacao: "PREVISTO", inicio: null, fim: null, totalDias: null, diaAtual: null }) },
    { ...CEDRO, nome: "Ipê Advocacia", teste: t({ situacao: "ACABOU", inicio: dia(-9), fim: dia(-3), diaAtual: null, soConsultaDesde: dia(-2) }) },
    { ...RIBEIRO, teste: t({ querAssinarEm: as(dia(-1), "16:20") }) },
    { ...CLIENTES[3]!, teste: null },
  ];
  const corpo = { clientes: LISTA, filtrosTeste: { EM_TESTE: 1, ACABOU: 1, QUER_ASSINAR: 1 } };

  test("os selos na coluna Pendências, o que pede você agora e os filtros, sem violações", async ({ page }) => {
    await simular(page, { "/v1/sessao": { corpo: SESSAO }, "/v1/clientes": { corpo } });
    await page.goto(C);
    await expect(page.getByText("Teste previsto").filter({ visible: true }).first()).toBeVisible();
    await expect(page.getByText("Em teste · dia 6 de 7").filter({ visible: true }).first()).toBeVisible();
    await expect(page.getByText(`Teste acabou em ${dm(dia(-3))}`).filter({ visible: true }).first()).toBeVisible();
    await expect(page.getByText("Quer assinar", { exact: true }).filter({ visible: true }).first()).toBeVisible();
    const pedem = page.getByRole("region", { name: /Pedem você agora/ });
    await expect(pedem.getByRole("link", { name: /Confirmar a assinatura da Ribeiro & Matos Advocacia/ })).toHaveAttribute("href", `/clientes/${RIBEIRO.id}/assinatura`);
    await expect(pedem.getByText(`Pediu ontem, 16h20 · teste até ${dm(dia(1))}`)).toBeVisible();
    await expect(pedem.getByText(/Decidir o teste da Ipê Advocacia/)).toBeVisible();
    await semViolacoes(page);

    await page.getByRole("button", { name: "Em teste (1)" }).click();
    await expect(page.getByRole("button", { name: "Em teste (1)" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("Mostrando 1 escritório em teste, do fim mais próximo para o mais distante")).toBeVisible();
    await expect(page.getByText("Os dias do teste contam no horário de Brasília, o mesmo da Bahia. “Em teste” inclui os prorrogados.")).toBeVisible();
    await expect(page.getByRole("region", { name: /Pedem você agora/ })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Ipê Advocacia" })).toHaveCount(0);
    await expect(page.getByRole("option", { name: "Fim do teste primeiro" })).toHaveCount(1);
    await semViolacoes(page);

    await page.getByRole("button", { name: "Quer assinar (1)" }).click();
    await expect(page.getByText("Mostrando 1 escritório que pediu para assinar pelo Portal")).toBeVisible();
    await page.getByRole("button", { name: "Quer assinar (1)" }).click();
    await expect(page.getByText("Mostrando 4 de 4 escritórios")).toBeVisible();
  });
});

test.describe("Console: o quadro do teste na aba Assinatura", () => {
  test("em teste: o dia, a tira, os avisos e as ações; o selo no cabeçalho, sem violações", async ({ page }) => {
    await simular(page, rotas(bloco()));
    await abrir(page);
    const q = page.locator(".tg-quadro");
    await expect(q.getByRole("heading", { level: 2, name: /^Em teste até .+, 25\/11$/ })).toBeVisible();
    await expect(q.getByText("Faltam 2 dias, contando hoje. Começou no primeiro acesso de Marina Ribeiro.")).toBeVisible();
    await expect(q.getByText(`${dm(dia(-5))}, 23h40 · e-mail e sino`, { exact: false })).toBeVisible();
    await expect(q.getByText(/Dia 6, .*: hoje/)).toBeAttached();
    await expect(page.locator(".ficha-cab").getByText("Em teste · dia 6 de 7")).toBeVisible();
    await expect(page.getByText("Preparada por Carol Andrade em", { exact: false })).toBeVisible();
    await expect(page.getByText("Primeira fatura", { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "O teste grátis." })).toBeVisible();
    for (const b of ["Confirmar a assinatura", "Prorrogar", "Dispensar o teste"]) await expect(q.getByRole("button", { name: b, exact: true })).toBeVisible();
    await semViolacoes(page);
  });

  test("quer assinar: a faixa do pedido e a confirmação com o erro preso ao campo", async ({ page }) => {
    const confirmado = bloco({ situacao: "ASSINADO", pedido: PEDIDO, confirmacao: { em: as(hoje, "09:52"), porId: CA.pessoaId, por: CA.nome, canal: "CONSOLE", como: "PORTAL", detalhe: "Ligação com a Marina." },
      cobranca: { comecaEm: dia(2), confirmada: true, primeiraCompetencia: "2027-01-01", primeiraEmitidaEm: dia(2), primeiroVencimento: "2027-01-10" },
      avisosPrevistos: bloco().avisosPrevistos.map((a, i) => (i > 1 ? { ...a, sai: false } : a)), acoes: { prorrogar: false, liberar: false, dispensar: false, confirmar: false } });
    const pedidos = await simular(page, {
      ...rotas(bloco({ pedido: PEDIDO })),
      [`/v1/clientes/${RIBEIRO.id}/assinatura`]: [{ corpo: assinatura(bloco({ pedido: PEDIDO })) }, { corpo: assinatura(bloco({ pedido: PEDIDO })) }, { corpo: assinatura(confirmado) }],
      [`POST /v1/clientes/${RIBEIRO.id}/assinatura/confirmar`]: { corpo: { versao: 3, teste: confirmado } },
    });
    await abrir(page);
    await expect(page.getByRole("heading", { name: `Marina Ribeiro pediu para assinar · ontem, ${dm(dia(-1))}, às 16h20, pelo Portal` })).toBeVisible();
    await expect(page.locator(".tg-acoes").getByRole("button", { name: "Confirmar a assinatura" })).toHaveCount(0);
    await page.locator(".tg-faixa").getByRole("button", { name: "Confirmar a assinatura" }).click();
    const j = page.getByRole("dialog", { name: "Confirmar a assinatura" });
    await expect(j.getByLabel("O que foi combinado")).toBeFocused();
    await expect(j.getByLabel("Como o escritório confirmou")).toHaveValue("PORTAL");
    await j.getByRole("button", { name: "Confirmar a assinatura" }).click();
    await expect(j.getByText("Falta uma informação.")).toBeVisible();
    await expect(j.getByText("Escreva o que foi combinado com o escritório. Isso fica no histórico.")).toBeVisible();
    await expect(j.getByLabel("O que foi combinado")).toHaveAttribute("aria-invalid", "true");
    await expect(j.getByLabel("O que foi combinado")).toBeFocused();
    await semViolacoes(page);

    await j.getByLabel("O que foi combinado").fill("Ligação com a Marina.");
    await expect(j.getByText("21 de 300 caracteres")).toBeVisible();
    await j.getByRole("button", { name: "Confirmar a assinatura" }).click();
    await expect(page.getByText("Assinatura confirmada.")).toBeVisible();
    expect(pedidos.find((p) => p.metodo === "POST")?.corpo).toEqual({ versao: 2, como: "PORTAL", detalhe: "Ligação com a Marina." });
    await expect(page.getByRole("heading", { level: 2, name: `Assinado · o teste segue até ${dm(dia(1))}` })).toBeVisible();
    await expect(page.getByText("não saem mais, porque a assinatura foi confirmada.", { exact: false })).toBeVisible();
    await semViolacoes(page);
  });

  test("confirmar: a recusa do servidor aparece com o texto do motivo", async ({ page }) => {
    await simular(page, {
      ...rotas(bloco()),
      [`POST /v1/clientes/${RIBEIRO.id}/assinatura/confirmar`]: { status: 422, corpo: { erro: { codigo: "VALIDATION_ERROR", detalhes: { motivo: "JA_ASSINADO" } } } },
    });
    await abrir(page);
    await page.locator(".tg-acoes").getByRole("button", { name: "Confirmar a assinatura" }).click();
    const j = page.getByRole("dialog", { name: "Confirmar a assinatura" });
    await j.getByLabel("Como o escritório confirmou").selectOption("WHATSAPP");
    await j.getByLabel("O que foi combinado").fill("Mensagem de 23/11.");
    await j.getByRole("button", { name: "Confirmar a assinatura" }).click();
    await expect(j.getByText("A assinatura deste escritório já foi confirmada. Recarregue a página para ver quem confirmou.")).toBeVisible();
  });

  test("prorrogar: os dois erros, o antes e o depois e o corpo enviado", async ({ page }) => {
    const pedidos = await simular(page, {
      ...rotas(bloco()),
      [`POST /v1/clientes/${RIBEIRO.id}/teste/prorrogar`]: { corpo: { versao: 4, teste: bloco() } },
    });
    await abrir(page);
    await page.getByRole("button", { name: "Prorrogar", exact: true }).click();
    const j = page.getByRole("dialog", { name: "Prorrogar o teste" });
    await expect(j.getByLabel("Novo último dia")).toBeFocused();
    await j.getByLabel("Novo último dia").fill(br(hoje));
    await j.getByRole("button", { name: "Prorrogar", exact: true }).click();
    await expect(j.getByText("Faltam duas informações.")).toBeVisible();
    await expect(j.getByText(/^Escolha um dia depois de .*, o último dia de hoje\.$/)).toBeVisible();
    await expect(j.getByText("Escreva o motivo. Toda prorrogação precisa de um.")).toBeVisible();
    await expect(j.getByLabel("Novo último dia")).toBeFocused();
    await semViolacoes(page);

    await j.getByLabel("Novo último dia").fill(br(dia(6)));
    await expect(j.getByText("Com a prorrogação")).toBeVisible();
    await expect(j.getByText(/· 12 dias$/)).toBeVisible();
    await j.getByLabel("Motivo").fill("Ficou sem internet na primeira semana.");
    await semViolacoes(page);
    await j.getByRole("button", { name: `Prorrogar até ${dm(dia(6))}` }).click();
    await expect(page.getByText(/^Teste prorrogado/)).toBeVisible();
    expect(pedidos.find((p) => p.metodo === "POST")?.corpo).toEqual({ versao: 3, fim: dia(6), motivo: "Ficou sem internet na primeira semana." });
  });

  test("prorrogar: a data recusada no servidor volta presa ao campo", async ({ page }) => {
    await simular(page, {
      ...rotas(bloco()),
      [`POST /v1/clientes/${RIBEIRO.id}/teste/prorrogar`]: { status: 422, corpo: { erro: { codigo: "VALIDATION_ERROR", detalhes: { motivo: "PRORROGAR_DATA", campos: ["fim"] } } } },
    });
    await abrir(page);
    await page.getByRole("button", { name: "Prorrogar", exact: true }).click();
    const j = page.getByRole("dialog", { name: "Prorrogar o teste" });
    await j.getByLabel("Novo último dia").fill(br(dia(6)));
    await j.getByLabel("Motivo").fill("Motivo.");
    await j.getByRole("button", { name: /^Prorrogar até/ }).click();
    await expect(j.getByText("Falta uma informação.")).toBeVisible();
    await expect(j.getByLabel("Novo último dia")).toHaveAttribute("aria-invalid", "true");
  });

  test("previsto: dispensar abre como alerta, com o foco em Cancelar, e manda o motivo", async ({ page }) => {
    const cedro = { ...CEDRO, funcoes: ["ADMINISTRACAO"], socios: [socio(2, "Renata Lima", as(dia(-12), "10:00"), null)] } as typeof RIBEIRO;
    const previsto = bloco({ situacao: "PREVISTO", primeiroAcessoEm: null, diaUm: null, inicio: null, fim: null, soConsultaDesde: null, totalDias: null, diaAtual: null,
      faltamDias: null, fimOriginal: null, prorrogado: null, seEntrarHojeVaiAte: dia(6), primeiroAcesso: null, socioDono: null, assinaturaPreparada: false, cobranca: null,
      avisosPrevistos: [], acoes: { prorrogar: false, liberar: false, dispensar: true, confirmar: false } });
    const pedidos = await simular(page, {
      ...rotas(previsto, { cliente: cedro, preparada: false }),
      [`POST /v1/clientes/${cedro.id}/teste/dispensar`]: { corpo: { versao: 4, teste: previsto } },
    });
    await abrir(page, cedro);
    await expect(page.getByRole("heading", { level: 2, name: "Previsto" })).toBeVisible();
    await expect(page.getByText("Renata Lima", { exact: false }).first()).toBeVisible();
    await expect(page.getByText("Ainda não preparada.")).toBeVisible();
    await semViolacoes(page);
    await page.getByRole("button", { name: "Dispensar o teste" }).click();
    const j = page.getByRole("alertdialog", { name: "Dispensar o teste da Cedro & Lima Advocacia?" });
    await expect(j.getByRole("button", { name: "Cancelar" })).toBeFocused();
    await semViolacoes(page);
    await j.getByRole("button", { name: "Dispensar o teste" }).click();
    await expect(j.getByText("Falta uma informação.")).toBeVisible();
    await j.getByLabel("Motivo").fill("Escritório piloto.");
    await j.getByRole("button", { name: "Dispensar o teste" }).click();
    await expect(page.getByText("Teste dispensado.")).toBeVisible();
    expect(pedidos.find((p) => p.metodo === "POST")?.corpo).toEqual({ versao: 3, motivo: "Escritório piloto." });
  });

  test("repetido: a faixa com o teste anterior e liberar, sem violações", async ({ page }) => {
    const rep = bloco({ situacao: "REPETIDO", inicio: null, fim: null, soConsultaDesde: null, totalDias: null, diaAtual: null, faltamDias: null, prorrogado: null,
      repetidoEm: as(dia(-1), "10:15"), primeiroAcesso: { em: as(dia(-1), "10:15"), porId: MARINA.pessoaId, por: "Henrique Moura" }, socioDono: null,
      testeAnterior: { escritorioId: "x", nome: "Angico Advocacia Trabalhista", inicio: "2026-09-07", fim: "2026-09-13", contratoFimEm: "2026-09-21" },
      assinaturaPreparada: false, cobranca: null, avisosPrevistos: [], acoes: { prorrogar: false, liberar: true, dispensar: true, confirmar: false } });
    const pedidos = await simular(page, {
      ...rotas(rep, { preparada: false }),
      [`POST /v1/clientes/${RIBEIRO.id}/teste/liberar`]: { corpo: { versao: 4, teste: bloco() } },
    });
    await abrir(page);
    await expect(page.getByRole("heading", { name: "Henrique Moura já teve um teste no T3jus" })).toBeVisible();
    await expect(page.getByText("sócio · teste de 07/09 a 13/09/2026 · encerrada em 21/09/2026")).toBeVisible();
    await semViolacoes(page);
    await page.getByRole("button", { name: "Liberar o teste" }).click();
    const j = page.getByRole("dialog", { name: "Liberar o teste repetido" });
    await expect(j.getByLabel("Motivo")).toBeFocused();
    await expect(j.getByText("Volta a gravar agora")).toBeVisible();
    await semViolacoes(page);
    await j.getByLabel("Motivo").fill("Outro escritório, outra sociedade.");
    await j.getByRole("button", { name: "Liberar o teste" }).click();
    await expect(page.getByText("Teste liberado.")).toBeVisible();
    expect(pedidos.find((p) => p.metodo === "POST")?.corpo).toEqual({ versao: 3, motivo: "Outro escritório, outra sociedade." });
  });

  test("acabou: a proposta de encerrar e os dias de só consulta, sem violações", async ({ page }) => {
    const acabou = bloco({ situacao: "ACABOU", inicio: dia(-9), fim: dia(-3), soConsultaDesde: dia(-2), diaAtual: null, faltamDias: null, diasSoConsulta: 3, fimOriginal: dia(-3),
      cobranca: { comecaEm: hoje, confirmada: false, primeiraCompetencia: "2026-12-01", primeiraEmitidaEm: hoje, primeiroVencimento: "2026-12-10" },
      avisosPrevistos: [
        { tipo: "TESTE_COMECOU", dia: dia(-9), sai: true, envio: { situacao: "ENVIADO", em: as(dia(-9), "14:20"), motivo: null } },
        { tipo: "TESTE_ACABANDO", dia: dia(-5), sai: true, envio: { situacao: "ENVIADO", em: as(dia(-5), "08:00"), motivo: null } },
        { tipo: "TESTE_ULTIMO_DIA", dia: dia(-3), sai: true, envio: { situacao: "DESCARTADO", em: as(dia(-2), "08:00"), motivo: "O dia do aviso passou sem o envio (a rotina ou o e-mail não saíram a tempo)" } },
        { tipo: "TESTE_ACABOU", dia: dia(-2), sai: true, envio: { situacao: "ENVIADO", em: as(dia(-2), "08:00"), motivo: null } },
      ] });
    await simular(page, rotas(acabou));
    await abrir(page);
    await expect(page.getByRole("heading", { name: /^O teste acabou em .* sem assinatura\. Proposta: encerrar como fim de contrato\.$/ })).toBeVisible();
    // F1.51 e F2.23 (D50.7): o botão abre a janela de encerrar direto, e o prazo dos Termos é o último dia + 30.
    await expect(page.getByRole("link", { name: "Encerrar o contrato" })).toHaveAttribute("href", `/clientes/${RIBEIRO.id}/contrato?encerrar=1`);
    await expect(page.locator(".tg-faixa .selo-atencao")).toHaveText(`Encerrar até ${br(dia(27))} · prazo dos Termos`);
    await expect(page.getByRole("button", { name: "Prorrogar e devolver a escrita" })).toBeVisible();
    await expect(page.getByText(/não saiu: o dia do aviso passou sem o envio/)).toBeVisible();
    await expect(page.getByText(`${dm(dia(-1))}: só consulta`)).toBeAttached();
    await semViolacoes(page);
  });

  // F2.23 (D50.7, b, c e d): o prazo dos Termos vencido, e o prazo na faixa do pedido "Quero assinar".
  const acabouEm = (fim: number, o: Record<string, unknown> = {}) =>
    bloco({ situacao: "ACABOU", inicio: dia(fim - 6), fim: dia(fim), soConsultaDesde: dia(fim + 1), diaAtual: null, faltamDias: null, diasSoConsulta: -fim,
      fimOriginal: dia(fim), avisosPrevistos: [], ...o });

  test("F2.23: prazo dos Termos vencido, a faixa fica urgente com os dias escritos, sem violações", async ({ page }) => {
    await simular(page, rotas(acabouEm(-31)));
    await abrir(page);
    await expect(page.getByRole("heading", { name: `O prazo dos Termos para encerrar passou em ${br(dia(-1))}. Encerre como fim de contrato.` })).toBeVisible();
    await expect(page.locator(".tg-faixa .selo-urgente")).toHaveText("Prazo vencido há 1 dia");
    await expect(page.locator(".tg-faixa")).toContainText("os Termos (5.4) pedem o encerramento em até 30 dias");
    await expect(page.getByRole("link", { name: "Encerrar o contrato" })).toHaveAttribute("href", `/clientes/${RIBEIRO.id}/contrato?encerrar=1`);
    await semViolacoes(page);
  });

  test("F2.23: com Quero assinar pendente, a faixa do pedido mostra o prazo, no prazo e vencido", async ({ page }) => {
    await simular(page, rotas(acabouEm(-3, { pedido: PEDIDO })));
    await abrir(page);
    await expect(page.locator(".tg-faixa .selo-atencao")).toHaveText(`Confirmar ou encerrar até ${br(dia(27))} · prazo dos Termos`);
    await expect(page.locator(".tg-faixa")).toContainText("Se não houver assinatura até o prazo, encerre como fim de contrato.");
    await semViolacoes(page);
  });

  test("F2.23: com Quero assinar pendente e o prazo vencido, confirmar ou encerrar hoje", async ({ page }) => {
    await simular(page, rotas(acabouEm(-32, { pedido: PEDIDO })));
    await abrir(page);
    await expect(page.locator(".tg-faixa .selo-urgente")).toHaveText(`Prazo dos Termos vencido em ${br(dia(-2))}`);
    await expect(page.locator(".tg-faixa")).toContainText("Confirme hoje com Marina Ribeiro ou encerre como fim de contrato: a guarda fica certa nos dois casos.");
    await semViolacoes(page);
  });

  test("Financeiro: confirma, mas não prorroga nem dispensa; vê o motivo", async ({ page }) => {
    await simular(page, rotas(bloco({ acoes: { prorrogar: false, liberar: false, dispensar: false, confirmar: true } }), { perm: FIN_PERM, sessao: FIN }));
    await abrir(page);
    await expect(page.locator(".tg-acoes").getByRole("button", { name: "Confirmar a assinatura" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Prorrogar", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Dispensar o teste" })).toHaveCount(0);
    await expect(page.getByText("Prorrogar, liberar e dispensar o teste é com a Administração, sempre com motivo.")).toBeVisible();
    await semViolacoes(page);
  });

  test("Implantação: vê o teste sem valores e sabe com quem fica cada ação", async ({ page }) => {
    await simular(page, rotas(bloco({ acoes: { prorrogar: false, liberar: false, dispensar: false, confirmar: false } }), { perm: ["console.ficha.ver", "console.teste.ver"], valores: false }));
    await abrir(page);
    await expect(page.getByText("Confirmar a assinatura é com a Administração ou o Financeiro.")).toBeVisible();
    await expect(page.locator(".tg-quadro").getByRole("button")).toHaveCount(0);
    await semViolacoes(page);
  });
});

test.describe("Console: o teste no histórico e nas notas", () => {
  const ev = (id: number, acao: string, dados: Record<string, unknown>, em: string, autor: { id: string; nome: string } | null = null, interno = true) =>
    ({ id, ocorridoEm: em, autor, acao, entidade: "testes_gratis", entidadeId: "t", dados, interno });
  test("as frases do teste, com o ponto do sistema, sem violações", async ({ page }) => {
    await simular(page, rotas(bloco({ pedido: PEDIDO }), {}, {
      [`/v1/clientes/${RIBEIRO.id}/historico`]: { corpo: { eventos: [
        ev(4, "teste.quer_assinar", { situacao: "EM_TESTE", fim: dia(1), com_recado: false }, as(dia(-1), "16:20"), { id: MARINA.pessoaId, nome: MARINA.nome }),
        ev(3, "teste.aviso_enviado", { tipo: "TESTE_ACABANDO", fim: dia(1), pessoa_id: MARINA.pessoaId }, as(dia(-1), "08:00")),
        ev(2, "teste.aviso_enviado", { tipo: "TESTE_COMECOU", fim: dia(1), pessoa_id: MARINA.pessoaId }, as(dia(-5), "23:40")),
        ev(1, "teste.comecou", { inicio: dia(-5), fim: dia(1), origem: "PRIMEIRO_ACESSO" }, as(dia(-5), "23:40"), { id: MARINA.pessoaId, nome: MARINA.nome }, false),
      ] } },
    }));
    await abrir(page, RIBEIRO, "historico");
    await expect(page.getByText("apertou “Quero assinar”, pelo Portal")).toBeVisible();
    await expect(page.getByText("mandou o aviso do dia 5 a Marina Ribeiro, por e-mail e no sino")).toBeVisible();
    await expect(page.getByText("começou o teste grátis no primeiro acesso de Marina Ribeiro")).toBeVisible();
    await expect(page.locator(".eventos .pto.fc-sis")).toHaveCount(3);
    await expect(page.getByText("o teste grátis (começo, avisos, pedido para assinar", { exact: false })).toBeVisible();
    await semViolacoes(page);
  });

  test("F1.52: o dia 8 na ordem do desenho e a assinatura preparada", async ({ page }) => {
    await simular(page, rotas(bloco({ pedido: PEDIDO }), {}, {
      // Como o servidor manda (por id): o "só consulta" (id 4) foi gravado às 8h com a hora da 0h.
      [`/v1/clientes/${RIBEIRO.id}/historico`]: { corpo: { eventos: [
        ev(6, "teste.aviso_enviado", { tipo: "TESTE_ACABOU", fim: dia(-1), pessoa_id: MARINA.pessoaId }, as(dia(0), "08:00")),
        ev(5, "teste.sino_equipe", { tipo: "TESTE_ACABOU", fim: dia(-1), pessoas: 2, proposta: "ENCERRAR" }, as(dia(0), "08:00")),
        ev(4, "teste.acabou", { inicio: dia(-7), fim: dia(-1), so_consulta_desde: dia(0) }, as(dia(0), "00:00")),
        ev(3, "teste.quer_assinar", { situacao: "ACABOU", fim: dia(-1), com_recado: false }, as(dia(0), "07:10"), { id: MARINA.pessoaId, nome: MARINA.nome }),
        ev(2, "teste.aviso_enviado", { tipo: "TESTE_ACABANDO", fim: dia(-1), pessoa_id: MARINA.pessoaId, assinatura_preparada: true, faltam_dias: 3 }, as(dia(-3), "08:00")),
        ev(1, "teste.assinatura_preparada", { plano: "Escritório", dia: 10, forma: "PIX" }, as(dia(-4), "11:30"), { id: "carol", nome: "Carol Andrade" }),
      ] } },
    }));
    await abrir(page, RIBEIRO, "historico");
    const hoje = page.locator(".eventos-dia").first().locator(".eventos > li");
    await expect(hoje).toHaveCount(4);
    await expect(hoje.nth(0)).toContainText("mandou o aviso do fim do teste");
    await expect(hoje.nth(1)).toContainText("avisou a Administração e a Implantação no sino");
    await expect(hoje.nth(2)).toContainText("apertou “Quero assinar”");
    await expect(hoje.nth(3)).toContainText(`deixou o Portal da ${RIBEIRO.nome} só para consulta`);
    await expect(hoje.nth(3).locator("time")).toHaveText("0h00");
    await expect(page.getByText("Faltam 3 dias. A assinatura já estava preparada.")).toBeVisible();
    await expect(page.getByText("Plano Escritório, todo dia 10, Pix. Ainda sem confirmação.")).toBeVisible();
    await semViolacoes(page);
  });

  test("notas: o teste não escreve notas", async ({ page }) => {
    await simular(page, rotas(bloco()));
    await abrir(page, RIBEIRO, "notas");
    await expect(page.getByText("O teste não escreve notas. O motivo de prorrogar, liberar, dispensar e confirmar a assinatura fica no Histórico, com o nome de quem fez.")).toBeVisible();
    await semViolacoes(page);
  });
});
