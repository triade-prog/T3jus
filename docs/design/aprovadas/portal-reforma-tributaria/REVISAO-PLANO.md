# Revisão do plano v1 da calculadora da Reforma Tributária

Revisão feita em 04/12/2026 (Brasília) por um segundo especialista. O plano revisado é `plano-v1.md`. As fontes conferidas foram o `mapeamento-oabrs.md` e o repositório `t3jus` na branch local, com `git fetch` e as 109 branches remotas e os 2 PRs abertos (#257 e #258). Também foram conferidos o texto da LC 224/2025 no Planalto e notícias e informativos de 2026 sobre a CBS, a LC 239/2026, o Simples híbrido e o art. 127. Nada foi alterado no repositório nem no plano.

**Conclusão.** O plano é bom e está quase pronto. As contas do cenário de referência fecham: refiz à mão os cards de 2027 e o Presumido de 2033, e os valores batem. As regras do CLAUDE.md foram seguidas no geral. Antes do PR 0, porém, é preciso corrigir três ids que já estão ocupados, uma regra tributária com a fonte errada e a lista de condições do art. 127. O plano também precisa dizer quando a ferramenta chega em relação às datas de escolha do regime.

---

## 1. Bloqueantes (corrigir antes do PR 0)

### B1. D45, DC17 e a `ordem` 95 da fase D já estão ocupados pelo PR #258

O PR aberto #258 (branch `claude/project-thread-numubh`, Termos de uso e Política de privacidade, F2.4) cria estes registros:
- `fases/D/D45.json`, com o desenho das páginas Termos e Privacidade, `ordem` 95 e status feito;
- `decisoes/DC17.json`, com a aprovação dos Termos v1 pela Carol em 29/11/2026.

A checagem do plano foi feita só na cópia local, e por isso não pegou esse conflito.

**Correção.** Use **D46 e D47** para os desenhos, com `ordem` 96 e 97, e **DC18 em diante** para as decisões. Antes do PR 0, confira de novo se o #258 já entrou na main.

Os outros ids estão livres na main, nas branches remotas e nos PRs abertos: F1.56, F3.206 a F3.212, E8, E9, FI-26 a FI-28, CO-13 e pgTAP a partir de 200. A faixa de migrations **1220 a 1229 também está livre**: a mais alta em todas as branches remotas é a 1186, e os PRs abertos não trazem migration.

### B2. O acréscimo de presunção vem da LC 239/2026, e a CSLL tem outra data de início

O plano cita a regra como "10% em 2026 e 20% a partir de 2027" e diz que a vigência da CSLL ainda está "a conferir na LC 224/2025". O número de 2027 está certo, mas a fonte está errada:

- A **LC 224/2025** (publicada em 26/12/2025) criou o acréscimo de **10%**.
- A **LC 239/2026** (publicada em 24/11/2026) subiu o acréscimo para **20%**. O texto compilado da LC 224 no Planalto já mostra o inciso VII do § 4º do art. 4º com "20%" e a nota da LC 239/2026.

As datas de início também mudam ao longo do ano:
- **IRPJ:** 38,4% a partir de 01/01/2027.
- **CSLL:** 20% só a partir de **01/03/2027**, por causa da noventena. Em janeiro e fevereiro de 2027 a CSLL fica com 10%, ou seja, 35,2%.
- **CSLL em 2026:** o acréscimo de 10% só valeu a partir do 4º mês depois da publicação da LC 224 (abril de 2026).

O modelo de parâmetros do plano tem `ano` nulo ou por ano. Com isso, ele **não consegue representar uma regra que começa no meio do ano**.

**Correção.**
- Ponha a fonte "LC 224/2025, alterada pela LC 239/2026" na carga 1221.
- Dê aos parâmetros uma vigência por data (`vale_de` e `vale_ate`) e não só por `ano`. A outra saída é declarar na memória que o cálculo é anual e proporcionalizar a CSLL de 2027 (2 meses a 10% e 10 meses a 20%).
- Mesmo fora da v1, o motor precisa aceitar isso desde já. Senão, mudar depois quebra as emissões já guardadas.
- O acréscimo tem liminares contra ele e está em discussão no STF. Isso reforça o "cenário judicial" que o plano deixou para depois.

### B3. A lista de condições do art. 127 está incompleta

A lista do plano tem quatro itens: "sociedade de profissão regulamentada, sócios inscritos, exclusividade e prestadores habilitados".

Pelo art. 127, § 1º, II, da LC 214/2025, as condições para a pessoa jurídica são cumulativas:
1. os sócios são habilitados e fiscalizados pelo conselho, no caso a OAB;
2. **nenhuma pessoa jurídica é sócia**;
3. **a sociedade não é sócia de outra pessoa jurídica**;
4. a sociedade não exerce atividade diferente da habilitação dos sócios;
5. o serviço da atividade-fim é **prestado diretamente pelos sócios**, com auxiliares admitidos.

Os itens 2 e 3 faltam no plano. A redução também vale só para o IBS/CBS no regime regular (Presumido, Real e a parte por fora do híbrido). Não vale para o DAS do Simples unificado. O plano já faz assim, mas a tela e o PDF precisam dizer isso.

**Correção.**
- Liste as cinco condições com a redação da lei.
- Grave quem marcou e quando, já que é uma declaração da sócia dona. O lugar é `reforma_cenarios`, e a emissão leva uma cópia.
- No PDF, escreva "redução aplicada por declaração do escritório".
- Antes de copiar a redação, confira o texto oficial: o texto exato do artigo não abriu nas consultas, e a lista acima vem de fontes secundárias.

### B4. O plano não diz que a ferramenta pode chegar depois das datas de escolha do regime

O plano estima de 18 a 22 dias de trabalho, mais a espera dos desenhos. Pelos PRs, com o desenho em paralelo, a v1 chega por volta de fim de janeiro ou fevereiro de 2027. As datas de escolha são estas:

| Escolha | Prazo |
|---|---|
| Simples híbrido, 1º semestre de 2027 | Já fechou: opção em setembro de 2026, cancelamento até 30/11/2026. A Receita fala em reabrir se a CBS for fixada depois de novembro |
| Opção pelo Simples para 2027 | 31/01/2027 |
| Simples híbrido, 2º semestre de 2027 | Março de 2027 |
| Lucro Presumido | Pagamento da 1ª quota do IRPJ, em geral até o fim de abril de 2027 |

O motor faz conta anual e trata o híbrido como escolha do ano inteiro. Na prática, a escolha é **por semestre**, e 2027 pode ter um semestre unificado e outro híbrido.

**Correção.**
- Ponha na seção 7 o risco "chega depois da decisão de 2027" e leve à Carol a escolha entre: priorizar o motor e o PDF antes das telas do Console (B5), ou aceitar que a v1 serve para o 2º semestre e para 2028.
- Escreva na memória e no aviso que o híbrido é escolhido por semestre e que o 1º semestre de 2027 já está decidido.

---

## 2. Importantes

### I1. O plano vai além do escopo decidido, sobretudo no Console

A Carol decidiu a v1 assim: comparação dos 4 regimes no Portal, de 2027 a 2033 com base em 2026, memória de cálculo e PDF. O plano acrescenta uma frente inteira no Console: CO-13 com rascunho, comparação de versões, publicação com motivo, ISS por município editável, D46, F1.56 e F1.57. São cerca de 4 a 5 dias, mais um desenho para aprovar.

Os parâmetros com vigência são necessários. **A tela do Console para editá-los não é.**

**Proposta.**
- Na v1, as tabelas de parâmetros são versionadas e carregadas por migration. Cada mudança de alíquota é uma migration nova, com motivo, como foi a regra da implantação antes da folha "Implantação assistida".
- A tela do Console fica como item pendente, ou como CO-13 parcial com um pendente no painel.
- Se a Carol quiser a tela já na v1, isso vira uma decisão (DC) explícita, e não um efeito do plano.

A tela de fornecedores com edição em lote também pesa. Uma alternativa mais leve é classificar **por categoria** do Financeiro, com o padrão já sugerido, e só abrir por fornecedor quando o escritório pedir.

### I2. A ideia nova fica parecida com a VA-06 e não registra a decisão da Carol

A VA-06 diz "Nota fiscal de serviço e reforma tributária" e tem a etiqueta [VAL]. O plano deixa a VA-06 como está e cria a FI-26 como [V1], então a mesma ideia fica em dois lugares com etiquetas diferentes.

**Correção.**
- Mude o texto da VA-06 para "Nota fiscal de serviço (a calculadora da reforma tributária virou FI-26 a FI-28)". Isso muda só o texto, sem renumerar.
- Registre a decisão de escopo da Carol como DC no painel, com a data real, no lugar do "<data>" do plano. Ponha a mesma decisão no `docs/CONTEXTO.md`, como pede o próprio arquivo ao listar as decisões.
- FI-27 e FI-28 como [VAL] servem, mas a Carol disse "depois", e não "a validar com os pilotos". Avalie usar [V1] com os itens pendentes, ou deixe explícito que [VAL] aqui quer dizer "depois do piloto".

### I3. A CBS de 2029 a 2033 com 11,3% fixo superestima a carga do regime regular em 2033

- 11,3% é a **referência de 2027** calculada pelo TCU (a CBS cobrada é 11,2%, pelo art. 347 da LC 214).
- A Resolução CGIBS nº 14/2026 estima a referência combinada **depois da transição** em **27,91%** (IBS 18,70% + CBS 9,21%).
- O plano usa 30% em 2033 (11,3% + 18,7%), que é cerca de 2 pontos acima dessa estimativa.
- Há ainda uma PEC em discussão para adiar a CBS e mudar a alíquota, e o Senado tem até 22/12/2026 para fixar a de 2027.

**Correção.**
- Ponha a CBS de 2029 a 2033 como parâmetro de cada ano, com a situação PREMISSA e a fonte. Na tela e no PDF, deixe claro que de 2029 em diante tudo é premissa.
- Avalie usar a estimativa do CGIBS como premissa de 2033 e manter a da OAB/RS só no teste de paridade.
- A E8 deve acompanhar também a referência de 2028 em diante e a PEC, e não só a CBS de 2027.

### I4. A fonte dos números não pode ser a calculadora da OAB/RS em homologação

A carga inicial cita "os valores da OAB/RS observados em 04/12/2026" como fonte. A calculadora observada está num endereço de homologação (`ubistart-hml`) e o mapeamento diz que é "versão 1". Ela pode mudar e não é norma.

**Correção.**
- A fonte de cada parâmetro deve ser a norma ou o ato oficial: LC 214, LC 123 (Anexo IV), LC 224/239, decisão do TCU, Resolução do Senado e lei municipal.
- A OAB/RS serve só de referência de teste.
- O PDF não deve dar a entender que foi validado nem apoiado pela OAB/RS.

### I5. Falta uma chave para ligar a calculadora

A E9 (revisão por um contador) aparece como condição "antes de ligar", mas o plano não diz como a calculadora fica desligada.

**Correção.** Crie uma chave em `configuracoes`, por exemplo `reforma_ligada`, desligada por padrão, no mesmo modelo de `teste_gratis_ligado` e `implantacao_na_fatura`. Inclua no painel um item pendente "ligar a calculadora", que depende da E9 e da linha nova nos Termos (I6).

### I6. Os Termos de uso acabaram de ser aprovados

O plano diz que "os Termos de uso ganham uma linha sobre a calculadora". Os Termos v1 foram aprovados na DC17 (PR #258), com versão fixa em `/termos/v1` e aceite no próximo acesso. Mudar os Termos é uma versão nova, com aprovação da Carol e novo aceite.

**Correção.** Ponha isso no plano como dependência, com o seu item no painel, e não como uma linha solta. A outra saída é ter um aviso próprio na calculadora, aceito no primeiro uso, sem mexer nos Termos.

### I7. Dados do Financeiro: os nomes existem, mas há quatro detalhes nas regras

Conferi nas migrations: `pagamentos_recebidos.caixa`, `contas_pagar` (com `fornecedor`, `valor_pago`, `paga_em`, `cliente_id` e `categoria` com EMPRESTIMOS, da 0940), `clientes_escritorio.tipo` (PF/PJ), `oab_inscricao`, `relatorio_entradas` (0410), `so_socio_dono`, `SECOES_AREA`/`soDono` e as rotas `/v1/escritorio/financeiro/relatorios/*`. Tudo existe. Os detalhes:

- **Juros e multa.** `relatorio_entradas` soma `multa_juros` ao "Entrou". Para o RBT12 do Simples e para os 32% do Presumido, juros e multa de mora não são receita de serviço: no Presumido, a receita financeira entra inteira na base. Para o IBS/CBS, os acréscimos entram na base. **A função precisa devolver os juros e a multa separados.**
- **`oab_inscricao`.** A tabela não tem "ativa". A regra é `removido_em is null` com vínculo ativo, e uma pessoa pode ter inscrição suplementar em outra UF. A contagem tem de ser por **pessoa distinta**.
- **Município.** Não há código IBGE no banco. A sede (PA-07) é `cidade`/`uf` em texto. A ligação com `reforma_iss_municipios` precisa normalizar o nome ou pedir que o escritório escolha o município numa lista.
- **Fornecedor sem classificação.** Tratar como "não contribuinte" não é neutro: zera o crédito e piora só o Presumido, o Real e o híbrido, o que favorece o Simples. Mostre a sensibilidade ou trave a emissão do PDF enquanto houver valor relevante sem classificar.

### I8. Dividendos: o aviso precisa dizer que ficam de fora

O mapeamento diz que os dividendos ficam fora da carga. Desde 2026, a Lei 15.270/2025 retém 10% de IR sobre lucros acima de R$ 50 mil por mês, por sócio, e criou o imposto mínimo da pessoa física de alta renda. Isso mexe na comparação entre os regimes para a sócia, ainda que não mexa na carga da sociedade. Confira a lei antes de redigir o aviso.

**Correção.** Escreva no aviso e no PDF que o resultado é da sociedade e não inclui a tributação dos lucros distribuídos. Por minimização (PT-11), **não guarde a "distribuição mensal" na v1**, porque nenhuma conta da v1 usa esse dado.

### I9. A estimativa de esforço está otimista

O plano não conta:
- o motor com aritmética BigInt em escala de 10⁻⁸, que é um padrão novo no repositório (o `dinheiro.ts` usa `number` em centavos);
- a memória linha a linha;
- os quatro regimes com elegibilidade;
- os testes de borda;
- a tela de fornecedores em lote, o gráfico e a impressão;
- as idas e vindas da revisão, que nos outros módulos levaram de 1 a 2 PRs a mais.

Com o Console, uma estimativa realista é de **25 a 30 dias**. Sem as telas do Console (I1), fica em 20 a 24.

---

## 3. Menores

- **M1. Partilha do PIS/Cofins.** Na seção 5.3, o plano diz que a partilha de PIS/Cofins do Anexo IV é 23,05%. Na faixa 4 é **23,00%** (Cofins 18,90% + PIS 4,10%), e é ela que fecha com os 77% (IRPJ 17,80% + CSLL 19,20% + ISS 40%) que o próprio plano usa no híbrido. A conta 11,2375% × 23,00% dá 2,585%, ou seja, os R$ 2,58 da referência. **O primeiro item da 5.3 está resolvido.** O que falta é a partilha nas outras faixas e de 2029 a 2033, quando a parte do ISS no DAS vira IBS e o crédito para o cliente PJ cresce.
- **M2. Lucro Real 2026.** Refiz a conta com crédito de 9,25% em todas as despesas marcadas "Sim" e cheguei a cerca de R$ 390,5 mil. O plano diz cerca de R$ 394,7 mil, e a referência é R$ 395.852. Mantenha como pendente no F3.210 e escreva a conta usada.
- **M3. Peça do painel.** C1 é "Carteira de escritórios" e não combina com parâmetros tributários. B4 ou B5 combinam melhor. Se a Carol preferir, mantenha C1, como foi feito na cobrança.
- **M4. Pasta do motor.** O `packages/domain/src` hoje não tem subpastas (`implantacao.ts`, `financeiro.ts`, `dinheiro.ts`). Use `reforma.ts` e `reforma_*.ts`, ou justifique a subpasta. Converta para o tipo `Dinheiro` na saída, para as telas usarem `formatar`.
- **M5. Prazo de guarda.** O plano propõe "o mesmo do Financeiro". O `sistema/README.md` manda usar o texto "5 anos depois do fim do contrato (no teste grátis não assinado, 12 meses depois de o acesso fechar)".
- **M6. Data do cálculo.** Em `reforma_dados_financeiro(p_pessoa, p_escritorio, p_ate)`, o `p_ate` deve sair de `hoje_brasilia()` no servidor, e não do navegador. Isso evita escolher a janela de 12 meses pelo pedido.
- **M7. Categorias.** EMPRESTIMOS soma amortização e juros, e no Real os juros podem ser deduzidos. TAXAS bancárias são serviço financeiro, que tem regime específico de crédito. Basta dizer isso na memória.
- **M8. Uma redução por fornecedor.** A redução de alíquota fica por fornecedor, mas pertence à operação: o aluguel tem 70%, e o mesmo fornecedor pode vender outra coisa. Isso vale como simplificação, desde que a memória diga.
- **M9. Preço mantido.** A base `B = (F + t·ISSfixo)/(1 + t·(1−aISS))` supõe que o preço fica igual e que o escritório absorve o IBS/CBS (repasse zero). Escreva essa premissa na memória.
- **M10. Base legal (LGPD).** Para o pró-labore, a base "execução de contrato" é discutível, porque o contrato é entre o escritório e o T3jus. Leve a escolha entre legítimo interesse e execução do contrato social para a Carol, junto com o inventário.

---

## 4. O que está bom

- **As contas fecham.** Refiz à mão:
  - t = 7,91%;
  - B do Presumido = R$ 1.335.189,31 e B do híbrido = R$ 1.338.856,79;
  - DAS = R$ 161.820, CPP = R$ 81.720 e DAS do híbrido = R$ 115.849,60;
  - créditos = R$ 8.485,93 (a hipótese do fornecedor Simples, 4% × τ/30%, reproduz o valor);
  - IBS/CBS líquido = R$ 96.324,76;
  - Presumido 2027 = R$ 324.078 e 2026 = R$ 291.717;
  - lucro do Real = R$ 575.030,20 e total do Real = R$ 374.320;
  - Presumido 2033 = R$ 431.536.

  A tolerância de ±R$ 0,05 e a explicação do centavo de diferença estão corretas.
- **Arquitetura.** O motor é puro, roda no servidor e tem uma só conta para a tela, o PDF e a emissão. Nenhuma alíquota fica no código. A emissão é só de inserção e guarda as versões do motor e dos parâmetros.
- **Regras do CLAUDE.md:**
  - toda tabela de escritório tem `escritorio_id`, `proteger_tabela_escritorio`, inventário, `exportar` e `fechar_acesso`;
  - as funções começam com `entrar_escritorio` e `so_socio_dono`, no padrão de `relatorio_entrar`;
  - o escritório vem sempre da sessão;
  - as tabelas globais têm motivo em `tabelas_sem_escritorio`.
- **Ideias e painel.** Os códigos FI-26 a FI-28 e CO-13 seguem sem buracos, e a contagem fica certa (25→28, 12→13, 148→152). F3.210 é o pendente da paridade, como pede a regra da entrega parcial.
- **Telas.** Os desenhos andam em paralelo só com PRs sem tela, e as telas passam pela especialista e pela Carol antes do código.
- **Riscos tratados.** O plano trata do aviso de estimativa, do histórico sem valores, dos logs sem números, de nada ir para serviço externo, de RBT12 ausente ser diferente de zero e do recebido contra competência no Simples.
- **Escopo.** O que fica para depois (virada, reajuste, honorários, sensibilidade, XLSX, JSON e diagnóstico) bate com a decisão da Carol.

---

## Fontes consultadas

- [LC 224/2025, texto compilado com a LC 239/2026 (Planalto)](https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp224.htm)
- [LC 239/2026: acréscimo de 20% a partir de 2027 (Cepeda)](https://cepeda.law/lc-239-2026-publicada-a-lei-do-ajuste-fiscal-que-eleva-para-20-o-acrescimo-aos-percentuais-de-presuncao-do-lucro-presumido-a-partir-de-2027/)
- [Liminares contra o aumento da presunção (O Liberal)](https://www.oliberal.com/estudio/decisoes-judiciais-suspendem-aumento-de-10-sobre-irpj-e-csll-no-lucro-presumido-1.1088634)
- [TCU calcula a CBS em 11,3% para 2027 (Agência Senado)](https://www12.senado.leg.br/noticias/materias/2026/10/28/reforma-tributaria-tcu-calcula-aliquota-da-cbs-em-11-3-para-2027)
- [CBS reduzida em 0,1 ponto em 2027 e 2028, arts. 344 e 347 da LC 214 (Simtax)](https://simtax.com.br/reforma-tributaria-2027-cbs-ibs-01-2/)
- [CGIBS estima a referência combinada de 27,91% (Contábeis)](https://www.contabeis.com.br/noticias/78568/cgibs-estima-aliquota-de-referencia-de-27-91-para-ibs-e-cbs/)
- [Simples híbrido: prazos de setembro de 2026 e março de 2027 (LegisWeb)](https://www.legisweb.com.br/noticia/?id=34413)
- [PEC para adiar a CBS (Neofeed)](https://neofeed.com.br/poder/nem-113-nem-2027-congresso-articula-para-mudar-aliquota-da-cbs-e-adiar-a-reforma-tributaria/)
- [Art. 127, condições da pessoa jurídica (Fiscalia)](https://fiscalia.app/blog/profissional-liberal-pj-reducao-30-ibs-cbs) e [Simtax](https://simtax.com.br/reducao-30-ibs-cbs/). O texto oficial do art. 127 não abriu nas consultas, então a redação deve ser conferida no Planalto antes de ir para a tela.
