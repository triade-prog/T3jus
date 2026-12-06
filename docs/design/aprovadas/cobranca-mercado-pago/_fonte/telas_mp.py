# Telas do Console (aba Assinatura) e do Portal (Plano e faturas) depois da troca do Banco Inter pelo Mercado Pago
# (Carol, 05/12/2026: só Pix, carnê como calendário, Pix até 23h59, 2ª via de 7 dias, endereço não obrigatório).
# Parte das cópias aprovadas em docs/design/aprovadas/cobranca-pdfs (ficha.html e portal-escritorio.html) e só troca textos
# e tira o que dependia do boleto. Nada mais é redesenhado.
# Uso: python3 telas_mp.py <pasta-saida>
import sys, re, datetime

SAIDA = sys.argv[1] if len(sys.argv) > 1 else 'saida'
APROV = '/home/user/t3jus/docs/design/aprovadas/cobranca-pdfs/'
ICO = lambda n, c='ico': f'<svg class="{c}" aria-hidden="true"><use href="#i-{n}"/></svg>'


def rep(s, a, b, n=None):
    c = s.count(a)
    assert c and (n is None or c == n), (a[:80], c)
    return s.replace(a, b)


def tpl(s, est):
    i = s.index(f'data-est="{est}"')
    j = s.index('</template>', i)
    return i, j


# ---------------- Console › ficha › Assinatura ----------------
s = open(APROV + 'ficha.html', encoding='utf-8').read()
s = rep(s, '<dd>Pix <span class="cb-peq">o boleto vai junto, como alternativa</span></dd>', '<dd>Pix <span class="cb-peq">pelo Mercado Pago</span></dd>')
s = rep(s, '<dd>Só Pix por enquanto <span class="cb-peq">o boleto volta quando o endereço estiver preenchido</span></dd>',
        '<dd>Pix <span class="cb-peq">pelo Mercado Pago</span></dd>', 1)
s = rep(s, 'vai no boleto como endereço do pagador · o mesmo da ficha', 'sai na fatura como endereço do pagador · o mesmo da ficha', 1)
# sem endereço: sai o selo de atenção e o aviso; a linha fica neutra
a = s.index('<dd class="end-falta">'); b = s.index('</dd>', a) + 5
s = s[:a] + ('<dd class="end-falta">Não informado <a href="?aba=assinatura&amp;estado=cb-editar">Preencher o endereço' + ICO('dir', 'ico ico-s') +
             '</a><span class="cb-peq">Não é preciso para cobrar por Pix. A ficha tem a rua, mas não tem o CEP.</span></dd>') + s[b:]
a = s.index('<div class="so-fin" style="padding:0 24px 16px"><div class="aviso aviso-atencao " role="status">')
b = s.index('Preencher o endereço</a></div></div></div></div>', a) + len('Preencher o endereço</a></div></div></div></div>')
s = s[:a] + s[b:]
# editar: o endereço passa a ser opcional
s = rep(s, '<legend>Endereço de cobrança</legend>', '<legend>Endereço de cobrança <span class="opcional">(opcional)</span></legend>')
s = rep(s, 'Vai no boleto como endereço do pagador; sem ele, o Banco Inter não registra o boleto e a fatura sai só com o Pix. Veio da ficha do escritório: mude só se a cobrança é em outro endereço.',
        'Sai na fatura como endereço do pagador. Não é preciso para cobrar por Pix. Veio da ficha do escritório: mude só se a cobrança é em outro endereço.')
# forma de pagamento: sem a opção Boleto
s = rep(s, '<span>Pix<small>O boleto vai junto, como alternativa</small></span>', '<span>Pix<small>Pelo Mercado Pago. A fatura chega por e-mail uns 20 dias antes do vencimento</small></span>')
s = re.sub(r'<label class="opcao"><input class="marcar" type="radio" name="as-forma"( checked)?><span>Boleto<small>O Pix vai junto, como alternativa</small></span></label>', '', s)
assert 'O Pix vai junto' not in s
s = rep(s, '12 parcelas iguais, de uma vez, cada uma com Pix e boleto', '12 parcelas num calendário em PDF; o Pix de cada uma chega uns 20 dias antes')
s = rep(s, '12 parcelas com o mesmo valor, mandadas de uma vez em PDF. Cada parcela tem o próprio Pix e boleto.',
        '12 parcelas com o mesmo valor, num calendário em PDF. O Pix de cada parcela chega por e-mail e no Portal uns 20 dias antes do vencimento.')
s = rep(s, 'Cada parcela é a fatura do mês, emitida 20 dias antes, com os mesmos códigos. A régua de lembretes vale igual.',
        'Cada parcela é a fatura do mês, emitida 20 dias antes, com o Pix dela. A régua de lembretes vale igual.')
s = rep(s, 'Pode pagar adiantado: a parcela fica paga e a fatura do mês já nasce paga.',
        'Pode pagar assim que o Pix da parcela chegar, até as 23h59 do vencimento.')
s = rep(s, 'Cada parcela é a fatura do mês, com o Pix e o boleto da página do carnê. Pagar adiantado pode: a parcela fica paga e a fatura do mês já nasce paga.',
        'Cada parcela é a fatura do mês: o Pix dela chega por e-mail e no Portal uns 20 dias antes do vencimento. Pode pagar assim que ele chegar.')
# a nota do PDF do carnê (no código, AbaAssinatura.tsx ~1880), logo abaixo dos botões do carnê
NOTA_CARNE = ('<p class="permissao" id="nota-pdf-carne">' + ICO('doc') + 'O carnê sai como está hoje: parcela paga ou cancelada vem marcada e sem códigos, '
              'e só as parcelas com o Pix já emitido trazem o QR e o copia e cola; as outras dizem quando o Pix chega. '
              'Até a cobrança pelo Mercado Pago ser ligada, sai sem os códigos e o escritório não o vê no Portal.</p>')
i, j = tpl(s, 'assinatura:cb-carne')
t = s[i:j]
k = t.index('<div class="cb-carne-acoes">'); k = t.index('</div>', k) + 6
s = s[:i] + t[:k] + NOTA_CARNE + t[k:] + s[j:]
assert 'Banco Inter' not in s, re.findall(r'.{60}Banco Inter.{60}', s)
open(f'{SAIDA}/ficha.html', 'w', encoding='utf-8').write(s)

# ---------------- Portal › Escritório › Plano e faturas ----------------
s = open(APROV + 'portal-escritorio.html', encoding='utf-8').read()
s = rep(s, 'Vence em 10/12/2026. Pago por Pix, aparece como paga na hora; por boleto, em até 1 dia útil.',
        'Vence em 10/12/2026. O Pix vale até as 23h59 desse dia. Pago por Pix, a fatura aparece como paga na hora.')
s, n = re.subn(r'<div class="cb-sep-meio" aria-hidden="true"></div><div class="cb-meio cb-meio-boleto">.*?Baixar o boleto \(PDF\)</a></p></div>', '', s)
assert n == 5, n
s = rep(s, 'Vale até o vencimento. Pago por Pix, a fatura fica paga na hora.', 'Vale até as 23h59 do vencimento. Pago por Pix, a fatura fica paga na hora.')
s = rep(s, 'Exemplo: o código e o boleto de verdade vêm do meio de pagamento, que ainda não foi escolhido.',
        'Exemplo: o Pix de verdade vem do Mercado Pago, quando a cobrança estiver ligada.')
s = rep(s, ' · Pix ou boleto · a fatura chega em', ' · Pix · a fatura chega em')
s = rep(s, 'carnê de 12 parcelas, cada uma com Pix e boleto', 'carnê de 12 parcelas; o Pix de cada uma chega uns 20 dias antes do vencimento')
s = rep(s, 'Se já pagou, desconsidere: o boleto leva até 1 dia útil para cair.',
        'Se já pagou, desconsidere. Para pagar, use Pagar agora: o Pix novo da 2ª via vale 7 dias, sem multa nem juros.')
s = rep(s, 'Cada parcela é a fatura do mês. Pode pagar qualquer parcela antes do vencimento, pelo Pix ou pelo boleto da página. Perdeu o carnê? Baixe de novo aqui.',
        'Cada parcela é a fatura do mês. O Pix dela chega por e-mail e aparece aqui uns 20 dias antes do vencimento. Perdeu o carnê? Baixe de novo aqui: ele sai com os Pix já emitidos.')
# carnê do Portal: sem parcela paga adiantada (não há Pix antes da emissão); da 4 em diante, a data do Pix
i, j = tpl(s, 'cb-carne')
t = s[i:j]
t = rep(t, '<dd>3 de 12 · R$ 1.470,00</dd>', '<dd>2 de 12 · R$ 980,00</dd>', 1)
t = rep(t, '<dd>9 parcelas · R$ 4.410,00</dd>', '<dd>10 parcelas · R$ 4.900,00</dd>', 1)
t = rep(t, 'aria-label="3 de 12 parcelas pagas"><i style="width:25%"></i>', 'aria-label="2 de 12 parcelas pagas"><i style="width:16.67%"></i>', 1)
MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
for n in range(4, 13):
    a, m = (2027, n - 3)
    d = datetime.date(a, m, 10) - datetime.timedelta(days=20)
    pe = d.strftime('%d/%m')
    venc = f'10/{m:02d}/{a}'
    novo = (f'<li class="cb-parc cb-parc-avencer"><b>{n}<small>de 12</small></b><span class="cb-parc-mes">{MES[m - 1]}/{a}</span><span>vence 10/{m:02d}</span>'
            f'<span class="cb-parc-sit">{ICO("envelope")}A vencer</span><span class="cb-parc-nota">Pix em {pe}</span>'
            f'<span class="sr">, vencimento {venc} · o Pix chega em {d.strftime("%d/%m/%Y")}</span></li>')
    a0 = t.index(f'<li class="cb-parc ', t.index(f'<b>{n}<small>de 12</small></b>') - 60)
    b0 = t.index('</li>', a0) + 5
    t = t[:a0] + novo + t[b0:]
# a fatura de janeiro (parcela 4 paga adiantada) sai da tabela e dos cartões
a0 = t.index('<tr><td><strong style="font-weight:500">janeiro/2027</strong>'); b0 = t.index('</tr>', a0) + 5
t = t[:a0] + t[b0:]
a0 = t.rindex('<li class="cb-cartao">', 0, t.index('<strong class="cb-c-nome">janeiro/2027</strong>')); b0 = t.index('</li>', t.index('</li>', a0) + 1) if False else None
# o cartão termina no </li> que fecha o li.cb-cartao (sem li dentro)
b0 = t.index('</li>', a0) + 5
assert '<li' not in t[a0 + 5:b0 - 5], 'cartão com li dentro'
t = t[:a0] + t[b0:]
assert 'janeiro/2027' not in t
s = s[:i] + t + s[j:]
assert 'oleto' not in re.sub(r'paga em \d\d/\d\d, boleto|cb-meio-boleto\{[^}]*\}', '', s), re.findall(r'.{60}oleto.{60}', s)[:5]
open(f'{SAIDA}/portal-escritorio.html', 'w', encoding='utf-8').write(s)
print('telas ok')
