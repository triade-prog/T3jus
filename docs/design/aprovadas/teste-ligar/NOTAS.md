# D49, D50 e D51: desenho aprovado (ligar o teste grátis)

> **Aprovado pela Carol em 04/12/2026, 22h26 (horário da Bahia)**, com as 4 recomendações das perguntas abaixo (DC22): a linha "Em vigor: Termos de uso, versão N · Política de privacidade, versão N" embaixo da caixa do "Quero assinar"; o botão "Recarregar a janela" na recusa do Encerrar (D50.4); a linha "Piloto · teste grátis dispensado" (ou "Assinado") na janela Encerrar (D50.3); e o título do Portal mantido ("O contrato com o T3jus terminou em {data}", D50.8). Frase aprovada da caixa: "Li e aceito os Termos de uso em nome do escritório e li a Política de privacidade." O D49 foi programado no F2.29; o D50 é do F1.51 e do F1.57; o D51 é da versão 2 dos Termos (F2.4). Aqui as capturas estão em WebP (convertidas pelo `site-termos/_fonte/webp.py`); o `_fonte/gerar.py` gera de novo em PNG. O plano e a revisão estão em `t3jus/teste-ligar/` nos arquivos do projeto.

Este é o desenho das telas para ligar o teste grátis de 7 dias. Ele segue o `teste-ligar/plano.md` (seção 8) com as mudanças da `teste-ligar/revisao.md`, e onde os dois divergem vale a revisão. Partiu das telas já aprovadas: `teste-gratis` (a janela "Quero assinar" e as faixas), `console-fim-contrato` (a janela Encerrar, a ficha, a Carteira e o Portal) e `site-termos`. Também partiu da caixa do convite (`CriarSenha.tsx`, `.ac-aceite`), que está no ar. Nada no sistema foi programado.

Para ver o desenho, abra o `index.html`. A página é única e não depende de nada de fora: as fontes Alegreya e Poppins e o logo oficial vêm do repositório e estão embutidos nela. Cada estado está numa prancha rotulada, com o computador (1440) e o celular (390) lado a lado. No celular, a prancha mostra primeiro a tela de celular, e o link "abrir a captura em tamanho real" abre o PNG do computador. As capturas estão em `capturas/`, uma por quadro, em escala 2. Para gerar tudo de novo, use `python3 _fonte/gerar.py .` e depois `node _fonte/capturas.cjs "$PWD"`.

## A frase para aprovar (vai com o D49)

> **"Li e aceito os Termos de uso em nome do escritório e li a Política de privacidade."**

Os links são "Termos de uso" e "Política de privacidade". A frase fica no servidor (`FRASE_ACEITE_ASSINATURA`) e é gravada com o aceite `ASSINATURA`. "Em nome do escritório" deixa claro que quem contrata é o escritório. "Li a Política" separa os dois atos: os Termos são aceitos, e a Política é só lida, porque o T3jus informa e não pede consentimento. É a mesma frase do convite, com "em nome do escritório" a mais.

## Pranchas

**D49 · Portal, janela "Quero assinar o T3jus" com a caixa do aceite**

| Prancha | Estado | No plano |
|---|---|---|
| D49.1 | Em teste, com a caixa desmarcada. O dia 8 aparece como nota, porque a caixa é a mesma | 1 e 2 |
| D49.2 | Carregando as versões: a caixa e o envio ficam indisponíveis, sem aviso | novo (revisão) |
| D49.3 | "Enviar o pedido" sem marcar a caixa: o erro aparece preso à caixa e o foco vai para ela | 3 |
| D49.4 | Enviando: o botão fica ocupado, e a caixa, o recado e o Cancelar ficam travados | 5 |
| D49.5 | A versão mudou com a janela aberta (`TERMOS_DESATUALIZADOS`) | 6 |
| D49.6 | Não deu para carregar as versões: aviso com "Tentar de novo" | 7 |
| D49.7 | Recusa `JA_ASSINADO` com a caixa marcada | 8 |
| D49.8 | Modo escuro do D49.1 e do D49.3, só para conferir o conceito | — |

Saíram o estado 4, porque o recado já não aceita mais de 300 letras, e o 9, porque o aviso de pedido enviado não muda.

**D50 · Console e Portal, o teste não assinado**

| Prancha | Estado | No plano |
|---|---|---|
| D50.1 | Janela Encerrar com o teste que acabou: linha fixa "Teste grátis não assinado" e guarda até 01/01/2028 | 1 |
| D50.2 | A mesma janela na desistência durante o teste | 2 |
| D50.3 | Janela Encerrar sem teste a terminar (piloto): guarda pela data, até 02/12/2031 | 3 |
| D50.4 | Recusa `TESTE_NAO_ACABOU`, com o texto geral da mudança 4b | 4 |
| D50.5 | Ficha do escritório encerrado como teste não assinado: cabeçalho e linha do tempo do fim | 5 |
| D50.6 | Carteira › Encerrados: a data da guarda em cada linha e o selo "Teste não assinado" | 6 |
| D50.7 | Faixa do teste que acabou com o prazo dos Termos, em 4 variantes: no prazo, vencido, com pedido pendente e com pedido pendente vencido | 7 e mudança 9 |
| D50.8 | Portal: a tira de só consulta e o aviso do fim com "até {data}", para a sócia dona e para a equipe | 9 e 10 |

O estado 8, o item do sino, saiu junto com o lembrete (S1).

**D51 · Site, Termos v2**

| Prancha | Estado |
|---|---|
| D51.1 | `/termos` (v2): a linha do tempo do teste em 5 passos, com "Até o 37º dia", e o novo 5.4 marcado "A confirmar: texto do advogado" |
| D51.2 | `/termos/v1` durante a transição, com o aviso estático da mudança 6 |

## Exemplos e datas

- **Portal (D49):** Ribeiro & Matos, sócia dona Marina Ribeiro, no dia 6 de 7, quarta-feira, 02/12/2026. É o mesmo exemplo do teste grátis aprovado.
- **Console (D50):**
  - Ipê Advocacia: o teste acabou em 29/11 e o contrato terminou em 02/12/2026. A consulta vai até 31/12/2026, o acesso fecha em 01/01/2027, e-mail e senha saem em 01/04/2027, os registros de entrada em 30/06/2027 e a guarda vai até 01/01/2028. As datas são as do `datasDoFim` com a guarda curta: 12 meses depois de o acesso fechar.
  - Sucupira está em teste no dia 9 de 11 e Buriti é um piloto com o teste dispensado. Angico foi encerrada em 20/09 como teste não assinado, com guarda até 20/10/2027.
  - Cada variante da faixa diz o relógio do Console que usa.
- **Site (D51):** a v2 vale desde 16/12/2026 (data de exemplo do plano) e, para quem já era cliente, desde 15/01/2027. A v1 valeu desde 01/12/2026.

## Decisões de desenho

1. **A caixa do D49 é irmã da caixa do convite.** Ela tem a mesma posição do texto, o mesmo erro preso a ela ("Marque a caixa para enviar o pedido."), os links sublinhados que abrem em aba nova e o botão que nunca fica desabilitado por erro. Fica entre o recado e os botões, separada por um fio.
2. **A linha "Em vigor: Termos de uso, versão N · Política de privacidade, versão N" fica embaixo da caixa.** Ela mostra o que a pessoa está aceitando e é onde a troca de versão aparece no D49.5 (selo âmbar "Versão nova"). O convite não tem essa linha (veja a pergunta 1).
3. **Botão desabilitado só no carregando e na falha (D49.2 e D49.6).** Nesses dois casos não há versão para aceitar. O botão segue o conceito: fundo #F2CDB3 com o motivo escrito ao lado. O aviso da falha fica logo acima da caixa, perto do botão que ele explica.
4. **D49.5:** o texto é o do convite (`TEXTOS_MOTIVO`), com "janela" no lugar de "página", e o título é o de sempre, "Não deu para enviar o pedido.". O recado continua escrito.
5. **A linha fixa do D50 não é caixa de marcar.** É um bloco com selo e cadeado que diz "Vem da situação do teste. Não é uma escolha desta janela.", porque quem decide é o servidor (F1.57).
6. **A guarda sempre pela data.** O topo da janela, o quadro, a nota, a ficha, a Carteira e o Portal deixam de dizer "5 anos" e passam a dizer "até {data}". O subtítulo de cada data diz a regra: "12 meses depois de o acesso fechar" ou "5 anos depois do fim".
7. **O prazo dos Termos na faixa (D50.7) é um selo.** Ele é âmbar (atenção) dentro do prazo e rosa (urgente) depois, sempre com a data ou "há N dias" escritos. O estado nunca depende só da cor.
8. **D50.4:** o botão vira "Recarregar a janela" no lugar de "Tentar de novo", porque tentar de novo daria a mesma recusa (veja a pergunta 2).
9. **No site, o passo novo usa âmbar,** que continua a escala de tons da linha do tempo. O anel e o rótulo "Novo na versão 2" são só do desenho. O grifo das frases novas no D50.8 também é só do desenho.
10. **O aviso da v1 é estático:** "Para escritórios que já eram clientes antes de 16/12/2026, esta versão vale até 15/01/2027; para os demais, valeu até 15/12/2026.". O cabeçalho diz o mesmo: "valeu de 01/12/2026 a 15/12/2026 (até 15/01/2027 para quem já era cliente)". Nada muda no `v1.md`.

## Conferência

- As capturas foram conferidas uma a uma. Nenhuma tela ficou cortada ou sobreposta.
- A página não tem rolagem lateral em 390 nem em 1440 e não tem erros de script.
- Os pares de cor são os da tabela do conceito: branco sobre vinho, tinta sobre âmbar e #F2CDB3, vinho sobre #F2CDB3 e #AC3F6B com texto branco nos selos urgentes. No escuro, a ação é âmbar claro sobre #26141D.
- O axe não foi rodado. Vale passá-lo nas telas programadas.

## Perguntas à Carol

1. **A linha "Em vigor: Termos versão N · Política versão N" fica embaixo da caixa do "Quero assinar"?** Recomendo que sim. Ela mostra o que se aceita e torna visível a troca de versão no D49.5. O convite, que já está no ar, ganha a mesma linha numa próxima mexida, não agora.
2. **Na recusa "a situação do teste mudou" (D50.4), o botão vira "Recarregar a janela"?** Recomendo que sim. "Tentar de novo" daria a mesma recusa.
3. **Na janela Encerrar de um piloto ou de um escritório que assinou (D50.3), aparece a linha "Piloto · teste grátis dispensado" (ou "Assinado")?** Recomendo que sim. Ela mostra que o sistema conferiu o teste antes de dar 5 anos. Sem ela, a janela fica igual à aprovada.
4. **No Portal do escritório encerrado como teste não assinado (D50.8), o título continua "O contrato com o T3jus terminou em {data}"?** Recomendo manter. O plano pede uma frase só, sem separar por tipo, e os Termos tratam o teste não assinado como fim de contrato (5.4). Se preferir, a alternativa é "O uso do T3jus terminou em {data}" nos dois casos.
