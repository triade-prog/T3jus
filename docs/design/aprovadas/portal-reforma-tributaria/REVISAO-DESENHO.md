# D46 · Reforma tributária: revisão do desenho

Segunda especialista, 04/12/2026. Comparei o desenho com `docs/IDENTIDADE.md`, o `conceito-gabinete.md`, as telas aprovadas do Portal (Financeiro e Relatórios), o `plano-v2.md` e a seção 5 do `mapeamento-oabrs.md`. Fiz as capturas com Playwright em 1440 e 390 px.

**Resumo:** a identidade está fiel, porque o desenho reaproveita o CSS e os ícones do Relatórios aprovado. O escopo também confere: 4 regimes, 2027 a 2033 com base 2026, memória e PDF pela impressão, sem virada, reajuste, honorários, sensibilidade, XLSX nem diagnóstico. O ponto mais grave eram os números de 2028 a 2032, que estavam inventados e já foram corrigidos. O outro era a hierarquia: a resposta ficava abaixo de 1.500 px de dados, e agora há um resumo no topo.

## O que mudou no `index.html`

1. **Transição de 2028 a 2032 recalculada.** Usei as fórmulas do mapeamento (seção 4) e a tabela de transição (seção 3). A mesma conta reproduz exatamente 2027 e 2033 nos quatro regimes: 243.540, 290.227, 324.078 e 374.320 em 2027, e 243.540, 360.921, 431.536 e 455.662 em 2033. Tributos novos:

   | Ano | Unificado | Híbrido | Presumido | Real |
   |---|---:|---:|---:|---:|
   | 2028 | 243.540 | 290.227 | 324.078 | 374.320 |
   | 2029 | 243.540 | 297.504 | 336.004 | 383.338 |
   | 2030 | 243.540 | 304.739 | 347.644 | 392.141 |
   | 2031 | 243.540 | 311.929 | 359.006 | 400.737 |
   | 2032 | 243.540 | 319.073 | 370.101 | 409.132 |

   Antes, o Presumido de 2032 vinha R$ 18,4 mil abaixo e o Real, R$ 12 mil abaixo. A ordem dos regimes não muda.

   No híbrido, supus que a parte do ISS dentro do DAS cai junto com o ISS mantido (90, 80, 70 e 60%). Essa hipótese fecha 2033, mas precisa ser conferida no F3.211.
2. **"O que muda" com as alíquotas do ano.** Saiu "IBS a 10% da referência". Agora a linha diz, por exemplo, "CBS 11,30% · IBS 1,87%" e "ISS cai para 90% do atual". Fica mais claro para quem não é da área contábil.
3. **Memória de cálculo.**
   - Híbrido: o IBS/CBS por fora passou de R$ 92.657,40 para R$ 92.657,27, e o total ficou R$ 290.226,87, como nas outras memórias.
   - Lucro Real: a linha "Base do serviço, ISS e IBS/CBS" mostrava a soma de ISS e IBS/CBS como se fosse a base. Virou "ISS e IBS/CBS a pagar".
   - Lucro Real: o lucro apurado agora explica o crédito em palavras, em vez de "+ créditos".
   - Presumido: a conta do IRPJ mostra o lucro presumido de R$ 427.260,58.
4. **Resumo no topo** ("Em resumo · 2027"), logo depois do aviso. Diz:
   - qual regime deixa mais na estimativa e a distância para os outros;
   - que esse regime segue na frente até 2033;
   - o ponto a pesar do crédito do cliente PJ (R$ 2,58 contra cerca de R$ 7), avisando que a versão não calcula reajuste de honorários;
   - qual é a próxima escolha (o 2º semestre de 2027, em março), com a orientação de levar o PDF ao contador.

   O título começa com "Na estimativa", para não soar como recomendação.
5. **Unidade "% da receita"** no seletor, como pede o plano (R$/ano, R$/mês ou %).
6. **Textos.**
   - Pessoas: agora diz "2 advogados não sócios" e "Os 4 advogados entram no ISS fixo", que explica o "× 4 profissionais" da memória.
   - Taxas: "Regime financeiro" virou "Tarifas de banco: regra própria de crédito".
7. **Acessibilidade.**
   - As cinco condições do art. 127 passaram de 32 para 44 px de altura, com a caixa de 20 px.
   - Ajustar e Confirmar passaram de 36 para 44 px.
   - No celular, o padrão de ícones do aviso âmbar ficava atrás do texto, o que o conceito proíbe. Lá ele agora sai.
   - Conferi que não há rolagem lateral em 390 nem em 1440, nenhum alvo da página nova abaixo de 44 px e nenhum texto com contraste abaixo de AA. O axe não está instalado aqui, então essa checagem ficou para o teste do código.

O gerador da autora fica no scratchpad, que é temporário. As mudanças foram feitas numa cópia dele, e o `index.html` saiu dessa cópia.

## O que fica para a Carol decidir

1. **Ordem da página.** Hoje é aviso → resumo → dados → comparação → transição → memória. A outra opção é aviso → comparação → transição → dados e memória recolhidos, com os dados abertos só no primeiro uso. Recomendo a segunda depois do primeiro uso, porque a advogada volta para ver a resposta, não para conferir dados.
2. **Estados que faltam desenhar** (plano, seção 6):
   - aceite do aviso no primeiro uso;
   - Financeiro vazio;
   - menos de 12 meses, que pede o RBT12;
   - parâmetros novos desde a última emissão;
   - regime inelegível com o motivo;
   - classificação acima de 5%, com o PDF travado;
   - prévia do relatório (capa, dados, declaração e parâmetros com fonte);
   - lista das emissões anteriores.

   Eles são necessários antes da aprovação final.
3. **"Imprimir ou salvar em PDF" ou "Emitir".** O plano grava cada emissão em `reforma_emissoes`. O botão deveria dizer que fica registrado, por exemplo "Emitir relatório (fica no histórico)".
4. **Parâmetros mostrados.** O desenho usa o conjunto da referência (CBS 11,3% e IBS 18,7%, ou seja, 30% ao fim). O plano carrega a premissa da Resolução CGIBS nº 14/2026, de 27,91% no total. Com ela, 2029 a 2033 ficam diferentes na tela real, então é preciso decidir qual conjunto aparece no desenho aprovado.
5. **Celular.** A transição vira 8 blocos de 4 cartões, cerca de 3.000 px. Sugiro mostrar só o ano escolhido e o de 2033 com "Ver todos os anos", e deixar a memória toda fechada no celular.
6. **Aviso.**
   - Sugiro somar uma frase: "Os números são tão bons quanto o seu Financeiro: lançamentos faltando mudam o resultado".
   - "Confirme com o seu contador" poderia aparecer também ao lado de cada cartão "Maior resultado".
7. **O estado "desligada" no celular** não tem a barra inferior. Falta decidir se ela entra.
8. **Prazos citados no resumo e no cartão do semestre** (março de 2027 para o 2º semestre). Vêm do plano e precisam ser conferidos com o contador antes de irem para a tela.
