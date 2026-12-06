# Calculadora da Reforma Tributária no Portal — plano v2

Escrito em 04/12/2026 (Brasília). Esta versão ajusta o `plano-v1.md` com a revisão independente (`revisao-plano-v1.md`) e com as decisões do coordenador. O `plano-v1.md` fica como estava. Não é código, e nada foi alterado no repositório.

## O que mudou da v1

1. **Ids.** Os desenhos passam a D46 e D47 (ordem 96 e 97) e as decisões a DC18 em diante, porque o PR #258 já usa D45 e DC17. A decisão de escopo da Carol de 03/12/2026 vira a DC18.
2. **Ideias.**
   - A VA-06 passa a tratar só da nota fiscal, e a calculadora fica na FI-26 (motivo na 1.1).
   - FI-27 e FI-28 passam a [V1], com itens pendentes.
   - O Console de parâmetros (CO-13) vira pendência. Na v1, os parâmetros entram por migration.
3. **Vigência por data.** Cada parâmetro tem início e fim (`vale_de` e `vale_ate`), não ano. A fonte é sempre a norma, e a OAB/RS fica só para o teste de paridade. O acréscimo de presunção é da LC 224/2025, alterada pela LC 239/2026, e a CSLL só sobe em 01/03/2027.
4. **Art. 127.** As cinco condições estão completas, com a redação marcada "conferir no Planalto". A declaração guarda quem marcou e quando. A redução de 30% não vale para o DAS do Simples unificado.
5. **Simples híbrido.** A escolha passa a ser por semestre. O 1º semestre de 2027 já está decidido, e o prazo da v1 fica alinhado às janelas de 2027 (seção 7).
6. **Partilha.** A partilha de PIS/Cofins da faixa 4 é 23,00%. Com isso, o crédito PJ do unificado (R$ 2,58) fecha e sai das pendências de paridade.
7. **Dados do Financeiro.**
   - A receita sai sem juros e multa.
   - Os advogados são contados por pessoa.
   - O município é escolhido em lista com código IBGE.
   - O fornecedor sem classificação trava a emissão acima de 5% das despesas.
   - As despesas são classificadas primeiro por categoria.
8. **Chave e avisos.** A calculadora fica desligada pela chave `reforma_ligada` até a revisão do contador (E9). O aviso diz que dividendos ficam de fora (Lei 15.270/2025), e a distribuição não é guardada. Os Termos de uso não mudam na v1.
9. **Esforço.** A estimativa passa a 25 a 30 dias. As três decisões em aberto ganham padrão proposto (seção 9).

---

**Escopo da v1** (DC18, Carol, 03/12/2026). Compara Simples unificado, Simples híbrido, Lucro Presumido e Lucro Real, ano a ano de 2027 a 2033, com 2026 como base. Mostra a memória de cálculo e gera o relatório em PDF. Os números vêm do Financeiro do escritório.

**Fica para depois.** Virada, reajuste, honorários por serviço, sensibilidade, XLSX, JSON, diagnóstico guiado e a tela de parâmetros no Console (seção 8).

---

## 1. Ideias, decisões e painel

### 1.1 `IDEIAS.md`

| Código | Seção | Texto proposto | Etiqueta |
|---|---|---|---|
| FI-26 | 4 | Calculadora da Reforma Tributária no Financeiro, só para a sócia dona. Compara Simples unificado, Simples híbrido (por semestre), Lucro Presumido e Lucro Real de 2027 a 2033, com 2026 como base. Usa a receita recebida, as despesas, a folha e a parcela de clientes PJ do próprio Financeiro, mais o que o escritório informa (regime, município e ISS, profissionais e as condições do art. 127). Mostra a memória de cálculo, avisa que é estimativa da sociedade, sem os lucros distribuídos, e gera o relatório em PDF guardado com a versão dos parâmetros | [V1] |
| FI-27 | 4 | Análises da calculadora: virada do melhor regime por faturamento ou pró-labore, reajuste que preserva o resultado de 2026, faixa do IBS (sensibilidade), honorários por serviço com IBS/CBS e o crédito do cliente PJ, e crescimento projetado | [V1] |
| FI-28 | 4 | Planilha XLSX e cenário em JSON da calculadora, e diagnóstico guiado em perguntas para quem não sabe o próprio regime | [V1] |
| CO-13 | 10 | Parâmetros tributários com vigência por data, mantidos pela Equipe T3jus no Console. Cada valor tem fonte na norma e situação (premissa, lei ou oficial). Só a Administração publica, e uma versão nova vale para os cálculos seguintes sem mudar os relatórios já emitidos | [V1] |

**Por que não usar a VA-06 no lugar da FI-26.** A VA-06 está na seção 7, das hipóteses [VAL], e junta a nota fiscal. A calculadora é uma decisão [V1] do Financeiro. Por isso ela fica na FI-26, e o texto da VA-06 passa a ser "Nota fiscal de serviço (a calculadora da reforma tributária virou FI-26 a FI-28)", sem renumerar. Assim nada se repete.

**FI-27 e FI-28 ficam [V1]**, porque a Carol disse "depois", e não "a validar com os pilotos". Cada uma tem o seu item pendente no painel.

**Contagem:** seção 4 passa de 25 para 28, seção 10 de 12 para 13 e o total de 148 para 152.

**Introdução do `IDEIAS.md`:** "FI-26 a FI-28 e CO-13 (calculadora da reforma tributária) a Carol decidiu em 03/12/2026 (DC18), a partir do mapeamento da calculadora da OAB/RS".

### 1.2 Decisões

| Id | Decisão | Situação |
|---|---|---|
| DC18 | Escopo da calculadora (Carol, 03/12/2026). A v1 compara os 4 regimes de 2027 a 2033, com base em 2026, memória e PDF. Virada, reajuste, honorários, sensibilidade, XLSX/JSON e diagnóstico ficam para depois | Fechada. Entra também em `docs/CONTEXTO.md`, no PR 0 |
| DC19 a DC23 | As propostas da seção 9 (quem vê, PDF, nome da seção, prazo frente às janelas de 2027 e base legal do pró-labore) | Viram DC quando a Carol aprovar |

### 1.3 Painel

Antes do PR 0:

- conferir se o #258 já entrou na main;
- conferir de novo os ids F3.213 a F3.215, que a revisão não checou. F3.206 a F3.212, F1.56, E8, E9 e pgTAP a partir de 200 estão livres.

| Item | Texto | Peça | Refs | Status |
|---|---|---|---|---|
| D46 (ordem 96) | Desenho da calculadora no Portal (Financeiro › Reforma tributária): dados, categorias e fornecedores, comparação, transição, memória e relatório | S4 | FI-26 | pendente |
| D47 (ordem 97) | Desenho dos parâmetros tributários no Console. Só quando a F1.56 for priorizada | C1 | CO-13 | pendente |
| F3.206 | Motor de cálculo puro em `packages/domain`, com o cenário de referência | S4 | FI-26 | pendente |
| F3.207 | Parâmetros tributários por migration, com vigência por data e fonte na norma. Atende CO-13 em parte; o resto está na F1.56 | S4 | CO-13 | pendente |
| F3.208 | Dados da calculadora, servidor: cenário, classificação, leitura do Financeiro, chave e api-portal | S4 | FI-26 | pendente |
| F3.209 | Telas do Portal: dados, classificação, comparação, transição e memória | S4 | FI-26 | pendente |
| F3.210 | Relatório em PDF e emissões guardadas | S4 | FI-26 | pendente |
| F3.211 | Paridade fina com a OAB/RS (seção 5.3) | S4 | FI-26 | pendente |
| F3.212 | Análises: virada, reajuste, sensibilidade, honorários por serviço e crescimento | S4 | FI-27 | pendente |
| F3.213 | XLSX, JSON e diagnóstico guiado | S4 | FI-28 | pendente |
| F3.214 | Ligar a calculadora (`reforma_ligada`). Depende da E9 e decide se os Termos precisam de versão nova | S4 | FI-26 | pendente |
| F1.56 | Tela de parâmetros tributários no Console: rascunho, comparação, publicação com motivo e ISS por município | C1 | CO-13 | pendente |

A peça C1 segue o que foi feito na cobrança. B4 é a outra opção, se a Carol preferir.

**Dependências externas novas:**

- **E8.** Alíquotas oficiais. A CBS de referência de 2027 depende da resolução do Senado, com prazo até 22/12/2026: o TCU estimou 11,3%, e a OAB/RS usa 11,20%. Também a referência de 2028 em diante e a PEC que discute adiar a CBS. Quem acompanha: Equipe T3jus. Refs: CO-13.
- **E9.** Revisão técnica por um contador ou tributarista de um piloto, com os casos de teste e um PDF de exemplo, antes de ligar a calculadora. Quem: Carol. Refs: FI-26.

---

## 2. Dados

### 2.1 O que vem do Financeiro

A leitura é feita por `reforma_dados_financeiro(p_pessoa, p_escritorio)`, sem tabela nova. A data final é `hoje_brasilia()` no servidor, nunca vinda do pedido. A janela é dos 12 meses fechados anteriores.

| Dado | Origem | Regra |
|---|---|---|
| Receita de serviço mês a mês e RBT12 | `pagamentos_recebidos` com `caixa = 'ESCRITORIO'`, mais os honorários transferidos de levantamento (a regra do "Entrou" da 0410) | **Sem `multa_juros`.** Os juros e a multa vêm numa coluna separada: não entram no RBT12 nem na base de 32% do Presumido, entram integralmente na base do IRPJ/CSLL do Presumido como receita financeira e entram na base do IBS/CBS. Ficam fora o caixa de terceiros, o reembolso de custas e os empréstimos. A função devolve também quantos meses têm dado |
| Despesas por categoria | `contas_pagar` pagas no período (`valor_pago`, `paga_em`) | ALUGUEL, FORNECEDORES, TAXAS e OUTRAS entram como despesa. PESSOAL é a sugestão da folha. RETIRADAS é a sugestão do pró-labore. Ficam fora IMPOSTOS, CUSTAS, as contas com `cliente_id` e EMPRESTIMOS. A memória diz: TAXAS bancárias têm regime de crédito específico, e os juros de EMPRESTIMOS dedutíveis no Real ficam fora da v1 |
| Despesas por fornecedor | `contas_pagar.fornecedor` normalizado | Só para quem quiser detalhar (seção 2.2) |
| Folha | PESSOAL | Sugestão; o escritório confirma. O FGTS de 8% é calculado |
| Pró-labore | RETIRADAS | Sugestão; o escritório informa só o pró-labore. A distribuição de lucros não é pedida nem guardada |
| Parcela de clientes PJ | `clientes_escritorio.tipo` do cliente do contrato de cada recebimento | Percentual do recebido. O escritório pode ajustar, porque PJ do Simples ou imune não aproveita o crédito |
| Profissionais habilitados | `oab_inscricao` com `removido_em is null` e vínculo ativo no escritório | Conta **pessoas distintas**: inscrição suplementar não conta duas vezes. O escritório confirma quem é sócio e quem não é |

**Menos de 12 meses de dado**, ou financeiro importado só como informação: a tela pede o RBT12. O motor recebe `rbt12 = {valor, origem: FINANCEIRO | INFORMADO}`, e ausente é diferente de zero.

**Premissas que a memória e o aviso mostram:**

- o recebido é tratado como receita (o Simples apura por competência, a não ser na opção pelo regime de caixa);
- a receita é distribuída igualmente pelos meses;
- o preço fica igual e o escritório absorve o IBS/CBS (repasse zero, M9).

### 2.2 O que o escritório informa

- **Regime atual.** Simples unificado, Simples híbrido, Presumido ou Real.
  - Para 2027, o regime do 1º semestre já escolhido, porque a opção fechou em 30/11/2026.
  - "Não sei" fica para a FI-28.
- **Município.** O escritório escolhe numa lista com **código IBGE**. A sugestão vem da `cidade`/`uf` da sede (PA-07), normalizada.
  - Com o município em `reforma_iss_municipios`, usa os parâmetros dele.
  - Sem ele, o escritório informa a modalidade (fixo por profissional ou percentual) e o valor, marcados como "informado pelo escritório".
- **Pessoas.** Sócios, advogados não sócios, empregados, folha mensal e pró-labore mensal.
- **Classificação das despesas, em dois níveis (I1).**
  - **Por categoria, com padrão sugerido:** ALUGUEL regular com 70% de redução; FORNECEDORES regular; TAXAS com regime financeiro; OUTRAS regular. O escritório só ajusta.
  - **Por fornecedor, opcional.** Abre quando o escritório quer detalhar e substitui a categoria naquele fornecedor.
  - Os campos são o tipo (regular, Simples ou não contribuinte), a redução (0, 30, 60 ou 70%), o percentual creditável e o PIS/Cofins de 2026.
  - A memória diz que a redução fica por fornecedor ou categoria, e não por operação (M8).
- **Sem classificação (tratamento conservador).** É o que sobra quando o escritório tira o padrão da categoria ou cria categoria nova.
  - Até 5% das despesas do ano: conta como não contribuinte. A memória mostra o valor e quanto o resultado do Presumido, do Real e do híbrido melhoraria se fosse tudo regular. Uma linha, sem a análise de sensibilidade.
  - Acima de 5%: a tela calcula, mas **a emissão do PDF fica travada** até classificar.
- **Art. 127 (redução de 30% do IBS/CBS).** A sócia dona declara as cinco condições cumulativas do § 1º, II. A redação deve ser **conferida no Planalto** antes de ir para a tela:
  1. os sócios são habilitados e fiscalizados pela OAB;
  2. nenhuma pessoa jurídica é sócia;
  3. a sociedade não é sócia de outra pessoa jurídica;
  4. a sociedade não exerce atividade diferente da habilitação dos sócios;
  5. o serviço da atividade-fim é prestado diretamente pelos sócios, com auxiliares admitidos.

  Ficam gravados quem declarou e quando. O PDF diz "redução aplicada por declaração do escritório". A redução vale só no regime regular (Presumido, Real e IBS/CBS por fora do híbrido) e não no DAS do unificado, e a tela e o PDF dizem isso.
- **Outras entradas.** Receitas extraordinárias do ano e o acréscimo de presunção acima de R$ 5 mi, ligado por padrão.

### 2.3 Onde guardar

Toda tabela abaixo tem:

- `escritorio_id`;
- `call proteger_tabela_escritorio(...)`;
- linha no `inventario_dados`, com o prazo "5 anos depois do fim do contrato (no teste grátis não assinado, 12 meses depois de o acesso fechar)", como `PROPOSTA`;
- `exportar = true`.

A migration termina com `call fechar_acesso()`. As funções abrem com `entrar_escritorio(p_pessoa, p_escritorio, 'reforma.<acao>')` e `so_socio_dono`, e o escritório vem da sessão.

| Tabela | O que guarda | Forma |
|---|---|---|
| `reforma_cenarios` | Um cenário por escritório: regime atual e regime do 1º semestre de 2027, município (IBGE), ISS informado, pessoas, folha, pró-labore, percentual PJ ajustado, RBT12 informado, extraordinárias, opções e a declaração do art. 127 (as 5 condições, `declarado_por`, `declarado_em`). **Sem distribuição de lucros** | `versao` (PT-19). O histórico `reforma.cenario_salvo` vai sem valores |
| `reforma_classificacoes` | A classificação por categoria e, se houver, por fornecedor normalizado | `versao`. Unique `(escritorio_id, nivel, chave)` |
| `reforma_emissoes` | Cada relatório emitido: quem e quando, o retrato das entradas (inclusive a declaração do art. 127), o id da versão dos parâmetros, a versão do motor e o resultado completo | Só inserção |

O cálculo da tela não grava nada.

---

## 3. Parâmetros com vigência por data (CO-13 em parte)

Na v1, os parâmetros entram **por migration**. Cada mudança de alíquota é uma migration nova com motivo, como a regra da implantação antes da tela dela. As tabelas são globais e o motivo fica em `tabelas_sem_escritorio`. Nenhum número fica no código.

| Tabela | Conteúdo |
|---|---|
| `reforma_parametros_versoes` | Número, data da publicação, motivo e migration de origem. Só inserção. As emissões apontam para a versão |
| `reforma_parametros` | `versao_id`, `chave`, `vale_de` (date), `vale_ate` (date, nula se aberta), valor (`numeric(12,8)` para taxa ou centavos para valor), `base_aplicacao` (opcional, por exemplo `IRPJ` ou `CSLL`), fonte normativa (norma, artigo e link), situação (PREMISSA, LEI ou OFICIAL) e observação. Na mesma versão e chave, as vigências não se sobrepõem (`exclude` com `daterange`) |
| `reforma_iss_municipios` | Código IBGE, UF, nome, modalidade, UFM ou valor anual por profissional, quantidade de UFM, alíquota, alíquota do Simples fora do DAS, vigência e fonte (lei municipal) |
| `municipios_ibge` | A lista dos municípios para a escolha, carregada por migration |

**Como o motor usa a vigência.**

- O cálculo continua anual, mas cada parâmetro é lido por mês.
- Para cada ano, o motor parte o ano nos meses de cada vigência e proporcionaliza a base: receita igual em todos os meses, como a premissa já declarada.
- Exemplo: em 2027, a CSLL do Presumido usa o acréscimo de 10% (35,2%) em janeiro e fevereiro e de 20% (38,4%) de março a dezembro, sobre a parcela acima do limite.
- Mudar a regra depois não quebra as emissões guardadas, porque o modelo já aceita qualquer data de corte.

**Carga inicial (migration 1221).** A fonte é a norma, e cada linha leva o link do Planalto ou do ato:

- **CBS.**
  - Referência de 2027: 11,3%, cálculo do TCU, como PREMISSA até a resolução do Senado (E8).
  - Cobrada em 2027 e 2028: a referência menos 0,1 ponto, 11,2%, pela LC 214/2025, arts. 344 e 347. Conferir.
  - De 2029 a 2033: um parâmetro por ano, todos PREMISSA.
  - Premissa proposta para depois da transição: a estimativa da Resolução CGIBS nº 14/2026, de 27,91% somados (CBS 9,21% e IBS 18,70%).
  - O conjunto da OAB/RS (11,3% e 18,7%) fica só no teste de paridade.
- **IBS.** 0,1% em 2027 e 2028. De 2029 a 2032, 10, 20, 30 e 40% da referência, e 100% em 2033 (LC 214/2025, EC 132/2023).
- **ISS mantido.** 100% até 2028, depois 90, 80, 70 e 60%, e 0% em 2033 (EC 132/2023).
- **Redução do art. 127 da LC 214/2025.** Fator de 0,70.
- **Anexo IV da LC 123/2006.** As 6 faixas, cada uma com alíquota nominal, valor a deduzir e partilha. A faixa 4 tem 14% e R$ 39.780, com IRPJ 17,80%, CSLL 19,20%, Cofins 18,90%, PIS 4,10% e ISS 40% (PIS e Cofins somam 23,00%). Conferir a tabela inteira no texto compilado.
- **Limites.** Sublimite de R$ 3,6 mi e teto de R$ 4,8 mi.
- **Presunção de 32%.** O acréscimo vem da LC 224/2025, alterada pela LC 239/2026:
  - IRPJ: 10% em 2026 e 20% a partir de 01/01/2027;
  - CSLL: 10% de 01/04/2026 a 28/02/2027 e 20% a partir de 01/03/2027;
  - vale só sobre a parcela acima de R$ 5 mi.

  A observação registra as liminares e a discussão no STF. O cenário judicial fica para depois.
- **Demais tributos.**
  - PIS/Cofins: 3,65% cumulativo e 9,25% não cumulativo, até 31/12/2026.
  - CPP de 20%, RAT de 1%, patronal regular de 26,8% e FGTS de 8%.
  - Adicional do IRPJ: 10% acima de R$ 240 mil por ano.
- **Crédito do fornecedor do Simples.** Premissa de 4%, ajustada por τ do ano dividido por τ pleno. Marcar como PREMISSA da ferramenta, sem norma; a memória diz isso.
- **ISS de Porto Alegre.** 35 UFM por mês, UFM de R$ 6,0411, e alíquota de 5%. Fonte: lei municipal, a citar.

O PDF não menciona a OAB/RS como fonte nem como validação.

---

## 4. Motor de cálculo

### 4.1 Onde mora

Fica em `packages/domain/src/`, sem subpasta, como o resto do pacote:

- `reforma.ts`: entrada `calcular` e `calcularSerie`;
- `reforma_tipos.ts`, `reforma_regras.ts` (leitura por data), `reforma_base.ts`, `reforma_simples.ts`, `reforma_presumido.ts`, `reforma_real.ts` e `reforma_memoria.ts`;
- `reforma.test.ts`.

O motor é puro: sem banco, relógio ou rede. Roda no Deno, pela api-portal, que monta as entradas, chama o motor e devolve. A tela, o PDF e a emissão usam o mesmo resultado.

### 4.2 Entradas e saídas

**Entradas.**

- O cenário, como na seção 2. Para o Simples, a escolha por semestre: `simples_semestres: {ano: {s1: UNIFICADO | HIBRIDO, s2: ...}}`.
- Os parâmetros com vigências e o id da versão.
- O ano.

**Saída por regime.**

- Elegibilidade, com o motivo.
- Bases.
- Débitos e créditos separados.
- Cada tributo.
- Despesas, resultado, carga, margem e crédito PJ por R$ 100.
- Variação frente a 2026 e o regime de maior resultado.
- A memória: linhas com rótulo, fórmula, valores, resultado, chave do parâmetro, vigência e fonte.
- A versão do motor e a versão dos parâmetros.

Valores saem no tipo `Dinheiro` (centavos), para as telas usarem `formatar`.

**Simples por semestre.**

- Cada ano do Simples sai em duas metades, cada uma calculada com a escolha do semestre e metade da receita e das despesas. O RBT12 da alíquota efetiva é o mesmo do ano, como premissa da v1.
- Os cartões mostram três opções do Simples:
  - unificado nos dois semestres;
  - híbrido nos dois;
  - em 2027, "1º semestre como já escolhido + 2º semestre híbrido", e o inverso.
- O aviso diz: "O Simples híbrido é escolhido por semestre. O 1º semestre de 2027 já está decidido. O 2º se escolhe em março de 2027".

### 4.3 Fórmulas conferidas contra a referência (2027)

Batem com o cenário do mapeamento, e a revisão refez as contas.

- **Alíquota combinada.** `t = (CBS + IBS) × 0,70`, igual a 7,91% no cenário da OAB/RS.
- **Base do serviço.** `B = (F + t·ISSfixo) / (1 + t·(1 − aISS))`, que supõe preço mantido.
  - Presumido e Real: R$ 1.335.189,31.
  - Híbrido: ISS no DAS a 40% da efetiva, o que dá R$ 1.338.856,79.
- **Débito.** `(B − ISS) × t`.
- **Crédito de fornecedor regular.** `v·τ/(1+τ)·creditável`.
- **Crédito de fornecedor do Simples.** `v·4%·τ_ano/τ_pleno`. Hipótese.
- **Simples unificado.**
  - DAS: efetiva de 11,2375%, DAS de R$ 161.820.
  - CPP com RAT: R$ 81.720.
  - Crédito PJ: efetiva × 23,00% = 2,5846%, ou seja, **R$ 2,58** por R$ 100.
- **Simples híbrido.** DAS pago = `B × efetiva × 77%` = R$ 115.849,60, mais o IBS/CBS por fora.
- **Presumido.** R$ 324.078.
- **Real.** Lucro de R$ 575.030,21 e total de R$ 374.320.
- **2026.**
  - Presumido: R$ 291.717.
  - Unificado e híbrido: iguais, com R$ 243.540.
- **Presumido 2033.** R$ 431.536, com o conjunto da OAB/RS.

### 4.4 Arredondamento e dinheiro (PT-09)

- **Dinheiro.** Centavos inteiros. Dentro do motor, a conta usa BigInt; na saída, converte para `Dinheiro`. É um padrão novo no repositório, então fica documentado no `sistema/README.md`.
- **Taxas.** Inteiros de 10⁻⁸, iguais ao `numeric(12,8)`.
- **Quando arredondar.** Meio para cima, em centavos, uma vez por linha da memória. As linhas seguintes usam o valor arredondado, e os totais são somas de linhas.
- **Na tela.** Carga e margem com 1 casa. Crédito por R$ 100 com 2 casas, meio para cima, como na referência (conferido no F3.211: 7,2785 aparece como 7,28).
- **Diferença conhecida.** A OAB/RS mostra R$ 96.324,75, e a política dá R$ 96.324,76. O teste aceita ±R$ 0,05 nas linhas internas e ±R$ 1 nos cards, com o motivo escrito no teste.

---

## 5. Testes

### 5.1 Cenário de referência (`reforma.test.ts`, nomes com `FI-26:`)

O cenário da seção 5 do mapeamento roda com um **conjunto de parâmetros de teste igual ao da OAB/RS**, que não é a carga 1221.

**Cards de 2027, tolerância de ±R$ 1:**

| Regime | Tributos 2026 | Tributos 2027 | Resultado 2027 | Carga | Margem | Crédito PJ/R$ 100 |
|---|---:|---:|---:|---:|---:|---:|
| Unificado | 243.540 | 243.540 | 534.300 | 16,9% | 37,1% | 2,58 |
| Híbrido (ano inteiro) | 243.540 | 290.227 | 487.613 | 20,2% | 33,9% | 7,02 |
| Presumido | 291.717 | 324.078 | 453.762 | 22,5% | 31,5% | 7,28 |
| Real | 395.852 | 374.320 | 403.520 | 26,0% | 28,0% | 7,28 |

O Real de 2026 diverge de propósito: o teste fixa R$ 390.452,61 e reconstrói os R$ 395.852 da referência (5.3).

**Linhas internas de 2027, tolerância de ±R$ 0,05:**

- despesas de R$ 662.160;
- DAS de R$ 161.820 e CPP de R$ 81.720;
- base do híbrido de R$ 1.338.856,79 e DAS pago de R$ 115.849,60;
- base do Presumido e do Real de R$ 1.335.189,31 e ISS de R$ 10.149,04;
- créditos de R$ 8.485,93 e IBS/CBS líquido de R$ 96.324,75;
- lucro do Real de R$ 575.030,21.

**2033:** 243.540, 360.921, 431.536 e 455.662.

**Vigência.** Os parâmetros do teste trazem o acréscimo com vigência por data. Abaixo de R$ 5 mi não muda nada, como na referência.

### 5.2 Casos da v1

- **Receita.** Receita zero, RBT12 vazio e RBT12 informado. Juros e multa fora do RBT12 e dentro da base do IBS/CBS.
- **Limites.** R$ 3,6 mi, R$ 4,8 mi e R$ 5 mi, com um centavo abaixo, igual e um acima.
  - Em 2027, a CSLL acima de R$ 5 mi com 2 meses a 35,2% e 10 a 38,4%.
  - O IRPJ com 38,4% o ano inteiro.
- **Anos.** 2026, 2027, 2028, 2029, 2032 e 2033.
- **Simples por semestre.** As 4 combinações em 2027.
- **Art. 127.** Redução declarada e não declarada. Uma condição desmarcada desliga a redução, e a redução nunca vale no DAS do unificado.
- **ISS.** Fixo e percentual, num município que não é Porto Alegre e num município sem parâmetro.
- **Fornecedores.** Regular, Simples e não contribuinte. Crédito maior que o débito, mostrado como saldo. Sem classificação até 5% e acima de 5% (emissão travada).
- **Pessoas e Real.** Folha e pró-labore zero. Lucro Real negativo, sem compensação. Parâmetro faltando dá erro claro.
- **pgTAP (a partir do 200).**
  - O escritório A não lê o cenário, a classificação nem as emissões do B (PT-01).
  - Só a sócia dona.
  - Com `reforma_ligada` desligada, as rotas recusam.
  - Emissão só de inserção, e versão de parâmetro que não muda.
  - Vigências sem sobreposição.
  - O RBT12 bate com o "Entrou" dos Relatórios menos juros e multa.
  - Advogado com duas inscrições conta uma vez.
- **Ponta a ponta.** Playwright com axe, no celular e no computador.

### 5.3 Paridade ainda não garantida (F3.211)

**Fechados em 06/12/2026 (testes FI-26 do `reforma.test.ts`, sem mudar cálculo nem parâmetros):**

- **Lucro Real 2026.** O motor dá R$ 390.452,61 e segue a lei. A referência (R$ 395.852) só se reproduz com duas coisas que a lei não faz: o crédito de PIS/Cofins contado duas vezes no lucro (deduz o PIS/Cofins líquido e as compras sem o crédito) e crédito só para aluguel e energia, ignorando a marcação das outras compras. Dá R$ 395.851,65, e o teste reconstrói a conta com o próprio motor. O crédito só serve para deduzir a contribuição e não é receita (Lei 10.833/2003, art. 3º, § 10). Divergência intencional.
- **Arredondamento.** A referência guarda a conta inteira e só arredonda na tela (96.324,7530 → R$ 96.324,75). A política da 4.4 arredonda por linha e dá R$ 96.324,76. Divergência intencional de 1 centavo, escrita no teste.
- **Crédito por R$ 100.** A referência arredonda, não trunca: 7,2785 aparece como 7,28. O motor faz igual.

**Ainda abertos (cada um pede texto da norma ou número da referência que não temos):**

- **Crédito do fornecedor do Simples.** A hipótese `4% × τ_ano/τ_pleno` fecha em 2027 e falta outro cenário e o texto da LC 214/2025 sobre o crédito na compra de optante.
- **Partilha do DAS nas outras faixas e de 2029 a 2033.** A parte do ISS vira IBS, e o crédito PJ do unificado e do híbrido muda. A regra do motor (ISS × `iss_mantido` no DAS do híbrido; a parte que sai gera crédito no unificado) está travada em teste para 2029, sem número da referência.
- **Acréscimo acima de R$ 5 mi.** Por trimestre ou pelo excedente acumulado no ano, e a receita sem IBS/CBS para o limite. Muda a CSLL de janeiro e fevereiro de 2027.
- **Sublimite e teto cruzados durante o ano.** Pede receita mês a mês (com a FI-27).
- **Crescimento projetado**, que vai para FI-27.
- **ISS fixo no Simples acima do sublimite** (tese, fora da v1, seção 8).

O crédito PJ do unificado saiu da lista: fecha com a partilha de 23,00%.

---

## 6. Telas a desenhar (D46)

Passam pela especialista de frontend de SaaS (`docs/IDENTIDADE.md` e `docs/design/conceito-gabinete.md`) e pela Carol antes do código. Ficam em `docs/design/aprovadas/portal-reforma-tributaria/`.

**Portal, Financeiro › Reforma tributária** (`soDono: true`, ao lado de Relatórios). A seção só aparece com `reforma_ligada`.

1. **Primeiro uso e aviso.** É o aviso próprio da calculadora, aceito no primeiro uso, sem mexer nos Termos:
   - estimativa da sociedade, sem valor de parecer;
   - não inclui os lucros distribuídos nem a retenção de IR sobre dividendos (Lei 15.270/2025, conferir a redação);
   - alíquotas de 2027 em diante são premissas;
   - conferir com o contador.

   Os estados são: Financeiro vazio, menos de 12 meses (pede RBT12) e parâmetros novos desde a última emissão.
2. **Dados.** Mostra a receita de 12 meses, com juros e multa à parte, e o RBT12 com origem. Também pede pessoas (as sugestões marcadas "sugerido"), município pela busca IBGE com o ISS, regime atual e do 1º semestre de 2027, percentual PJ e as 5 condições do art. 127. Cada número diz de onde veio.
3. **Classificação.**
   - Categorias com o padrão sugerido, e "Detalhar por fornecedor" opcional.
   - Uma faixa com o valor sem classificação e o limite de 5%.
4. **Comparação.**
   - Seletor de ano e R$/ano, R$/mês ou %.
   - Cartões: unificado, híbrido, opções semestrais em 2027, Presumido e Real.
   - O melhor resultado destacado e o inelegível com motivo.
   - Selo "premissa" nas alíquotas.
   - Nota de que a redução de 30% não vale no DAS.
5. **Transição.** Gráfico do resultado e tabela anual de 2026 a 2033, com o melhor de cada ano e as alíquotas do ano.
6. **Memória.** Seções que abrem por regime, com fórmula, valores, vigência e fonte. As premissas ficam numa caixa própria: preço mantido, receita uniforme, recebido como receita e redução por categoria.
7. **Relatório.**
   - A prévia de impressão: capa, resumo, comparação, transição, memória, dados usados, declaração do art. 127, parâmetros com fonte e o aviso em todas as páginas.
   - "Emitir" fica travado com classificação pendente acima de 5%.
   - A lista das emissões anteriores.

O desenho do Console (D47) só é feito quando a F1.56 entrar.

---

## 7. Riscos

| Risco | Tratamento |
|---|---|
| **Responsabilidade** | Aviso fixo na tela e no PDF, memória com vigência e fonte, e as premissas marcadas. A redução sai "por declaração do escritório". A emissão guarda tudo. A chave `reforma_ligada` fica desligada até a E9. Sem menção à OAB/RS. Os Termos não mudam na v1: o aviso próprio é aceito no primeiro uso, e a F3.214 decide com a Carol se precisa de Termos v2 |
| **Prazo frente às escolhas de 2027** | Opção pelo Simples até 31/01/2027. Híbrido do 2º semestre em março de 2027. Presumido no pagamento da 1ª quota, até o fim de abril de 2027. O híbrido do 1º semestre de 2027 já fechou em 30/11/2026. Com 25 a 30 dias de trabalho a partir de 07/12, mais a aprovação do desenho e a E9, a v1 ligada fica para **a segunda quinzena de fevereiro de 2027**. Proposta (DC22): mirar março e abril, e dizer com clareza que 31/01/2027 não está garantido. A alternativa para 31/01 é ligar só para os pilotos, com o PDF e uma tela única de comparação, deixando a transição e a memória detalhada para depois. Isso exige o desenho aprovado até 18/12 e o contador disponível em janeiro |
| **Alíquotas mudando** (CBS 2027 até 22/12/2026, CGIBS, PEC, LC 239 com liminares) | Parâmetros com vigência por data, por migration, sem número no código. Emissões antigas não mudam e o Portal avisa da versão nova. A E8 acompanha |
| **Permissão** | Só a sócia dona (`so_socio_dono`). As ações `reforma.ver`, `reforma.editar` e `reforma.emitir` são só para SOCIO. A sessão é conferida no servidor |
| **LGPD (PT-11)** | O pró-labore é guardado. A distribuição não é pedida nem guardada. O histórico vai sem valores e os logs sem números (PT-13). Exportação (PT-15). Nada vai a serviço externo. A base legal fica para a Carol (DC23) |
| **Dado incompleto ou mal classificado** | Origem de cada número, meses com dado, sugestões confirmadas, limite de 5% sem classificação e a linha de efeito máximo na memória |
| **Paridade** | Teste de referência no CI e a lista da 5.3 no F3.211 |

---

## 8. Fatias de entrega

A faixa de migrations é **1220–1229**: está livre na main, nas branches remotas e nos PRs abertos (a mais alta é a 1186). Conferir de novo antes do primeiro PR.

| PR | Conteúdo | Painel | Migration | Esforço |
|---|---|---|---|---|
| 0 | `IDEIAS.md` (FI-26 a FI-28, CO-13, texto da VA-06 e contagem), DC18 no painel e no `CONTEXTO.md`, os itens, E8, E9, o histórico e o `conferir` | todos como pendente | — | 1 dia |
| 1 | Motor puro com BigInt, vigência por data, Simples por semestre, memória e os testes 5.1 e 5.2 | F3.206 | — | 7 a 8 dias |
| 2 | Parâmetros: tabelas com vigência, `municipios_ibge`, carga inicial com fonte na norma e pgTAP | F3.207 | 1220 (tabelas e leitura), 1221 (carga e municípios) | 3 dias |
| 3 | Desenho D46 pela especialista e aprovação da Carol, em paralelo aos PRs 1 e 2 | D46 | — | 3 dias, mais a espera |
| 4 | Dados, servidor: `reforma_cenarios`, `reforma_classificacoes`, `reforma_dados_financeiro`, chave `reforma_ligada`, permissões, rotas `/v1/escritorio/financeiro/reforma/*`, inventário e pgTAP | F3.208 | 1222 (cenário, classificação e chave), 1223 (leitura do Financeiro e permissões) | 4 a 5 dias |
| 5 | Telas do Portal com e2e e axe | F3.209 | — | 6 a 7 dias |
| 6 | Relatório: `reforma_emissoes`, emitir, página de impressão e reabertura | F3.210 | 1224 | 2 a 3 dias |
| — | Idas e voltas da revisão (1 ou 2 PRs, como nos outros módulos) | — | 1225–1229 de reserva | 2 a 3 dias |

**Total: 25 a 30 dias**, sem contar a espera da aprovação e da E9.

**Pendências (fora da v1, cada uma com item no painel):**

- **F3.211 (FI-26).** A paridade da seção 5.3.
- **F3.212 (FI-27).** Virada, reajuste, sensibilidade ao IBS, honorários por serviço e crescimento projetado.
- **F3.213 (FI-28).** XLSX, cenário em JSON com validação antes de substituir o ativo e diagnóstico guiado.
- **F3.214 (FI-26).** Ligar a calculadora depois da E9 e decidir se os Termos de uso precisam de versão nova.
- **F1.56 e D47 (CO-13).** A tela de parâmetros no Console.
- **Também depois:**
  - cenário judicial do acréscimo de presunção;
  - tese do ISS fixo no Simples acima do sublimite;
  - juros de empréstimo dedutíveis no Real;
  - redução por operação, e não por fornecedor.

---

## 9. Decisões a levar à Carol, com padrão proposto

| Id proposto | Pergunta | Padrão proposto |
|---|---|---|
| DC19 | Quem vê a calculadora | Só a sócia dona (`soDono`), como os Relatórios do sócio, porque mostra folha e pró-labore |
| DC20 | Como sai o PDF | Pela impressão do navegador, como os Relatórios do sócio e o carnê, com a emissão guardada no servidor para reabrir igual |
| DC21 | Nome da seção | "Reforma tributária", no Financeiro, ao lado de Relatórios |
| DC22 | Prazo frente às janelas de 2027 | Mirar o 2º semestre do híbrido (março) e o Presumido (abril), e não prometer 31/01/2027 (seção 7) |
| DC23 | Base legal do pró-labore no inventário | Legítimo interesse do escritório, com finalidade "simulação tributária". A alternativa é a execução do contrato social |
