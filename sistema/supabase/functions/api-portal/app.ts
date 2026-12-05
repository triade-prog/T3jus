// API do Portal do advogado. Login (F0.6) e escolha do escritório na sessão (F0.3):
// o navegador nunca manda o escritório nas chamadas; ele vem da sessão, conferida no banco.

import type { MiddlewareHandler } from "hono";
import {
  areasSchema, assinaPorSiSchema, dadosDocumentoSchema, dadosEscritorioSchema, mudarOabSchema, oabSchema, removerOabSchema, type ContaPortal, type FichaPessoaEquipe, buscaClientesSchema, cadastrarClienteSchema, CAMPOS_CLIENTE_BANCO, convidarEquipeSchema, COOKIES_PORTAL, editarClienteSchema, ErroDominio,
  escolherEscritorioSchema, inativarClienteSchema, reativarClienteSchema, registrarAtendimentoSchema, retirarEquipeSchema,
  cancelarCompromissoSchema, type ContatoDaConversa, dadosCompromissoSchema, editarCompromissoSchema, periodoAgendaSchema, type Agenda, type FichaCompromisso, type CasoDoCompromisso,
  dadosPropostaSchema, editarPropostaSchema, respostaPropostaSchema, versaoSchema, PERIODOS_COMERCIAL, encerrarFunilSchema, type SaidaFunil, type ClienteFunil,
  type Retornos, type ListaPropostas, type FichaProposta, type Funil, type OrigemContatos,
  baseMesSchema, dadosContratoSchema, editarContratoSchema, encerrarContratoSchema, MOSTRAR_CONTRATOS, MOSTRAR_PROPOSTAS,
  type FichaContrato, type HonorariosContratos, type PedidoContrato, type ReciboParaImprimir, type ListaContratos, type PropostaParaContrato,
  anotarCobrancaSchema, FORMAS_PAGAMENTO, MOSTRAR_RECEBER, MOSTRAR_PAGAR, lancarContaSchema, contaPagaSchema, contaReembolsadaSchema, mudarRecorrenciaSchema, type ListaRecorrencias, type FichaRecorrencia, type RecorrenciaMudada, type ListaPagar, type ContaPagar, type ParaAdiantar, type AcertoCaso, registrarRecebimentoSchema, lancarExitoSchema, naoCobrarExitoSchema, type ExitosParaConferir, type ExitoParaConferir, type ParcelaLinha,
  propostaRepasseSchema, textoPrestacaoContas, type Levantamento, registrarLevantamentoSchema, destinacaoFeitaSchema, destinacaoDispensarSchema, anotarAtrasoSchema, prazoRepasseSchema, registrarRequisicaoSchema, dataRequisicaoSchema, type RequisicaoACaminho,
  type ListaRepasses, type FichaRepasse, type PropostaRepasse, type Destinacao,
  exportarSchema, enviarContadorSchema, salvarAjustesSchema, corrigirAberturaSchema, definirMetaSchema,
  registrarEmprestimoSchema, devolucaoEmprestimoSchema, motivoEmprestimoSchema,
  type Emprestimo, type EmprestimoRegistrado, type FichaEmprestimo, type DevolucaoRegistrada,
  type AjustesFinanceiro, type EnvioContador, type MetasReceita, type ResumoFinanceiro, type CaixaFinanceiro, type PreviaExportacao, type DadosExportacao,
  type ListaReceber, type ParcelasContrato, type FechamentoNoContrato, type RecebimentoRegistrado,
  criarCasoSchema, editarCasoSchema, mudarEtapaSchema, filtroCasosSchema, clienteDoCasoSchema, digitosCnj,
  type ListaCasos, type FichaCaso, type OpcoesCaso, MOSTRAR_PRAZOS, VISOES_TAREFAS, prazoSchema, tarefaSchema, editarPrazoSchema, editarTarefaSchema, concluirTarefaSchema,
  type ListaPrazos, type ListaTarefas, type MensagemAviso, pedirDocumentoSchema, iniciarDocumentoCasoSchema, type DocumentoFaltando, type DocumentoDoCaso, etapaSchema, moverEtapaSchema, removerEtapaSchema, peticaoSchema, type EtapasEscritorio, type Etapa, type RespostaPeticoes,
  ajustarAvisoSchema, aprovarTextoSchema, criarAutomacaoSchema, desligarAutomacaoSchema, ligarAutomacaoSchema, salvarAutomacaoSchema,
  semAvisosSchema, avisosLidosSchema, type AvisosDoCliente, type ListaAvisosSino, simularAutomacaoSchema, simularFluxo, sugerirMudancaSchema, pedirIaSchema, type DadosSimulacao, type ListaAutomacoes, type ListaAvisosAutomaticos, type PaginaAutomacao,
  conferirNumeroSchema, desligarWhatsappSchema, ligarIaSchema, pausarIaSchema, rascunhoLigacaoSchema,
  respostaIaSchema, salvarIaSchema, situacaoRespostaSchema, telefoneE164, testarIaSchema, type ClienteTesteIa, type ContextoIa, AVISOS_WHATSAPP, type PaginaIa, type PaginaWhatsapp,
  devolverConversaSchema, enviarConversaSchema, passarConversaSchema, versaoConversaSchema, FILTROS_CONVERSA, type Conversa, type ListaConversas,
  colunasImportacaoSchema, tirarMetaSchema, VALIDADE_LINK_PASTA_S, decidirImportacaoSchema, desfazerImportacaoSchema, enviarImportacaoSchema, ErroArquivo, filtroLinhasSchema, importarSchema, arquivadosImportacaoSchema, filtroLancamentosSchema,
  LIMITE_ARQUIVO_BYTES, LIMITE_BACKUP_LINHAS, lerPlanilha, MODELOS, prepararAbas, backupLidoSchema, descomprimirJson, type AbaLida, type AbaParaOBanco, ligacaoImportacaoSchema, linhaImportacaoSchema, type Importacao, type LinhaPrevia, type LinhasFora,
  type FinanceiroAnterior, type OrigemImportacao, type ParesImportacao, type PlanoDesfazer, type PreviaImportacao, type ResumoPrevia,
  exportarRelatorioSchema, periodoRelatorioSchema, type DadosRelatorioExportado, type RelatorioAreas, type RelatorioCliente, type RelatorioClientes,
  type RelatorioResponsaveis, type ResumoRelatorio,
  deInicioSchema, responsavelRepasseSchema, type InicioContratos, type InicioFinanceiro, type InicioJuridico, type ResumoInicio, type AudienciasInicio,
  arquivarLgpdSchema, contatosInicioSchema, excluirDadosSchema, pedirExclusaoSchema, recusarExclusaoSchema,
  type Atendimento, type DatasContrato, type ContatosDoInicio, type DadosCliente, type PedidoExclusao, type ExclusaoFeita, type FichaCliente, type ListaClientes, type PessoaEquipePortal, type PossivelDuplicado,
  abrirCasoDoContratoSchema, assinaturaComCasoSchema, type AssinaturaComCaso, type ContratosSemCaso, type OpcoesCasoContrato,
  encerrarCasoSchema,
  filtroLembretesSchema, pedidoDispensaSchema, registrarResultadoSchema, type ListaLembretes, type MudancaLembrete, type ResumoLembretes,
  diaBrasilia,
  queroAssinarSchema, FRASE_ACEITE_ASSINATURA, type DocumentosVigentes,
} from "@t3jus/domain";
import type { Context } from "hono";
import type { AdminAuth } from "../_shared/auth.ts";
import { entregarWhatsapp, type EntregaWhatsapp } from "./envio_whatsapp.ts";
import { criarApp } from "../_shared/app.ts";
import { VALIDADE_LEITURA_S, type Arquivos } from "../_shared/arquivos.ts";
import { baixarCarneCobranca, baixarDocumentoCobranca, type DocumentoCarne, type DocumentoCobranca } from "../_shared/cobranca_pdf.ts";
import { criarSessao, funcaoNaoExiste, type DepsSessao, type VarsSessao } from "../_shared/sessao.ts";
import { lerCorpo } from "../_shared/validar.ts";
import { ipDaChamada, navegadorDaChamada } from "../_shared/repasse.ts";
import { rotasPeticoes } from "./peticoes.ts";
import { rotasDocumentos } from "./documentos.ts";
import { rotasDocumentosPessoais } from "./documentos_pessoais.ts";
import { rotasCarne } from "./carne.ts";
import { rotasAnexos } from "./anexos.ts";
import { garantirPasta, linksDaPasta, rotasPastaContador } from "./pasta_contador.ts";
import { logoDoRecibo, nomeDoPdfRecibo, pdfDoRecibo } from "./recibo_pdf.ts";
import { rotasContratosOab } from "./contratos_oab.ts";
import { rotasPropostaDocx } from "./proposta_docx.ts";
import { rotasPagoAntesLogo } from "./pago_antes_logo.ts";
import { rotasBaixaParcela } from "./baixa_parcela.ts";
import { rotasReforma } from "./reforma.ts";
import { planejarResposta } from "../_shared/atendimento.ts";
import { montarSugestao } from "../_shared/montar_fluxo.ts";
import type { Cerebro } from "../_shared/ia.ts";
import { exportacaoContador, type Emails } from "../_shared/email.ts";

export type VarsPortal = { Variables: VarsSessao["Variables"] & { escritorioId: string } };

interface EscritorioDaPessoa {
  escritorio_id: string;
  nome: string;
  funcoes: string[];
}

interface LinhaEscolha {
  encerramento: DatasContrato | null;
  escritorio_id: string;
  nome: string;
  cidade: string | null;
  uf: string | null;
  ultima_entrada: string | null;
}

export interface DepsPortal extends DepsSessao {
  /** Endereço do Portal (links de senha e convite da equipe). */
  urlApp: string;
  /** Convites da equipe do escritório (PA-02): conta própria no Auth, e-mail só lá. */
  admin: AdminAuth;
  /** Storage dos documentos dos casos (EX-05), no bucket documentos-portal. */
  arquivos: Arquivos;
  /** O modelo da IA do escritório (F3.53); nulo enquanto o servidor não tem a chave. */
  ia?: Cerebro | null;
  /** E-mails do sistema pelo Resend (F3.50: a exportação ao contador); sem a chave, o envio falha e fica registrado. */
  emails?: Emails;
  /** Entrega da fila do WhatsApp pela Meta (F0.21); sem ela (WHATSAPP_ENVIO desligado), a fila espera. */
  whatsapp?: EntregaWhatsapp | null;
}

interface LinhaHistoricoEquipe {
  id: number;
  ocorrido_em: string;
  autor_id: string | null;
  autor_nome: string | null;
  acao: string;
  entidade_id: string | null;
  dados: Record<string, unknown>;
  pessoa_nome: string | null;
  para_nome: string | null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Id de rota: fora do formato, responde como não encontrado. */
function idDaRota(c: Context, nome: string): string {
  const id = c.req.param(nome);
  if (!id || !UUID.test(id)) throw new ErroDominio("NOT_FOUND");
  return id.toLowerCase();
}

export function criarApiPortal(segredo: string | undefined, deps: DepsPortal) {
  const app = criarApp<VarsPortal>("api-portal", segredo);
  const sessao = criarSessao(
    { sistema: "portal", cookie: COOKIES_PORTAL.sessao, cookieLink: COOKIES_PORTAL.link, autenticadorObrigatorio: false, funcaoAcesso: "acesso_portal", funcaoContexto: "acesso_portal_sessao", urlApp: deps.urlApp },
    deps,
  );

  app.get("/v1/saude", (c) => c.json({ ok: true, servico: "api-portal" }));
  sessao.rotas(app);

  // F0.21: a rotina do banco (a cada minuto) chama esta rota quando há mensagem do WhatsApp
  // pronta para sair por um número da Meta. Ela só manda o que o banco já decidiu (a fila),
  // então não pede sessão (o repasse confere o segredo). Desligada, nada sai e nada muda.
  app.post("/v1/rotina/whatsapp-envios", async (c) => {
    if (!deps.whatsapp) return c.json({ ligado: false, enviadas: 0, novamente: 0, falhas: 0 });
    return c.json({ ligado: true, ...(await entregarWhatsapp(deps.banco, deps.arquivos, deps.whatsapp)) });
  });

  for (const rota of ["/v1/sessao", "/v1/sessao/*", "/v1/escritorio", "/v1/escritorio/*"]) app.use(rota, sessao.exigirSessao);

  // Quem está logado, os escritórios dele e o escolhido nesta sessão.
  app.get("/v1/sessao", async (c) => {
    const s = c.get("sessao");
    const [escritorios, atual] = await Promise.all([
      deps.banco.rpc<EscritorioDaPessoa[]>("meus_escritorios", { p_pessoa: s.pessoaId }),
      escritorioDaSessao(c, deps),
    ]);
    return c.json({
      pessoaId: s.pessoaId,
      escritorioAtual: atual,
      escritorios: escritorios.map((x) => ({ id: x.escritorio_id, nome: x.nome, funcoes: x.funcoes })),
    });
  });

  // Escolha do escritório (tela aprovada): do último usado ao mais antigo, com a cidade.
  app.get("/v1/sessao/escolha", async (c) => {
    const s = c.get("sessao");
    const linhas = await deps.banco.rpc<LinhaEscolha[]>("escritorios_para_escolher", { p_pessoa: s.pessoaId });
    return c.json({
      email: s.email,
      escritorios: linhas.map((x) => ({ id: x.escritorio_id, nome: x.nome, cidade: x.cidade, uf: x.uf, ultimaEntrada: x.ultima_entrada, encerramento: x.encerramento })),
    });
  });

  app.put("/v1/sessao/escritorio", async (c) => {
    const s = c.get("sessao");
    const { escritorioId } = await lerCorpo(c, escolherEscritorioSchema);
    await deps.banco.rpc("escolher_escritorio", { p_pessoa: s.pessoaId, p_sessao: s.sessaoId, p_escritorio: escritorioId });
    return c.json({ escritorioAtual: escritorioId });
  });

  // As versões em vigor dos Termos e da Política (F2.29, SC-04): a janela "Quero assinar" monta os
  // links e a linha "Em vigor" por elas e as devolve no pedido. Com sessão e sem escritório, porque
  // não dependem dele (revisão do plano, mudança 1).
  app.get("/v1/sessao/documentos", async (c) => c.json(await deps.banco.rpc<DocumentosVigentes>("documentos_vigentes", {})));

  // O escritório em que a pessoa está agora: o escolhido na sessão, ainda com vínculo ativo.
  for (const rota of ["/v1/escritorio", "/v1/escritorio/*"]) app.use(rota, exigirEscritorio(deps));
  // O escritório da sessão, com o que a moldura precisa: as áreas da pessoa e se ela é o
  // sócio dono (PA-01, PA-02), e a ficha só para leitura.
  app.get("/v1/escritorio", async (c) => {
    const id = c.get("escritorioId");
    const pessoaId = c.get("sessao").pessoaId;
    // F3.136: as três juntas, sem fila. O erro sai na mesma ordem de antes: a lista, depois o
    // escritório fora dela (ESCRITORIO_REQUIRED) e só então a ficha ou a cobrança.
    const [lista, ficha, cobrancaR, testeR] = await Promise.allSettled([
      deps.banco.rpc<EscritorioDaPessoa[]>("meus_escritorios", { p_pessoa: pessoaId }),
      deps.banco.rpc<Record<string, unknown>>("portal_escritorio", { p_pessoa: pessoaId, p_escritorio: id }),
      // F1.18 (CO-06): as faixas de atraso (só o sócio dono) e de só consulta (todos).
      deps.banco.rpc<Record<string, unknown>>("portal_cobranca", { p_pessoa: pessoaId, p_escritorio: id }),
      // F1.33 (CO-09): a faixa do teste grátis (todos) e "Quero assinar" (só o sócio).
      deps.banco.rpc<Record<string, unknown> | null>("portal_teste", { p_pessoa: pessoaId, p_escritorio: id }),
    ]);
    if (lista.status === "rejected") throw lista.reason;
    const escritorios = lista.value;
    const atual = escritorios.find((x) => x.escritorio_id === id);
    if (!atual) throw new ErroDominio("ESCRITORIO_REQUIRED");
    if (ficha.status === "rejected") throw ficha.reason;
    if (cobrancaR.status === "rejected") throw cobrancaR.reason;
    if (testeR.status === "rejected") throw testeR.reason;
    const dados = ficha.value;
    const cobranca = { ...cobrancaR.value, teste: testeR.value };
    return c.json({ ...dados, cobranca, id, nome: atual.nome, funcoes: atual.funcoes, outrosEscritorios: escritorios.length - 1 });
  });

  // Dados do escritório para os documentos (PA-07): só a sócia dona grava; o banco confere.
  app.put("/v1/escritorio/dados", async (c) => {
    const { versao, ...d } = await lerCorpo(c, dadosEscritorioSchema);
    const pessoaId = c.get("sessao").pessoaId;
    const id = c.get("escritorioId");
    const dados = await deps.banco.rpc<Record<string, unknown>>("portal_escritorio_dados_salvar", { p_pessoa: pessoaId, p_escritorio: id, p_versao: versao, p_dados: d });
    return c.json({ documentos: dados.documentos, versao: dados.versao, dadosMudados: dados.dadosMudados });
  });
  // Advogados nos documentos (PA-07, pergunta 5): a lista para todos; os dados de cada um só para si e para a sócia dona.
  app.get("/v1/escritorio/advogados", async (c) =>
    c.json(await deps.banco.rpc("portal_escritorio_advogados", { p_pessoa: c.get("sessao").pessoaId, p_escritorio: c.get("escritorioId") })));

  // Escritório › Implantação e "Seu treino" no Início (F1.48, CO-08): o escritório é sempre o da
  // sessão; o banco devolve a folha só aos sócios e a cada pessoa só o próprio treino, sem valores.
  app.get("/v1/escritorio/implantacao", async (c) =>
    c.json(await deps.banco.rpc("portal_implantacao", { p_pessoa: c.get("sessao").pessoaId, p_escritorio: c.get("escritorioId") })));

  // Escritório › Plano e faturas (F1.18, CO-06): só o sócio dono; o banco confere. Com o teste
  // grátis (F1.33, CO-09): o teste, o pedido e a primeira fatura antes da assinatura.
  app.get("/v1/escritorio/faturas", async (c) => {
    const quem = { p_pessoa: c.get("sessao").pessoaId, p_escritorio: c.get("escritorioId") };
    const plano = await deps.banco.rpc<Record<string, unknown>>("portal_plano_faturas", quem);
    return c.json({ ...plano, teste: await deps.banco.rpc("portal_teste", quem) });
  });
  // "Quero assinar" (F1.33, CO-09): só o sócio, com o escritório da sessão. Uma vez só: repetir
  // devolve o mesmo pedido. Não muda a trava do dia 8 nem a cobrança.
  app.post("/v1/escritorio/assinatura/quero-assinar", async (c) => {
    const d = await lerCorpo(c, queroAssinarSchema);
    // F2.29 (SC-04): as versões que a janela mostrou e a frase da caixa, que vem do servidor (nunca do
    // corpo). Sem conferência aqui: não há senha a proteger, e o banco confere ao gravar o aceite
    // (TERMOS_DESATUALIZADOS, com as versões em vigor no detalhe).
    return c.json(await deps.banco.rpc("portal_quero_assinar", {
      p_pessoa: c.get("sessao").pessoaId, p_escritorio: c.get("escritorioId"),
      // F2.30: o endereço de rede e o navegador do repasse vão ao aceite (a 1212 repassa p_dados - 'recado').
      p_dados: {
        recado: d.recado ?? null, versaoTermos: d.versaoTermos, versaoPrivacidade: d.versaoPrivacidade, frase: FRASE_ACEITE_ASSINATURA,
        ip: ipDaChamada(c.req.raw.headers), navegador: navegadorDaChamada(c.req.raw.headers),
      },
    }));
  });

  // O PDF da fatura e o recibo do T3jus (F1.21): só o sócio dono, e só com os dados do T3jus completos.
  for (const [rota, recibo] of [["pdf", false], ["recibo", true]] as const) {
    app.get(`/v1/escritorio/faturas/:fatura/${rota}`, async (c) => {
      const d = await deps.banco.rpc<DocumentoCobranca>("portal_plano_faturas_documento", {
        p_pessoa: c.get("sessao").pessoaId, p_escritorio: c.get("escritorioId"), p_fatura: idDaRota(c, "fatura"), p_recibo: recibo,
      });
      return c.json(await baixarDocumentoCobranca(deps.arquivos, c.get("escritorioId"), d, recibo));
    });
  }
  // O carnê da assinatura do T3jus em PDF (F1.21; o carnê dos clientes do escritório é outro): só o sócio dono, com o meio de pagamento ligado e os dados do T3jus.
  app.get("/v1/escritorio/assinatura/carnes/:carne/pdf", async (c) => {
    const d = await deps.banco.rpc<DocumentoCarne>("portal_plano_faturas_carne_documento", {
      p_pessoa: c.get("sessao").pessoaId, p_escritorio: c.get("escritorioId"), p_carne: idDaRota(c, "carne"),
    });
    return c.json(await baixarCarneCobranca(deps.arquivos, c.get("escritorioId"), d));
  });

  // Equipe do escritório (PA-02): só o sócio dono. O banco confere em cada chamada.
  const quem = (c: Context<VarsPortal>) => ({ p_pessoa: c.get("sessao").pessoaId, p_escritorio: c.get("escritorioId") });

  app.get("/v1/escritorio/equipe", async (c) => {
    const pessoas = await deps.banco.rpc<Omit<PessoaEquipePortal, "email">[]>("portal_equipe", quem(c));
    const comEmail: PessoaEquipePortal[] = await Promise.all(pessoas.map(async (p) => ({ ...p, email: await deps.admin.emailDe(p.pessoaId) })));
    return c.json({ pessoas: comEmail });
  });

  // Convidar (PT-20): a permissão é conferida antes de a conta nascer no Auth.
  app.post("/v1/escritorio/equipe", async (c) => {
    const d = await lerCorpo(c, convidarEquipeSchema);
    await deps.banco.rpc("portal_equipe", quem(c));
    // Nos 30 dias só de consulta (F0.14), o convite nem chega a criar a conta no Auth.
    await deps.banco.rpc("portal_exigir_escrita", quem(c));
    if (!(await deps.banco.rpc<boolean>("limite_contar", { p_tipo: "convite", p_chave: c.get("sessao").pessoaId }))) throw new ErroDominio("RATE_LIMITED");
    const conta = await deps.admin.convidar(d.email, `${deps.urlApp}/criar-senha`);
    const vinculoId = await deps.banco.rpc<string>("portal_convidar", {
      ...quem(c), p_convidado: conta.userId, p_nome: d.nome, p_areas: d.areas, p_oab: d.oab ?? null,
    });
    return c.json({ vinculoId, contaNova: conta.contaNova }, 201);
  });

  app.put("/v1/escritorio/equipe/:vinculo/areas", async (c) => {
    const d = await lerCorpo(c, areasSchema);
    const areas = await deps.banco.rpc<string[]>("portal_mudar_areas", { ...quem(c), p_vinculo: idDaRota(c, "vinculo"), p_areas: d.areas });
    return c.json({ areas });
  });

  // Reenviar o convite de quem ainda não criou a senha: o link antigo deixa de valer.
  app.post("/v1/escritorio/equipe/:vinculo/reenviar", async (c) => {
    const vinculo = idDaRota(c, "vinculo");
    await deps.banco.rpc("portal_exigir_escrita", quem(c));
    if (!(await deps.banco.rpc<boolean>("limite_contar", { p_tipo: "convite", p_chave: c.get("sessao").pessoaId }))) throw new ErroDominio("RATE_LIMITED");
    const membro = await deps.banco.rpc<string>("portal_reenviar_convite", { ...quem(c), p_vinculo: vinculo });
    const email = await deps.admin.emailDe(membro);
    if (!email) throw new ErroDominio("NOT_FOUND");
    return c.json({ enviado: await deps.admin.reenviarConvite(email, `${deps.urlApp}/criar-senha`) });
  });

  // A ficha da pessoa e a OAB (EX-12): só a sócia dona. O e-mail vem do Auth.
  app.get("/v1/escritorio/equipe/pessoas/:pessoa", async (c) => {
    const ficha = await deps.banco.rpc<Omit<FichaPessoaEquipe, "email">>("portal_equipe_pessoa", { ...quem(c), p_alvo: idDaRota(c, "pessoa") });
    return c.json({ ...ficha, email: await deps.admin.emailDe(ficha.pessoaId) });
  });

  app.post("/v1/escritorio/equipe/pessoas/:pessoa/oab", async (c) => {
    const d = await lerCorpo(c, oabSchema);
    return c.json(await deps.banco.rpc("portal_oab_incluir", { ...quem(c), p_alvo: idDaRota(c, "pessoa"), p_dados: d }), 201);
  });

  app.put("/v1/escritorio/equipe/oab/:id", async (c) => {
    const { versao, ...d } = await lerCorpo(c, mudarOabSchema);
    return c.json(await deps.banco.rpc("portal_oab_mudar", { ...quem(c), p_inscricao: idDaRota(c, "id"), p_versao: versao, p_dados: d }));
  });

  app.post("/v1/escritorio/equipe/oab/:id/remover", async (c) => {
    const { versao } = await lerCorpo(c, removerOabSchema);
    return c.json(await deps.banco.rpc("portal_oab_remover", { ...quem(c), p_inscricao: idDaRota(c, "id"), p_versao: versao }));
  });

  // Sua conta (decisão 7 da OAB): só a pessoa da sessão, sem pessoa na rota.
  app.get("/v1/escritorio/conta", async (c) => {
    const conta = await deps.banco.rpc<Omit<ContaPortal, "email">>("portal_conta", quem(c));
    return c.json({ ...conta, email: await deps.admin.emailDe(conta.pessoaId) });
  });

  // Os dados para os documentos (EX-15): a própria pessoa, sem pessoa na rota; a sócia dona, na Equipe.
  app.get("/v1/escritorio/conta/dados", async (c) => c.json(await deps.banco.rpc("portal_conta_dados", quem(c))));
  app.put("/v1/escritorio/conta/dados", async (c) => {
    const { versao, ...d } = await lerCorpo(c, dadosDocumentoSchema);
    return c.json(await deps.banco.rpc("portal_conta_dados_salvar", { ...quem(c), p_versao: versao, p_dados: d }));
  });
  app.get("/v1/escritorio/equipe/pessoas/:pessoa/dados", async (c) =>
    c.json(await deps.banco.rpc("portal_equipe_pessoa_dados", { ...quem(c), p_alvo: idDaRota(c, "pessoa") })));
  app.put("/v1/escritorio/equipe/pessoas/:pessoa/dados", async (c) => {
    const { versao, ...d } = await lerCorpo(c, dadosDocumentoSchema);
    return c.json(await deps.banco.rpc("portal_equipe_pessoa_dados_salvar", { ...quem(c), p_alvo: idDaRota(c, "pessoa"), p_versao: versao, p_dados: d }));
  });

  // Quem foi retirado e quando a entrada some (F0.14, filtro "Retiradas" da Equipe).
  app.get("/v1/escritorio/equipe/retiradas", async (c) => {
    const pessoas = await deps.banco.rpc<{ pessoaId: string; saida: { entradaApagadaEm?: string } | null }[]>("portal_equipe_retiradas", quem(c));
    // Entrada apagada (90 dias sem acesso): o e-mail foi junto.
    return c.json({
      pessoas: await Promise.all(pessoas.map(async (p) => ({ ...p, email: p.saida?.entradaApagadaEm ? null : await deps.admin.emailDe(p.pessoaId) }))),
    });
  });

  // Retirar (PT-21, EX-10): quem já entrou passa o que era dela para alguém da equipe.
  app.post("/v1/escritorio/equipe/:vinculo/retirar", async (c) => {
    const d = await lerCorpo(c, retirarEquipeSchema);
    const r = await deps.banco.rpc<{ versao: number; passouPara?: string }>("portal_retirar", {
      ...quem(c), p_vinculo: idDaRota(c, "vinculo"), p_versao: d.versao, p_passar_para: d.passarPara,
    });
    return c.json(r);
  });

  app.get("/v1/escritorio/equipe/historico", async (c) => {
    const antes = Number(c.req.query("antes"));
    const limite = Number(c.req.query("limite"));
    const linhas = await deps.banco.rpc<LinhaHistoricoEquipe[]>("portal_historico_equipe", {
      ...quem(c),
      p_antes: Number.isInteger(antes) && antes > 0 ? antes : null,
      p_limite: Number.isInteger(limite) && limite > 0 ? Math.min(limite, 200) : 50,
    });
    return c.json({
      eventos: linhas.map((l) => ({
        id: l.id, ocorridoEm: l.ocorrido_em, autor: l.autor_id ? { id: l.autor_id, nome: l.autor_nome } : null,
        acao: l.acao, entidadeId: l.entidade_id, dados: l.dados, pessoa: l.pessoa_nome, passouPara: l.para_nome,
      })),
    });
  });

  // Exportação completa do escritório (PT-15): só o sócio, só o escritório da sessão. O que
  // sai é o que o inventário de dados marca para exportar (PT-11); a exportação fica no histórico.
  app.post("/v1/escritorio/exportacao", async (c) => {
    const id = c.get("escritorioId");
    const dados = await deps.banco.rpc<Record<string, unknown>>("exportar_escritorio", { p_pessoa: c.get("sessao").pessoaId, p_escritorio: id });
    // O geradoEm é um timestamptz (a sessão do banco está em UTC): o nome leva o dia de Brasília (F3.182).
    const dia = diaBrasilia(String(dados.geradoEm ?? "")) || "dados";
    c.header("Content-Disposition", `attachment; filename="t3jus-exportacao-${dia}.json"`);
    c.header("Cache-Control", "no-store");
    return c.json(dados);
  });

  // ---------------------------------------------------------------------------------------
  // Clientes (AP-01, AP-02, AP-04, AP-06). Todos da equipe abrem a lista e a ficha; o banco
  // tira a origem, o próximo contato e os atendimentos de quem não tem a área Comercial.

  app.get("/v1/escritorio/clientes", async (c) => {
    const r = buscaClientesSchema.safeParse({ q: c.req.query("q"), situacao: c.req.query("situacao") || undefined, vencidos: c.req.query("vencidos") });
    if (!r.success) throw new ErroDominio("VALIDATION_ERROR", { campos: [...new Set(r.error.issues.map((i) => String(i.path[0] ?? "")))] });
    const lista = await deps.banco.rpc<ListaClientes>("portal_clientes", {
      ...quem(c), p_termo: r.data.q || null, p_situacao: r.data.situacao, p_vencidos: r.data.vencidos,
    });
    return c.json(lista);
  });

  // Possível duplicado: mesmo CPF, CNPJ ou telefone. É aviso, não bloqueio.
  app.get("/v1/escritorio/clientes/duplicados", async (c) => {
    const ignorar = c.req.query("ignorar");
    const duplicados = await deps.banco.rpc<PossivelDuplicado[]>("portal_clientes_duplicados", {
      ...quem(c),
      p_documento: (c.req.query("documento") ?? "").slice(0, 30) || null,
      p_telefone: (c.req.query("telefone") ?? "").slice(0, 30) || null,
      p_ignorar: ignorar && UUID.test(ignorar) ? ignorar.toLowerCase() : null,
    });
    return c.json({ duplicados });
  });

  app.post("/v1/escritorio/clientes", async (c) => {
    const { conversaId, ...d } = await lerCorpo(c, cadastrarClienteSchema);
    // Pela conversa (AP-07): o banco liga a conversa à ficha na mesma transação.
    const p_dados = { ...clienteParaBanco(d), ...(conversaId ? { conversaId } : {}) };
    const r = await deps.banco.rpc<{ id: string; versao: number }>("portal_cliente_cadastrar", { ...quem(c), p_dados });
    return c.json(r, 201);
  });

  app.get("/v1/escritorio/clientes/:id", async (c) => {
    const f = await deps.banco.rpc<Record<string, unknown>>("portal_cliente", { ...quem(c), p_cliente: idDaRota(c, "id") });
    return c.json(camelCase(f) as unknown as FichaCliente);
  });

  app.put("/v1/escritorio/clientes/:id", async (c) => {
    const { versao, ...d } = await lerCorpo(c, editarClienteSchema);
    const r = await deps.banco.rpc<{ id: string; versao: number }>("portal_cliente_editar", {
      ...quem(c), p_cliente: idDaRota(c, "id"), p_versao: versao, p_dados: clienteParaBanco(d),
    });
    return c.json(r);
  });

  // "Agora assina por si" (F3.98, pergunta 3): só quando o cliente já fez 18 anos.
  app.post("/v1/escritorio/clientes/:id/assina-por-si", async (c) => {
    const d = await lerCorpo(c, assinaPorSiSchema);
    const r = await deps.banco.rpc<{ id: string; versao: number }>("portal_cliente_assina_por_si", {
      ...quem(c), p_cliente: idDaRota(c, "id"), p_versao: d.versao, p_dados: { estado_civil: d.estadoCivil, profissao: d.profissao },
    });
    return c.json(r);
  });

  // Inativar e reativar: só quem tem a área Comercial (decisão 2); nada é apagado.
  app.post("/v1/escritorio/clientes/:id/inativar", async (c) => {
    const d = await lerCorpo(c, inativarClienteSchema);
    const versao = await deps.banco.rpc<number>("portal_cliente_inativar", { ...quem(c), p_cliente: idDaRota(c, "id"), p_versao: d.versao, p_motivo: d.motivo });
    return c.json({ versao });
  });

  app.post("/v1/escritorio/clientes/:id/reativar", async (c) => {
    const d = await lerCorpo(c, reativarClienteSchema);
    const versao = await deps.banco.rpc<number>("portal_cliente_reativar", { ...quem(c), p_cliente: idDaRota(c, "id"), p_versao: d.versao, p_motivo: d.motivo });
    return c.json({ versao });
  });

  // Atendimentos (AP-02, AP-06): só o Comercial; não se editam nem se apagam (decisão 3).
  app.get("/v1/escritorio/clientes/:id/atendimentos", async (c) => {
    const atendimentos = await deps.banco.rpc<Atendimento[]>("portal_atendimentos", { ...quem(c), p_cliente: idDaRota(c, "id") });
    return c.json({ atendimentos });
  });

  app.post("/v1/escritorio/clientes/:id/atendimentos", async (c) => {
    const d = await lerCorpo(c, registrarAtendimentoSchema);
    const id = await deps.banco.rpc<string>("portal_registrar_atendimento", { ...quem(c), p_cliente: idDaRota(c, "id"), p_dados: d });
    return c.json({ id }, 201);
  });

  // Pedido de exclusão do titular (F1.15, PT-11): qualquer pessoa da equipe registra o pedido;
  // só a sócia dona exclui ou recusa (decisão 2). O banco confere quem é a dona.
  app.post("/v1/escritorio/clientes/:id/exclusao/pedido", async (c) => {
    const d = await lerCorpo(c, pedirExclusaoSchema);
    const pedido = await deps.banco.rpc<PedidoExclusao>("portal_cliente_pedir_exclusao", { ...quem(c), p_cliente: idDaRota(c, "id"), p_dados: d });
    return c.json(pedido, 201);
  });

  app.post("/v1/escritorio/clientes/:id/exclusao/recusar", async (c) => {
    const d = await lerCorpo(c, recusarExclusaoSchema);
    const pedido = await deps.banco.rpc<PedidoExclusao>("portal_cliente_recusar_exclusao", { ...quem(c), p_cliente: idDaRota(c, "id"), p_motivo: d.motivo });
    return c.json(pedido);
  });

  app.post("/v1/escritorio/clientes/:id/exclusao", async (c) => {
    const { versao, ...d } = await lerCorpo(c, excluirDadosSchema);
    const r = await deps.banco.rpc<ExclusaoFeita>("portal_cliente_excluir_dados", {
      ...quem(c), p_cliente: idDaRota(c, "id"), p_versao: versao, p_dados: d,
    });
    return c.json(r);
  });

  // F3.188 (C7 na B', C8): o corpo da exclusão e do arquivamento leva abrirNoMesmoDocumento, os outros
  // cadastros com o mesmo CPF marcados na janela; o banco confere cada id com o escritório da sessão.
  // Com contrato ou processo, não exclui: arquiva a pedido (F1.16, decisão 5). Só a dona.
  app.post("/v1/escritorio/clientes/:id/arquivar-lgpd", async (c) => {
    const { versao, ...d } = await lerCorpo(c, arquivarLgpdSchema);
    const r = await deps.banco.rpc<ExclusaoFeita>("portal_cliente_arquivar_lgpd", {
      ...quem(c), p_cliente: idDaRota(c, "id"), p_versao: versao, p_dados: d,
    });
    return c.json(r);
  });

  // Início: os contatos vencidos e os de hoje (F1.14, AP-06). "Da equipe" só para a dona.
  app.get("/v1/escritorio/inicio/contatos", async (c) => {
    const r = contatosInicioSchema.safeParse({ de: c.req.query("de") || undefined, limite: c.req.query("limite") || undefined });
    if (!r.success) throw new ErroDominio("VALIDATION_ERROR", { campos: [...new Set(r.error.issues.map((i) => String(i.path[0] ?? "")))] });
    return c.json(await deps.banco.rpc<ContatosDoInicio>("portal_inicio_contatos", { ...quem(c), p_de: r.data.de, p_limite: r.data.limite }));
  });

  // Início por áreas (F3.26, PD-01 a PD-07): uma consulta por área, para cada bloco carregar e
  // falhar sozinho, e o resumo do hero. "Da equipe" só para a dona; a área o banco confere.
  app.get("/v1/escritorio/inicio/resumo", async (c) => {
    return c.json(await deps.banco.rpc<ResumoInicio>("portal_inicio_resumo", quem(c)));
  });
  // As próximas audiências (F3.2, EX-06): da equipe toda, para todos do escritório.
  app.get("/v1/escritorio/inicio/audiencias", async (c) => {
    return c.json(await deps.banco.rpc<AudienciasInicio>("portal_inicio_audiencias", quem(c)));
  });
  const deInicio = (c: Context<VarsPortal>) => {
    const r = deInicioSchema.safeParse({ de: c.req.query("de") || undefined });
    if (!r.success) throw new ErroDominio("VALIDATION_ERROR", { campos: ["de"] });
    return r.data.de;
  };
  app.get("/v1/escritorio/inicio/contratos", async (c) => {
    return c.json(await deps.banco.rpc<InicioContratos>("portal_inicio_contratos", { ...quem(c), p_de: deInicio(c) }));
  });
  app.get("/v1/escritorio/inicio/financeiro", async (c) => {
    return c.json(await deps.banco.rpc<InicioFinanceiro>("portal_inicio_financeiro", { ...quem(c), p_de: deInicio(c) }));
  });
  app.get("/v1/escritorio/inicio/juridico", async (c) => {
    return c.json(await deps.banco.rpc<InicioJuridico>("portal_inicio_juridico", { ...quem(c), p_de: deInicio(c) }));
  });

  // Quem pode ser responsável pelo próximo contato ou ter atendido.
  app.get("/v1/escritorio/pessoas", async (c) => {
    return c.json({ pessoas: await deps.banco.rpc<{ id: string; nome: string }[]>("portal_pessoas_escritorio", quem(c)) });
  });

  // ---------------------------------------------------------------------------------------
  // Agenda (EX-06, EX-11, PD-07): uma só, da equipe toda; todos veem e marcam. Os prazos do
  // Jurídico só vêm para quem tem a área (o banco decide).

  app.get("/v1/escritorio/agenda", async (c) => {
    const r = periodoAgendaSchema.safeParse({ de: c.req.query("de"), ate: c.req.query("ate"), pessoa: c.req.query("pessoa") || undefined });
    if (!r.success) throw new ErroDominio("VALIDATION_ERROR", { campos: [...new Set(r.error.issues.map((i) => String(i.path[0] ?? "")))] });
    return c.json(await deps.banco.rpc<Agenda>("portal_agenda", {
      ...quem(c), p_de: r.data.de, p_ate: r.data.ate, p_de_quem: r.data.pessoa?.toLowerCase() ?? null,
    }));
  });

  // Os casos em andamento, para ligar o compromisso ao processo (F3.4; só com o Jurídico).
  app.get("/v1/escritorio/agenda/casos", async (c) => {
    return c.json(await deps.banco.rpc<CasoDoCompromisso[]>("portal_agenda_casos", quem(c)));
  });

  app.post("/v1/escritorio/compromissos", async (c) => {
    const d = await lerCorpo(c, dadosCompromissoSchema);
    return c.json(await deps.banco.rpc<{ id: string; versao: number }>("portal_compromisso_marcar", { ...quem(c), p_dados: d }), 201);
  });

  app.get("/v1/escritorio/compromissos/:id", async (c) => {
    return c.json(await deps.banco.rpc<FichaCompromisso>("portal_compromisso", { ...quem(c), p_compromisso: idDaRota(c, "id") }));
  });

  // Editar ou remarcar: segue a versão lida (PT-19); mudar o dia ou a hora pede o motivo.
  app.put("/v1/escritorio/compromissos/:id", async (c) => {
    const { versao, motivo, ...d } = await lerCorpo(c, editarCompromissoSchema);
    return c.json(await deps.banco.rpc<{ id: string; versao: number }>("portal_compromisso_editar", {
      ...quem(c), p_compromisso: idDaRota(c, "id"), p_versao: versao, p_dados: d, p_motivo: motivo ?? null,
    }));
  });

  // Cancelar não apaga (PT-03): fica riscado, com o motivo.
  app.post("/v1/escritorio/compromissos/:id/cancelar", async (c) => {
    const d = await lerCorpo(c, cancelarCompromissoSchema);
    const versao = await deps.banco.rpc<number>("portal_compromisso_cancelar", {
      ...quem(c), p_compromisso: idDaRota(c, "id"), p_versao: d.versao, p_motivo: d.motivo, p_avisar: d.avisar,
    });
    return c.json({ versao });
  });

  // ---------------------------------------------------------------------------------------
  // Conversas, Mensagens (PD-07, EX-10, AP-02): todos da equipe veem; o contexto segue as áreas
  // (o banco decide). Receber e a IA responder ficam com o serviço do WhatsApp, fora daqui.

  app.get("/v1/escritorio/conversas", async (c) => {
    const mostrar = (c.req.query("mostrar") || "PRECISA").toUpperCase();
    if (!(mostrar in FILTROS_CONVERSA)) throw new ErroDominio("VALIDATION_ERROR", { campos: ["mostrar"] });
    const q = c.req.query("q") || null;
    if (q && q.length > 80) throw new ErroDominio("VALIDATION_ERROR", { campos: ["q"] });
    return c.json(await deps.banco.rpc<ListaConversas>("portal_conversas", { ...quem(c), p_filtro: mostrar, p_busca: q }));
  });

  app.get("/v1/escritorio/conversas/:id", async (c) => {
    return c.json(await deps.banco.rpc<Conversa>("portal_conversa", { ...quem(c), p_conversa: idDaRota(c, "id") }));
  });

  // O nome e o telefone da conversa, para o cadastro e a primeira reunião (AP-07).
  app.get("/v1/escritorio/conversas/:id/contato", async (c) => {
    return c.json(await deps.banco.rpc<ContatoDaConversa>("portal_conversa_contato", { ...quem(c), p_conversa: idDaRota(c, "id") }));
  });

  app.post("/v1/escritorio/conversas/:id/assumir", async (c) => {
    const d = await lerCorpo(c, versaoConversaSchema);
    const versao = await deps.banco.rpc<number>("portal_conversa_assumir", { ...quem(c), p_conversa: idDaRota(c, "id"), p_versao: d.versao });
    return c.json({ versao });
  });

  app.post("/v1/escritorio/conversas/:id/devolver", async (c) => {
    const { versao, ...d } = await lerCorpo(c, devolverConversaSchema);
    const v = await deps.banco.rpc<number>("portal_conversa_devolver", { ...quem(c), p_conversa: idDaRota(c, "id"), p_versao: versao, p_dados: d });
    return c.json({ versao: v });
  });

  app.post("/v1/escritorio/conversas/:id/passar", async (c) => {
    const { versao, ...d } = await lerCorpo(c, passarConversaSchema);
    const v = await deps.banco.rpc<number>("portal_conversa_passar", {
      ...quem(c), p_conversa: idDaRota(c, "id"), p_versao: versao, p_dados: { ...d, pessoa: d.pessoa.toLowerCase() },
    });
    return c.json({ versao: v });
  });

  app.post("/v1/escritorio/conversas/:id/mensagens", async (c) => {
    const d = await lerCorpo(c, enviarConversaSchema);
    return c.json(await deps.banco.rpc<{ id: string; envio: string }>("portal_conversa_enviar", { ...quem(c), p_conversa: idDaRota(c, "id"), p_dados: d }), 201);
  });

  // Escritório › WhatsApp e IA (F3.54; PA-04). O token da Meta nunca passa por aqui: a troca do
  // código da janela da Meta e os avisos da Meta são do serviço do WhatsApp (F3.53).
  app.get("/v1/escritorio/whatsapp", async (c) =>
    c.json(await deps.banco.rpc<PaginaWhatsapp>("portal_whatsapp", quem(c))));

  app.put("/v1/escritorio/whatsapp/rascunho", async (c) => {
    const d = await lerCorpo(c, rascunhoLigacaoSchema);
    return c.json(await deps.banco.rpc("portal_whatsapp_rascunho", { ...quem(c), p_dados: d }));
  });

  app.post("/v1/escritorio/whatsapp/conferir-numero", async (c) => {
    const d = await lerCorpo(c, conferirNumeroSchema);
    return c.json(await deps.banco.rpc("portal_whatsapp_conferir_numero", { ...quem(c), p_dados: { ...d, telefone: telefoneE164(d.telefone) } }));
  });

  app.post("/v1/escritorio/whatsapp/desligar", async (c) => {
    const { versao, ...d } = await lerCorpo(c, desligarWhatsappSchema);
    return c.json(await deps.banco.rpc<PaginaWhatsapp>("portal_whatsapp_desligar", { ...quem(c), p_versao: versao, p_dados: d }));
  });

  app.post("/v1/escritorio/whatsapp/avisos/:chave", async (c) => {
    const chave = c.req.param("chave");
    if (!(chave in AVISOS_WHATSAPP)) throw new ErroDominio("NOT_FOUND");
    const d = await lerCorpo(c, ajustarAvisoSchema);
    return c.json(await deps.banco.rpc<PaginaWhatsapp>("portal_whatsapp_aviso_ajustar", { ...quem(c), p_chave: chave, p_versao: d.versao, p_texto: d.texto }));
  });

  app.get("/v1/escritorio/ia", async (c) => c.json(await deps.banco.rpc<PaginaIa>("portal_ia", quem(c))));

  app.patch("/v1/escritorio/ia", async (c) => {
    const { versao, ...d } = await lerCorpo(c, salvarIaSchema);
    return c.json(await deps.banco.rpc<PaginaIa>("portal_ia_salvar", { ...quem(c), p_versao: versao, p_dados: d }));
  });

  app.post("/v1/escritorio/ia/ligar", async (c) => {
    const { versao, ...d } = await lerCorpo(c, ligarIaSchema);
    return c.json(await deps.banco.rpc<PaginaIa>("portal_ia_ligar", { ...quem(c), p_versao: versao, p_dados: d }));
  });

  app.post("/v1/escritorio/ia/pausar", async (c) => {
    const { versao } = await lerCorpo(c, pausarIaSchema);
    return c.json(await deps.banco.rpc<PaginaIa>("portal_ia_pausar", { ...quem(c), p_versao: versao }));
  });

  app.post("/v1/escritorio/ia/respostas", async (c) => {
    const d = await lerCorpo(c, respostaIaSchema);
    return c.json(await deps.banco.rpc<PaginaIa>("portal_ia_resposta_salvar", { ...quem(c), p_dados: d }));
  });

  app.patch("/v1/escritorio/ia/respostas/:id", async (c) => {
    const d = await lerCorpo(c, situacaoRespostaSchema);
    return c.json(await deps.banco.rpc<PaginaIa>("portal_ia_resposta_situacao", { ...quem(c), p_id: idDaRota(c, "id"), p_versao: d.versao, p_situacao: d.situacao }));
  });

  // Testar sem enviar (F3.53): só a sócia dona. Conversa como um contato da ficha ou como um
  // número desconhecido; nada vai para a conversa nem para a ficha, e o teste libera ligar.
  app.get("/v1/escritorio/ia/teste/clientes", async (c) =>
    c.json(await deps.banco.rpc<{ clientes: ClienteTesteIa[] }>("portal_ia_teste_contatos", { ...quem(c), p_busca: c.req.query("q") ?? null })));

  app.post("/v1/escritorio/ia/testar", async (c) => {
    const d = await lerCorpo(c, testarIaSchema);
    const ctx = await deps.banco.rpc<ContextoIa>("portal_ia_teste_contexto", { ...quem(c), p_cliente: d.clienteId ?? null, p_contato: d.contatoId ?? null });
    if (!deps.ia) throw new ErroDominio("UPSTREAM_UNAVAILABLE", { motivo: "IA_INDISPONIVEL" });
    if (d.mensagens.at(-1)?.autor !== "CLIENTE") throw new ErroDominio("VALIDATION_ERROR", { campos: ["mensagens"] });
    const plano = await planejarResposta(deps.ia, ctx, d.mensagens);
    const ia = await deps.banco.rpc<PaginaIa>("portal_ia_testada", { ...quem(c), p_como: d.clienteId ? "um contato da ficha" : "um número desconhecido" });
    return c.json({ plano, ia });
  });

  // ------------------------------------------------------------------ Conversas › Automações (PA-03)
  // Cada pessoa vê as automações das suas áreas; só a sócia dona aprova o texto, liga e desliga.

  app.get("/v1/escritorio/automacoes", async (c) => c.json(await deps.banco.rpc<ListaAutomacoes>("portal_automacoes", quem(c))));

  app.post("/v1/escritorio/automacoes", async (c) => {
    const d = await lerCorpo(c, criarAutomacaoSchema);
    return c.json(await deps.banco.rpc<PaginaAutomacao>("portal_automacao_criar", { ...quem(c), p_dados: d }), 201);
  });

  // F3.59: a IA monta o fluxo a partir de um pedido. Sem automação, cria uma em rascunho; com,
  // guarda a sugestão nova. Em ambos, o que a IA propõe aparece tracejado até a pessoa aplicar.
  app.post("/v1/escritorio/automacoes/ia", async (c) => {
    const d = await lerCorpo(c, pedirIaSchema);
    return c.json(await montarSugestao(deps.banco, deps.ia, quem(c), null, d.pedido), 201);
  });

  app.post("/v1/escritorio/automacoes/:id/ia", async (c) => {
    const d = await lerCorpo(c, pedirIaSchema);
    return c.json(await montarSugestao(deps.banco, deps.ia, quem(c), idDaRota(c, "id"), d.pedido));
  });

  app.get("/v1/escritorio/automacoes/:id", async (c) =>
    c.json(await deps.banco.rpc<PaginaAutomacao>("portal_automacao", { ...quem(c), p_id: idDaRota(c, "id") })));

  app.patch("/v1/escritorio/automacoes/:id", async (c) => {
    const { versao, ...d } = await lerCorpo(c, salvarAutomacaoSchema);
    return c.json(await deps.banco.rpc<PaginaAutomacao>("portal_automacao_salvar", { ...quem(c), p_id: idDaRota(c, "id"), p_versao: versao, p_dados: d }));
  });

  app.post("/v1/escritorio/automacoes/:id/aprovar-texto", async (c) => {
    const d = await lerCorpo(c, aprovarTextoSchema);
    return c.json(await deps.banco.rpc<PaginaAutomacao>("portal_automacao_aprovar_texto", { ...quem(c), p_id: idDaRota(c, "id"), p_versao: d.versao, p_passo: d.passo }));
  });

  app.post("/v1/escritorio/automacoes/:id/ligar", async (c) => {
    const { versao, ...d } = await lerCorpo(c, ligarAutomacaoSchema);
    return c.json(await deps.banco.rpc<PaginaAutomacao>("portal_automacao_ligar", { ...quem(c), p_id: idDaRota(c, "id"), p_versao: versao, p_dados: d }));
  });

  app.post("/v1/escritorio/automacoes/:id/desligar", async (c) => {
    const d = await lerCorpo(c, desligarAutomacaoSchema);
    return c.json(await deps.banco.rpc<PaginaAutomacao>("portal_automacao_desligar", { ...quem(c), p_id: idDaRota(c, "id"), p_versao: d.versao, p_motivo: d.motivo }));
  });

  app.post("/v1/escritorio/automacoes/:id/sugerir-mudanca", async (c) => {
    const d = await lerCorpo(c, sugerirMudancaSchema);
    return c.json(await deps.banco.rpc<PaginaAutomacao>("portal_automacao_sugerir", { ...quem(c), p_id: idDaRota(c, "id"), p_texto: d.texto }));
  });

  app.get("/v1/escritorio/automacoes/:id/quem-entraria", async (c) =>
    c.json(await deps.banco.rpc("portal_automacao_quem_entraria", { ...quem(c), p_id: idDaRota(c, "id") })));

  app.get("/v1/escritorio/automacoes/:id/execucoes", async (c) => {
    const sit = c.req.query("situacao") || null;
    if (sit && !["AGENDADA", "EM_ANDAMENTO", "CONCLUIDA", "FALHOU", "FICOU_DE_FORA"].includes(sit)) throw new ErroDominio("VALIDATION_ERROR", { campos: ["situacao"] });
    const antes = c.req.query("antes") || null;
    if (antes && Number.isNaN(Date.parse(antes))) throw new ErroDominio("VALIDATION_ERROR", { campos: ["antes"] });
    return c.json(await deps.banco.rpc("portal_automacao_execucoes", { ...quem(c), p_id: idDaRota(c, "id"), p_situacao: sit, p_antes: antes }));
  });

  // Simular sem enviar: o banco entrega só o que a pessoa pode ver; o caminho e a conversa saem aqui.
  app.post("/v1/escritorio/automacoes/:id/simular", async (c) => {
    const d = await lerCorpo(c, simularAutomacaoSchema);
    const dados = await deps.banco.rpc<DadosSimulacao>("portal_automacao_simulacao", { ...quem(c), p_id: idDaRota(c, "id"), p_parcela: d.parcelaId ?? null, p_cliente: d.clienteId ?? null });
    return c.json(simularFluxo(dados, d.escolha));
  });

  // Avisos automáticos (F3.64): o que saiu sozinho nos últimos 7 dias, das automações das áreas da pessoa.
  app.get("/v1/escritorio/avisos-automaticos", async (c) => {
    const tipo = c.req.query("tipo") || null;
    const pular = Number(c.req.query("pular") ?? "0");
    if (!Number.isInteger(pular) || pular < 0 || pular > 10000) throw new ErroDominio("VALIDATION_ERROR", { campos: ["pular"] });
    return c.json(await deps.banco.rpc<ListaAvisosAutomaticos>("portal_avisos_automaticos", { ...quem(c), p_gatilho: tipo, p_limite: 20, p_pular: pular }));
  });

  app.post("/v1/escritorio/clientes/:id/sem-avisos", async (c) => {
    const d = await lerCorpo(c, semAvisosSchema);
    return c.json(await deps.banco.rpc("portal_cliente_sem_avisos", { ...quem(c), p_cliente: idDaRota(c, "id"), p_dados: d }));
  });

  // Ficha do cliente › Avisos automáticos (F3.63): o pedido que vale e o histórico.
  app.get("/v1/escritorio/clientes/:id/sem-avisos", async (c) =>
    c.json(await deps.banco.rpc<AvisosDoCliente>("portal_cliente_avisos", { ...quem(c), p_cliente: idDaRota(c, "id") })));

  // O sino (F3.57): cada pessoa lê os seus, dos últimos 30 dias. Abrir marca lido; "marcar todos"
  // vai até o último aviso mostrado, para não marcar o que chegou depois.
  app.get("/v1/escritorio/avisos", async (c) => c.json(await deps.banco.rpc<ListaAvisosSino>("portal_avisos", quem(c))));
  app.post("/v1/escritorio/avisos/lidos", async (c) => {
    const d = await lerCorpo(c, avisosLidosSchema);
    return c.json(await deps.banco.rpc<ListaAvisosSino>("portal_avisos_lidos", { ...quem(c), p_ate: d.ate }));
  });
  app.post("/v1/escritorio/avisos/:id/lido", async (c) =>
    c.json(await deps.banco.rpc<ListaAvisosSino>("portal_aviso_lido", { ...quem(c), p_id: idDaRota(c, "id") })));

  // ------------------------------------------------------------------ Comercial (AP-02 a AP-06)
  // Só com a área Comercial: o banco recusa com AREA_NAO_LIBERADA.

  app.get("/v1/escritorio/comercial/retornos", async (c) => {
    const resp = c.req.query("responsavel") || null;
    if (resp && !UUID.test(resp)) throw new ErroDominio("VALIDATION_ERROR", { campos: ["responsavel"] });
    return c.json(await deps.banco.rpc<Retornos>("portal_comercial_retornos", { ...quem(c), p_responsavel: resp?.toLowerCase() ?? null }));
  });

  app.get("/v1/escritorio/propostas", async (c) => {
    const mostrar = (c.req.query("mostrar") || "ANDAMENTO").toUpperCase();
    // ENCERRADAS (F3.204): publicar antes da 1144; o banco velho recusa o valor no campo "mostrar".
    if (!(MOSTRAR_PROPOSTAS as readonly string[]).includes(mostrar)) throw new ErroDominio("VALIDATION_ERROR", { campos: ["mostrar"] });
    const q = c.req.query("q") ?? null;
    if (q && q.length > 120) throw new ErroDominio("VALIDATION_ERROR", { campos: ["q"] });
    return c.json(await deps.banco.rpc<ListaPropostas>("portal_propostas", { ...quem(c), p_mostrar: mostrar, p_q: q }));
  });

  app.post("/v1/escritorio/propostas", async (c) => {
    const d = await lerCorpo(c, dadosPropostaSchema);
    return c.json(await deps.banco.rpc<{ id: string; numero: string; versao: number }>("portal_proposta_criar", { ...quem(c), p_dados: d }), 201);
  });

  app.get("/v1/escritorio/propostas/:id", async (c) => {
    return c.json(await deps.banco.rpc<FichaProposta>("portal_proposta", { ...quem(c), p_proposta: idDaRota(c, "id") }));
  });

  // Editar segue a versão lida (PT-19); a mudança fica no histórico com as condições de antes.
  app.put("/v1/escritorio/propostas/:id", async (c) => {
    const { versao, ...d } = await lerCorpo(c, editarPropostaSchema);
    return c.json(await deps.banco.rpc<{ id: string; versao: number }>("portal_proposta_editar", {
      ...quem(c), p_proposta: idDaRota(c, "id"), p_versao: versao, p_dados: d,
    }));
  });

  // "Enviada" é marcada à mão: o escritório envia como já envia.
  app.post("/v1/escritorio/propostas/:id/enviada", async (c) => {
    const d = await lerCorpo(c, versaoSchema);
    const versao = await deps.banco.rpc<number>("portal_proposta_enviada", { ...quem(c), p_proposta: idDaRota(c, "id"), p_versao: d.versao });
    return c.json({ versao });
  });

  // Aceitou, pediu mudança ou recusou: grava o atendimento do cliente e encerra o retorno.
  app.post("/v1/escritorio/propostas/:id/resposta", async (c) => {
    const { versao, ...d } = await lerCorpo(c, respostaPropostaSchema);
    return c.json(await deps.banco.rpc<{ id: string; versao: number; situacao: string }>("portal_proposta_resposta", {
      ...quem(c), p_proposta: idDaRota(c, "id"), p_versao: versao, p_dados: d,
    }));
  });

  app.post("/v1/escritorio/propostas/:id/pedir-contrato", async (c) => {
    await deps.banco.rpc("portal_proposta_pedir_contrato", { ...quem(c), p_proposta: idDaRota(c, "id") });
    return c.json({ ok: true });
  });

  app.get("/v1/escritorio/comercial/funil", async (c) => {
    const periodo = c.req.query("periodo") || "90";
    if (!(periodo in PERIODOS_COMERCIAL)) throw new ErroDominio("VALIDATION_ERROR", { campos: ["periodo"] });
    return c.json(await deps.banco.rpc<Funil>("portal_comercial_funil", { ...quem(c), p_periodo: periodo }));
  });

  // Encerrar sem proposta e voltar ao funil (F3.8, AP-03). Só com a área Comercial.
  app.put("/v1/escritorio/clientes/:id/funil", async (c) => {
    const d = await lerCorpo(c, encerrarFunilSchema);
    return c.json(await deps.banco.rpc<SaidaFunil>("portal_funil_encerrar", {
      ...quem(c), p_cliente: idDaRota(c, "id"), p_motivo: d.motivo ?? null, p_nota: d.nota ?? null,
    }));
  });

  app.post("/v1/escritorio/clientes/:id/funil/voltar", async (c) =>
    c.json(await deps.banco.rpc<SaidaFunil>("portal_funil_voltar", { ...quem(c), p_cliente: idDaRota(c, "id") })));

  app.get("/v1/escritorio/clientes/:id/funil", async (c) =>
    c.json(await deps.banco.rpc<ClienteFunil>("portal_cliente_funil", { ...quem(c), p_cliente: idDaRota(c, "id") })));

  // Ficha do cliente: o financeiro do sistema antigo, só como informação (F3.56, parte 3). Quem não é
  // do Financeiro nem dos Contratos recebe nulo.
  app.get("/v1/escritorio/clientes/:id/anterior", async (c) =>
    c.json(await deps.banco.rpc<{ anterior: FinanceiroAnterior | null }>("portal_cliente_anterior", { ...quem(c), p_cliente: idDaRota(c, "id") })));

  // As abas Propostas, Contratos e Casos da ficha (F3.110): cada uma entra pela própria área.
  for (const [aba, tipo] of [["propostas", "PROPOSTAS"], ["contratos", "CONTRATOS"], ["casos", "CASOS"]] as const) {
    app.get(`/v1/escritorio/clientes/:id/${aba}`, async (c) =>
      c.json(await deps.banco.rpc<Record<string, unknown>>("portal_cliente_itens", { ...quem(c), p_cliente: idDaRota(c, "id"), p_tipo: tipo })));
  }

  app.get("/v1/escritorio/comercial/origem", async (c) => {
    const periodo = c.req.query("periodo") || "90";
    if (!(periodo in PERIODOS_COMERCIAL)) throw new ErroDominio("VALIDATION_ERROR", { campos: ["periodo"] });
    return c.json(await deps.banco.rpc<OrigemContatos>("portal_comercial_origem", { ...quem(c), p_periodo: periodo }));
  });

  // ------------------------------------------------------------------ Contratos (CH-01 a CH-06, IN-01)
  // Só com a área Contratos: o banco recusa com AREA_NAO_LIBERADA.

  app.get("/v1/escritorio/contratos", async (c) => {
    const mostrar = (c.req.query("mostrar") || "ATIVOS").toUpperCase();
    if (!(MOSTRAR_CONTRATOS as readonly string[]).includes(mostrar)) throw new ErroDominio("VALIDATION_ERROR", { campos: ["mostrar"] });
    const q = c.req.query("q") ?? null;
    if (q && q.length > 120) throw new ErroDominio("VALIDATION_ERROR", { campos: ["q"] });
    return c.json(await deps.banco.rpc<ListaContratos>("portal_contratos", { ...quem(c), p_mostrar: mostrar, p_q: q }));
  });

  // O formulário do contrato a partir da proposta aceita, sem redigitar (IN-01).
  app.get("/v1/escritorio/contratos/da-proposta/:id", async (c) => {
    return c.json(await deps.banco.rpc<PropostaParaContrato>("portal_contrato_da_proposta", { ...quem(c), p_proposta: idDaRota(c, "id") }));
  });

  app.get("/v1/escritorio/contratos/honorarios", async (c) => {
    return c.json(await deps.banco.rpc<HonorariosContratos>("portal_contratos_honorarios", quem(c)));
  });

  // IN-01, F3.11: os pedidos de contrato do Comercial que ainda não viraram contrato.
  app.get("/v1/escritorio/contratos/pedidos", async (c) => {
    return c.json(await deps.banco.rpc<PedidoContrato[]>("portal_contratos_pedidos", quem(c)));
  });

  // CH-11, F3.125: os contratos assinados que ficaram sem caso (Contratos e Jurídico).
  app.get("/v1/escritorio/contratos/sem-caso", async (c) => {
    return c.json(await deps.banco.rpc<ContratosSemCaso>("portal_contratos_sem_caso", quem(c)));
  });

  // Lembretes de contrato (F3.144, F3.145; VA-05): a lista, a faixa e dispensar ou trazer de volta.
  // Antes de /contratos/:id. O motivo e o detalhe vão como vieram: o banco confere e devolve o
  // motivo da recusa com os campos juntos (MOTIVO_OBRIGATORIO), como a tela espera.
  app.get("/v1/escritorio/contratos/lembretes", async (c) => {
    const f = filtroLembretesSchema.safeParse({
      situacao: (c.req.query("situacao") || "ABERTO").toUpperCase(), q: c.req.query("q") || null,
      ordem: c.req.query("ordem") ? c.req.query("ordem")!.toUpperCase() : null, pular: c.req.query("pular") || 0,
    });
    if (!f.success) throw new ErroDominio("VALIDATION_ERROR", { campos: [...new Set(f.error.issues.map((i) => String(i.path[0] ?? "")))] });
    return c.json(await deps.banco.rpc<ListaLembretes>("portal_contratos_lembretes", {
      ...quem(c), p_situacao: f.data.situacao, p_q: f.data.q ?? null, p_ordem: f.data.ordem ?? null, p_pular: f.data.pular,
    }));
  });

  app.get("/v1/escritorio/contratos/lembretes/resumo", async (c) =>
    c.json(await deps.banco.rpc<ResumoLembretes>("portal_contratos_lembretes_resumo", quem(c))));

  app.post("/v1/escritorio/contratos/lembretes/:id/dispensar", async (c) => {
    const d = await lerCorpo(c, pedidoDispensaSchema);
    return c.json(await deps.banco.rpc<MudancaLembrete>("portal_lembrete_dispensar", { ...quem(c), p_lembrete: idDaRota(c, "id"), p_dados: d }));
  });

  app.post("/v1/escritorio/contratos/lembretes/:id/trazer", async (c) =>
    c.json(await deps.banco.rpc<MudancaLembrete>("portal_lembrete_trazer", { ...quem(c), p_lembrete: idDaRota(c, "id") })));

  app.post("/v1/escritorio/contratos", async (c) => {
    const d = await lerCorpo(c, dadosContratoSchema);
    // Com a escolha das inscrições de cada advogado (EX-12, 0530).
    return c.json(await deps.banco.rpc<{ id: string; numero: string; versao: number }>("portal_contrato_criar_area", { ...quem(c), p_dados: d }), 201);
  });

  app.get("/v1/escritorio/contratos/:id", async (c) => {
    const p = { ...quem(c), p_contrato: idDaRota(c, "id") };
    const ficha = await deps.banco.rpc<FichaContrato>("portal_contrato", p);
    // A OAB de cada advogado neste contrato (EX-12, 0530).
    return c.json({ ...ficha, inscricoes: await deps.banco.rpc<NonNullable<FichaContrato["inscricoes"]>>("portal_contrato_inscricoes", p) });
  });

  // Mudar condições, objeto e pessoas (PT-19). Contrato ativo pede motivo e refaz só o futuro.
  app.put("/v1/escritorio/contratos/:id", async (c) => {
    const { versao, ...d } = await lerCorpo(c, editarContratoSchema);
    return c.json(await deps.banco.rpc<{ id: string; versao: number; cancelados: number; novos: number }>("portal_contrato_condicoes_area", {
      ...quem(c), p_contrato: idDaRota(c, "id"), p_versao: versao, p_dados: d,
    }));
  });

  // Registrar a assinatura ativa o contrato e cria a programação dos recebimentos.
  // A assinatura abre o caso, junta a um caso ou diz que não tem caso, tudo junto (CH-10, F3.111).
  // Toda porta pergunta pelo caso (CH-11, F3.125): sem ele, a rota recusa.
  app.post("/v1/escritorio/contratos/:id/assinatura", async (c) => {
    const d = await lerCorpo(c, assinaturaComCasoSchema);
    return c.json(await deps.banco.rpc<AssinaturaComCaso>("portal_contrato_assinatura_caso", {
      ...quem(c), p_contrato: idDaRota(c, "id"), p_versao: d.versao, p_assinado_em: d.assinadoEm ?? null, p_caso: d.caso,
    }));
  });

  // O que a janela do caso precisa: o caso já ligado, a sugestão, os responsáveis e os casos para juntar.
  app.get("/v1/escritorio/contratos/:id/caso", async (c) =>
    c.json(await deps.banco.rpc<OpcoesCasoContrato>("portal_contrato_caso_opcoes", { ...quem(c), p_contrato: idDaRota(c, "id") })));

  // Abrir o caso de um contrato já assinado (decisão 20). Exige a área Jurídico.
  app.post("/v1/escritorio/contratos/:id/caso", async (c) => {
    const d = await lerCorpo(c, abrirCasoDoContratoSchema);
    return c.json(await deps.banco.rpc<{ casoId: string }>("portal_contrato_caso", { ...quem(c), p_contrato: idDaRota(c, "id"), p_caso: d.caso }));
  });

  app.post("/v1/escritorio/contratos/:id/encerrar", async (c) => {
    const d = await lerCorpo(c, encerrarContratoSchema);
    return c.json(await deps.banco.rpc<{ id: string; versao: number; cancelados: number }>("portal_contrato_encerrar", {
      ...quem(c), p_contrato: idDaRota(c, "id"), p_versao: d.versao, p_motivo: d.motivo ?? null,
    }));
  });

  // A base do mês do percentual recorrente: o valor da cobrança sai do percentual.
  app.post("/v1/escritorio/recebimentos/:id/base", async (c) => {
    const d = await lerCorpo(c, baseMesSchema);
    return c.json(await deps.banco.rpc<{ id: string; valor: number; vencimento: string }>("portal_contrato_base", {
      ...quem(c), p_recebimento: idDaRota(c, "id"), p_dados: d,
    }));
  });

  // ------------------------------------------------------------------ Financeiro (FI-01 a FI-04, FI-14, FI-17)
  // Só com a área Financeiro: o banco recusa com AREA_NAO_LIBERADA.

  app.get("/v1/escritorio/financeiro/receber", async (c) => {
    const mostrar = (c.req.query("mostrar") || "ABERTO").toUpperCase();
    if (!(MOSTRAR_RECEBER as readonly string[]).includes(mostrar)) throw new ErroDominio("VALIDATION_ERROR", { campos: ["mostrar"] });
    const q = c.req.query("q") || null;
    if (q && q.length > 120) throw new ErroDominio("VALIDATION_ERROR", { campos: ["q"] });
    const responsavel = c.req.query("responsavel") || null;
    if (responsavel && !UUID.test(responsavel)) throw new ErroDominio("VALIDATION_ERROR", { campos: ["responsavel"] });
    const forma = (c.req.query("forma") || "").toUpperCase() || null;
    if (forma && !(forma in FORMAS_PAGAMENTO)) throw new ErroDominio("VALIDATION_ERROR", { campos: ["forma"] });
    return c.json(await deps.banco.rpc<ListaReceber>("portal_financeiro_receber", {
      ...quem(c), p_mostrar: mostrar, p_q: q, p_responsavel: responsavel?.toLowerCase() ?? null, p_forma: forma,
    }));
  });

  // As parcelas, os recebimentos e a cobrança de um contrato.
  app.get("/v1/escritorio/financeiro/contratos/:id", async (c) => {
    const args = { ...quem(c), p_contrato: idDaRota(c, "id") };
    const f = await deps.banco.rpc<ParcelasContrato>("portal_financeiro_contrato", args);
    // O que o escritório adiantou nos casos do contrato (F3.23) e os fechamentos dos casos dele
    // (F3.132: EX-16, EX-17, FI-08), lidos à parte. Sem a 0901 no banco, a ficha sai sem a folha.
    const [adiantados, fechamentos] = await Promise.all([
      deps.banco.rpc<ContaPagar[]>("portal_financeiro_contrato_adiantados", args),
      deps.banco.rpc<FechamentoNoContrato[]>("portal_financeiro_contrato_fechamentos", args)
        .catch((e) => (funcaoNaoExiste(e) ? [] : Promise.reject(e))),
    ]);
    return c.json({ ...f, adiantados, fechamentos });
  });

  // O êxito para conferir (F3.14: CH-07, EX-08): o bloco do alto do A receber, lançar ou não cobrar.
  app.get("/v1/escritorio/financeiro/exitos", async (c) => {
    return c.json(await deps.banco.rpc<ExitosParaConferir>("portal_financeiro_exitos", quem(c)));
  });

  app.post("/v1/escritorio/financeiro/exitos/:id/lancar", async (c) => {
    const d = await lerCorpo(c, lancarExitoSchema);
    return c.json(await deps.banco.rpc<ExitoParaConferir & { parcela: ParcelaLinha }>("portal_financeiro_exito_lancar", {
      ...quem(c), p_id: idDaRota(c, "id"), p_dados: d,
    }));
  });

  app.post("/v1/escritorio/financeiro/exitos/:id/nao-cobrar", async (c) => {
    const d = await lerCorpo(c, naoCobrarExitoSchema);
    return c.json(await deps.banco.rpc<ExitoParaConferir>("portal_financeiro_exito_nao_cobrar", {
      ...quem(c), p_id: idDaRota(c, "id"), p_dados: d,
    }));
  });

  // Registrar recebimento: baixa a parcela do mês dela; o dinheiro conta no dia em que entrou.
  app.post("/v1/escritorio/financeiro/parcelas/:id/recebimentos", async (c) => {
    const d = await lerCorpo(c, registrarRecebimentoSchema);
    return c.json(await deps.banco.rpc<RecebimentoRegistrado>("portal_financeiro_receber_registrar_recibo", {
      ...quem(c), p_parcela: idDaRota(c, "id"), p_dados: d,
    }), 201);
  });

  // O PDF do recibo, gerado uma vez e guardado em <escritório>/recibos/<recebimento>.pdf (o recibo não muda).
  async function guardarPdfDoRecibo(c: Context<VarsPortal>, id: string) {
    const r = await deps.banco.rpc<ReciboParaImprimir>("portal_recibo", { ...quem(c), p_pagamento: id });
    const caminho = `${c.get("escritorioId")}/recibos/${id}.pdf`;
    const nome = nomeDoPdfRecibo(r);
    let tamanho = (await deps.arquivos.info(caminho))?.tamanho;
    if (!tamanho) {
      let pdf: Uint8Array;
      try {
        pdf = await pdfDoRecibo(r, await logoDoRecibo(deps, c.get("escritorioId"), r));
      } catch {
        throw new ErroDominio("VALIDATION_ERROR", { motivo: "RECIBO_PDF_FALHOU" });
      }
      await deps.arquivos.enviar(caminho, pdf, "application/pdf", true);
      tamanho = pdf.length;
    }
    return { caminho, nome, tamanho };
  }

  // FI-14, F3.19: o recibo de um recebimento, como foi emitido, para imprimir ou salvar em PDF.
  app.get("/v1/escritorio/recibos/:pagamento", async (c) => {
    return c.json(await deps.banco.rpc<ReciboParaImprimir>("portal_recibo", { ...quem(c), p_pagamento: idDaRota(c, "pagamento") }));
  });

  // F3.93: o PDF do recibo, gerado no servidor uma vez e guardado em <escritório>/recibos/<recebimento>.pdf
  // (o recibo não muda). Quem pode ver o recibo pode baixar; o link vale pouco.
  app.get("/v1/escritorio/recibos/:pagamento/pdf", async (c) => {
    const id = idDaRota(c, "pagamento");
    const { caminho, nome, tamanho } = await guardarPdfDoRecibo(c, id);
    return c.json({ url: await deps.arquivos.enderecoDeLeitura(caminho, VALIDADE_LEITURA_S, nome), nome, tamanho });
  });

  // F3.19: mandar o recibo pelo WhatsApp do escritório. O PDF (o mesmo do download) vai anexo
  // ao aviso "Recibo de pagamento", na fila da conversa do contato principal.
  app.post("/v1/escritorio/recibos/:pagamento/envio", async (c) => {
    const id = idDaRota(c, "pagamento");
    const { caminho, nome, tamanho } = await guardarPdfDoRecibo(c, id);
    return c.json(await deps.banco.rpc<{ mensagem: MensagemAviso }>("portal_recibo_enviar", {
      ...quem(c), p_pagamento: id, p_dados: { arquivo: { caminho, nome, bytes: String(tamanho) } },
    }), 201);
  });

  // Anotar cobrança: o que foi feito, o motivo do atraso e a próxima ação.
  app.post("/v1/escritorio/financeiro/parcelas/:id/cobranca", async (c) => {
    const d = await lerCorpo(c, anotarCobrancaSchema);
    return c.json(await deps.banco.rpc<{ id: string }>("portal_financeiro_cobranca_anotar", {
      ...quem(c), p_parcela: idDaRota(c, "id"), p_dados: d,
    }), 201);
  });

  // ------------------------------------------------------------------ A pagar (FI-01, FI-02, FI-07, FI-13, FI-20)
  // Abrir a lista lança as contas recorrentes do mês que faltarem (uma vez só).
  app.get("/v1/escritorio/financeiro/pagar", async (c) => {
    const mostrar = (c.req.query("mostrar") || "SEMANA").toUpperCase();
    if (!(MOSTRAR_PAGAR as readonly string[]).includes(mostrar)) throw new ErroDominio("VALIDATION_ERROR", { campos: ["mostrar"] });
    return c.json(await deps.banco.rpc<ListaPagar>("portal_financeiro_pagar", { ...quem(c), p_mostrar: mostrar }));
  });

  // Para a janela de lançar conta adiantada: os casos do cliente e a parcela em que o reembolso volta.
  app.get("/v1/escritorio/financeiro/adiantar", async (c) => {
    const cliente = c.req.query("cliente") ?? "";
    if (!UUID.test(cliente)) throw new ErroDominio("VALIDATION_ERROR", { campos: ["cliente"] });
    return c.json(await deps.banco.rpc<ParaAdiantar>("portal_financeiro_adiantar", { ...quem(c), p_cliente: cliente.toLowerCase() }));
  });

  app.post("/v1/escritorio/financeiro/contas", async (c) => {
    const d = await lerCorpo(c, lancarContaSchema);
    return c.json(await deps.banco.rpc<{ id: string; recorrenteId: string | null }>("portal_financeiro_conta_lancar", {
      ...quem(c), p_dados: d,
    }), 201);
  });

  app.post("/v1/escritorio/financeiro/contas/:id/paga", async (c) => {
    const d = await lerCorpo(c, contaPagaSchema);
    return c.json(await deps.banco.rpc<{ id: string; pagaEm: string }>("portal_financeiro_conta_paga", {
      ...quem(c), p_conta: idDaRota(c, "id"), p_dados: d,
    }));
  });

  app.post("/v1/escritorio/financeiro/contas/:id/reembolso", async (c) => {
    const d = await lerCorpo(c, contaReembolsadaSchema);
    return c.json(await deps.banco.rpc<{ id: string; reembolsadoEm: string }>("portal_financeiro_conta_reembolsada", {
      ...quem(c), p_conta: idDaRota(c, "id"), p_dados: d,
    }));
  });

  // ------------------------------------------------------------------ Empréstimos (F3.51; FI-20)
  // À parte, como terceiros: entram no saldo do Caixa, mas não são receita. A lista vem em
  // GET /financeiro/caixa; as parcelas nascem em A pagar e se pagam por /contas/:id/paga.
  app.post("/v1/escritorio/financeiro/emprestimos", async (c) => {
    const d = await lerCorpo(c, registrarEmprestimoSchema);
    return c.json(await deps.banco.rpc<EmprestimoRegistrado>("portal_financeiro_emprestimo_registrar", { ...quem(c), p_dados: d }), 201);
  });

  app.get("/v1/escritorio/financeiro/emprestimos/:id", async (c) => {
    return c.json(await deps.banco.rpc<FichaEmprestimo>("portal_financeiro_emprestimo", { ...quem(c), p_emprestimo: idDaRota(c, "id") }));
  });

  // Sem parcelas fixas: cada devolução nasce já paga.
  app.post("/v1/escritorio/financeiro/emprestimos/:id/devolucoes", async (c) => {
    const d = await lerCorpo(c, devolucaoEmprestimoSchema);
    return c.json(await deps.banco.rpc<DevolucaoRegistrada>("portal_financeiro_emprestimo_devolucao", {
      ...quem(c), p_emprestimo: idDaRota(c, "id"), p_dados: d,
    }), 201);
  });

  // Encerrar as parcelas que faltam e "Lançado errado": sempre com motivo; nada se apaga.
  app.post("/v1/escritorio/financeiro/emprestimos/:id/encerrar", async (c) => {
    const d = await lerCorpo(c, motivoEmprestimoSchema);
    return c.json(await deps.banco.rpc<Emprestimo>("portal_financeiro_emprestimo_encerrar", {
      ...quem(c), p_emprestimo: idDaRota(c, "id"), p_dados: d,
    }));
  });

  app.post("/v1/escritorio/financeiro/emprestimos/:id/cancelar", async (c) => {
    const d = await lerCorpo(c, motivoEmprestimoSchema);
    return c.json(await deps.banco.rpc<Emprestimo>("portal_financeiro_emprestimo_cancelar", {
      ...quem(c), p_emprestimo: idDaRota(c, "id"), p_dados: d,
    }));
  });

  // ------------------------------------------------------------------ Contas que repetem (FI-13, F3.24)
  // Mudar o valor ou o dia a partir de um mês e encerrar com motivo. A conta do mês já lançada
  // muda só se a pessoa escolher o mês dela; conta paga nunca muda (0534).
  app.get("/v1/escritorio/financeiro/recorrencias", async (c) => {
    return c.json(await deps.banco.rpc<ListaRecorrencias>("portal_recorrencias", quem(c)));
  });

  app.get("/v1/escritorio/financeiro/recorrencias/:id", async (c) => {
    return c.json(await deps.banco.rpc<FichaRecorrencia>("portal_recorrencia", { ...quem(c), p_rec: idDaRota(c, "id") }));
  });

  app.post("/v1/escritorio/financeiro/recorrencias/:id/mudancas", async (c) => {
    const d = await lerCorpo(c, mudarRecorrenciaSchema);
    return c.json(await deps.banco.rpc<RecorrenciaMudada>("portal_recorrencia_mudar", {
      ...quem(c), p_rec: idDaRota(c, "id"), p_dados: d,
    }), 201);
  });

  // ------------------------------------------------------------------ Repasses (FI-05, FI-06, FI-12)
  // Valor de terceiros (alvará, RPV, precatório, acordo): a divisão proposta pelo contrato,
  // cada parte com prazo, feita ou dispensada com motivo. A soma é conferida no banco.
  app.get("/v1/escritorio/financeiro/repasses", async (c) => {
    return c.json(await deps.banco.rpc<ListaRepasses>("portal_financeiro_repasses", quem(c)));
  });

  app.post("/v1/escritorio/financeiro/repasses/proposta", async (c) => {
    const d = await lerCorpo(c, propostaRepasseSchema);
    return c.json(await deps.banco.rpc<PropostaRepasse>("portal_financeiro_repasse_proposta", { ...quem(c), p_dados: d }));
  });

  app.post("/v1/escritorio/financeiro/repasses", async (c) => {
    const d = await lerCorpo(c, registrarLevantamentoSchema);
    return c.json(await deps.banco.rpc<{ id: string }>("portal_financeiro_levantamento_registrar", { ...quem(c), p_dados: d }), 201);
  });

  // RPV e precatório a caminho (F3.48): registrar o expedido e mudar a data (ou não vai entrar).
  // "Entrou na conta" é o registrar do levantamento acima, com requisicaoId.
  app.post("/v1/escritorio/financeiro/a-caminho", async (c) => {
    const d = await lerCorpo(c, registrarRequisicaoSchema);
    return c.json(await deps.banco.rpc<RequisicaoACaminho>("portal_financeiro_requisicao_registrar", { ...quem(c), p_dados: d }), 201);
  });

  app.post("/v1/escritorio/financeiro/a-caminho/:id/data", async (c) => {
    const d = await lerCorpo(c, dataRequisicaoSchema);
    return c.json(await deps.banco.rpc<RequisicaoACaminho>("portal_financeiro_requisicao_data", {
      ...quem(c), p_requisicao: idDaRota(c, "id"), p_dados: d,
    }));
  });

  app.get("/v1/escritorio/financeiro/repasses/:id", async (c) => {
    const f = await deps.banco.rpc<FichaRepasse>("portal_financeiro_repasse", { ...quem(c), p_levantamento: idDaRota(c, "id") });
    // O acerto do caso, para o fechamento (F3.45), lido à parte.
    const acerto = await deps.banco.rpc<AcertoCaso>("portal_financeiro_caso_acerto", { ...quem(c), p_caso: f.caso.id });
    return c.json({ ...f, acerto });
  });

  // Encerrar o caso no financeiro (F3.45): só com tudo recebido e repassado; senão, PENDENCIAS com a lista.
  app.post("/v1/escritorio/financeiro/casos/:id/encerrar", async (c) => {
    // EX-17: com "contratos", encerra também os contratos ligados, na mesma transação.
    const d = await lerCorpo(c, encerrarCasoSchema);
    return c.json(await deps.banco.rpc<AcertoCaso>("portal_financeiro_caso_encerrar", {
      ...quem(c), p_caso: idDaRota(c, "id"), p_contratos: d.contratos ?? [],
    }));
  });

  app.post("/v1/escritorio/financeiro/repasses/:id/prestacao", async (c) => {
    return c.json(await deps.banco.rpc<{ id: string; prestacaoEm: string }>("portal_financeiro_prestacao_enviada", {
      ...quem(c), p_levantamento: idDaRota(c, "id"),
    }));
  });

  // Mandar a prestação de contas pelo WhatsApp do escritório (F3.44): o texto sai do registro,
  // o mesmo da prévia, e entra na fila da conversa. Quem entrega é a ligação com a Meta.
  app.post("/v1/escritorio/financeiro/repasses/:id/prestacao/envio", async (c) => {
    const id = idDaRota(c, "id");
    const l = await deps.banco.rpc<Levantamento>("portal_financeiro_repasse", { ...quem(c), p_levantamento: id });
    return c.json(await deps.banco.rpc<Levantamento>("portal_financeiro_prestacao_enviar", {
      ...quem(c), p_levantamento: id, p_dados: { texto: textoPrestacaoContas(l, l.escritorioNome ?? "") },
    }), 201);
  });

  app.post("/v1/escritorio/financeiro/destinacoes/:id/feito", async (c) => {
    const d = await lerCorpo(c, destinacaoFeitaSchema);
    return c.json(await deps.banco.rpc<Destinacao>("portal_financeiro_destinacao_feita", {
      ...quem(c), p_destinacao: idDaRota(c, "id"), p_dados: d,
    }));
  });

  app.post("/v1/escritorio/financeiro/destinacoes/:id/dispensar", async (c) => {
    const d = await lerCorpo(c, destinacaoDispensarSchema);
    return c.json(await deps.banco.rpc<Destinacao>("portal_financeiro_destinacao_dispensar", {
      ...quem(c), p_destinacao: idDaRota(c, "id"), p_motivo: d.motivo ?? null,
    }));
  });

  // Resumo e Caixa (FI-03, FI-09, PD-03, PD-06, IN-02 a IN-14), tudo calculado no banco.
  // O responsável pelo repasse (decisão 4 do Início por áreas): nasce o do contrato, e troca aqui.
  app.put("/v1/escritorio/financeiro/repasses/:id/responsavel", async (c) => {
    const d = await lerCorpo(c, responsavelRepasseSchema);
    return c.json({ responsavel: await deps.banco.rpc<{ id: string; nome: string }>("portal_financeiro_repasse_responsavel", {
      ...quem(c), p_levantamento: idDaRota(c, "id"), p_responsavel: d.responsavelId, p_motivo: d.motivo ?? null,
    }) });
  });

  // O atraso de uma parte (F3.46): o motivo e a próxima ação. O prazo não muda.
  app.post("/v1/escritorio/financeiro/destinacoes/:id/atraso", async (c) => {
    const d = await lerCorpo(c, anotarAtrasoSchema);
    return c.json(await deps.banco.rpc<Destinacao>("portal_financeiro_destinacao_atraso", {
      ...quem(c), p_destinacao: idDaRota(c, "id"), p_dados: d,
    }));
  });

  // O prazo do repasse do escritório (F3.46): só a sócia dona; vale para o que entrar depois.
  app.put("/v1/escritorio/financeiro/ajustes/prazo-repasse", async (c) => {
    const d = await lerCorpo(c, prazoRepasseSchema);
    return c.json(await deps.banco.rpc<{ prazoRepasseDias: number }>("portal_financeiro_prazo_repasse", {
      ...quem(c), p_dias: d.prazoRepasseDias ?? null,
    }));
  });

  app.get("/v1/escritorio/financeiro/resumo", async (c) => {
    return c.json(await deps.banco.rpc<ResumoFinanceiro>("portal_financeiro_resumo", quem(c)));
  });

  app.get("/v1/escritorio/financeiro/caixa", async (c) => {
    return c.json(await deps.banco.rpc<CaixaFinanceiro>("portal_financeiro_caixa", quem(c)));
  });

  // Exportação para o contador (FI-21): o que vai no arquivo e os dados dele. O arquivo é
  // montado na tela; a exportação fica no histórico do escritório.
  app.get("/v1/escritorio/financeiro/exportacoes/previa", async (c) => {
    const mes = c.req.query("mes") ?? "";
    if (!/^\d{4}-\d{2}-01$/.test(mes)) throw new ErroDominio("VALIDATION_ERROR", { campos: ["mes"] });
    return c.json(await deps.banco.rpc<PreviaExportacao>("portal_financeiro_exportacao_previa", { ...quem(c), p_mes: mes }));
  });

  app.post("/v1/escritorio/financeiro/exportacoes", async (c) => {
    const d = await lerCorpo(c, exportarSchema);
    return c.json(await deps.banco.rpc<DadosExportacao>("portal_financeiro_exportar", { ...quem(c), p_dados: d }), 201);
  });

  // Mandar a exportação ao contador (F3.50, FI-21): quem exportou confere e manda. A planilha vem
  // do navegador (a mesma que baixou) e vai anexada. O envio, saído ou não, fica registrado.
  app.post("/v1/escritorio/financeiro/exportacoes/:id/enviar", async (c) => {
    const d = await lerCorpo(c, enviarContadorSchema);
    const id = idDaRota(c, "id");
    const p = await deps.banco.rpc<{ para: string; contador: string; escritorio: string; mes: string; quem: string; responderPara: string | null }>(
      "portal_financeiro_envio_preparar", { ...quem(c), p_exportacao: id });
    let situacao: "ENVIADO" | "FALHOU" = "FALHOU";
    let linkAte: string | null = null;
    if (deps.emails) {
      try {
        // Os comprovantes do mês vão num .zip, por link que vale 30 dias (F3.89, decisão 9).
        const pasta = await garantirPasta(deps, quem(c), id);
        const ate = new Date(Date.now() + VALIDADE_LINK_PASTA_S * 1000);
        const links = pasta ? await linksDaPasta(deps, pasta, VALIDADE_LINK_PASTA_S) : [];
        await deps.emails.enviar({
          para: p.para, responderPara: p.responderPara, anexos: [{ nome: d.nome, base64: d.arquivo }],
          ...exportacaoContador({
            contador: p.contador, escritorio: p.escritorio, mes: p.mes, quem: p.quem, arquivo: d.nome,
            pasta: pasta ? { arquivos: pasta.arquivos, ate: ate.toISOString(), links } : null,
          }),
        });
        situacao = "ENVIADO";
        if (pasta) linkAte = ate.toISOString();
      } catch {
        situacao = "FALHOU";
      }
    }
    return c.json(await deps.banco.rpc<EnvioContador>("portal_financeiro_envio_registrar", {
      ...quem(c), p_exportacao: id, p_situacao: situacao, p_link_ate: linkAte,
    }));
  });

  // Escritório › Ajustes do financeiro (F3.50): o contador, o saldo de abertura e o prazo; a meta só para ler.
  app.get("/v1/escritorio/financeiro/ajustes", async (c) => c.json(await deps.banco.rpc<AjustesFinanceiro>("portal_financeiro_ajustes", quem(c))));
  app.put("/v1/escritorio/financeiro/ajustes", async (c) => {
    const d = await lerCorpo(c, salvarAjustesSchema);
    return c.json(await deps.banco.rpc<AjustesFinanceiro>("portal_financeiro_ajustes_salvar", { ...quem(c), p_dados: d }));
  });
  app.post("/v1/escritorio/financeiro/ajustes/abertura", async (c) => {
    const d = await lerCorpo(c, corrigirAberturaSchema);
    return c.json(await deps.banco.rpc<AjustesFinanceiro>("portal_financeiro_abertura_corrigir", { ...quem(c), p_dados: d }));
  });
  // A meta de receita (F3.49): só a sócia dona; meses fechados não mudam.
  app.put("/v1/escritorio/financeiro/meta", async (c) => {
    const d = await lerCorpo(c, definirMetaSchema);
    return c.json(await deps.banco.rpc<MetasReceita>("portal_financeiro_meta", { ...quem(c), p_dados: d }));
  });
  // Tirar a meta (F3.90): sem meta a partir de um mês; os meses fechados não mudam.
  app.post("/v1/escritorio/financeiro/meta/tirar", async (c) => {
    const d = await lerCorpo(c, tirarMetaSchema);
    return c.json(await deps.banco.rpc<MetasReceita>("portal_financeiro_meta_tirar", { ...quem(c), p_dados: d }));
  });

  // Importar planilha (F3.55, VA-05). O arquivo chega como corpo binário e é lido aqui, na
  // memória: ao banco vão só as células. Nada entra no cadastro antes de importar.
  // De outro sistema (F3.56): ?origem=ASTREA traz o backup já lido no navegador, em JSON
  // comprimido (só as abas que podem entrar têm células); ?origem=ADVBOX_PLANILHA é a planilha
  // exportada do ADVBOX, lida aqui como a planilha comum. Nos dois, a API reconhece as abas e liga
  // as colunas pelo modelo do sistema; o banco confere que é a sócia dona.
  app.post("/v1/escritorio/importacoes", async (c) => {
    const q = enviarImportacaoSchema.safeParse({ oQue: c.req.query("oQue"), nome: c.req.query("nome"), origem: c.req.query("origem") ?? undefined });
    if (!q.success) throw new ErroDominio("VALIDATION_ERROR", { campos: q.error.issues.map((i) => String(i.path[0])) });
    const { origem } = q.data;
    const tamanho = Number(c.req.header("content-length") ?? 0);
    if (tamanho > LIMITE_ARQUIVO_BYTES) throw new ErroDominio("VALIDATION_ERROR", { motivo: "ARQUIVO_GRANDE" });
    const bytes = new Uint8Array(await c.req.arrayBuffer());
    if (bytes.length > LIMITE_ARQUIVO_BYTES) throw new ErroDominio("VALIDATION_ERROR", { motivo: "ARQUIVO_GRANDE" });
    let abas: AbaLida[];
    let sistema: AbaParaOBanco[] | undefined;
    if (origem === "ASTREA") {
      // O JSON das abas lidas cabe em 64 MB descomprimido (10.000 linhas por aba).
      const lido = backupLidoSchema.safeParse(await descomprimirJson(bytes, 64 * 1024 * 1024));
      if (!lido.success) throw new ErroDominio("VALIDATION_ERROR", { motivo: "ARQUIVO_FORMATO" });
      if (lido.data.abas.some((a) => (a.celulas?.length ?? 0) > LIMITE_BACKUP_LINHAS)) throw new ErroDominio("VALIDATION_ERROR", { motivo: "ARQUIVO_GRANDE" });
      sistema = prepararAbas("ASTREA", lido.data.abas);
      if (!sistema.some((a) => a.lida && a.celulas.length > 0)) throw new ErroDominio("VALIDATION_ERROR", { motivo: "ARQUIVO_VAZIO" });
    } else {
      try {
        // A planilha do ADVBOX tem até 10.000 linhas; a comum, 2.000.
        abas = await lerPlanilha(bytes, q.data.nome, origem === "ADVBOX_PLANILHA" ? { bytes: LIMITE_ARQUIVO_BYTES, linhas: LIMITE_BACKUP_LINHAS } : undefined);
      } catch (e) {
        if (e instanceof ErroArquivo) throw new ErroDominio("VALIDATION_ERROR", { motivo: e.motivo });
        throw new ErroDominio("VALIDATION_ERROR", { motivo: "ARQUIVO_FORMATO" });
      }
      if (origem === "ADVBOX_PLANILHA") {
        sistema = prepararAbas("ADVBOX_PLANILHA", abas.map((a) => ({ nome: a.nome, linhas: a.linhas.length, colunas: a.colunas, celulas: a.linhas })),
          q.data.oQue === "CASOS" ? "CASOS" : "CLIENTES");
      }
    }
    if (sistema) abas = sistema.map((a) => ({ nome: a.nome, colunas: a.colunas, linhas: a.celulas }));
    const r = await deps.banco.rpc<Importacao>("portal_importacao_criar", {
      ...quem(c),
      p_dados: {
        arquivoNome: q.data.nome, oQue: q.data.oQue, abas: abas!, origem,
        ...(sistema && origem !== "PLANILHA"
          ? {
            modelo: MODELOS[origem].versao,
            sistema: sistema.map((a) => ({ nome: a.nome, linhas: a.linhas, destino: a.destino, reconhecida: a.reconhecida, porModelo: a.porModelo })),
          }
          : {}),
      },
    });
    return c.json(r, 201);
  });
  app.get("/v1/escritorio/importacoes", async (c) => {
    return c.json({ importacoes: await deps.banco.rpc<Importacao[]>("portal_importacoes", quem(c)) });
  });
  app.get("/v1/escritorio/importacoes/:id", async (c) => {
    return c.json(await deps.banco.rpc<Importacao>("portal_importacao", { ...quem(c), p_importacao: idDaRota(c, "id") }));
  });
  app.post("/v1/escritorio/importacoes/:id/pares", async (c) => {
    const d = await lerCorpo(c, ligacaoImportacaoSchema);
    return c.json(await deps.banco.rpc<ParesImportacao>("portal_importacao_pares", { ...quem(c), p_importacao: idDaRota(c, "id"), p_dados: d }));
  });
  app.patch("/v1/escritorio/importacoes/:id/colunas", async (c) => {
    const d = await lerCorpo(c, colunasImportacaoSchema);
    return c.json(await deps.banco.rpc<ResumoPrevia & { versao: number }>("portal_importacao_colunas", {
      ...quem(c), p_importacao: idDaRota(c, "id"), p_versao: d.versao, p_dados: { aba: d.aba, ligacao: d.ligacao, pares: d.pares ?? {}, arquivados: d.arquivados },
    }));
  });
  // F3.116: a escolha dos arquivados no passo das abas do backup do Astrea.
  app.patch("/v1/escritorio/importacoes/:id/arquivados", async (c) => {
    const d = await lerCorpo(c, arquivadosImportacaoSchema);
    return c.json(await deps.banco.rpc<Importacao>("portal_importacao_arquivados", {
      ...quem(c), p_importacao: idDaRota(c, "id"), p_versao: d.versao, p_dados: { arquivados: d.arquivados },
    }));
  });
  // F3.117: a prévia do financeiro agrupada (Recebidos, Em aberto, Despesas), 50 por vez.
  app.get("/v1/escritorio/importacoes/:id/lancamentos", async (c) => {
    const r = filtroLancamentosSchema.safeParse({
      grupo: c.req.query("grupo") || undefined, situacao: c.req.query("situacao") || undefined,
      q: c.req.query("q") || undefined, pular: c.req.query("pular") || undefined,
    });
    if (!r.success) throw new ErroDominio("VALIDATION_ERROR", { campos: r.error.issues.map((i) => String(i.path[0])) });
    return c.json(await deps.banco.rpc<PreviaImportacao>("portal_importacao_lancamentos", {
      ...quem(c), p_importacao: idDaRota(c, "id"), p_grupo: r.data.grupo ?? null, p_situacao: r.data.situacao ?? null,
      p_q: r.data.q ?? null, p_pular: r.data.pular ?? 0,
    }));
  });
  app.get("/v1/escritorio/importacoes/:id/linhas", async (c) => {
    const r = filtroLinhasSchema.safeParse({ situacao: c.req.query("situacao") || undefined, q: c.req.query("q") || undefined, desde: c.req.query("desde") || undefined });
    if (!r.success) throw new ErroDominio("VALIDATION_ERROR", { campos: r.error.issues.map((i) => String(i.path[0])) });
    return c.json(await deps.banco.rpc<PreviaImportacao>("portal_importacao_linhas", {
      ...quem(c), p_importacao: idDaRota(c, "id"), p_situacao: r.data.situacao ?? null, p_q: r.data.q ?? null, p_desde: r.data.desde ?? 0,
    }));
  });
  app.patch("/v1/escritorio/importacoes/:id/linhas/:n", async (c) => {
    const n = Number(c.req.param("n"));
    // A linha 1 é o cabeçalho; o backup traz até 10.000 linhas (a última é a 10.001).
    if (!Number.isInteger(n) || n < 2 || n > 10001) throw new ErroDominio("NOT_FOUND");
    const d = await lerCorpo(c, linhaImportacaoSchema);
    return c.json(await deps.banco.rpc<ResumoPrevia & { linha: LinhaPrevia; versao: number }>("portal_importacao_linha", {
      ...quem(c), p_importacao: idDaRota(c, "id"), p_numero: n, p_dados: d,
    }));
  });
  app.post("/v1/escritorio/importacoes/:id/decisoes", async (c) => {
    const d = await lerCorpo(c, decidirImportacaoSchema);
    return c.json(await deps.banco.rpc<ResumoPrevia & { decididas: number }>("portal_importacao_decidir", { ...quem(c), p_importacao: idDaRota(c, "id"), p_dados: d }));
  });
  app.post("/v1/escritorio/importacoes/:id/cancelar", async (c) => {
    await deps.banco.rpc("portal_importacao_cancelar", { ...quem(c), p_importacao: idDaRota(c, "id") });
    return c.json({ ok: true });
  });
  app.post("/v1/escritorio/importacoes/:id/importar", async (c) => {
    const d = await lerCorpo(c, importarSchema);
    return c.json(await deps.banco.rpc<Importacao>("portal_importacao_importar", { ...quem(c), p_importacao: idDaRota(c, "id"), p_versao: d.versao }));
  });
  app.get("/v1/escritorio/importacoes/:id/desfazer", async (c) => {
    return c.json(await deps.banco.rpc<PlanoDesfazer>("portal_importacao_plano_desfazer", { ...quem(c), p_importacao: idDaRota(c, "id") }));
  });
  app.post("/v1/escritorio/importacoes/:id/desfazer", async (c) => {
    const d = await lerCorpo(c, desfazerImportacaoSchema);
    return c.json(await deps.banco.rpc<Importacao & { feito: PlanoDesfazer }>("portal_importacao_desfazer", {
      ...quem(c), p_importacao: idDaRota(c, "id"), p_motivo: d.motivo,
    }));
  });
  app.get("/v1/escritorio/importacoes/:id/fora", async (c) => {
    return c.json(await deps.banco.rpc<LinhasFora>("portal_importacao_fora", { ...quem(c), p_importacao: idDaRota(c, "id") }));
  });
  app.get("/v1/escritorio/importacoes/:id/clientes", async (c) => {
    return c.json(await deps.banco.rpc<ListaClientes>("portal_clientes_da_importacao", {
      ...quem(c), p_importacao: idDaRota(c, "id"), p_juntados: c.req.query("juntados") === "1",
    }));
  });
  app.get("/v1/escritorio/importacoes/:id/origem", async (c) => {
    return c.json({ origem: await deps.banco.rpc<OrigemImportacao | null>("portal_importacao_origem", { ...quem(c), p_importacao: idDaRota(c, "id") }) });
  });

  // Relatórios do sócio (F3.70, IN-15): só a sócia dona; o período vem na consulta e o banco
  // confere (PERIODO_INVALIDO, PERIODO_LONGO). Exportar guarda no histórico.
  const periodoRel = (c: Context<VarsPortal>) => {
    const r = periodoRelatorioSchema.safeParse({
      de: c.req.query("de") || undefined, ate: c.req.query("ate") || undefined, comparar: c.req.query("comparar") || undefined,
    });
    if (!r.success) throw new ErroDominio("VALIDATION_ERROR", { campos: r.error.issues.map((i) => String(i.path[0])), motivo: "PERIODO_INVALIDO" });
    return { p_de: r.data.de ?? null, p_ate: r.data.ate ?? null, p_comparar: r.data.comparar ?? null };
  };
  app.get("/v1/escritorio/financeiro/relatorios/resumo", async (c) => {
    return c.json(await deps.banco.rpc<ResumoRelatorio>("portal_relatorio_resumo", { ...quem(c), ...periodoRel(c) }));
  });
  app.get("/v1/escritorio/financeiro/relatorios/clientes", async (c) => {
    return c.json(await deps.banco.rpc<RelatorioClientes>("portal_relatorio_clientes", { ...quem(c), ...periodoRel(c) }));
  });
  app.get("/v1/escritorio/financeiro/relatorios/clientes/:id", async (c) => {
    return c.json(await deps.banco.rpc<RelatorioCliente>("portal_relatorio_cliente", { ...quem(c), p_cliente: idDaRota(c, "id"), ...periodoRel(c) }));
  });
  app.get("/v1/escritorio/financeiro/relatorios/areas", async (c) => {
    return c.json(await deps.banco.rpc<RelatorioAreas>("portal_relatorio_areas", { ...quem(c), ...periodoRel(c) }));
  });
  app.get("/v1/escritorio/financeiro/relatorios/responsaveis", async (c) => {
    return c.json(await deps.banco.rpc<RelatorioResponsaveis>("portal_relatorio_responsaveis", { ...quem(c), ...periodoRel(c) }));
  });
  app.post("/v1/escritorio/financeiro/relatorios/exportacoes", async (c) => {
    const d = await lerCorpo(c, exportarRelatorioSchema);
    return c.json(await deps.banco.rpc<DadosRelatorioExportado>("portal_relatorio_exportar", { ...quem(c), p_dados: d }), 201);
  });

  // Jurídico (EX-01, EX-03, EX-07, EX-14): casos, ficha e mudar etapa.
  app.get("/v1/escritorio/juridico/casos", async (c) => {
    // F3.143: "Como encerrou" vem em minúsculas na URL (?como=importado) e a página dos Encerrados em "pular".
    const f = filtroCasosSchema.safeParse({
      situacao: (c.req.query("situacao") || "ANDAMENTO").toUpperCase(), q: c.req.query("q") || null,
      responsavel: c.req.query("responsavel") || null, etapa: c.req.query("etapa") || null,
      como: c.req.query("como") ? c.req.query("como")!.toUpperCase() : null, pular: c.req.query("pular") || 0,
    });
    if (!f.success) throw new ErroDominio("VALIDATION_ERROR", { campos: [...new Set(f.error.issues.map((i) => String(i.path[0] ?? "situacao")))] });
    const uuid = /^[0-9a-f-]{36}$/i;
    if ((f.data.responsavel && !uuid.test(f.data.responsavel)) || (f.data.etapa && !uuid.test(f.data.etapa))) {
      throw new ErroDominio("VALIDATION_ERROR", { campos: ["filtro"] });
    }
    return c.json(await deps.banco.rpc<ListaCasos>("portal_juridico_casos", {
      ...quem(c), p_situacao: f.data.situacao, p_q: f.data.q ?? null, p_responsavel: f.data.responsavel ?? null, p_etapa: f.data.etapa ?? null,
      p_como: f.data.como ?? null, p_pular: f.data.pular,
    }));
  });

  app.get("/v1/escritorio/juridico/opcoes", async (c) => {
    return c.json(await deps.banco.rpc<OpcoesCaso>("portal_juridico_opcoes", quem(c)));
  });

  app.post("/v1/escritorio/juridico/casos", async (c) => {
    const d = await lerCorpo(c, criarCasoSchema);
    return c.json(await deps.banco.rpc<{ id: string; versao: number }>("portal_juridico_caso_criar", {
      ...quem(c), p_dados: { ...d, numero: d.numero ? digitosCnj(d.numero) : null },
    }), 201);
  });

  app.get("/v1/escritorio/juridico/casos/:id", async (c) => {
    return c.json(await deps.banco.rpc<FichaCaso>("portal_juridico_caso", { ...quem(c), p_caso: idDaRota(c, "id") }));
  });

  app.put("/v1/escritorio/juridico/casos/:id", async (c) => {
    const { versao, ...d } = await lerCorpo(c, editarCasoSchema);
    return c.json(await deps.banco.rpc<{ id: string; versao: number }>("portal_juridico_caso_editar", {
      ...quem(c), p_caso: idDaRota(c, "id"), p_versao: versao, p_dados: { ...d, numero: d.numero ? digitosCnj(d.numero) : null },
    }));
  });

  app.post("/v1/escritorio/juridico/casos/:id/clientes", async (c) => {
    const d = await lerCorpo(c, clienteDoCasoSchema);
    return c.json(await deps.banco.rpc<{ id: string }>("portal_juridico_caso_cliente", { ...quem(c), p_caso: idDaRota(c, "id"), p_dados: d }), 201);
  });

  // F3.148: registrar o resultado do caso que veio encerrado de outro sistema. Sem aviso ao cliente.
  app.post("/v1/escritorio/juridico/casos/:id/resultado", async (c) => {
    const { versao, ...d } = await lerCorpo(c, registrarResultadoSchema);
    return c.json(await deps.banco.rpc<{ id: string; versao: number; resultado: string }>("portal_juridico_caso_resultado", {
      ...quem(c), p_caso: idDaRota(c, "id"), p_versao: versao, p_dados: d,
    }));
  });

  app.post("/v1/escritorio/juridico/casos/:id/etapa", async (c) => {
    const { versao, ...d } = await lerCorpo(c, mudarEtapaSchema);
    return c.json(await deps.banco.rpc<{ id: string; versao: number; encerrado: boolean; aviso: string | null }>("portal_juridico_caso_etapa", {
      ...quem(c), p_caso: idDaRota(c, "id"), p_versao: versao, p_dados: d,
    }));
  });

  // Prazos e tarefas (EX-02, EX-04, PD-05, IN-08).
  const uuidOuNulo = (v: string | undefined, campo: string) => {
    if (!v) return null;
    if (!/^[0-9a-f-]{36}$/i.test(v)) throw new ErroDominio("VALIDATION_ERROR", { campos: [campo] });
    return v;
  };

  app.get("/v1/escritorio/juridico/prazos", async (c) => {
    const mostrar = (c.req.query("mostrar") || "ABERTOS").toUpperCase();
    if (!(MOSTRAR_PRAZOS as readonly string[]).includes(mostrar)) throw new ErroDominio("VALIDATION_ERROR", { campos: ["mostrar"] });
    return c.json(await deps.banco.rpc<ListaPrazos>("portal_juridico_prazos", {
      ...quem(c), p_mostrar: mostrar, p_responsavel: uuidOuNulo(c.req.query("responsavel"), "responsavel"),
    }));
  });

  app.post("/v1/escritorio/juridico/prazos", async (c) => {
    const d = await lerCorpo(c, prazoSchema);
    return c.json(await deps.banco.rpc<{ id: string }>("portal_juridico_prazo_criar", { ...quem(c), p_dados: d }), 201);
  });

  // Editar prazo e tarefa (F3.39): pela versão lida (PT-19); o caso não muda.
  app.put("/v1/escritorio/juridico/prazos/:id", async (c) => {
    const { versao, ...d } = await lerCorpo(c, editarPrazoSchema);
    return c.json(await deps.banco.rpc<{ id: string; versao: number; campos: string[] }>("portal_juridico_prazo_editar", {
      ...quem(c), p_prazo: idDaRota(c, "id"), p_versao: versao, p_dados: d,
    }));
  });

  app.put("/v1/escritorio/juridico/tarefas/:id", async (c) => {
    const { versao, ...d } = await lerCorpo(c, editarTarefaSchema);
    return c.json(await deps.banco.rpc<{ id: string; versao: number; campos: string[] }>("portal_juridico_tarefa_editar", {
      ...quem(c), p_tarefa: idDaRota(c, "id"), p_versao: versao, p_dados: d,
    }));
  });

  app.post("/v1/escritorio/juridico/prazos/:id/cumprido", async (c) => {
    return c.json(await deps.banco.rpc<{ id: string; cumpridoEm: string }>("portal_juridico_prazo_cumprido", { ...quem(c), p_prazo: idDaRota(c, "id") }));
  });

  app.get("/v1/escritorio/juridico/tarefas", async (c) => {
    const visao = (c.req.query("visao") || "MINHAS").toUpperCase();
    if (!(VISOES_TAREFAS as readonly string[]).includes(visao)) throw new ErroDominio("VALIDATION_ERROR", { campos: ["visao"] });
    return c.json(await deps.banco.rpc<ListaTarefas>("portal_juridico_tarefas", {
      ...quem(c), p_visao: visao, p_responsavel: uuidOuNulo(c.req.query("responsavel"), "responsavel"),
    }));
  });

  app.post("/v1/escritorio/juridico/tarefas", async (c) => {
    const d = await lerCorpo(c, tarefaSchema);
    return c.json(await deps.banco.rpc<{ id: string }>("portal_juridico_tarefa_criar", { ...quem(c), p_dados: d }), 201);
  });

  app.post("/v1/escritorio/juridico/tarefas/:id/concluida", async (c) => {
    const d = await lerCorpo(c, concluirTarefaSchema);
    return c.json(await deps.banco.rpc<{ id: string; concluida: boolean }>("portal_juridico_tarefa_concluir", {
      ...quem(c), p_tarefa: idDaRota(c, "id"), p_concluir: d.concluir,
    }));
  });

  app.post("/v1/escritorio/juridico/tarefas/:id/chegou", async (c) => {
    return c.json(await deps.banco.rpc<{ id: string }>("portal_juridico_tarefa_chegou", { ...quem(c), p_tarefa: idDaRota(c, "id") }));
  });

  // Documentos do caso (EX-05). O arquivo vai direto do navegador para o Storage; aqui só se
  // registra, confere e assina. O caminho é <escritório>/<documento>, montado no servidor.
  app.post("/v1/escritorio/juridico/casos/:id/pedidos", async (c) => {
    const d = await lerCorpo(c, pedirDocumentoSchema);
    return c.json(await deps.banco.rpc<DocumentoFaltando>("portal_juridico_documento_pedir", { ...quem(c), p_caso: idDaRota(c, "id"), p_dados: d }), 201);
  });

  app.post("/v1/escritorio/juridico/pedidos/:id/de-novo", async (c) => {
    return c.json(await deps.banco.rpc<DocumentoFaltando>("portal_juridico_documento_repedir", { ...quem(c), p_pedido: idDaRota(c, "id") }));
  });

  // F3.42: "Pedir de novo" pelo WhatsApp do escritório (aviso "Pedido de documento" na fila).
  app.post("/v1/escritorio/juridico/pedidos/:id/de-novo/whatsapp", async (c) => {
    return c.json(await deps.banco.rpc<DocumentoFaltando>("portal_juridico_documento_repedir_whatsapp", { ...quem(c), p_pedido: idDaRota(c, "id") }));
  });

  app.post("/v1/escritorio/juridico/pedidos/:id/chegou", async (c) => {
    return c.json(await deps.banco.rpc<{ id: string; chegouEm: string }>("portal_juridico_documento_chegou", { ...quem(c), p_pedido: idDaRota(c, "id") }));
  });

  app.post("/v1/escritorio/juridico/casos/:id/documentos", async (c) => {
    const d = await lerCorpo(c, iniciarDocumentoCasoSchema);
    const documento = await deps.banco.rpc<string>("portal_juridico_documento_iniciar", { ...quem(c), p_caso: idDaRota(c, "id"), p_dados: d });
    return c.json({ id: documento, enderecoDeEnvio: await deps.arquivos.enderecoDeEnvio(`${c.get("escritorioId")}/${documento}`) }, 201);
  });

  app.post("/v1/escritorio/juridico/documentos/:id/concluir", async (c) => {
    const doc = idDaRota(c, "id");
    const [registro] = await deps.banco.rpc<{ tipo: string; tamanho: number }[]>("portal_juridico_documento_para_concluir", { ...quem(c), p_documento: doc });
    const chegou = await deps.arquivos.info(`${c.get("escritorioId")}/${doc}`);
    if (!registro || !chegou || chegou.tamanho !== registro.tamanho || chegou.tipo !== registro.tipo) {
      throw new ErroDominio("VALIDATION_ERROR", { campos: ["arquivo"], motivo: "ARQUIVO_NAO_CHEGOU" });
    }
    return c.json(await deps.banco.rpc<DocumentoDoCaso>("portal_juridico_documento_concluir", { ...quem(c), p_documento: doc }));
  });

  app.post("/v1/escritorio/juridico/documentos/:id/abrir", async (c) => {
    const doc = idDaRota(c, "id");
    const nome = await deps.banco.rpc<string>("portal_juridico_documento_abrir", { ...quem(c), p_documento: doc });
    return c.json({ url: await deps.arquivos.enderecoDeLeitura(`${c.get("escritorioId")}/${doc}`, VALIDADE_LEITURA_S, nome), validadeSegundos: VALIDADE_LEITURA_S });
  });

  // Etapas do escritório (EX-07): todos com a área veem; só a sócia dona escreve (o banco confere).
  app.get("/v1/escritorio/juridico/etapas", async (c) => {
    return c.json(await deps.banco.rpc<EtapasEscritorio>("portal_juridico_etapas", quem(c)));
  });

  app.post("/v1/escritorio/juridico/etapas", async (c) => {
    const { versao: _v, ...d } = await lerCorpo(c, etapaSchema);
    return c.json(await deps.banco.rpc<{ id: string; versao: number }>("portal_juridico_etapa_salvar", { ...quem(c), p_id: null, p_versao: null, p_dados: d }), 201);
  });

  app.put("/v1/escritorio/juridico/etapas/:id", async (c) => {
    const { versao, ...d } = await lerCorpo(c, etapaSchema);
    if (!versao) throw new ErroDominio("VALIDATION_ERROR", { campos: ["versao"] });
    return c.json(await deps.banco.rpc<{ id: string; versao: number }>("portal_juridico_etapa_salvar", {
      ...quem(c), p_id: idDaRota(c, "id"), p_versao: versao, p_dados: d,
    }));
  });

  app.post("/v1/escritorio/juridico/etapas/:id/mover", async (c) => {
    const { direcao } = await lerCorpo(c, moverEtapaSchema);
    return c.json(await deps.banco.rpc<Etapa[]>("portal_juridico_etapa_mover", { ...quem(c), p_id: idDaRota(c, "id"), p_direcao: direcao }));
  });

  app.post("/v1/escritorio/juridico/etapas/:id/remover", async (c) => {
    const { moverPara } = await lerCorpo(c, removerEtapaSchema);
    return c.json(await deps.banco.rpc<{ casosMovidos: number; para: string | null }>("portal_juridico_etapa_remover", {
      ...quem(c), p_id: idDaRota(c, "id"), p_mover_para: uuidOuNulo(moverPara ?? undefined, "moverPara"),
    }));
  });

  // Petições (EX-09, a validar): só a resposta à pergunta, sem dado de cliente.
  app.get("/v1/escritorio/juridico/peticoes", async (c) => {
    return c.json(await deps.banco.rpc<{ minhaResposta: RespostaPeticoes | null }>("portal_juridico_peticoes", quem(c)));
  });

  app.post("/v1/escritorio/juridico/peticoes", async (c) => {
    const d = await lerCorpo(c, peticaoSchema);
    return c.json(await deps.banco.rpc<RespostaPeticoes>("portal_juridico_peticoes_responder", { ...quem(c), p_dados: d }), 201);
  });

  // Gerador de petições (EX-09).
  rotasPeticoes(app, deps);
  rotasDocumentos(app, deps);
  rotasDocumentosPessoais(app, deps);
  rotasCarne(app, deps);
  rotasAnexos(app, deps);
  rotasPastaContador(app, deps);
  rotasContratosOab(app, deps);
  rotasPropostaDocx(app, deps);
  rotasPagoAntesLogo(app, deps);
  rotasBaixaParcela(app, deps);
  // Calculadora da Reforma Tributária, só da sócia dona e com a chave ligada (F3.208; FI-26).
  rotasReforma(app, deps);

  return app;
}

/** Rotas de dado de escritório: sessão completa e o escritório escolhido, ainda com vínculo ativo. */
/** O escritório da sessão: o que já veio com a conferência do acesso (F3.136) ou do banco. */
function escritorioDaSessao(c: Context<VarsPortal>, deps: DepsSessao): Promise<string | null> {
  const doContexto = c.get("escritorioDaSessao");
  if (doContexto !== undefined) return Promise.resolve(doContexto);
  const s = c.get("sessao");
  return deps.banco.rpc<string | null>("escritorio_da_sessao", { p_pessoa: s.pessoaId, p_sessao: s.sessaoId });
}

export function exigirEscritorio(deps: DepsSessao): MiddlewareHandler<VarsPortal> {
  return async (c, next) => {
    if (c.get("escritorioId")) return await next();
    const escritorio = await escritorioDaSessao(c, deps);
    if (!escritorio) throw new ErroDominio("ESCRITORIO_REQUIRED");
    c.set("escritorioId", escritorio);
    await next();
  };
}

/** Os campos do cliente com os nomes do banco. */
function clienteParaBanco(d: Partial<DadosCliente>): Record<string, unknown> {
  const r: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(d)) if (CAMPOS_CLIENTE_BANCO[k]) r[CAMPOS_CLIENTE_BANCO[k]] = v;
  return r;
}

/** rep_nome vira repNome (só o primeiro nível). */
function camelCase(o: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(o).map(([k, v]) => [k.replace(/_([a-z])/g, (_, l: string) => l.toUpperCase()), v]));
}
