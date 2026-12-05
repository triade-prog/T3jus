# Encerrar o teste grátis não assinado

Passo a passo da Administração no Console para o escritório que termina o teste grátis de 7 dias sem assinar (F2.23; CO-09, DC12). Vale também para a desistência durante o teste.

O prazo é de **até 30 dias depois do último dia do teste**. Nada encerra sozinho: quem encerra é a Administração (DC12, decisão 4). O texto que obriga o prazo entra na versão 2 dos Termos de uso, no item 5.4, como exceção ao aviso de 60 dias da seção 13.2 (F2.4). A versão 1 já diz, no 5.4, que o uso que termina sem assinatura tem a guarda de 12 meses.

## O que o sistema já faz sozinho

- **No 8º dia**, à 0h de Brasília, o Portal do escritório fica só para consulta (pela data, sem rotina). A demora da equipe não dá mais dias.
- **O sino `TESTE_ACABOU`** avisa no 8º dia quem tem vínculo com o escritório na Administração ou na Implantação.
- **A faixa do teste que acabou**, na aba Assinatura da ficha, propõe encerrar e mostra o prazo dos Termos: "Encerrar até {data} · prazo dos Termos". Depois do prazo, o selo fica urgente ("Prazo vencido há N dias"). Com o "Quero assinar" pendente, a faixa do pedido também mostra o prazo.
- **A guarda curta.** Ao encerrar um escritório com teste e sem assinatura confirmada, o servidor grava sozinho a marca do teste não assinado (migration 1213). Os dados ficam guardados 12 meses depois de o acesso fechar, e não 5 anos. Isso vale mesmo se o encerramento atrasar, e mesmo para quem desiste durante o teste.
- **Depois de encerrar**, tudo segue como no fim de contrato: 30 dias só de consulta com a exportação, os dois e-mails do fim com o texto do teste, o acesso fechado no 30º dia e os dados apagados no fim da guarda.

## Passo a passo

1. **No cadastro do escritório com teste.** Vincule uma pessoa da Administração ao escritório (aba Equipe T3jus da ficha). Sem vínculo, ninguém recebe o sino `TESTE_ACABOU`.
2. **Todo dia útil.** Abra a Carteira de escritórios no filtro **Teste acabou** e confira a faixa de cada um.
3. **No 8º dia (sino `TESTE_ACABOU`).**
   - Com "Quero assinar" pendente: fale com o sócio que pediu, combine o plano, a forma de pagamento e o e-mail de cobrança e confirme a assinatura na aba Assinatura até o prazo. Se não houver acordo até o prazo, siga para o passo 4.
   - Sem pedido: mande um e-mail ao sócio dono oferecendo assinar ou, se fizer sentido, prorrogar o teste com motivo ("Prorrogar e devolver a escrita").
4. **Até o prazo dos Termos (último dia do teste + 30 dias).** Sem a assinatura confirmada, encerre:
   - na faixa do teste que acabou, clique em **Encerrar o contrato**. A janela Encerrar abre direto;
   - confira a linha fixa **Teste grátis não assinado**. Ela vem da situação do teste e não é uma escolha da janela;
   - confira no quadro "O que acontece e quando" a guarda de **12 meses depois de o acesso fechar**, com a data;
   - use a data de hoje como último dia, escreva o motivo (por exemplo, "Teste acabou em {data} sem assinatura; e-mail de {data} sem resposta") e o nome do escritório.
5. **Se a janela recusar** com "A situação do teste mudou enquanto a janela estava aberta", alguém confirmou a assinatura ou dispensou o teste nesse meio-tempo. Clique em **Recarregar a janela**, veja a situação nova e decida de novo.
6. **Conferir depois.** A ficha mostra o selo **Teste não assinado** e, na linha do tempo do fim, a guarda de 12 meses depois de o acesso fechar. No histórico interno ficam o encerramento (`contrato.teste_nao_assinado`, com a guarda) e o e-mail do fim.
7. **Se o escritório quiser assinar depois de encerrado.**
   - Com o encerramento só marcado (data no futuro): desmarque o encerramento na aba Contrato e depois confirme a assinatura. Com o encerramento marcado como teste não assinado, o Console recusa a confirmação até desmarcar.
   - Com o contrato já encerrado: reabra com motivo, até o fim da guarda, e depois confirme a assinatura.

## Desistência durante o teste

Se o escritório pedir para sair antes do fim do teste, encerre pelo mesmo caminho: aba Contrato, **Encerrar o contrato**. A linha fixa mostra "Em teste · dia N de 7", e a guarda é a curta, como no teste que acabou. O pedido de saída do escritório é respondido em 1 dia útil (Termos, 13.1).

## Quando a guarda é a de 5 anos

Pilotos e fundadores com o teste dispensado, escritórios que assinaram e escritórios sem teste (cadastrados com a chave desligada) têm a guarda de 5 anos depois do fim do contrato. A janela Encerrar mostra "Piloto · teste grátis dispensado" ou "Teste grátis assinado" e a data da guarda.

## Para quando houver volume

Hoje são poucos escritórios em teste, e a Carteira e a faixa bastam. Quando houver muitos, vale um lembrete no sino a toda a Administração 7 dias antes do prazo (estava no plano como migration 1214 e saiu na revisão, sugestão S1).
