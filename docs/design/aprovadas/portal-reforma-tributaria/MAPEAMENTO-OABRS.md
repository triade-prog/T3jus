# Calculadora da Reforma Tributária para a Advocacia
## Mapeamento técnico para o T3Jus

**Referência observada em 04/12/2026:** calculadora da OAB/RS, versão 1, motor `RS-2026.12-02`, em endereço de homologação. Foram abertas as telas de simulação e detalhados os quatro regimes no cenário carregado em 2027. A tabela de transição e o registro de regras foram consultados na interface. O manual em PDF ficou indisponível. Exportações, etapas 2 a 7 do diagnóstico e casos de fronteira abaixo ainda precisam de teste. As taxas citadas descrevem a versão observada.

## 1. Escopo e navegação

A calculadora estima tributos da sociedade, resultado financeiro e efeitos comerciais do crédito para o cliente. Compara Simples Nacional unificado, Simples Nacional híbrido, Lucro Presumido e Lucro Real. Usa 2026 como base de comparação e permite selecionar 2027 a 2033. Os controles globais alternam a redução de 30% de IBS/CBS e a apresentação em R$/mês, R$/ano ou percentual do faturamento. A memória é anual. O relatório é acessível no topo e no rodapé.

| Aba | Comportamento a especificar |
|---|---|
| Diagnóstico rápido | Questionário de sete perguntas, com voltar, avançar e pular para a simulação completa. A primeira pergunta identifica o regime atual. Na opção de desconhecimento, a ferramenta presume Simples até R$ 4,8 milhões anuais e Presumido acima, como heurística do diagnóstico. |
| Resultado | Faturamento, alíquotas do ano, cards para os quatro regimes com tributos, carga, variação frente a 2026 no mesmo regime, resultado, margem e crédito PJ por R$ 100. Destaca o maior resultado. Mostra gráfico de composição, comparação com 2026, sensibilidade ao IBS e nota sobre dividendos. |
| Escritório | Configuração de receitas, quadro de pessoal, regime atual, perfil de clientes, repasse e ISS. |
| Despesas | Tabela editável com inclusão, remoção, total mensal e restauração do exemplo. |
| Transição | Gráfico de resultado por regime e tabela anual de tributos e carga efetiva com destaque para o regime de maior resultado. Inclui 2026. |
| Virada e reajuste | Varia faturamento mensal ou pró-labore mantendo os demais dados e identifica quando muda o regime de maior resultado. Calcula o reajuste necessário para preservar o resultado de 2026 no regime atual, para o volume do ano projetado. |
| Honorários | Simulação por serviço, com lista editável ou colagem de planilha. Permite regime explícito, regime atual ou o de maior resultado. Exibe imposto por fora, valor da nota, custo líquido do cliente PJ e valor para manter o resultado. Compara um serviço nos quatro regimes. |
| Memória de cálculo | Quatro seções expansíveis com bases, alíquotas, deduções, tributos, despesas e resultado anual. |
| Parâmetros e regras | Edição e restauração de CBS, IBS e parâmetros municipais de Porto Alegre, tabela de transição e registro com fundamento e status de cada regra. |
| Relatórios e exportação | Relatórios resumido e completo, planilha XLSX e importação/exportação de cenário JSON. A página de teste informa fluxo de relatório HTML com impressão para PDF. |

## 2. Dicionário de entradas

| Grupo | Campos | Unidades e efeito |
|---|---|---|
| Receita | Faturamento médio mensal, receitas extraordinárias no ano, RBT12 e crescimento projetado | BRL/mês, BRL/ano, BRL/12 meses e %/ano. Faturamento significa valor recebido. Com RBT12 em branco, usa mensal × 12 + extraordinárias. Verificar ano inicial e crescimento de RBT12, despesas e extraordinárias. |
| Pessoas | Sócios, advogados não sócios, empregados, folha, pró-labore, distribuição total de lucros | Contagens inteiras e BRL/mês. Advogados habilitados entram no ISS fixo. Estágio vai em despesas. Dividendos aparecem como informação da pessoa física, fora da carga da sociedade no cenário observado. |
| Comercial | Regime atual, parcela da receita de clientes que aproveitam crédito, repasse do aumento de tributos, opção de igualar o custo líquido atual do cliente PJ | Regime atual tem três opções. Percentuais de receita e repasse são entradas independentes. Verificar precedência e efeito simultâneo dos modos de repasse. |
| ISS | Município, forma fixa ou percentual, valor fixo anual por profissional, alíquota sobre preço, alíquota do Simples fora do DAS e opção de ISS fixo acima do sublimite | Porto Alegre ou outro município do RS na referência. Em Porto Alegre, exemplo de 35 UFM/mês por profissional, UFM de R$ 6,0411 e R$ 2.537,26 anuais por pessoa, ou 5% sobre o preço no modo percentual. A opção de fixo para o Simples acima do sublimite é tratada como tese. |
| Exceção no Presumido | Aplicar acréscimo de presunção sobre a parcela acima de R$ 5 milhões | Marcado no exemplo. A tela vincula a desativação a cenário amparado por decisão judicial. |
| Despesa | Descrição, valor mensal, fornecedor, redução de alíquota, percentual creditável, indicador de crédito PIS/Cofins | Fornecedor regular, Simples ou não contribuinte. Reduções 0%, 30%, 60% ou 70%. O indicador de PIS/Cofins só afeta o Real na base 2026. |
| Honorário | Nome do serviço, preço atual, regime e serviço de referência | Lista colável em duas colunas ou no formato `Serviço;Valor`. |
| Sensibilidade | IBS mínimo e máximo, além da referência central | Exemplo de 17% a 20% com referência de 18,7%. Em 2027 a faixa é projetada para 2033, pois o IBS do ano é fixo na simulação. |
| Parâmetros | CBS e IBS de referência, UFM e quantidade de UFM, redução profissional e ano | CBS 11,3% e IBS 18,7% no exemplo. O registro da ferramenta indica que são premissas. |

A interface descreve cálculo no navegador e retenção local, com ação para apagar os dados. Na importação proposta para o T3Jus, validar estrutura, versão, tipos, enums, limites numéricos e textos antes de substituir o cenário ativo.

## 3. Transição na versão observada

| Ano | CBS | IBS | IBS + CBS com redução | ISS mantido |
|---|---:|---:|---:|---:|
| 2026 | 0,90% | 0,10% | 0,70% | 100% |
| 2027 | 11,20% | 0,10% | 7,91% | 100% |
| 2028 | 11,20% | 0,10% | 7,91% | 100% |
| 2029 | 11,30% | 1,87% | 9,22% | 90% |
| 2030 | 11,30% | 3,74% | 10,53% | 80% |
| 2031 | 11,30% | 5,61% | 11,84% | 70% |
| 2032 | 11,30% | 7,48% | 13,15% | 60% |
| 2033 | 11,30% | 18,70% | 21,00% | 0% |

A tabela exibe as alíquotas de teste em 2026. A série financeira usa as regras de 2026 como linha de base. A transição do exemplo aplica IBS de referência em 10%, 20%, 30%, 40% e 100% entre 2029 e 2033. A redução profissional multiplica a soma por 0,70 quando habilitada. O cadastro da regra deve associar vigência e condições do art. 127 da LC 214/2025. Conferir enquadramento societário, inscrição dos sócios, exclusividade da atividade e habilitação dos prestadores.

## 4. Motor de cálculo e memória

As expressões abaixo foram observadas na memória ou inferidas dos valores exibidos quando indicado. Percentuais entram como frações decimais. Anualizar folha, pró-labore e despesas antes do cálculo.

### Bases, despesas e créditos

- Para cenários regulares em 2027, a memória mostra `baseServiço = (F + t × ISSfixo) / (1 + t × (1 − aliquotaISS))`. `F` é faturamento recebido, `t` é a alíquota combinada após redução, e o ISS entra conforme a modalidade e a fração do ano. O débito bruto é `(baseServiço − ISS) × t`. No híbrido, validar como o componente de ISS embutido no DAS entra nessa equação. A memória do exemplo mostra a mesma expressão genérica, com base diferente.
- Crédito da despesa de fornecedor regular, pela fórmula exibida, é `valor × taxaFornecedor / (1 + taxaFornecedor) × fraçãoCreditável`. Calcular a taxa da despesa conforme redução do fornecedor. A tela usa 4% do valor pago ao fornecedor Simples como premissa, com ajuste na transição. A fórmula exata desse ajuste e sua interação com a fração creditável precisam de teste. Fornecedor não contribuinte gera crédito zero.
- Compras, folha, pró-labore e FGTS de 8% sobre folha compõem as despesas do resultado no cenário observado. A contribuição patronal está em tributos. Para o resultado, os valores do exemplo reconciliam com `faturamento − tributos − despesas`. Carga e margem dividem o respectivo valor pelo faturamento.
- Distinguir créditos de compra do escritório, crédito que o escritório gera para o cliente e a redução de alíquota do prestador. No exemplo, crédito por R$ 100 para o cliente do regime regular coincide, no Presumido, com débito bruto de IBS/CBS dividido pelo faturamento, sem desconto dos créditos de compras do escritório.

### Regimes

| Regime | Cálculo observado ou descrito | Pontos de validação |
|---|---|---|
| Simples unificado | Anexo IV. Alíquota efetiva = `(RBT12 × nominal − parcelaDeduzir) / RBT12`. DAS = faturamento × alíquota efetiva. Fora do DAS, CPP de 20% sobre folha + pró-labore e RAT de 1% sobre folha no exemplo. | Tabelas por faixa, partilha, geração de crédito PJ, sublimite de R$ 3,6 mi, teto de R$ 4,8 mi e tratamento dos cruzamentos durante o ano. |
| Simples híbrido | DAS cheio calculado sobre a base do serviço. No exemplo, DAS pago conserva IRPJ, CSLL e ISS. IBS/CBS regular é calculado à parte com créditos de despesas. CPP externa segue o exemplo do unificado. | Confirmar partilha de cada ano, base e faixas com mudança de RBT12, ISS fora do DAS, opção semestral e comportamento quando o crédito excede o débito. Na referência, a linha de 2026 do híbrido coincide com o unificado. |
| Lucro Presumido | No exemplo, base de IRPJ e CSLL = 32% da base do serviço. IRPJ de 15% com adicional de 10% sobre parcela acima de R$ 240 mil na aproximação anual exibida. CSLL de 9%. ISS + IBS/CBS líquido + patronal de 26,8% da folha e 20% do pró-labore no exemplo. A base 2026 usa PIS/Cofins cumulativo de 3,65% conforme o registro. | Acréscimo sobre a parcela acima de R$ 5 mi, cortes trimestrais, vigência distinta da CSLL e cálculo sem IBS/CBS na receita usada para esse limite conforme premissa da OAB/RS. Conferir adicional e bases com receitas extraordinárias. |
| Lucro Real | Mesma base do serviço e tributos de consumo do Presumido no exemplo. Compras dedutíveis = compras menos créditos. A memória apura lucro após tributos dedutíveis, pessoal e compras dedutíveis. Sobre o lucro positivo exibido, IRPJ de 15% mais adicional e CSLL de 9%. A base 2026 usa PIS/Cofins não cumulativo de 9,25% conforme o registro. | Composição exata das deduções, prejuízos, compensações, adicional, créditos PIS/Cofins no cenário-base e eventual diferença entre aproximação anual e apuração efetiva. |

O registro da OAB/RS descreve acréscimo relativo na presunção de 10% em 2026 e 20% a partir de 2027, com exceções de vigência para CSLL. Sobre 32%, o multiplicador de 1,20 resulta em 38,4% para a parcela sujeita ao acréscimo. Confirmar a implementação por período com os textos compilados e casos acima do limite antes de codificar.

### Análises derivadas

- **Comparação com 2026:** recalcular as regras de 2026 sobre o mesmo volume da projeção para isolar a alteração tributária. Os cards exibiram variação de tributos frente a 2026 por regime. A meta de reajuste usa especificamente o regime atual.
- **Virada:** variar um campo de cada vez e localizar mudanças do regime com maior resultado entre os elegíveis. Considerar descontinuidades de faixa e sublimite. O exemplo muda de Simples unificado para Presumido em aproximadamente R$ 332.200/mês. Precisão da busca e desempate ainda precisam de teste.
- **Reajuste:** resolver o preço para igualar o resultado de 2026 no regime atual. Exibir aumento ou redução, faturamento mensal alvo e custo por R$ 100 originais para cliente sem crédito e PJ com crédito. No exemplo, reajustes de 0,00%, +3,91%, +6,77% e +14,85%, na ordem dos quatro regimes.
- **Sensibilidade:** recalcular o resultado para IBS mínimo, central e máximo. Verificar como a mensagem de estabilidade é calculada quando há mudança de regime vencedor dentro do intervalo.
- **Honorários:** para cada serviço, retornar valor original, IBS/CBS por fora, total da nota, crédito e custo líquido quando aplicável, e preço de equilíbrio. O unificado exibiu IBS/CBS incluído no DAS, sem acréscimo ao preço no exemplo. Conferir alocação de ISS por honorário e efeito do modo de repasse.
- **Exportações:** gerar o relatório e a planilha a partir do mesmo resultado da tela. A página descreve XLSX com valores calculados e abas Resumo, Transição, Composição, Virada e reajuste, Faixa do IBS, Honorários, Despesas, Memória de cálculo e Parâmetros. JSON leva entradas e parâmetros para reabrir cenários. Layout e esquema dos arquivos de referência ainda precisam de verificação.

## 5. Cenário de referência para testes

Cenário inicial de 2027 em reais anuais, com redução profissional ativa. Receita mensal R$ 120.000, extraordinária zero, RBT12 R$ 1.440.000, crescimento zero, 2 sócios, 2 advogados não sócios, 2 empregados, folha R$ 21.000/mês, pró-labore R$ 12.000/mês, distribuição R$ 40.000/mês, 65% da receita de clientes com crédito, repasse zero e regime atual Simples. ISS fixo de Porto Alegre. CBS no ano 11,20%, IBS 0,10% e taxa aplicada 7,91%.

| Despesa mensal | R$ | Fornecedor | Redução | Creditável | PIS/Cofins 2026 |
|---|---:|---|---:|---:|---|
| Aluguel PJ | 7.000 | Regular | 70% | 100% | Sim |
| Condomínio | 1.800 | Não contribuinte | 0% | 0% | Não |
| Energia | 900 | Regular | 0% | 100% | Sim |
| Internet e telefonia | 600 | Regular | 0% | 100% | Sim |
| Software e nuvem | 1.500 | Regular | 0% | 100% | Sim |
| Contabilidade | 2.200 | Simples | 0% | 100% | Não |
| Estágio | 3.000 | Não contribuinte | 0% | 0% | Não |
| Material de escritório | 400 | Regular | 0% | 100% | Sim |
| Limpeza | 1.200 | Simples | 0% | 100% | Não |
| Publicações | 300 | Regular | 0% | 100% | Sim |
| Anuidades | 1.100 | Não contribuinte | 0% | 0% | Não |
| Marketing | 500 | Regular | 0% | 100% | Sim |
| **Total** | **20.500** | | | | |

| Regime | Tributos 2026 | Tributos 2027 | Resultado 2027 | Carga 2027 | Margem 2027 | Crédito PJ por R$ 100 |
|---|---:|---:|---:|---:|---:|---:|
| Simples unificado | 243.540 | 243.540 | 534.300 | 16,9% | 37,1% | R$ 2,58 |
| Simples híbrido | 243.540 | 290.227 | 487.613 | 20,2% | 33,9% | R$ 7,02 |
| Lucro Presumido | 291.717 | 324.078 | 453.762 | 22,5% | 31,5% | R$ 7,28 |
| Lucro Real | 395.852 | 374.320 | 403.520 | 26,0% | 28,0% | R$ 7,28 |

Pontos de conferência na memória de 2027: despesas anuais de R$ 662.160 em todos os regimes. DAS unificado de R$ 161.820 e CPP de R$ 81.720. Base do serviço híbrido de R$ 1.338.856,79 e DAS pago de R$ 115.849,60. Base do Presumido e Real de R$ 1.335.189,31, ISS de R$ 10.149,04, créditos de compra de R$ 8.485,93 e IBS/CBS líquido de R$ 96.324,75. Lucro Real apurado de R$ 575.030,21. Aceitar comparação de cards na precisão apresentada e conferir valores internos em centavos após definir a política de arredondamento.

No mesmo cenário, em 2033, os tributos exibidos foram R$ 243.540, R$ 360.921, R$ 431.536 e R$ 455.662, respectivamente.

## 6. Proposta de implementação no T3Jus

1. **Contrato de dados.** Estruturar cenário, regras por vigência, parâmetros municipais, despesas e honorários. Guardar moeda em decimal ou centavos, com percentuais e taxas em precisão decimal. Distinguir RBT12 ausente de zero. Serializar cenário com versão do esquema e versão dos parâmetros.
2. **Motor puro e auditável.** Receber cenário, ano e tabela de regras. Devolver por regime elegibilidade, receita, bases de cálculo, débitos e créditos separados, tributos, despesas, resultado, carga, margem e memória por regra. Manter um cálculo comum para tela, análises e exportações.
3. **Primeira entrega.** Cadastro de cenário, escolha do ano e redução, comparação dos quatro regimes, tabela 2026–2033 e memória de cálculo. Incluir ISS com configuração municipal. Preservar rótulo, origem e vigência dos parâmetros.
4. **Análises e relatórios.** Acrescentar sensibilidade, virada, reajuste, simulação por honorário, PDF, XLSX e importação/exportação. Incluir diagnóstico guiado após confirmar as sete perguntas ou definir o fluxo próprio do T3Jus.
5. **Regressão fiscal.** Reproduzir o cenário-padrão nos quatro regimes e comparar memórias, além de verificar os casos abaixo. Para persistência de cenários no T3Jus, definir se os números ficam no navegador ou no cadastro do escritório antes de ligar dados financeiros reais ao módulo.

### Casos de teste prioritários

| Caso | Verificação |
|---|---|
| Receita zero, RBT12 vazio e RBT12 informado | Sem divisão por zero, fallback explícito e efeito correto no Anexo IV |
| R$ 3,6 mi e R$ 4,8 mi, centavo abaixo, igual e acima | Sublimite, ISS fora do DAS, elegibilidade e comportamento temporal do excesso |
| R$ 5 mi e excedente | Acréscimo só na parcela aplicável, vigência distinta de IRPJ/CSLL e cenário judicial |
| 2026, 2027, 2028, 2029, 2032 e 2033 | Base comparativa, alíquotas do ano, mudança do ISS e regime pleno |
| Redução ativa/inativa e ISS fixo/ad valorem | Equações de base e débitos corretas, incluindo município fora de Porto Alegre |
| Fornecedores regular, Simples e não contribuinte | Sensibilidade a reduções e percentual creditável, incluindo crédito superior ao débito |
| Folha/pró-labore zero e Lucro Real negativo | Bases patronais, limite do adicional e tratamento de prejuízo |
| Crescimento e receitas extraordinárias | Projeção de bases e comparação de 2026 com o mesmo volume |
| Mix PJ de 0%/100%, repasse e honorários | Crédito por nota, custo líquido, preservação do resultado e interação dos modos de repasse |
| Salvar, importar e exportar | Formatação pt-BR, consistência dos dados, compatibilidade de versões e rejeição de cenário inválido sem perder o cenário ativo |

### Pendências para validar paridade numérica

Capturar as etapas restantes do diagnóstico e fixtures de exportação. Reproduzir a partilha do DAS por ano, cálculo do crédito do fornecedor Simples, componentes de ISS embutido no híbrido, arredondamento, projeção de receitas e despesas, parâmetros de repasse e algoritmo de virada. Confirmar enquadramento municipal, regras supra-anualizadas e vigências com as fontes de cada regra. A memória pública fornece fórmulas e valores do exemplo, com detalhes internos que exigem testes em cenários contrastantes.

## Fontes

- [Calculadora interativa e registro de regras da OAB/RS](https://ubistart-hml.oabrs.org.br/calculadora-tributaria/)
- [Página institucional e link para o manual](https://ubistart-hml.oabrs.org.br/calculadora)
- [EC 132/2023](https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc132.htm)
- [LC 214/2025, texto compilado](https://planalto.gov.br/ccivil_03/leis/lcp/lcp214compilado.htm)
- [LC 123/2006, texto compilado](https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm)
- [LC 224/2025 e alteração do percentual de presunção](https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp224.htm)
