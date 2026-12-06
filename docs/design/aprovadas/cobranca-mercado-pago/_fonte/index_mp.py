# index.html: antes (aprovado em 22/11 e 20/11) e depois (Mercado Pago, decisões de 05/12/2026), estado por estado.
# Uso: python3 index_mp.py <pasta-saida>
import sys, html
SAIDA = sys.argv[1]
H = html.escape
F, R, C = 'fatura-a4.html?estado=', 'recibo-a4.html?estado=', 'carne-a4.html?estado='

# (nome, endereço no depois, título, [(antes, depois)], nota, tipo)  tipo a4 = folha (prévia de celular lado a lado), tela = captura do computador
SECOES = [
 ('fatura', '1. A fatura do mês', 'O bloco do boleto sai, o Pix passa a ser do Mercado Pago e vale até 23h59 do vencimento. A fatura cabe na mesma página, com mais respiro.', [
  ('fatura-padrao', F + 'padrao', 'Padrão', [
     ('Boleto com Pix do Banco Inter: é uma cobrança só. Pague por um dos dois.', 'Pix pelo Mercado Pago. Pague uma vez só.'),
     ('Pix · Banco Inter', 'Pix · Mercado Pago'),
     ('veja se aparecem T3JUS EXEMPLO e R$ 431,00', 'veja se o recebedor é [razão social do T3jus], pelo Mercado Pago, e se o valor é R$ 431,00'),
     ('Vale até o vencimento, 10/12/2026.', 'Vale até as 23h59 de 10/12/2026, horário de Brasília.'),
     ('Bloco "Boleto · Banco Inter (077)", com linha digitável e código de barras', 'Sai (o boleto fica para depois)'),
     ('Forma: Boleto com Pix · Banco Inter', 'Forma: Pix · Mercado Pago'),
     ('Venceu? Peça a 2ª via, com códigos novos e o mesmo valor, sem multa nem juros.', 'Venceu? Sai uma 2ª via com Pix novo, que vale 7 dias, no mesmo valor, sem multa nem juros.')], '', 'a4'),
  ('fatura-atraso', F + 'atraso', 'Em atraso: 2ª via', [
     ('(faixa) Se já pagou, desconsidere…', 'O Pix da 1ª via deixou de valer às 23h59 desse dia; para pagar, use o Pix novo desta 2ª via. Se já pagou, desconsidere…'),
     ('Como pagar: 2ª via de 20/11/2026 · Boleto com Pix do Banco Inter…', 'Como pagar: 2ª via de 20/11/2026 · Pix novo, no mesmo valor, sem multa nem juros.'),
     ('Vale até 27/11/2026.', 'Este Pix novo vale até as 23h59 de 27/11/2026, horário de Brasília.'),
     ('Até 27/11/2026, com os códigos desta 2ª via. Pix fica pago na hora; boleto, em até 1 dia útil.', 'Até 27/11/2026, às 23h59, com o Pix desta 2ª via. O Pix da 1ª via não vale mais.')],
   'O Pix da 2ª via é outro código (outro pagamento no Mercado Pago), não o da emissão.', 'a4'),
  ('fatura-sem-endereco', F + 'sem-endereco', 'Sem endereço: deixa de ser um estado', [
     ('Pagador: "não informado: o boleto não saiu"', 'A linha do endereço não aparece'),
     ('Forma: Só Pix · falta o endereço para o boleto', 'Forma: Pix · Mercado Pago'),
     ('Faixa "O boleto não saiu porque falta o endereço de cobrança…"', 'Sai')],
   'A fatura sai igual à padrão. O Pix não pede o endereço do pagador.', 'a4'),
  ('fatura-carne', F + 'carne', 'Parcela de carnê', [
     ('O Pix e o boleto abaixo são os mesmos da parcela 3 do carnê que o escritório recebeu em 15/09/2026. Pague por um deles, uma vez só.',
      'Este é o Pix da parcela 3. Ele também aparece no carnê, para quem baixar o carnê de novo no Portal. Pague uma vez só.'),
     ('Forma: Carnê · parcela 3 de 12 · Banco Inter', 'Forma: Carnê · parcela 3 de 12 · Pix · Mercado Pago')],
   'O carnê gerado em 15/09 não tinha o Pix da parcela 3; o baixado a partir de 15/11 tem.', 'a4'),
  ('fatura-sem-codigos', F + 'sem-codigos', 'Sem códigos (até ligar)', [
     ('Enquanto a cobrança pelo Banco Inter não está ligada…', 'Enquanto a cobrança pelo Mercado Pago não está ligada…'),
     ('Forma: Boleto com Pix · ainda não ligado', 'Forma: Pix · ainda não ligado')], '', 'a4'),
  ('fatura-cancelada', F + 'cancelada', 'Cancelada', [
     ('O Pix e o boleto dela deixaram de valer…', 'O Pix dela deixou de valer…'),
     ('…e por isso o Pix e o boleto não aparecem aqui.', '…e por isso o Pix não aparece aqui.'),
     ('Forma: Boleto com Pix · Banco Inter', 'Forma: Pix · Mercado Pago')], '', 'a4'),
 ]),
 ('recibo', '2. O recibo', 'Só muda quem confirmou o pagamento e o nome da forma.', [
  ('recibo-padrao', R + 'padrao', 'Padrão', [
     ('Forma: Pix · Pix do boleto da fatura, Banco Inter; baixa automática', 'Forma: Pix · Pix da fatura, Mercado Pago; baixa automática'),
     ('Pagamento confirmado pelo Banco Inter e registrado pelo sistema em 09/11/2026.', 'Pagamento confirmado pelo Mercado Pago e registrado pelo sistema em 09/11/2026.')], '', 'a4'),
  ('recibo-carne', R + 'carne', 'Parcela de carnê', [
     ('paga em 04/11/2026 por Boleto · boleto da parcela 2 do carnê, Banco Inter', 'paga em 04/11/2026 por Pix · Pix da parcela 2 do carnê, Mercado Pago; baixa automática')], '', 'a4'),
 ]),
 ('carne', '3. O carnê vira calendário', 'O Mercado Pago não aceita Pix com validade maior que 30 dias. O carnê passa a ser o calendário das 12 parcelas: só as já emitidas trazem QR e copia e cola; as outras dizem a data em que o Pix chega (20 dias antes do vencimento).', [
  ('carne-padrao', C + 'padrao', 'Padrão: como foi gerado em 15/09', [
     ('As 12 parcelas com "Pix · Banco Inter" e "Boleto · Banco Inter (077)"', 'Só a parcela 1 (vence 05/10) com "Pix · Mercado Pago"; da 2 à 12, "O Pix desta parcela chega em DD/MM/AAAA."'),
     ('Capa, situação: a vencer', 'Capa, situação: "com Pix" ou "Pix em 16/10" (a data de cada parcela)'),
     ('Capa: "Cada parcela é a fatura do mês… com os mesmos códigos desta página. Pode pagar adiantado."', 'Capa: "Este carnê é o calendário das 12 parcelas. Só as parcelas com o Pix já emitido trazem o QR e o copia e cola…"'),
     ('Pé da via: "Boleto com Pix do Banco Inter: uma cobrança só…"', 'Pé da via: "É o mesmo Pix da fatura deste mês, que chegou por e-mail em 15/09/2026. Pague uma vez só…"'),
     ('Canhoto sem data do Pix', 'Canhoto das parcelas futuras: "Pix chega em 16/10/2026"')], 'Os QR lidos de volta passam a ser "os que existirem": 1 no padrão, 1 no baixado hoje.', 'a4'),
  ('carne-hoje', C + 'hoje', 'Baixado em 20/11', [
     ('1 e 2 pagas; 3 a 12 com Pix e boleto', '1 e 2 pagas; 3 com o Pix que saiu em 15/11; 4 a 12 com a data do Pix')], '', 'a4'),
  ('carne-sem-codigos', C + 'sem-codigos', 'Sem códigos (até ligar)', [
     ('Aviso: "Até a cobrança pelo Banco Inter ficar ligada…"', 'Aviso: "Até a cobrança pelo Mercado Pago ficar ligada…"')],
   'As folhas não mudam: nenhuma parcela tem Pix. Continua a decisão de 22/11 de não oferecer o carnê antes de ligar a cobrança.', 'a4'),
 ]),
 ('console', '4. Console › ficha › Assinatura', 'Os três textos com "Banco Inter" (AbaAssinatura.tsx, linhas 966, 1834 e 1880) e o que depende do boleto na mesma aba.', [
  ('endereco-ver', 'ficha.html?aba=assinatura&estado=cb-em-dia', 'Folha da assinatura', [
     ('Forma de pagamento: Pix · o boleto vai junto, como alternativa', 'Forma de pagamento: Pix · pelo Mercado Pago'),
     ('Endereço: vai no boleto como endereço do pagador · o mesmo da ficha', 'Endereço: sai na fatura como endereço do pagador · o mesmo da ficha')], '', 'tela'),
  ('endereco-falta', 'ficha.html?aba=assinatura&estado=cb-sem-endereco', 'Sem endereço (linha 1834)', [
     ('Aviso de atenção "Falta o endereço: sem ele o boleto não sai, só o Pix." com "O Banco Inter só registra o boleto…"', 'Sai'),
     ('Selo "Falta o endereço" e "Sem ele o boleto não sai, só o Pix."', 'Linha neutra: "Não informado · Preencher o endereço · Não é preciso para cobrar por Pix."'),
     ('Forma: Só Pix por enquanto · o boleto volta quando o endereço estiver preenchido', 'Forma: Pix · pelo Mercado Pago')], '', 'tela'),
  ('endereco-editar', 'ficha.html?aba=assinatura&estado=cb-editar', 'Editar (linha 966)', [
     ('Endereço de cobrança (obrigatório na prática)', 'Endereço de cobrança (opcional)'),
     ('Vai no boleto como endereço do pagador; sem ele, o Banco Inter não registra o boleto e a fatura sai só com o Pix…', 'Sai na fatura como endereço do pagador. Não é preciso para cobrar por Pix. Veio da ficha do escritório: mude só se a cobrança é em outro endereço.'),
     ('Forma: Pix · Boleto · Carnê', 'Forma: Pix · Carnê (Boleto sai; pergunta 1)'),
     ('Pix: O boleto vai junto, como alternativa', 'Pix: Pelo Mercado Pago. A fatura chega por e-mail uns 20 dias antes do vencimento'),
     ('Carnê: 12 parcelas iguais, de uma vez, cada uma com Pix e boleto', 'Carnê: 12 parcelas num calendário em PDF; o Pix de cada uma chega uns 20 dias antes')], '', 'tela'),
  ('assinatura-editar-carne', 'ficha.html?aba=assinatura&estado=cb-editar-carne', 'Editar com carnê: "Como funciona"', [
     ('12 parcelas com o mesmo valor, mandadas de uma vez em PDF. Cada parcela tem o próprio Pix e boleto.', '12 parcelas com o mesmo valor, num calendário em PDF. O Pix de cada parcela chega por e-mail e no Portal uns 20 dias antes do vencimento.'),
     ('…emitida 20 dias antes, com os mesmos códigos.', '…emitida 20 dias antes, com o Pix dela.'),
     ('Pode pagar adiantado: a parcela fica paga e a fatura do mês já nasce paga.', 'Pode pagar assim que o Pix da parcela chegar, até as 23h59 do vencimento. (pergunta 2)')], '', 'tela'),
  ('nasce-console-carne', 'ficha.html?aba=assinatura&estado=cb-carne', 'Carnê na ficha (linha 1880)', [
     ('(código) …Até o Banco Inter ser ligado, sai sem os códigos e o escritório não o vê no Portal.', 'O carnê sai como está hoje: parcela paga ou cancelada vem marcada e sem códigos, e só as parcelas com o Pix já emitido trazem o QR e o copia e cola; as outras dizem quando o Pix chega. Até a cobrança pelo Mercado Pago ser ligada, sai sem os códigos e o escritório não o vê no Portal.'),
     ('Cada parcela é a fatura do mês, com o Pix e o boleto da página do carnê. Pagar adiantado pode…', 'Cada parcela é a fatura do mês: o Pix dela chega por e-mail e no Portal uns 20 dias antes do vencimento. Pode pagar assim que ele chegar.')],
   'A nota da linha 1880 entrou no código depois do desenho aprovado; por isso ela não aparece na imagem do antes.', 'tela'),
 ]),
 ('portal', '5. Portal › Escritório › Plano e faturas', 'O que o escritório vê: a janela de pagar perde o boleto e os textos deixam de prometer boleto.', [
  ('portal-plano', 'portal-escritorio.html?estado=cb-plano', 'Plano e faturas', [
     ('Vence todo dia 10 · Pix ou boleto · a fatura chega em…', 'Vence todo dia 10 · Pix · a fatura chega em…')], '', 'tela'),
  ('portal-pagar', 'portal-escritorio.html?estado=cb-pagar', 'Janela "Pagar a fatura"', [
     ('Vence em 10/12/2026. Pago por Pix, aparece como paga na hora; por boleto, em até 1 dia útil.', 'Vence em 10/12/2026. O Pix vale até as 23h59 desse dia. Pago por Pix, a fatura aparece como paga na hora.'),
     ('Vale até o vencimento. Pago por Pix, a fatura fica paga na hora.', 'Vale até as 23h59 do vencimento. Pago por Pix, a fatura fica paga na hora.'),
     ('Bloco "Boleto", linha, "Copiar" e "Baixar o boleto (PDF)"', 'Sai'),
     ('Exemplo: o código e o boleto de verdade vêm do meio de pagamento, que ainda não foi escolhido.', 'Exemplo: o Pix de verdade vem do Mercado Pago, quando a cobrança estiver ligada.')], '', 'tela'),
  ('portal-atraso', 'portal-escritorio.html?estado=cb-atraso', 'Em atraso', [
     ('Se já pagou, desconsidere: o boleto leva até 1 dia útil para cair.', 'Se já pagou, desconsidere. Para pagar, use Pagar agora: o Pix novo da 2ª via vale 7 dias, sem multa nem juros.')], '', 'tela'),
  ('portal-carne', 'portal-escritorio.html?estado=cb-carne', 'Pago por carnê', [
     ('carnê de 12 parcelas, cada uma com Pix e boleto', 'carnê de 12 parcelas; o Pix de cada uma chega uns 20 dias antes do vencimento'),
     ('Parcela 4 "Paga adiantada, em 18/11"', 'Parcela 4 "A vencer · Pix em 21/12"; da 5 à 12, "Pix em DD/MM" (pergunta 2)'),
     ('Pagas 3 de 12 · A pagar 9', 'Pagas 2 de 12 · A pagar 10 (a fatura de janeiro sai da lista)'),
     ('Pode pagar qualquer parcela antes do vencimento, pelo Pix ou pelo boleto da página.', 'O Pix dela chega por e-mail e aparece aqui uns 20 dias antes do vencimento. Perdeu o carnê? Baixe de novo aqui: ele sai com os Pix já emitidos.')], '', 'tela'),
 ]),
]

PERGUNTAS = [
 ('A opção "Boleto" sai da forma de pagamento da Assinatura?', 'Recomendo que sim: no editar ficam só Pix e Carnê, e uma assinatura que já esteja como Boleto aparece como Pix e é cobrada por Pix a partir da próxima fatura ainda não emitida. Quando o boleto entrar, a opção volta.'),
 ('Pagar parcela do carnê adiantada, antes de o Pix dela chegar, ainda vale?', 'Recomendo que só pelo registro à mão: o escritório escreve ao T3jus, paga e manda o comprovante, e a equipe registra no Console, como já é hoje para pagamento por fora. O Portal e o carnê não oferecem isso; mostram a data em que cada Pix chega.'),
 ('O endereço de cobrança continua no editar da Assinatura, como opcional?', 'Recomendo que sim: o campo fica, opcional, sem aviso de falta, e o endereço sai na fatura quando existir. Assim, quando o boleto entrar, os escritórios já terão o endereço preenchido.'),
]


def img(nome, pasta, rotulo, tipo):
    if tipo == 'a4':
        src = f'{pasta}{nome}-miniatura.webp'
        extra = f'<a href="{pasta}{nome}-computador.webp">computador</a> · <a href="{pasta}{nome}-celular.webp">celular</a>'
    else:
        src = f'{pasta}{nome}-computador.webp'
        extra = f'<a href="{pasta}{nome}-celular.webp">celular</a>'
    return (f'<figure class="{"folha" if tipo == "a4" else ""}"><a href="{src}"><img src="{src}" alt="{H(rotulo)}: {H(nome)}"></a>'
            f'<figcaption>{rotulo} · {extra}</figcaption></figure>')


secs, nav = '', ''
for sid, tit, sub, itens in SECOES:
    nav += f'<a href="#{sid}">{H(tit.split(". ", 1)[1])}</a>'
    arts = ''
    for nome, url, t, mudas, nota, tipo in itens:
        linhas = ''.join(f'<tr><td>{H(a)}</td><td>{H(d)}</td></tr>' for a, d in mudas)
        arts += (f'<article class="{tipo}" aria-labelledby="t-{nome}"><div class="cab"><h3 id="t-{nome}">{H(t)}</h3>'
                 f'<a class="abrir" href="{url}">Abrir o depois neste estado</a></div>'
                 f'<div class="par">{img(nome, "antes/", "Antes (aprovado)", tipo)}{img(nome, "", "Depois (proposta)", tipo)}</div>'
                 f'<div class="mudas"><table><caption class="sr">O que muda em {H(t)}</caption><thead><tr><th scope="col">Antes</th><th scope="col">Depois</th></tr></thead>'
                 f'<tbody>{linhas}</tbody></table>{"<p class=nota>" + H(nota) + "</p>" if nota else ""}</div></article>')
    secs += f'<section id="{sid}" aria-labelledby="t-{sid}"><h2 id="t-{sid}">{H(tit)}</h2><p class="sub">{H(sub)}</p>{arts}</section>'
perg = ''.join(f'<li><b>{H(q)}</b><span>{H(r)}</span></li>' for q, r in PERGUNTAS)

page = f'''<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Cobrança pelo Mercado Pago · T3jus</title>
<meta name="description" content="Antes e depois dos estados da cobrança dos escritórios com a troca do Banco Inter pelo Mercado Pago (só Pix), para aprovação da Carol.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Alegreya:wght@500&family=Poppins:wght@400;500&display=swap" rel="stylesheet">
<style>
:root{{--vinho:#692746;--vinho-2:#87335B;--vinho-3:#AC3F6B;--ambar:#DD9760;--ambar-2:#E9AE90;--ambar-3:#F2CDB3;--sal:#F1E6DF;--sal-2:#F2ECE8;--tinta:#2A1A22;--tinta-2:#6E5562;--papel:#fff}}
*{{box-sizing:border-box}} body{{margin:0;background:var(--sal);color:var(--tinta);font:14px/1.57 Poppins,"Segoe UI",system-ui,sans-serif}}
header{{background:var(--vinho);color:#fff;padding:40px 48px 32px}} header p{{margin:6px 0 0;color:var(--ambar-3);max-width:100ch}}
h1,h2,h3{{font-family:Alegreya,Georgia,serif;font-weight:500;margin:0}} h1{{font-size:44px;line-height:1.1}} h2{{font-size:30px;color:var(--vinho)}} h3{{font-size:21px;color:var(--vinho)}}
.sobre{{font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:var(--ambar-2);margin:0 0 6px}}
.fio{{display:block;width:56px;height:3px;background:var(--ambar);margin:14px 0 4px;border-radius:2px}}
header ul{{margin:12px 0 0;padding-left:20px;color:#fff;max-width:100ch}} header li{{margin:3px 0}} header li b{{font-weight:500;color:var(--ambar-3)}}
nav.ir{{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}} nav.ir a{{display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border-radius:22px;background:var(--vinho-2);color:#fff;text-decoration:none;font-weight:500}}
main{{padding:24px 48px 64px;max-width:1600px}} section{{margin-top:40px}} .sub{{margin:2px 0 16px;color:var(--tinta-2);max-width:110ch}}
article{{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(320px,1fr);grid-template-areas:"cab cab" "par mudas";gap:16px 24px;align-items:start;background:var(--papel);border-radius:14px;padding:20px;margin-bottom:16px}}
article.a4{{grid-template-columns:minmax(0,.9fr) minmax(320px,1.1fr)}}
.cab{{grid-area:cab;display:flex;justify-content:space-between;align-items:baseline;gap:8px 16px;flex-wrap:wrap}}
.par{{grid-area:par;display:grid;grid-template-columns:1fr 1fr;gap:12px}} .mudas{{grid-area:mudas;min-width:0}}
figure{{margin:0;min-width:0}} img{{display:block;width:100%;height:auto;border-radius:8px;border:1px solid var(--sal)}}
.folha img{{box-shadow:0 8px 24px -12px rgba(42,26,34,.4)}}
figcaption{{font-size:12px;color:var(--tinta-2);margin-top:6px}} figcaption a{{display:inline-block;padding:10px 0}}
a{{color:var(--vinho)}} .abrir{{display:inline-flex;align-items:center;min-height:44px;font-weight:500}}
table{{width:100%;border-collapse:collapse;font-size:13px}} th{{text-align:left;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--tinta-2);font-weight:500;padding:0 8px 6px 0;border-bottom:2px solid var(--vinho)}}
td{{vertical-align:top;padding:8px 8px 8px 0;border-bottom:1px solid var(--sal);overflow-wrap:anywhere}} td:first-child{{color:var(--tinta-2);text-decoration:line-through;text-decoration-color:rgba(110,85,98,.45);width:45%}}
td:last-child{{color:var(--tinta)}}
.nota{{margin:10px 0 0;padding:8px 12px;background:var(--sal-2);border-left:4px solid var(--ambar);border-radius:6px;font-size:13px}}
.perg{{list-style:none;margin:0;padding:0;display:grid;gap:10px;counter-reset:q}}
.perg li{{counter-increment:q;display:grid;grid-template-columns:40px minmax(0,1fr);gap:4px 14px;background:var(--papel);border-radius:14px;padding:16px 20px}}
.perg li::before{{content:counter(q);grid-row:1/3;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:var(--ambar-3);color:var(--vinho);font-family:Alegreya,Georgia,serif;font-size:20px}}
.perg b{{font-weight:500}} .perg span{{color:var(--tinta-2)}}
.nao{{background:var(--papel);border-radius:14px;padding:16px 20px 16px 40px;margin:0;max-width:120ch}} .nao li{{margin:4px 0}}
.sr{{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}}
a:focus-visible{{outline:3px solid var(--vinho-3);outline-offset:2px;border-radius:6px}} header a:focus-visible{{outline-color:var(--ambar-3)}}
@media (max-width:980px){{header,main{{padding-left:16px;padding-right:16px}} h1{{font-size:32px}} article,article.a4{{grid-template-columns:1fr;grid-template-areas:"cab" "par" "mudas";padding:16px}}}}
</style></head><body>
<header><p class="sobre">T3jus · cobrança dos escritórios · para aprovação da Carol</p><h1>Cobrança pelo Mercado Pago: antes e depois</h1><span class="fio" aria-hidden="true"></span>
<p>Revisão dos estados aprovados em 20/11 (Console e Portal) e em 22/11 (fatura, recibo e carnê em PDF) que mudam com a troca do Banco Inter pelo Mercado Pago. Nada novo foi desenhado: só textos e o que dependia do boleto. Dados fictícios; códigos de exemplo. À esquerda, o aprovado; à direita, a proposta. Os textos exatos estão em NOTAS.md.</p>
<ul><li><b>Só Pix</b>, pelo Mercado Pago. O boleto fica para depois.</li><li><b>Carnê é calendário:</b> o Pix de cada parcela chega uns 20 dias antes do vencimento.</li>
<li><b>Pix vale até 23h59</b> do vencimento; vencido, 2ª via com Pix novo por 7 dias, sem multa nem juros.</li><li><b>Pagou em dobro:</b> a Carol devolve no painel do Mercado Pago (sem tela nova).</li>
<li><b>Recebedor:</b> a conta Mercado Pago do T3jus. O endereço de cobrança deixa de ser obrigatório.</li></ul>
<nav class="ir" aria-label="Ir para">{nav}<a href="#nao-muda">O que não muda</a><a href="#perguntas">Perguntas</a></nav></header>
<main>{secs}
<section id="nao-muda" aria-labelledby="t-nao"><h2 id="t-nao">6. O que não muda</h2><p class="sub">Fica como foi aprovado.</p><ul class="nao">
<li>Fatura paga (carimbo, forma e recibo), recibo registrado à mão, prévias em preto e branco, carnê trocado (só o nome do Pix na parcela 3).</li>
<li>Timbre, marcador "a definir" dos dados do T3jus, tipografia, cores, layout A4 e as regras de PDF baixado depois.</li>
<li>Onde cada PDF nasce, os estados "preparando" e "erro", e o botão "Baixar a fatura (PDF)" do Console.</li>
<li>O histórico: pagamentos antigos registrados à mão como "boleto" continuam com essa forma (a forma manual "Boleto pago por outro canal" fica).</li>
<li>Pagamento em dobro: só o aviso à Administração que já existe; a devolução é da Carol no painel do Mercado Pago.</li></ul></section>
<section id="perguntas" aria-labelledby="t-perg"><h2 id="t-perg">7. Perguntas para a Carol</h2><p class="sub">Cada uma com a recomendação. Com "aprovado", valem as recomendações.</p><ol class="perg">{perg}</ol></section>
</main></body></html>
'''
open(f'{SAIDA}/index.html', 'w', encoding='utf-8').write(page)
print('index ok')
