# Revisão independente: Termos de uso e Política de privacidade do T3jus (F2.4, SC-04)

Revisão feita em 29/11/2026 (horário de Brasília) sobre `telas/site-termos/plano.md`. Nada mudou no repositório. Conferi o texto contra `docs/CONTEXTO.md` (DC12), `IDEIAS.md` (SC-04, PT-11, PT-15), as migrations (0070, 0080, 0090, 0140, 0210, 0540, 0580, 0690, 0780, 0860, 1160, 1161, 1164), `_shared` (ia.ts, montar_fluxo.ts, sessao.ts, cookies.ts, senha.ts, email.ts), `apps/site` (config.ts, vercel.json, astro.config.mjs, a rota do pedido), `packages/ui` (CriarSenha.tsx, EscolherEscritorio.tsx, console/FimContrato.tsx), o rascunho do teste (`co-09/termos-teste-rascunho.md`) e a página de preços aprovada (`docs/design/aprovadas/site-precos`).

## Veredito

**Aprovar com mudanças.** A estrutura é boa, o tom é claro e quase tudo bate com o sistema: prazos (30 dias de consulta, 90 dias da entrada, 6 meses dos acessos, 24 horas dos contadores, 12 meses dos interessados, 5 anos de guarda e 12 meses no teste), a trava de só consulta, a cobrança, a régua de atraso, o cookie `HttpOnly; Secure`, o autenticador obrigatório no Console e a ausência de medição no site. Os achados do autor sobre o aceite (R1), a rota do formulário fora de São Paulo e o Have I Been Pwned estão certos.

O que impede publicar como está: o texto promete três coisas que o sistema não faz (exportar "tudo", cópia durante a guarda e "histórico que não se apaga"), há uma contradição sobre quem é o controlador das contas de acesso, a finalidade da Política vai além da autorização do formulário, e algumas cláusulas ficam frágeis diante do CDC, em especial porque o escritório pode ser um advogado **pessoa física** (`tipo = 'SEM_SOCIEDADE'`, 0860), o que o plano não considerou. Das 20 perguntas, 8 precisam da Carol; o resto vira decisão pela recomendação ou ponto para o advogado.

---

## 1. Mudanças obrigatórias

**O1. "Exportar tudo" não é o que a exportação faz.** `exportar_escritorio` (0070) devolve um JSON com as tabelas marcadas no inventário. Os arquivos guardados no Storage (PDFs, fotos, documentos dos clientes) não vão junto. O texto diz "tudo" no resumo, em 5.3, 10.9 e 13.3, e a página de preços aprovada também ("O sócio dono exporta tudo"). O F1.7 está "feito" citando PT-15 ("Exportação completa"), o que também precisa de um pendente.
- Resumo, trocar por: "O sócio pode baixar os dados do escritório quando quiser."
- 10.9, trocar por: "**Exportação.** Os sócios podem baixar os dados do escritório a qualquer momento, também no período de só consulta, num arquivo com o cadastro, as pessoas e os registros do Portal. Os documentos e arquivos guardados no Portal são baixados um a um, na tela de cada um. A pedido, a equipe do T3jus entrega uma cópia com os arquivos, sem custo." Só publicar a última frase com o procedimento escrito (veja O2).
- 5.3 e 13.3: trocar "exportar tudo" por "baixar os dados (seção 10.9)".
- Painel: pendente "Exportação com os arquivos do escritório" (refs PT-15, SC-04). Na próxima versão da página de preços, "exporta tudo" vira "baixa os dados".

**O2. "Pedir uma cópia" durante a guarda não tem caminho.** Não existe rota nem função para a equipe gerar a exportação: `escritorio.exportar` é só do SOCIO, e a entrada do sócio é apagada 90 dias depois de o acesso fechar. O desenho aprovado do fim do contrato prevê a "cópia a pedido", e as telas e os e-mails já a prometem (`EscolherEscritorio.tsx`, `FimContrato.tsx`, `email.ts`), mas ela não foi programada. O plano ainda acrescenta a cópia ao teste (5.5), o que o rascunho do CO-09 não fazia. A reabertura (`console_reabrir_contrato`) devolve o escritório ao estágio anterior e, com isso, volta a cobrar, então não serve de cópia.
- Manter a promessa (ela já está nas telas), mas só com um pendente "Cópia dos dados a pedido durante a guarda, com os arquivos, sem reabrir o contrato" (refs SC-04, PT-15, PT-11) e um procedimento manual escrito antes da publicação.
- 13.5, redação: "Nesse período, um sócio pode pedir ao T3jus, pelo contato da seção 18, uma cópia dos dados ou a reabertura do contrato. O T3jus confirma que o pedido vem de um sócio do escritório antes de entregar a cópia."
- 5.5: manter "uma cópia dos dados ou a volta (reabertura)", com o mesmo pendente.

**O3. O resumo conta os 5 anos a partir da data errada.** O resumo diz "30 dias para consultar ... Depois, o T3jus guarda os dados por 5 anos", o que se lê como fim + 30 dias + 5 anos. O sistema conta 5 anos **do fim do contrato** (`guarda_ate`, 0540).
- Redação: "No fim do contrato, o escritório tem 30 dias para consultar e baixar os dados. Depois, o T3jus guarda os dados sem acesso pelo Portal até completar 5 anos do fim do contrato e então apaga (no teste não assinado, 12 meses depois de o acesso fechar)."

**O4. "Sócio dono" não é uma pessoa só.** No sistema, `e_socio_dono` (0140) vale para todo vínculo SOCIO ativo: todos os sócios veem tudo, cuidam da equipe e exportam. Já os avisos (fim do contrato, cópia da cobrança) vão para `socio_dono_do_escritorio` (0780), o **primeiro** sócio ativo. A definição do item 2 ("o sócio que responde pelo escritório") não bate com nenhum dos dois.
- Item 2, trocar por:
  - "**Sócios:** as pessoas com acesso de sócio ao Portal. Todos os sócios veem todas as áreas, cuidam da equipe e podem baixar os dados."
  - "**Sócio responsável:** o primeiro sócio com acesso ativo. É quem recebe os avisos de mudança, de cobrança e de fim do contrato e quem aceita as versões novas destes Termos. Se ele sair, o próximo sócio por ordem de entrada passa a ser o responsável."
- Trocar "sócio dono" por "sócio" ou "sócio responsável" no texto, conforme o caso (4.4, 4.9, 7.2, 10.2, 10.9, 13.1, 13.3, 15.1).

**O5. Item 7.4 assusta e está errado.** "Quem fica 90 dias sem acesso a nenhum escritório" se lê como "90 dias sem entrar". O sistema conta 90 dias depois de a pessoa **perder** o último vínculo (`pessoa_sem_acesso_desde`).
- Redação: "Quando uma pessoa deixa de ter acesso a qualquer escritório (porque saiu da equipe ou porque o contrato acabou), o e-mail e a senha dela são apagados 90 dias depois. O nome continua como autor no histórico. Para voltar, ela recebe um convite novo."

**O6. Contradição sobre o controlador das contas de acesso.** 10.1 dos Termos põe no escritório os dados "dos seus clientes e da sua equipe". A Política (seção 4) põe no T3jus as contas, as sessões e os registros de entrada. O inventário (0070) diz outra coisa: `pessoas` e `sessoes_escritorio` têm o escritório como controlador. A divisão que se sustenta é esta: login, senha, autenticador, sessões, contadores e registros de entrada são do **T3jus** (é ele o provedor de aplicação do Marco Civil, art. 15, e quem decide sobre a segurança); o trabalho da equipe dentro do escritório (OAB, áreas liberadas, o que cada um fez) é do **escritório**.
- 10.1, redação: "Para os dados do escritório (os dos seus clientes e o trabalho da sua equipe no Portal), o escritório é o controlador ... Para os dados de entrada no sistema (e-mail, senha, autenticador, sessões e registros de entrada), o cadastro e a cobrança do escritório, o T3jus é o controlador, como explica a Política de privacidade."
- Painel: pendente "Inventário: controlador das contas de acesso igual à Política" (migration nova nas linhas `pessoas` e `sessoes_escritorio`; refs PT-11, SC-04).

**O7. A guarda de 5 anos precisa de uma saída a pedido do escritório.** O operador só guarda depois do fim do tratamento por instrução do controlador (arts. 16 e 39). Num contrato de adesão sem nenhuma alternativa, a "instrução" de 10.10 é, na prática, uma decisão do T3jus, e isso põe o T3jus como controlador desses dados, que são dados de clientes sob sigilo profissional, guardados 5 anos sem uso. Não é escolha de produto, é a condição para o enquadramento valer (R2). Também falta dizer para que serve a guarda do ponto de vista do escritório.
- 10.10, redação: "**Prazos.** O escritório instrui o T3jus a guardar os dados do escritório até 5 anos depois do fim do contrato (12 meses depois de o acesso fechar, no teste não assinado), para que ele possa recuperar documentos e se defender, por exemplo na cobrança de honorários, que prescreve em 5 anos (Estatuto da Advocacia, art. 25). Depois do fim do contrato, um sócio pode pedir por escrito que o T3jus apague tudo antes. O T3jus apaga em até 30 dias e confirma por e-mail."
- 13.5: acrescentar "ou que os dados sejam apagados antes (seção 10.10)".
- Painel: pendente "Apagar a pedido antes do fim da guarda" (refs PT-11, SC-04). Está na pergunta C3 só para a Carol confirmar, porque muda o que ela decidiu em 19/11/2026.

**O8. "Apaga tudo" sem falar das cópias de segurança.** `terminar_guarda` apaga as tabelas e põe as pastas na fila, mas as cópias de segurança do Supabase guardam os dados por mais alguns dias. Se não disser isso, a frase é falsa.
- 13.6, acrescentar: "As cópias de segurança do fornecedor do banco saem sozinhas no ciclo delas, em até [A CONFIRMAR: dias de retenção das cópias no plano do Supabase] dias." A mesma frase vai na seção 10 da Política e na resposta ao pedido de exclusão (seção 11).

**O9. "O histórico não pode ser apagado nem alterado" (10.6 e Política 9) contradiz o próprio texto.** As entradas no sistema saem em 6 meses, tudo sai no fim da guarda (13.6), e a exclusão de cliente troca textos por texto fixo (1116).
- Redação: "Ninguém, nem do escritório nem do T3jus, consegue apagar ou mudar o histórico pelo sistema. Ele só sai pelos prazos desta Política."

**O10. A finalidade da Política vai além da autorização do formulário.** O texto marcado (0580) é "Autorizo o T3jus a usar estes dados para responder ao meu pedido de demonstração, como diz a Política de privacidade". A Política diz "responder ao pedido **e acompanhar a conversa comercial**" por 12 meses. Consentimento vale para a finalidade informada (arts. 8º, § 4º, e 9º). O formulário ainda está fechado (`privacidadePronta = false`), então dá para corrigir sem pedido antigo afetado.
- Texto novo da caixa (versão 2 em `autorizacao_site_texto` e `autorizacao_site_versao`, por migration): "Autorizo o T3jus a usar estes dados para responder ao meu pedido de demonstração e falar comigo sobre a contratação, como diz a Política de privacidade."
- Política, linha do pedido de demonstração, coluna "Para quê": "Responder ao pedido e falar com você sobre a contratação". Acrescentar em "Que dados": "o endereço da página que trouxe você até o site" (a rota guarda `origem.referencia`).

**O11. A OpenAI recebe mais do que as conversas da assistente.** A IA também monta automações (`montar_fluxo.ts`: o pedido da pessoa e o contexto do escritório) e o teste da assistente usa clientes reais (`/v1/escritorio/ia/teste/clientes`). E ligar a assistente é, na prática, mandar dado de cliente sob sigilo para fora do Brasil: isso precisa ser uma decisão do escritório, dita como tal.
- Política 5.4, acrescentar: "O mesmo fornecedor recebe o pedido escrito quando alguém do escritório pede à IA para montar uma automação, com os nomes das etapas e dos modelos do escritório, e as mensagens de teste da assistente."
- Tabela 6, OpenAI, "Que dados recebe": "As mensagens da conversa, os dados de quem escreve (seção 5.4), os testes da assistente e os pedidos para montar automações".
- Termos 9.3, acrescentar: "A assistente e a IA que monta automações vêm desligadas. Ligar uma delas é instrução do escritório para que esses dados sigam ao fornecedor, que os trata fora do Brasil (Política de privacidade, seções 6 e 7)."

**O12. A transferência internacional não pode ser afirmada antes de conferida, e faltam fornecedores.** A Política 7 diz que o T3jus "faz essas transferências ... como cláusulas contratuais de proteção de dados com cada fornecedor". O prazo de adaptação da Resolução CD/ANPD nº 19/2024 já passou, então isso só pode ir ao ar se, para cada fornecedor, houver as cláusulas-padrão da ANPD ou outro mecanismo do art. 33. Faltam também na lista: (a) o provedor da caixa `contato@t3jus.pro` (recebe pedidos de titulares, de suporte e de demonstração); (b) a AWS, onde o Supabase roda em São Paulo, e o fato de o Supabase ser uma empresa estrangeira.
- Seção 7, redação: "Resend, OpenAI, Meta e parte da rede da Vercel tratam dados fora do Brasil. Para cada um, o T3jus usa um mecanismo do art. 33 da LGPD: [A CONFIRMAR por fornecedor: cláusulas-padrão da ANPD, Resolução CD/ANPD nº 19/2024, ou outro]. A lista fica nesta seção e é atualizada a cada fornecedor novo."
- Tabela 6, acrescentar: "[A CONFIRMAR: provedor do e-mail contato@t3jus.pro] | Caixa de e-mail do T3jus | Nome, e-mail e o que você escreveu | [A CONFIRMAR]". Na linha do Supabase: "São Paulo, Brasil, na Amazon Web Services".
- Condição para publicar (não é pergunta): a tabela de mecanismos preenchida. Se algum fornecedor não tiver mecanismo, ele sai da lista, e a função que depende dele fica desligada.

**O13. Preço não muda por aviso, e falta a regra para quem não aceita nem cancela.** 2.2 lista "preço" entre as mudanças relevantes avisadas com 30 dias. Variação unilateral de preço é cláusula nula para consumidor (CDC, art. 51, X) e fraca entre empresas. E 15.1 não diz o que acontece se o sócio não aceitar nem cancelar até a data.
- 2.2 e 15.1: tirar "preço" da lista. Acrescentar em 15.1: "O preço só muda pelo reajuste da seção 4.9 ou por uma troca de plano que o escritório pediu. Se o escritório seguir usando o T3jus depois da data sem cancelar, a versão nova vale. O aviso mostra o que mudou, lado a lado."
- O texto do plano (4.3, item 4) que deixa o Portal funcionando sem o reaceite fica coerente com isso.

**O14. "O que já foi pago não é devolvido" é amplo demais.** No carnê, o escritório pode pagar parcelas antes do vencimento. Reter mensalidade de um período em que o contrato já acabou é vantagem exagerada (CDC, art. 51, II e IV; Código Civil, art. 884).
- 13.1, redação: "A mensalidade do mês em que o cancelamento é pedido não é devolvida. Mensalidade paga antes, de um mês depois do fim do contrato, é devolvida em até 10 dias úteis."

**O15. No teste, "O T3jus pode encerrar" deixa a guarda sem prazo.** Se a equipe nunca encerrar, o escritório fica só para consulta para sempre, e os dados ficam guardados sem prazo (art. 15). A DC12 diz que a Administração "encerra". O sino `TESTE_ACABOU` (1163) já propõe o encerramento.
- 5.4, redação: "Se o escritório não assinar, o T3jus encerra o uso como um fim de contrato em até 30 dias depois do 7º dia, com aviso por e-mail ao sócio responsável."
- Painel: o `proximo` do F1.53 cita o procedimento de encerrar em até 30 dias.

**O16. O escritório pode ser pessoa física.** O cadastro aceita `SEM_SOCIEDADE` (advogado sem sociedade, sem CNPJ, com CPF). Contra um consumidor pessoa física, o teto de indenização é nulo (CDC, arts. 25 e 51, I), e o foro de eleição longe dele também cai (CDC, art. 101, I; CPC, art. 63, § 3º). O CDC só aceita limitar a indenização do consumidor **pessoa jurídica**, "em situações justificáveis" (art. 51, I).
- 1.2: "o escritório de advocacia, sociedade ou advogado sem sociedade, que usa o T3jus".
- 3.4: "nome, CNPJ ou, no advogado sem sociedade, CPF e OAB, endereço e contatos".
- Política, linha "Escritório cliente": acrescentar "ou, no advogado sem sociedade, CPF e OAB".
- 14.3: o teto vale "quando o escritório for pessoa jurídica" (redação na pergunta C4).

**O17. A lista de direitos (Política 11) está incompleta.** Faltam a oposição ao tratamento por legítimo interesse (art. 18, § 2º), que é a base de quatro linhas da tabela, e a informação sobre não dar o consentimento e o que acontece se a pessoa negar (art. 18, VIII).
- Acrescentar: "opor-se a um tratamento feito por legítimo interesse; saber que pode não autorizar o uso dos dados no pedido de demonstração e que, sem a autorização, não conseguimos responder pelo formulário (o e-mail contato@t3jus.pro continua aberto)".

**O18. "A equipe do T3jus não abre os dados dos clientes do escritório" (10.3) é mais forte do que a verdade.** No Console não há tela para isso, mas quem administra o banco e as funções tem acesso técnico.
- Redação: "O Console não mostra os dados dos clientes do escritório. Só [A CONFIRMAR: quem] tem acesso técnico ao banco, com autenticador, para manter o serviço no ar, e esse acesso fica registrado no fornecedor." O resto do 10.3 fica, com a resposta da pergunta C6.

**O19. 14.2 exclui por inteiro a responsabilidade por prazos processuais, mas o T3jus vende o controle de prazos.** Exonerar por inteiro um defeito do próprio serviço é nulo para consumidor (art. 51, I) e mal visto entre empresas.
- Redação: "O controle de prazos do T3jus ajuda a organizar o trabalho e não substitui a conferência nos sistemas oficiais dos tribunais, que o escritório faz. O T3jus não responde por prazo perdido sem essa conferência."

---

## 2. Sugestões

**S1. Encerramento pelo T3jus (13.2).** Trinta dias "por qualquer motivo" é pouco para tirar de um escritório o sistema em que estão os clientes e os contratos dele. Sugiro 60 dias, mais os 30 de consulta. No atraso: "depois de 60 dias de atraso e de um aviso por e-mail com 10 dias de prazo". Decisão pela recomendação.

**S2. 1.4, diferença entre a assinatura e a página de preços.** "Vale a assinatura" pode chocar com a oferta publicada (CDC, art. 30). Redação: "Vale o que o sócio confirmou na assinatura, que aparece no Portal. Se a assinatura não disser algo, vale a página de preços do dia da confirmação."

**S3. 5.2, começo da cobrança.** "A cobrança começa no dia seguinte ao fim do teste ... e a primeira mensalidade é a do mês seguinte a esse começo" confunde: dá a entender que há cobrança dos dias até o fim do mês. Redação: "A primeira mensalidade é a do mês seguinte ao fim do teste (ou ao mês da confirmação, se ela vier depois). Os dias entre o fim do teste e o começo desse mês não são cobrados." Bate com a página de preços ("vence no mês seguinte ao fim do teste") e com a 1161.

**S4. 11.1, sigilo.** Acrescentar: "Pedido de dados sem ordem judicial não é atendido. O T3jus defende o sigilo e a inviolabilidade dos dados do escritório (Estatuto da Advocacia, art. 7º, II) e avisa o escritório antes, quando a lei permitir."

**S5. Encurtar sem perder nada.**
- Termos 10.6 duplica a Política 9: trocar por "O T3jus protege os dados com as medidas descritas na seção 9 da Política de privacidade e mantém o registro das operações de tratamento (LGPD, art. 37)."
- O parágrafo do Have I Been Pwned (Política 4) repete a linha da tabela 6: deixar só a tabela.
- Tirar a linha "Equipe do T3jus" da Política: é dado de quem trabalha no T3jus, e o aviso a essas pessoas vai na política interna. Além disso, a rotina ainda não aplica esse prazo (`aplicar_prazos`, comentário "hoje, só o da equipe T3jus").
- O link "Versões anteriores" só a partir da versão 2. Na versão 1, uma lista vazia é ruído.
- 13.7 pode sair: repete 7.4 e a Política 10.

**S6. Sessões (Política 4 e 10).** "30 dias sem uso" não é exato: a sessão do escritório sai 30 dias depois de a pessoa escolher o escritório (`escolhido_em`). Redação: "30 dias depois da última entrada".

**S7. Notas internas (Política 4).** O inventário (0070) dá legítimo interesse como base, e a Política diz execução do contrato. Separar: "Notas internas da equipe: legítimo interesse (art. 7º, IX)."

**S8. Política 10, documentos fiscais.** "O T3jus os apaga sozinho no fim desse prazo" dá a entender que o T3jus decide. Redação: "Quando o escritório exclui um cliente, alguns registros ficam até o fim do prazo do imposto, pela regra que o escritório segue como controlador, e saem sozinhos nessa data. No fim da guarda do contrato, tudo sai."

**S9. Cookies (Política 8).** Se a proteção contra robôs da Vercel for ligada, ela grava um cookie técnico. Acrescentar: "A hospedagem pode gravar um cookie técnico de segurança, só para barrar robôs."

**S10. Teste repetido (Política 4).** A 1160 guarda quem já foi sócio de um escritório com teste, para barrar a repetição. Acrescentar uma linha: "Sócios de escritório em teste | Primeiro acesso e se já teve teste em outro escritório | Evitar teste repetido | Execução do contrato (art. 7º, V) | O prazo do escritório".

**S11. 5.7.** "Administração do T3jus" não está definida. Trocar por "a equipe do T3jus".

**S12. 4.11 e seção 9.** O WhatsApp está "Em preparação". Acrescentar: "Nada é cobrado por mensagens até o WhatsApp do escritório estar ligado", como na página de preços.

**S13. Cessão.** Uma frase em 1: "O T3jus pode passar este contrato a outra empresa do mesmo negócio, com aviso de 30 dias e as mesmas condições. O escritório pode cancelar sem multa."

**S14. Aceite (seção 4 do plano).** A opção (a) está certa. Três ajustes: no inventário, a tabela de aceites tem o T3jus como controlador, com base no exercício regular de direitos (art. 7º, VI); o fim da guarda (`terminar_guarda`) apaga essa tabela junto, o que é coerente e deve estar escrito; e vale guardar no próprio aceite o endereço de rede e o navegador, pelo mesmo prazo, porque o registro de entrada some em 6 meses e o aceite precisa durar o contrato (MP 2.200-2/2001, art. 10, § 2º). O item 8 do plano diz o contrário: sugiro rever.

**S15. Faturas no fim da guarda.** `terminar_guarda` apaga também as faturas e os pagamentos do T3jus. A guarda fiscal do próprio T3jus conta do 1º de janeiro do ano seguinte (CTN, art. 173, I) e pode passar dos 5 anos do fim do contrato. Isso fica para o contador e o advogado, e a Política não deve prometer "obrigação legal para os registros fiscais" sem essa conferência.

---

## 3. Contradições entre Termos, Política e o rascunho do teste

| Ponto | Onde | Situação |
|---|---|---|
| 5 anos contados do fim ou do fechamento | Resumo dos Termos x 13.5 x sistema | Corrigir pelo O3 |
| Cópia no teste | 5.5 (plano) x rascunho CO-09 (só reabertura) | O rascunho estava certo para o sistema de hoje; manter a cópia só com o pendente do O2 |
| Encerrar o teste | 5.4 "pode encerrar" x DC12 "encerra" | O15 |
| Controlador das contas | Termos 10.1 x Política 4 x inventário 0070 | O6 |
| Histórico | Termos 10.6 e Política 9 x 13.6 x 0080 | O9 |
| Sócio dono | Termos 2 x 0140 x 0780 | O4 |
| "Exporta tudo" | Termos x Política x 0070 | O1 |
| Telas dizem 5 anos no teste | Termos 5.5 x telas (F1.51) | Já está no plano; o F1.51 precisa estar feito antes de ligar `teste_gratis_ligado` |

---

## 4. As 20 perguntas do plano: o que fica com a Carol

| Pergunta do plano | Destino |
|---|---|
| 1. Dados da empresa | Carol (C1) |
| 2. Encarregado | Carol (C1, junto) |
| 3. Foro | Carol (C2) |
| 4. Apagar antes dos 5 anos | Carol (C3), já escrito como obrigatório no O7 |
| 5. Multa e juros | Decisão pela recomendação: não cobrar na versão 1 |
| 6. Teto | Carol (C4) |
| 7. Nota fiscal | Decisão pela recomendação: silêncio até o F1.24 |
| 8. Como cancela | Carol (C5, junto com a devolução do O14) |
| 9. Disponibilidade | Decisão pela recomendação: sem número na versão 1 |
| 10. Cópias de segurança | Decisão pela recomendação: não citar backup diário até o P1; O8 vale mesmo assim |
| 11. Quem aceita a versão nova | Decisão pela recomendação: o sócio responsável, com a regra do O13 |
| 12. Caixa dos Termos no Console | Decisão pela recomendação: tirar (precisa de desenho, mas não de pergunta) |
| 13. Contrato separado | Decisão pela recomendação: só os Termos mais a confirmação da assinatura. A frase da página de preços ("no contrato e nos Termos de uso") muda na próxima versão dela |
| 14. Prazo de incidente | Decisão pela recomendação: 48 horas. Tirar o [A CONFIRMAR] |
| 15. Retenção da OpenAI | Condição para ligar a assistente num número real, não pergunta |
| 16. Região do Resend | Conferência técnica, não pergunta (entra no O12) |
| 17. Região da rota do formulário | Condição para ligar `privacidadePronta`: fixar `gru1` |
| 18. Pilotos | Carol (C7) |
| 19. Implantação e planilha | Carol (C6) |
| 20. Prazo do suporte | Decisão pela recomendação: 12 meses depois do último contato para quem não é cliente. Apagar à mão na caixa de e-mail, com lembrete mensal, até haver rotina |

---

## 5. Pontos para o advogado (sem pergunta à Carol)

1. Se o acordo de tratamento dentro dos Termos (seção 10) basta ou se vira um anexo próprio.
2. O O7 e a guarda de 12 meses no teste, diante dos arts. 16 e 39.
3. O enquadramento do escritório pelo CDC (finalismo mitigado) e o advogado sem sociedade como consumidor (O16).
4. O mecanismo do art. 33 de cada fornecedor (O12), o papel da Meta e o Supabase como empresa estrangeira.
5. O encarregado e a dispensa do agente de pequeno porte (Resolução CD/ANPD nº 2/2022, art. 3º), já que há dado sensível e IA.
6. O legítimo interesse do contato comercial cadastrado à mão: fazer e guardar o teste de balanceamento (art. 10).
7. A prova do aceite (S14) e o arrependimento do art. 49 do CDC na contratação a distância por pessoa física.
8. A assistente e a IA de automações à luz do Código de Ética e do Provimento 205/2021, junto com a advogada parceira (VA-07).
9. A guarda fiscal do próprio T3jus (S15), com o contador.

---

## 6. Perguntas que de fato precisam da Carol

**C1. Quem é a empresa e quem é o encarregado?** Razão social, CNPJ, endereço, nome do encarregado e o e-mail dele.
Recomendo: você como encarregada e um e-mail próprio, `privacidade@t3jus.pro`, publicado na Política. Os mesmos dados da empresa vão para o rodapé (F2.9). Nada vai ao ar sem eles.

**C2. Qual foro?**
Recomendo: o do domicílio do escritório. É o que o juiz aplicaria de qualquer jeito a um advogado sem sociedade (O16), e evita discutir a cláusula com quem é pessoa jurídica. A alternativa é a comarca da sede do T3jus só para pessoa jurídica, com o risco de o advogado do escritório contestar.

**C3. O escritório pode pedir que o T3jus apague os dados antes dos 5 anos?**
Recomendo: sim, por pedido escrito de um sócio depois do fim do contrato, atendido em até 30 dias (O7). Sem isso, a guarda deixa de ser instrução do escritório e o T3jus vira controlador dos dados dos clientes dele. Os 5 anos continuam sendo o padrão.

**C4. Qual o teto da indenização?**
Recomendo: só para escritório pessoa jurídica, o valor de 12 mensalidades do plano em vigor na data do fato (e não "o pago nos 12 meses", que dá quase zero para quem acabou de entrar), sem limite para dolo, culpa grave, vazamento ou quebra de sigilo por falha do T3jus. Redação: "Quando o escritório for pessoa jurídica, a indenização por contrato fica limitada a 12 mensalidades do plano em vigor na data do fato. O limite não vale para dano causado com dolo ou culpa grave, nem para vazamento de dados ou quebra de sigilo por falha do T3jus."

**C5. Como o escritório cancela, e o pago adiantado volta?**
Recomendo: um sócio pede por e-mail ao contato do T3jus, e a equipe responde com a data do fim em até 1 dia útil. Quando houver botão no Portal, o texto muda. A mensalidade do mês do pedido fica, e a paga adiantada de mês depois do fim volta (O14).

**C6. Como a equipe recebe a planilha na implantação assistida, e quem entra no escritório para importar?**
Recomendo: só pelo Importar do Portal, enviado por um sócio, sem e-mail. Se a equipe precisar entrar no escritório, só com pedido escrito de um sócio, registrado. Se hoje a planilha chega por e-mail, me diga, e o 10.3 passa a dizer isso, com a cópia apagada em até 30 dias depois da importação.

**C7. Os pilotos passam a seguir os Termos versão 1?**
Recomendo: sim. O combinado de desconto fica na assinatura de cada um (DC12), e todos os sócios dos pilotos aceitam a versão 1 no próximo acesso, porque o que eles "aceitaram" no convite não existia.

**C8. Posso mudar os textos das duas caixas de aceite?**
Recomendo: no formulário do site, "Autorizo o T3jus a usar estes dados para responder ao meu pedido de demonstração e falar comigo sobre a contratação, como diz a Política de privacidade" (versão 2, O10). No convite, "Li e aceito os Termos de uso e li a Política de privacidade": a Política informa, não é algo que se aceita, e misturar os dois enfraquece o consentimento onde ele existe.

---

## 7. Condições para publicar (não são perguntas)

- O1, O2, O6 e O7 com os pendentes criados no painel, citando SC-04 e as ideias de cada um.
- O registro da versão aceita (plano, 4.3, itens 1 a 3) no ar antes do F1.53.
- `CONTATO_T3JUS` trocado pelo contato real (hoje é `atendimento@exemplo.com.br`).
- `gru1` no `apps/site/vercel.json` antes de `privacidadePronta = true`.
- A tabela de mecanismos de transferência (O12) preenchida.
- O F1.51 feito antes de ligar `teste_gratis_ligado`.
- A revisão do advogado (F2.4) sobre o texto já com estas mudanças.
