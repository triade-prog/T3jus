# Cobrança pelo Mercado Pago: revisão dos estados (CO-06, F1.21) · notas

> **APROVADO pela Carol em 06/12/2026, 18h04 (horário da Bahia), com as três recomendações das perguntas.** Revisão dos desenhos aprovados em 20/11/2026 (`docs/design/aprovadas/console-cobranca`) e em 22/11/2026 (`docs/design/aprovadas/cobranca-pdfs`) depois da troca do Banco Inter pelo Mercado Pago. Nenhuma tela nova: só os textos e o que dependia do boleto.

Parte das decisões da Carol de 05/12/2026 (plano `f1-21-mercado-pago/plano.md`, seção 5 e mudanças exigidas 1, 2 e 8 da revisão):

1. Só Pix, pelo Mercado Pago. O boleto fica para depois; não existe mais "boleto com Pix, uma cobrança só".
2. O carnê vira o calendário das 12 parcelas. O Pix de cada parcela chega por e-mail e no Portal 20 dias antes do vencimento. No PDF, só as parcelas já emitidas têm QR e copia e cola; as outras dizem quando o Pix chega.
3. O Pix vale até 23h59 do vencimento. Vencido, sai a 2ª via com Pix novo, válido por 7 dias, sem multa nem juros.
4. Pagou em dobro: a Carol devolve no painel do Mercado Pago; o sistema só avisa a Administração. Sem tela nova.
5. O recebedor do Pix é a conta Mercado Pago do T3jus. O endereço de cobrança deixa de ser obrigatório.

Os exemplos são os mesmos do desenho aprovado ("hoje" em 20/11/2026; Cedro & Lima, Bacuri, Pequi e Ribeiro & Matos, todos fictícios). Os dados do T3jus como emissor continuam com o marcador "a definir", agora também no lugar do nome do recebedor do Pix.

## Como abrir

- **`index.html`**: cada estado afetado com o antes (aprovado, em `antes/`) e o depois lado a lado, e a tabela do que muda. Funciona junto com os arquivos desta pasta (caminhos relativos). Usa só as fontes do Google, como o índice aprovado.
- **`fatura-a4.html`, `recibo-a4.html`, `carne-a4.html`**: os modelos A4 do depois, com as variações em `?estado=`.
- **`ficha.html`, `portal-escritorio.html`**: cópias das telas aprovadas (as de `cobranca-pdfs`) com os textos trocados por `_fonte/telas_mp.py`. O resto fica igual.
- **Imagens do depois**: `<estado>-computador.webp` e `<estado>-celular.webp` (Playwright, Chromium, escala 2), e `<estado>-miniatura.webp` nos documentos A4.
- **`_fonte/gerar.sh <pasta>`** refaz tudo. **`_conferencia.json`**: axe-core 4.10 (WCAG 2.0, 2.1 e 2.2, A e AA) em 42 capturas (20 estados e o índice, nos dois tamanhos): **0 violação, 0 rolagem lateral em 390 px, 0 erro de script, 0 alvo menor que 44 px** (com as exceções dos desenhos aprovados: link dentro de texto e botão compacto de tabela).

## Estados alterados

| # | Estado | Endereço | O que muda e por quê |
|---|---|---|---|
| 1 | fatura-padrao | `fatura-a4.html?estado=padrao` | Sai o bloco do boleto (decisão 1). O Pix passa a "Pix · Mercado Pago", com o recebedor do T3jus (decisão 5) e a validade até 23h59 (decisão 3). A forma vira "Pix · Mercado Pago". "Quando pagar" explica a 2ª via automática. |
| 2 | fatura-atraso | `…?estado=atraso` | O Pix da 1ª via expira; a 2ª via traz um **Pix novo** (outro código), que vale até 23h59 de 27/11 (decisão 3, mudança exigida 1). Sai o prazo do boleto. |
| 3 | fatura-sem-endereco | `…?estado=sem-endereco` | **Deixa de ser um estado**: sai igual à padrão, só sem a linha do endereço. Saem "Falta o endereço", "Só Pix" e a faixa do boleto (decisão 5). |
| 4 | fatura-carne | `…?estado=carne` | O carnê gerado não tinha o Pix da parcela 3; a faixa passa a dizer que o Pix também aparece no carnê baixado de novo (decisão 2). |
| 5 | fatura-sem-codigos | `…?estado=sem-codigos` | "Banco Inter" vira "Mercado Pago"; a forma vira "Pix · ainda não ligado". |
| 6 | fatura-cancelada | `…?estado=cancelada` | "O Pix e o boleto" vira "O Pix". |
| 7 | recibo-padrao | `recibo-a4.html?estado=padrao` | Forma e confirmação pelo Mercado Pago. |
| 8 | recibo-carne | `…?estado=carne` | A parcela 2 passa a ser paga por Pix (no exemplo aprovado era boleto). |
| 9 | carne-padrao | `carne-a4.html?estado=padrao` | **Calendário**: no dia da geração (15/09) só a parcela 1 tem Pix; da 2 à 12, "O Pix desta parcela chega em DD/MM/AAAA" (vencimento menos 20 dias). A capa ganha a data do Pix na situação, o canhoto das futuras ganha "Pix chega em", e saem os 12 boletos (decisões 1 e 2). |
| 10 | carne-hoje | `…?estado=hoje` | Baixado em 20/11: 1 e 2 pagas, a 3 com o Pix de 15/11, da 4 em diante a data do Pix. |
| 11 | carne-sem-codigos | `…?estado=sem-codigos` | Só o aviso de tela ("Mercado Pago"); as folhas já eram um calendário sem códigos. |
| 12 | carne-trocado e carne-pb | `…?estado=trocado`, `…?estado=pb` | Regerados com as mesmas regras (a parcela 3 do trocado vira "Pix · Mercado Pago", sem boleto). Não estão no índice porque a mudança é a mesma dos estados 9 e 10. |
| 13 | endereco-ver | `ficha.html?aba=assinatura&estado=cb-em-dia` | Forma "Pix · pelo Mercado Pago"; o endereço "sai na fatura", não mais "vai no boleto". |
| 14 | endereco-falta | `…&estado=cb-sem-endereco` | **Sai o aviso de atenção** (linha 1834 do código) e o selo "Falta o endereço". A linha fica neutra, com "Preencher o endereço" (decisão 5). |
| 15 | endereco-editar | `…&estado=cb-editar` | Endereço "(opcional)", ajuda nova (linha 966). Forma: sai a opção Boleto (pergunta 1); ajudas de Pix e Carnê novas. |
| 16 | assinatura-editar-carne | `…&estado=cb-editar-carne` | "Como funciona" do carnê: calendário, Pix 20 dias antes, sem "pagar adiantado" (pergunta 2). |
| 17 | nasce-console-carne | `…&estado=cb-carne` | A nota do PDF do carnê (linha 1880 do código, que não estava no desenho aprovado) e o rodapé da folha do carnê. |
| 18 | portal-plano | `portal-escritorio.html?estado=cb-plano` | "Pix ou boleto" vira "Pix". |
| 19 | portal-pagar | `…?estado=cb-pagar` | A janela "Pagar a fatura" perde o bloco do boleto e o "Baixar o boleto (PDF)"; validade até 23h59. |
| 20 | portal-atraso | `…?estado=cb-atraso` | Sai "o boleto leva até 1 dia útil"; entra o Pix novo da 2ª via. |
| 21 | portal-carne | `…?estado=cb-carne` | Da parcela 4 à 12, "A vencer · Pix em DD/MM". A parcela 4 deixa de aparecer "paga adiantada" (não há Pix antes da emissão; pergunta 2); por isso o resumo vira 2 de 12 pagas e a fatura de janeiro sai da lista. Rodapé novo. |

## Textos novos exatos (para copiar)

`[razão social]` é o marcador "a definir" do emissor; `{…}` é valor que vem do dado.

### PDF da fatura (`supabase/functions/_shared/cobranca_pdf.ts`)

| Onde (linha de hoje) | Antes | Depois |
|---|---|---|
| Título do Pix (463) | Pix · Banco Inter | `Pix · Mercado Pago` |
| Conferir antes de pagar | Antes de confirmar, veja se aparecem T3JUS EXEMPLO e R$ 431,00. | `No app do banco, leia o QR Code ou cole o código. Antes de confirmar, veja se o recebedor é [razão social], pelo Mercado Pago, e se o valor é {total}.` |
| Validade do Pix | Vale até o vencimento, {venc}. | `Vale até as 23h59 de {venc}, horário de Brasília. Pago por Pix, a fatura fica paga na hora.` |
| Caixa do boleto (478 a 488) | Boleto · Banco Inter (077) … | **Sai.** A função fica guardada para a fase do boleto. |
| Sem códigos (498) | Enquanto a cobrança pelo Banco Inter não está ligada, … | `Enquanto a cobrança pelo Mercado Pago não está ligada, o pagamento é combinado direto com a equipe do T3jus:` |
| "Quando pagar", a vencer | Até o vencimento. Venceu? Peça a 2ª via, com códigos novos e o mesmo valor, sem multa nem juros. | `Até o vencimento, às 23h59. Venceu? Sai uma 2ª via com Pix novo, que vale 7 dias, no mesmo valor, sem multa nem juros.` |
| "Quando pagar", 2ª via (536) | Até {data}, com os códigos desta 2ª via. Pix fica pago na hora; boleto, em até 1 dia útil. | `Até {data}, às 23h59, com o Pix desta 2ª via. O Pix da 1ª via não vale mais.` |
| Faixa de atraso | Esta fatura venceu em {venc}, há {n} dias. Se já pagou, desconsidere… | `Esta fatura venceu em {venc}, há {n} dias. O Pix da 1ª via deixou de valer às 23h59 desse dia; para pagar, use o Pix novo desta 2ª via. Se já pagou, desconsidere e mande o comprovante para {contato}. …` (o resto igual) |
| Seção da 2ª via | Como pagar: 2ª via de {data} · Boleto com Pix do Banco Inter: é uma cobrança só… | Título igual; subtítulo `Pix novo, no mesmo valor, sem multa nem juros.`; validade `Este Pix novo vale até as 23h59 de {data + 7 dias}, horário de Brasília. Pago por Pix, a fatura fica paga na hora.` |
| Subtítulo de "Como pagar" (648) | Boleto com Pix do Banco Inter: é uma cobrança só. Pague por um dos dois. / Esta fatura saiu só com Pix. | `Pix pelo Mercado Pago. Pague uma vez só.` (um texto só) |
| Faixa "boleto não saiu" (652 a 654) | O boleto não saiu porque falta o endereço… | **Sai.** |
| Endereço do pagador (393) | não informado: o boleto não saiu | **A linha não aparece** quando não há endereço. |
| Paga pela cobrança (596, 599) | por {forma}, pela cobrança do Banco Inter / O pagamento foi confirmado pelo Banco Inter. | `por {forma}, pela cobrança do Mercado Pago` / ` O pagamento foi confirmado pelo Mercado Pago.` |
| Cancelada (605, 639) | O Pix e o boleto dela deixaram de valer… / …o Pix e o boleto não aparecem aqui. | ` Nada foi cobrado. O Pix dela deixou de valer; se alguém pagar por engano, o valor é devolvido.` / `, e por isso o Pix não aparece aqui. Se tiver dúvida, escreva para ` |
| Parcela de carnê (610) | O Pix e o boleto abaixo são os mesmos da parcela {n} do carnê que o escritório recebeu em {data}. Pague por um deles, uma vez só. | ` Este é o Pix da parcela {n}. Ele também aparece no carnê, para quem baixar o carnê de novo no Portal. Pague uma vez só.` |
| Forma (615 a 617) | Boleto com Pix · ainda não ligado / Só Pix · falta o endereço para o boleto / Boleto com Pix · Banco Inter | `Pix · ainda não ligado` / `Pix · Mercado Pago` (paga, cancelada e a vencer). Na parcela: `Carnê · parcela {n} de 12 · Pix · Mercado Pago` |

### PDF do recibo

| Onde (linha de hoje) | Depois |
|---|---|
| Forma (718) | `{forma} da fatura, Mercado Pago; baixa automática` (na parcela: `Pix da parcela {n} do carnê, Mercado Pago; baixa automática`) |
| Registro (732) | `Pagamento confirmado pelo Mercado Pago e registrado pelo sistema em {data}.` |

### PDF do carnê

| Onde (linha de hoje) | Depois |
|---|---|
| Título do Pix da parcela (1033) | `Pix · Mercado Pago` |
| Conferir | `Leia o QR no app do banco ou cole o código. Confira o recebedor, [razão social], e o valor.` e, embaixo do código, **`Vale até as 23h59 de {venc}.`** |
| Caixa do boleto (1042, 1043) | **Sai.** |
| Pé da via com Pix (1056, 1057) | `É o mesmo Pix da fatura deste mês, que chegou por e-mail em {data do Pix}. Pague uma vez só: pago por Pix, a parcela fica paga na hora.` |
| Parcela ainda sem Pix (novo) | Título `O Pix desta parcela chega em {venc − 20 dias}.` e texto `Uns 20 dias antes do vencimento, ele vai para {e-mail de cobrança} e aparece no Portal, em Escritório › Plano e faturas. Quem baixar o carnê de novo a partir desse dia já o vê nesta página.` Ícone envelope, borda tracejada (a mesma peça do "sem códigos"). Pé: o mesmo da parcela paga (`O recibo de cada parcela paga chega no e-mail de cobrança e fica no Portal, em Escritório › Plano e faturas.`) |
| Canhoto da parcela sem Pix (novo) | Linha `Pix chega em` · `{data}` antes do identificador. |
| Capa, situação | Com Pix: `com Pix` (ícone agenda). Sem Pix: `Pix em {dd/mm}` (ícone envelope). Paga e cancelada, como estão. |
| Capa, "Como pagar" (911) | 1. `O Pix de cada parcela chega por e-mail e no Portal uns 20 dias antes do vencimento, na data da tabela.` 2. `Antes de confirmar, veja se o recebedor é [razão social], pelo Mercado Pago, e o valor.` 3. `Pague uma vez só, até as 23h59 do vencimento. O recibo chega em {e-mail} e fica no Portal.` |
| Capa, caixa | `Este carnê é o calendário das 12 parcelas. Só as parcelas com o Pix já emitido trazem o QR e o copia e cola. Baixe o carnê de novo no Portal quando quiser: ele sai com todos os Pix emitidos até o dia.` |

A data do Pix de cada parcela é o vencimento menos 20 dias, a mesma regra da fatura do mês. Se a janela de emissão ficar configurável (plano, seção 3), o PDF deve mostrar a data em que a fila vai emitir, nunca uma data fixa no texto.

### Console › Assinatura (`packages/ui/src/console/AbaAssinatura.tsx`)

| Onde (linha de hoje) | Depois |
|---|---|
| `AJUDA_FORMA.PIX` (28) | `Pelo Mercado Pago. A fatura chega por e-mail uns 20 dias antes do vencimento` |
| `AJUDA_FORMA.BOLETO` (29) e a opção Boleto | **Sai da lista** (pergunta 1) |
| `AJUDA_FORMA.CARNE` (30) | `12 parcelas num calendário em PDF; o Pix de cada uma chega uns 20 dias antes` |
| Como funciona, carnê (91) | `12 parcelas com o mesmo valor, num calendário em PDF. O Pix de cada parcela chega por e-mail e no Portal uns 20 dias antes do vencimento.` |
| Como funciona, fatura do mês | `Cada parcela é a fatura do mês, emitida 20 dias antes, com o Pix dela. A régua de lembretes vale igual.` (no código: "…com os mesmos itens" pode ficar, trocando só "com os mesmos códigos" por "com o Pix dela") |
| Como funciona, adiantado | `Pode pagar assim que o Pix da parcela chegar, até as 23h59 do vencimento.` |
| Implantação no carnê (791, 915) | `Escolha Pix.` / `Com a implantação cobrada, a 1ª fatura sai por Pix. O carnê fica para depois (pendente F1.49).` |
| Legenda do endereço | `Endereço de cobrança (opcional)` |
| Ajuda do endereço (966) | `Sai na fatura como endereço do pagador. Não é preciso para cobrar por Pix. Veio da ficha do escritório: mude só se a cobrança é em outro endereço.` |
| Sede incompleta (986) | `A sede ainda não está completa na ficha. Falta o CEP, a rua, o número ou o bairro. A cobrança por Pix não depende disso.` |
| Forma na folha (1419 e a linha normal) | `Pix` com `pelo Mercado Pago` (sem "Só Pix por enquanto") |
| Endereço na folha (1463) | `{endereço} · {o mesmo da sede, }sai na fatura como endereço do pagador` |
| Sem endereço na folha (1469 a 1477) | Sem selo: `Não informado` + link `Preencher o endereço` + `Não é preciso para cobrar por Pix.{ A ficha tem a rua, mas não tem o CEP.}` |
| Aviso "Falta o endereço" (1827 a 1835) | **Sai.** |
| Nota do PDF do carnê (1880) | `O carnê sai como está hoje: parcela paga ou cancelada vem marcada e sem códigos, e só as parcelas com o Pix já emitido trazem o QR e o copia e cola; as outras dizem quando o Pix chega. Até a cobrança pelo Mercado Pago ser ligada, sai sem os códigos e o escritório não o vê no Portal.` |
| Rodapé da folha do carnê (1681, 1885, 1886) | `Cada parcela é a fatura do mês: o Pix dela chega por e-mail e no Portal uns 20 dias antes do vencimento. Pode pagar assim que ele chegar.` (com desconto, acrescentar a frase do desconto que já existe) |

A validação "endereço vazio vale; começou, precisa estar inteiro" (linha 671) fica. O erro `BOLETO_SEM_ENDERECO` deixa de ser registrado enquanto não houver boleto.

### Portal › Plano e faturas (`packages/ui/src/portal/PlanoFaturas.tsx`) e peças comuns

| Onde (linha de hoje) | Depois |
|---|---|
| Janela de pagar (235, 238) | `Vence em {venc}. O Pix vale até as 23h59 desse dia. Pago por Pix, a fatura aparece como paga na hora.` (em atraso: `Venceu em {venc}. O Pix novo da 2ª via vale até as 23h59 de {data}.`) |
| Janela de pagar, parcela (239) | ` É o mesmo Pix da parcela {n} do carnê.` |
| Em atraso (317) | `{Mês} · venceu em {venc}. Se já pagou, desconsidere. Para pagar, use Pagar agora: o Pix novo da 2ª via vale 7 dias, sem multa nem juros.` |
| Implantação (415) e `implantacao.ts` (92), `RegraImplantacao.tsx` (154, 209) | `por Pix` no lugar de `por Pix ou boleto` |
| Forma do plano (591) e `TesteGratis.tsx` (790) | `Pix` / `carnê de {n} parcelas; o Pix de cada uma chega uns 20 dias antes do vencimento` |
| Rodapé do carnê (627) | `Cada parcela é a fatura do mês. O Pix dela chega por e-mail e aparece aqui uns 20 dias antes do vencimento. Perdeu o carnê? Baixe de novo aqui: ele sai com os Pix já emitidos.` |
| Parcela sem Pix na lista do carnê | Situação `A vencer` com ícone envelope e nota `Pix em {dd/mm}`; texto para leitor de tela `, vencimento {venc} · o Pix chega em {data}` |
| `PecasCobranca.tsx`: Pix (252) | `Vale até as 23h59 do vencimento. Pago por Pix, a fatura fica paga na hora.` |
| `PecasCobranca.tsx`: boleto (255 a 268) | Não aparece enquanto não houver `linhaBoleto` (o Mercado Pago não manda): nada a mudar no código, só confirmar. |
| `PecasCobranca.tsx`: lugar reservado (281, 302) | `Pix: lugar reservado. Quando a cobrança pelo Mercado Pago for ligada, o QR e o Pix copia e cola aparecem aqui, no e-mail e no Portal, e a fatura fica paga sozinha. Até lá, quem pagar por fora tem o pagamento registrado à mão.` / `O Pix vem do Mercado Pago, que ainda não foi ligado.` |
| `PecasCobranca.tsx`: subtítulo (300) | `É o mesmo Pix da página {n} do carnê. ` |
| Desenho: nota de exemplo | `Exemplo: o Pix de verdade vem do Mercado Pago, quando a cobrança estiver ligada.` |

### Outros textos do mesmo tipo (Console › Cobrança), sem imagem nova

- `FaturaCobranca.tsx` 284: `O Pix dela deixa de valer, e a régua para de mandar lembretes.`
- `FaturaCobranca.tsx` 498: `O Pix desta fatura é o mesmo da página {n} do carnê.`
- `FaturaCobranca.tsx` 571 e 584: `O Pix dela não vale mais; …` / `O Pix desta fatura não vale mais.`
- `cobranca.ts` 532: `O Pix deixou de valer · lembretes cancelados`
- `Cobranca.tsx` 782 (e-mail de lembrete): `…desconsidere este e-mail.` (sai "o boleto leva até 1 dia útil para cair")
- `FaturaCobranca.tsx` 26, "Boleto pago por outro canal" (registro à mão): **fica**.

## O que NÃO muda

- Fatura paga, recibo registrado à mão, prévias em preto e branco, carnê trocado (só o nome do Pix na parcela 3), timbre, marcadores "a definir", tipografia, cores e layout A4.
- Onde cada PDF nasce, "preparando" e "erro", e o botão "Baixar a fatura (PDF)" no Console.
- As regras de baixar depois: paga ou cancelada sai sem código; o carnê sai como está no dia.
- Pagamentos antigos registrados como "boleto" continuam com essa forma no histórico.
- Pagamento em dobro: nenhuma tela; o sistema avisa a Administração e a Carol devolve no painel do Mercado Pago.
- O endereço de cobrança continua guardado e editável (pergunta 3); só deixa de bloquear e de gerar aviso.

## Para o painel e para o programador

- A entrega que programar isto cita CO-06 em parte, com os pendentes que o plano já lista (boleto na fase 2, dados do emissor, remetente, preços).
- A conferência dos QR do carnê passa de "12 de 12" para "os QR que existirem" (1 no padrão, 1 no baixado hoje).
- O nome que o app do banco mostra ao pagar um Pix do Mercado Pago (titular da conta e a instituição) deve ser conferido no teste com a conta do T3jus antes de fixar o texto "pelo Mercado Pago".
- Este desenho não mexeu em nenhum repositório.

## Perguntas para a Carol

1. **A opção "Boleto" sai da forma de pagamento da Assinatura?** Recomendo que sim: no editar ficam só Pix e Carnê, e uma assinatura que já esteja como Boleto aparece como Pix e é cobrada por Pix a partir da próxima fatura ainda não emitida. Quando o boleto entrar, a opção volta.
2. **Pagar uma parcela do carnê adiantada, antes de o Pix dela chegar, ainda vale?** Recomendo que só pelo registro à mão: o escritório escreve ao T3jus, paga e manda o comprovante, e a equipe registra no Console, como já é hoje para pagamento por fora. O Portal e o carnê não oferecem isso; mostram a data em que cada Pix chega.
3. **O endereço de cobrança continua no editar da Assinatura, como opcional?** Recomendo que sim: o campo fica, opcional e sem aviso de falta, e o endereço sai na fatura quando existir. Assim, quando o boleto entrar, os escritórios já terão o endereço preenchido.
