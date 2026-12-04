# Monta o desenho de t3jus.pro/termos e t3jus.pro/privacidade a partir das peças do site no ar
# (site.css, paginas.css e Icones.astro, sem mudança) e do texto da seção 3 do plano
# (telas/site-termos/plano.md), usado como está. O que é só destas páginas fica em termos.css.
# Uso: python3 montar.py <pasta-saida>
import sys, os, re, html, unicodedata

AQUI = os.path.dirname(os.path.abspath(__file__))
SAI = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(AQUI, '..'))
SITE = os.environ.get('SITE_DIR', '/home/user/t3jus/sistema/apps/site')
PLANO = os.environ.get('PLANO', os.path.join(AQUI, '..', '..', 'plano-v2.md'))
EXT = 'https://t3jus.pro'
CONTATO = 'contato@t3jus.pro'


def ler(p):
    return open(p, encoding='utf-8').read()


CSS = '\n'.join([ler(f'{SITE}/src/styles/site.css'), ler(f'{SITE}/src/styles/paginas.css'), ler(os.path.join(AQUI, 'termos.css'))])
CSS = CSS.replace('url(/fontes/', 'url(fontes/')
ICONES = re.sub(r'^---.*?---\s*', '', ler(f'{SITE}/src/components/Icones.astro'), flags=re.S).strip()
# dois ícones novos, no mesmo traço (grade de 24, cantos vivos): elo (link da seção) e impressora
NOVOS = ('<symbol id="i-elo" viewBox="0 0 24 24"><path d="M10 14 14 10"/><path d="M8.5 11.5 6 14a3.2 3.2 0 0 0 4.5 4.5l2.5-2.5"/>'
         '<path d="M15.5 12.5 18 10a3.2 3.2 0 0 0-4.5-4.5L11 8"/></symbol>'
         '<symbol id="i-imprimir" viewBox="0 0 24 24"><path d="M7 8.5V3.5h10v5"/><path d="M7 16.5H3.5v-8h17v8H17"/><path d="M7 13.5h10v7H7Z"/><path d="M17 11.5h1"/></symbol>'
         '<symbol id="i-desce" viewBox="0 0 24 24"><path d="m6 9.5 6 6 6-6"/></symbol>')
ICONES = ICONES.replace('</svg>', NOVOS + '</svg>', 1)


def ico(n, cls='ico'):
    return f'<svg class="{cls}" aria-hidden="true"><use href="#i-{n}"/></svg>'


# ---------- texto do plano ----------
PL = ler(PLANO)


def trecho(ini, fim):
    a = PL.index(ini)
    b = PL.index(fim, a)
    return PL[a:b]


TXT = {'termos': trecho('### 3.1 Termos de uso do T3jus', '### 3.2 '),
       'privacidade': trecho('### 3.2 Política de privacidade do T3jus', '### 3.3 ')}

PENDENTES = {'termos': 0, 'privacidade': 0}
CONDS = {'termos': 0, 'privacidade': 0}
ULTIMO = {'inteiro': False}
# itens em que a frase condicionada vai até o fim do parágrafo (leitura do texto; conferir com o revisor)
ESTENDE = {'10.10'}


def pend(conteudo, doc):
    PENDENTES[doc] += 1
    c = (conteudo or '').strip()
    rot = f'<b>A confirmar</b>{": " + c if c else ""}'
    return f'<mark class="pend">{ico("alerta")}{rot}</mark>'


def slug(t):
    t = unicodedata.normalize('NFD', t.lower())
    t = ''.join(ch for ch in t if unicodedata.category(ch) != 'Mn')
    p = [w for w in re.findall(r'[a-z0-9]+', t) if w not in ('o', 'a', 'e', 'de', 'do', 'da', 'dos', 'das', 'que', 'como', 'por', 'nesta', 'nestes', 'com')]
    return '-'.join(p[:3])


def cond_et(p):
    return f'<mark class="cond-et">{ico("relogio")}Só entra se <b>{p}</b> ficar pronto</mark>'


def condicionar(s, doc, estende=False):
    """[CONDICIONADO: Pn]: a etiqueta e o trecho que depende da pendência (até o fim da frase,
    ou do parágrafo quando a marca abre o item). Marca seguida de ";" ou "," vale para o que vem antes."""
    ms = list(re.finditer(r'\[CONDICIONADO: (P\d+|Pn)\]\s*', s))
    ULTIMO['inteiro'] = False
    if not ms:
        return s
    out, pos = '', 0
    for i, m in enumerate(ms):
        CONDS[doc] += 1
        chip = cond_et(m.group(1))
        nxt = ms[i + 1].start() if i + 1 < len(ms) else len(s)
        pre, resto = s[pos:m.start()], s[m.end():nxt]
        if re.match(r'[;,]', resto):
            k = max(pre.rfind('; '), pre.rfind('. '))
            k = k + 2 if k >= 0 else 0
            out += pre[:k] + f'<span class="cond">{chip} {pre[k:].rstrip()}</span>'
            pos = m.end()
            continue
        out += pre
        inicio = re.sub(r'<strong>.*?</strong>', '', s[:m.start()]).strip() == ''
        if inicio or estende:
            fim = nxt
        else:
            mm = re.search(r'[.;](?=\s+[A-ZÀ-Ú(<\x00]|\s*$)', resto)
            fim = m.end() + mm.end() if mm else nxt
        trecho_c = s[m.end():fim]
        out += f'<span class="cond">{chip} {trecho_c}</span>'
        pos = fim
        if inicio and fim == len(s) and trecho_c.rstrip().endswith(':'):
            ULTIMO['inteiro'] = True
    return out + s[pos:]


def inline(s, doc, secoes, estende=False):
    """Markdown curto do plano para HTML: negrito, código, campos a confirmar e as remissões entre seções."""
    s = html.escape(s, quote=False)
    guard = []

    def guarda(h):
        guard.append(h)
        return f'\x00{len(guard)-1}\x00'
    s = re.sub(r'\[A CONFIRMAR(?::?\s*([^\]]*))?\]', lambda m: guarda(pend(inline_simples(m.group(1) or ''), doc)), s)

    def codigo(m):
        c = m.group(1)
        if re.fullmatch(r'(app\.)?t3jus\.pro(/[a-z]*)?', c):
            alvo = {'t3jus.pro/privacidade': 'privacidade.html', 't3jus.pro/termos': 'termos.html'}.get(c, 'https://' + c)
            return guarda(f'<a class="end" href="{alvo}">{c}</a>')
        return guarda(f'<span class="end">{c}</span>')
    s = re.sub(r'`([^`]+)`', codigo, s)
    s = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', s)
    s = s.replace('contato@t3jus.pro', guarda(f'<a href="mailto:{CONTATO}">{CONTATO}</a>'))

    # remissões: na Política, "Termos de uso (seção 10)" leva aos Termos; o resto fica no mesmo documento
    outro = {'termos': 'privacidade.html', 'privacidade': 'termos.html'}[doc]
    s = re.sub(r'Termos de uso \(seção (\d+)\)', lambda m: guarda(f'Termos de uso (<a href="termos.html#{SLUG_T.get(m.group(1), "")}">seção {m.group(1)}</a>)'), s)

    def remete(m):
        n, sub = m.group(2), m.group(3)
        if n not in secoes:
            return m.group(0)
        alvo = f'#{n}.{sub}' if sub else f'#{secoes[n]}'
        return f'{m.group(1)}<a href="{alvo}">{n}{"." + sub if sub else ""}</a>'
    s = re.sub(r'(seç(?:ão|ões) )(\d+)(?:\.(\d+))?', remete, s)
    s = condicionar(s, doc, estende)
    s = re.sub(r'\x00(\d+)\x00', lambda m: guard[int(m.group(1))], s)
    s = re.sub(r'\x00(\d+)\x00', lambda m: guard[int(m.group(1))], s)
    return s


def inline_simples(s):
    s = re.sub(r'`([^`]+)`', r'<span class="end">\1</span>', s)
    return re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', s)


# âncoras curtas e legíveis (t3jus.pro/termos#teste-gratis); os itens usam o número (#5.3)
IDS = {'termos': {'1': 'quem-somos', '2': 'palavras', '3': 'como-entra', '4': 'assinatura', '5': 'teste-gratis', '6': 'o-que-entrega',
                  '7': 'acesso', '8': 'compromissos', '9': 'whatsapp-assistente', '10': 'dados-pessoais', '11': 'sigilo', '12': 'de-quem-e',
                  '13': 'fim-do-contrato', '14': 'responsabilidade', '15': 'mudancas-nos-termos', '16': 'comunicacoes', '17': 'lei-e-foro', '18': 'contato'},
       'privacidade': {'2': 'encarregado', '3': 'dois-papeis', '4': 'dados-do-t3jus', '5': 'dados-do-escritorio', '6': 'compartilhamento',
                       '7': 'fora-do-brasil', '8': 'cookies', '9': 'seguranca', '10': 'prazos', '11': 'seus-direitos', '12': 'criancas',
                       '13': 'incidentes', '14': 'mudancas-na-politica', '15': 'contato'}}


def estrutura(doc):
    """Lê o texto do plano em seções: (id, número, título, blocos)."""
    linhas = TXT[doc].splitlines()[1:]
    secs, atual = [], None
    for ln in linhas:
        t = ln.strip()
        if t.startswith('>') or t == '---':
            continue
        m = re.fullmatch(r'\*\*(?:(\d+)\. )?(.+?)\*\*', t)
        if m and (m.group(1) or m.group(2) in ('Em resumo', 'Registro de mudanças')):
            n, tit = m.group(1), m.group(2)
            sid = {'Em resumo': 'resumo', 'Registro de mudanças': 'mudancas'}.get(tit) if not n else IDS[doc].get(n) or slug(tit)
            if n and tit == 'Em resumo':
                sid = 'resumo'
            atual = dict(id=sid, n=n, t=tit, linhas=[])
            secs.append(atual)
            continue
        if atual is not None:
            atual['linhas'].append(ln)
    return secs


SLUG_T = {s['n']: s['id'] for s in estrutura('termos') if s['n']}


def blocos(sec, doc, secoes):
    out, lista, tab = [], [], []
    cond_lista = [False]

    def fecha():
        nonlocal lista, tab
        if lista:
            if sec['id'] == 'resumo':
                out.append('<ul>' + ''.join(f'<li>{ico("check")}<span>{x}</span></li>' for x in lista) + '</ul>')
            else:
                cls = 'marcas definicoes' if sec['t'].startswith('Palavras') else 'marcas'
                if cond_lista[0]:
                    cls += ' cond-lista'
                    cond_lista[0] = False
                out.append(f'<ul class="{cls}">' + ''.join(f'<li>{x}</li>' for x in lista) + '</ul>')
            lista = []
        if tab:
            cab = [c.strip() for c in tab[0].strip().strip('|').split('|')]
            corpo = [[c.strip() for c in r.strip().strip('|').split('|')] for r in tab[2:]]
            th = ''.join(f'<th scope="col">{c}</th>' for c in cab)
            linhas_html = []
            for r in corpo:
                tds = ''
                for i, c in enumerate(r):
                    cel = inline(c, doc, secoes)
                    if sec['id'] == 'mudancas' and i == 0:
                        cel = f'Versão {c}'
                    tds += f'<td data-r="{cab[i]}">{cel}</td>'
                if sec['id'] == 'mudancas':
                    tds += f'<td data-r="Texto"><a href="{doc}-v1.html">Ler a versão {r[0]}</a></td>'
                linhas_html.append(f'<tr>{tds}</tr>')
            if sec['id'] == 'mudancas':
                th += '<th scope="col">Texto</th>'
            out.append(f'<div class="tab-wrap"><table class="tab"><thead><tr>{th}</tr></thead><tbody>{"".join(linhas_html)}</tbody></table></div>')
            tab = []

    for ln in sec['linhas']:
        t = ln.strip()
        if not t:
            fecha(); continue
        if t.startswith('|'):
            if lista:
                fecha()
            tab.append(t); continue
        if t.startswith('- '):
            if tab:
                fecha()
            lista.append(inline(t[2:], doc, secoes)); continue
        fecha()
        m = re.match(r'(\d+)\.(\d+)\. (.*)', t)
        if m:
            cid = f'{m.group(1)}.{m.group(2)}'
            out.append(f'<div class="clausula" id="{cid}"><a class="num" href="#{cid}" aria-label="Item {cid}, link direto">{cid}</a><p>{inline(m.group(3), doc, secoes, cid in ESTENDE)}</p></div>')
            if doc == 'termos' and cid == '5.1':
                out.append(TEMPO)
            continue
        out.append(f'<p>{inline(t, doc, secoes)}</p>')
        cond_lista[0] = ULTIMO['inteiro']
    fecha()
    return ''.join(out)


TEMPO = f'''<figure class="tempo" aria-labelledby="tempo-leg"><ol>
<li><span class="d" aria-hidden="true">1-7</span><b>Dias 1 a 7</b><span>Usa o Portal inteiro, sem pagar.</span></li>
<li><span class="d" aria-hidden="true">8</span><b>A partir do 8º dia</b><span>Só consulta. Os sócios baixam os dados.</span></li>
<li class="t-cond"><span class="d" aria-hidden="true">{ico("relogio")}</span><b>Encerramento</b><span>Em até 30 dias depois do 7º dia. Depois, 30 dias para consultar e baixar.</span>{cond_et("P12")}</li>
<li><span class="d" aria-hidden="true">{ico("cadeado")}</span><b>Acesso fechado</b><span>Dados guardados por 12 meses.</span></li>
<li><span class="d" aria-hidden="true">{ico("x")}</span><b>Fim da guarda</b><span>Os dados são apagados de vez.</span></li>
</ol><p class="volta">{ico("check")}Assinou? O Portal volta a funcionar por inteiro na hora.</p>
<figcaption id="tempo-leg">O teste grátis em imagem. O texto desta seção vale mais do que a imagem.</figcaption></figure>'''

TITULO = {'termos': 'Termos de uso', 'privacidade': 'Política de privacidade'}
H1 = {'termos': 'Termos de uso <i>do T3jus</i>', 'privacidade': 'Política de privacidade <i>do T3jus</i>'}
DESC = {'termos': 'O contrato entre o T3jus e o escritório de advocacia: assinatura, teste grátis, dados, sigilo, cancelamento e fim do contrato.',
        'privacidade': 'Como o T3jus trata dados pessoais: o que decide, o que trata pelo escritório, com quem compartilha, por quanto tempo guarda e como pedir.'}


def minutos(doc):
    palavras = len(re.findall(r'\w+', re.sub(r'\[A CONFIRMAR[^\]]*\]', '', TXT[doc])))
    return max(1, round(palavras / 200))


# ---------- topo e rodapé (os do site no ar, com os dois documentos ligados no rodapé) ----------
def topo():
    return f'''<header class="topo"><span class="progresso" aria-hidden="true"></span><div class="miolo">
  <a class="marca" href="{EXT}/"><img src="marca/logo-completo-sobre-vinho.svg" width="1583" height="512" alt="T3jus, Sistema jurídico, página inicial"></a>
  <nav class="menu" aria-label="Principal"><a href="{EXT}/#por-dentro">O sistema</a><a href="{EXT}/como-funciona">Como funciona</a><a href="{EXT}/para-quem-e">Para quem é</a><a class="entrar" href="https://app.t3jus.pro">{ico("sair")}Entrar</a><a class="btn btn-claro" href="{EXT}/demonstracao">Pedir demonstração</a></nav>
  <details class="menu-cel"><summary aria-label="Abrir o menu">{ico("menu")}Menu</summary><nav aria-label="Principal"><a href="{EXT}/">Início</a><a href="{EXT}/#por-dentro">O sistema</a><a href="{EXT}/como-funciona">Como funciona</a><a href="{EXT}/para-quem-e">Para quem é</a><a href="https://app.t3jus.pro">{ico("sair")}Entrar no T3jus</a><a class="btn btn-pri" href="{EXT}/demonstracao">Pedir demonstração</a></nav></details>
</div></header>'''


def P(c):
    return f'<mark class="pend">{ico("alerta")}<b>A confirmar</b>: {c}</mark>'


def rodape(doc):
    cores = ['#692746', '#87335B', '#AC3F6B', '#AC788D', '#DD9760', '#E9AE90', '#F2CDB3', '#F2ECE8', '#F1E6DF']
    fita = ''.join(f'<i style="background:{c}"></i>' for c in cores)
    cur = lambda d: ' aria-current="page"' if d == doc else ''
    return f'''<footer class="rodape"><div class="fita9" aria-hidden="true">{fita}</div><div class="miolo">
  <div class="grade-r">
    <div><img src="marca/logo-completo-sobre-vinho.svg" width="1583" height="512" alt="T3jus, Sistema jurídico" loading="lazy"><p class="sobre-t">Gestão comercial e financeira ligada aos casos, para escritórios de advocacia.</p></div>
    <div><h2>O T3jus</h2><ul><li><a href="{EXT}/#por-dentro">O sistema</a></li><li><a href="{EXT}/como-funciona">Como funciona</a></li><li><a href="{EXT}/para-quem-e">Para quem é</a></li><li><a href="{EXT}/demonstracao">Pedir demonstração</a></li></ul></div>
    <div><h2>Já é cliente</h2><ul><li><a href="https://app.t3jus.pro">{ico("sair")}Entrar no T3jus</a></li></ul></div>
    <div><h2>Contato</h2><ul><li><a href="mailto:{CONTATO}">{ico("envelope")}{CONTATO}</a></li><li><a href="termos.html"{cur("termos")}>Termos de uso</a></li><li><a href="privacidade.html"{cur("privacidade")}>Política de privacidade</a></li></ul></div>
  </div>
  <div class="pe"><span>© 2026 T3jus</span><span>Servidores no Brasil · São Paulo</span><span class="empresa">{P("razão social")} · CNPJ {P("número")} · {P("endereço completo")}</span></div>
</div></footer>'''


SCRIPT = r'''<script>
(function(){
var raiz=document.documentElement,menos=matchMedia("(prefers-reduced-motion: reduce)"),barra=document.querySelector(".topo .progresso");
// topo: o mesmo de src/scripts/topo.ts
if(!raiz.classList.contains("sd")){var pedido=false;var quadro=function(){pedido=false;if(menos.matches){raiz.classList.remove("compacto");if(barra)barra.style.transform="";return}var y=scrollY,t=raiz.scrollHeight-innerHeight;if(barra)barra.style.transform="scaleX("+(t>0?Math.min(1,y/t):0).toFixed(4)+")";raiz.classList.toggle("compacto",y>60)};var pedir=function(){if(!pedido){pedido=true;requestAnimationFrame(quadro)}};addEventListener("scroll",pedir,{passive:true});addEventListener("resize",pedir);quadro()}
// índice: marca a seção que está sendo lida (lateral no computador, barra no celular)
var secs=[].slice.call(document.querySelectorAll(".folha .sec[id]")),links=[].slice.call(document.querySelectorAll("[data-sec]")),agora=document.querySelector(".indice-cel .agora");
function marcar(id){links.forEach(function(a){a.classList.toggle("atual",a.getAttribute("data-sec")===id)});var s=document.getElementById(id);if(agora&&s)agora.textContent=s.getAttribute("data-rotulo")}
function qual(){var y=innerHeight*.3,id=secs[0]&&secs[0].id;secs.forEach(function(s){if(s.getBoundingClientRect().top<y)id=s.id});if(id)marcar(id)}
addEventListener("scroll",function(){requestAnimationFrame(qual)},{passive:true});qual();
var det=document.querySelector(".indice-cel details");
if(det)det.addEventListener("click",function(e){if(e.target.closest(".lista a[href^='#']"))det.open=false});
// link de cada seção: leva à âncora e copia o endereço
var aviso=document.querySelector(".copiado"),tt;
document.addEventListener("click",function(e){var a=e.target.closest(".ancora");if(!a)return;var url=location.href.split("#")[0]+a.getAttribute("href");try{navigator.clipboard&&navigator.clipboard.writeText(url).catch(function(){})}catch(x){}if(aviso){aviso.classList.add("mostra");clearTimeout(tt);tt=setTimeout(function(){aviso.classList.remove("mostra")},1800)}});
document.querySelectorAll("[data-imprimir]").forEach(function(b){b.addEventListener("click",function(){if(det)det.open=false;print()})});
// chegada pelo convite (Criar senha abre em nova aba com ?de=convite)
if(/[?&]de=convite/.test(location.search)){var c=document.querySelector(".aviso-doc.convite");if(c)c.hidden=false}
})();
</script>'''


def pagina(doc, arquivada=False):
    secs = estrutura(doc)
    secoes = {s['n']: s['id'] for s in secs if s['n']}
    outro = 'privacidade' if doc == 'termos' else 'termos'
    PENDENTES[doc] = 0
    CONDS[doc] = 0
    corpo_secs = []
    for s in secs:
        rot = (f'{s["n"]}. ' if s['n'] else '') + s['t']
        if s['id'] == 'resumo':
            disco = f'<span class="disco" aria-hidden="true">{s["n"] or ico("check")}</span>'
        elif s['id'] == 'mudancas':
            disco = f'<span class="disco" aria-hidden="true">{ico("historico")}</span>'
        else:
            disco = f'<span class="disco" aria-hidden="true">{s["n"]}</span>'
        h2 = (f'<span class="sr">{s["n"]}. </span>' if s['n'] else '') + s['t']
        conteudo = blocos(s, doc, secoes)
        if s['id'] == 'resumo':
            conteudo += '' if doc == 'privacidade' else ''
        extra = ''
        if s['id'] == 'mudancas':
            extra = f'''<h3 class="sr">Dados da empresa</h3><dl class="empresa-doc" aria-label="Dados da empresa">
<div><dt>Razão social</dt><dd>{pend("razão social", doc)}</dd></div><div><dt>CNPJ</dt><dd>{pend("número", doc)}</dd></div>
<div><dt>Endereço</dt><dd>{pend("endereço completo", doc)}</dd></div><div><dt>Contato</dt><dd><a href="mailto:{CONTATO}">{CONTATO}</a></dd></div>
<div><dt>Encarregado de dados</dt><dd>{pend("nome e e-mail", doc)}</dd></div><div><dt>Endereço desta versão</dt><dd><span class="end">t3jus.pro/{doc}/v1</span></dd></div></dl>'''
        cls = 'sec resumo' if s['id'] == 'resumo' else ('sec registro' if s['id'] == 'mudancas' else 'sec')
        corpo_secs.append(f'''<section class="{cls}" id="{s["id"]}" data-rotulo="{html.escape(rot)}" aria-labelledby="t-{s["id"]}">
<div class="sec-t">{disco}<h2 id="t-{s["id"]}">{h2}</h2><a class="ancora" href="#{s["id"]}" aria-label="Copiar o link da seção {html.escape(s["t"])}">{ico("elo")}</a></div>
{conteudo}{extra}</section>''')

    def item(s):
        return f'<li><a href="#{s["id"]}" data-sec="{s["id"]}"><span class="n">{s["n"] or ""}</span><span>{s["t"]}</span></a></li>'
    itens = ''.join(item(s) for s in secs)
    itens_cel = ''.join(f'<a href="#{s["id"]}" data-sec="{s["id"]}"><span class="n">{s["n"] or ""}</span><span>{s["t"]}</span></a>' for s in secs)
    n_sec = len([s for s in secs if s['n']])
    mins = minutos(doc)
    data_vig = pend('data da publicação', doc)

    if arquivada:
        versao = f'''<p class="versao"><span><b>Versão 1</b></span><span class="sep" aria-hidden="true"></span><span>valeu de 5 de dezembro de 2026 a 14 de março de 2027 (datas de exemplo)</span></p>
<div class="aviso-doc" role="note">{ico("historico")}<span><b>Esta é uma versão antiga, guardada como foi publicada.</b> Ela não vale mais. <a href="{doc}.html">Ler a versão 2, em vigor desde 15 de março de 2027</a>.</span></div>'''
    else:
        versao = f'''<p class="versao"><span><b>Versão 1</b></span><span class="sep" aria-hidden="true"></span><span>em vigor desde {data_vig}</span></p>
<div class="aviso-doc convite" role="note" hidden>{ico("envelope")}<span><b>Você abriu este texto pelo convite do T3jus.</b> Ele está numa aba nova: o convite continua aberto na aba anterior. Leia com calma e, quando quiser, volte para ela.</span></div>'''

    acoes = f'''<div class="acoes-doc"><button type="button" class="btn btn-claro" data-imprimir>{ico("imprimir")}Imprimir ou salvar em PDF</button><a class="btn btn-contorno" href="{outro}.html">{ico("doc")}{TITULO[outro]}</a></div>'''

    corpo = f'''<div class="abertura interna"><div class="lado" aria-hidden="true"></div>{ico("balanca" if doc == "termos" else "escudo", "ico estatua")}
<div class="miolo"><div id="conteudo" class="cab-int cab-doc sobre-vinho">
<div class="so-imp imp-cab"><span class="marca-t"><img src="marca/simbolo-vinho.svg" alt="">T3jus</span><span>t3jus.pro/{doc}/v1</span></div>
<nav class="trilha-int" aria-label="Você está em"><a href="{EXT}/">Início</a><span aria-hidden="true">/</span><span aria-current="page">{TITULO[doc]}</span></nav>
<span class="sobretitulo">Documentos do T3jus · {n_sec} seções · leitura de cerca de {mins} minutos</span>
<h1>{H1[doc]}</h1><span class="fio" aria-hidden="true"></span>
{versao}
{acoes}
</div></div></div>
<main class="doc-area"><div class="miolo"><div class="doc">
<aside class="indice" aria-label="Índice">
<nav class="docs" aria-label="Documentos"><a href="termos.html"{' aria-current="page"' if doc == 'termos' else ''}>{ico("doc")}Termos de uso</a><a href="privacidade.html"{' aria-current="page"' if doc == 'privacidade' else ''}>{ico("escudo")}Política de privacidade</a></nav>
<h2 id="ind-t">Nesta página</h2>
<nav aria-labelledby="ind-t"><ol>{itens}</ol></nav>
<div class="pe-indice"><button type="button" data-imprimir>{ico("imprimir")}Imprimir ou salvar em PDF</button><br>Versão 1 · <span class="end">t3jus.pro/{doc}/v1</span></div>
</aside>
<div class="indice-cel"><details><summary><span><span class="rot">Índice · {n_sec} seções</span><span class="agora">Em resumo</span></span>{ico("desce", "ico sobe")}</summary>
<nav class="lista" aria-label="Índice">{itens_cel}<div class="acoes-cel"><button type="button" data-imprimir>{ico("imprimir")}Imprimir</button><a href="{outro}.html">{ico("doc")}{"Privacidade" if outro == "privacidade" else "Termos"}</a></div></nav></details></div>
<article class="folha" aria-labelledby="conteudo-t"><h2 id="conteudo-t" class="sr">{TITULO[doc]}, texto completo</h2>
{"".join(corpo_secs)}
<aside class="outro-doc" aria-label="Outro documento"><p><span class="sobretitulo">Leia também</span><b>{TITULO[outro]}</b>{"Como o T3jus trata dados pessoais, com quem compartilha e por quanto tempo guarda." if outro == "privacidade" else "O contrato entre o T3jus e o escritório. A Política faz parte dele."}</p><a class="btn btn-claro" href="{outro}.html">Ler {"a Política" if outro == "privacidade" else "os Termos"}{ico("dir")}</a></aside>
<p class="so-imp imp-pe">{TITULO[doc]} do T3jus · Versão 1 · em vigor desde [a confirmar] · Texto fixo desta versão em t3jus.pro/{doc}/v1</p>
</article>
</div></div></main>
<div class="copiado" role="status" aria-live="polite">Link da seção copiado</div>'''

    total, nc = PENDENTES[doc], CONDS[doc]
    faixa = (f'<div class="faixa-desenho" role="note"><div class="miolo">{ico("alerta")}<span><b>Só no desenho:</b> {total} pontos a confirmar, marcados assim: {P("exemplo")}, '
             f'e {nc} frases que dependem de uma pendência, marcadas assim: <span class="cond">{cond_et("Pn")} trecho</span>. '
             f'A página não vai ao ar com nenhum ponto a confirmar, e a frase condicionada sai se a pendência não ficar pronta.</span></div></div>')
    titulo = f'{TITULO[doc]} · T3jus' + (' · versão 1' if arquivada else '')
    return f'''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{titulo}</title>
<meta name="description" content="{DESC[doc]}">
<meta name="theme-color" content="#692746">
<link rel="canonical" href="{EXT}/{doc}{'/v1' if arquivada else ''}">
<link rel="icon" href="marca/icone-app.svg" type="image/svg+xml">
<script>(function(d){{d.classList.add("js");try{{if(matchMedia("(prefers-reduced-motion: no-preference)").matches&&window.CSS&&CSS.supports&&CSS.supports("animation-timeline: view()"))d.classList.add("sd")}}catch(e){{}}}})(document.documentElement);</script>
<style>
{CSS}
</style>
</head>
<body{' class="arquivada"' if arquivada else ''}>
{ICONES}
<a class="pular" href="#conteudo">Pular para o conteúdo</a>
{faixa}
{topo()}
{corpo}
{rodape(doc)}
{SCRIPT}
</body>
</html>
''', total


def gravar(nome, txt):
    with open(os.path.join(SAI, nome), 'w', encoding='utf-8') as f:
        f.write(txt)


for d in ('termos', 'privacidade'):
    h, n = pagina(d)
    gravar(f'{d}.html', h)
    print(d, 'pendentes:', n, 'condicionadas:', CONDS[d])
h, _ = pagina('termos', arquivada=True)
gravar('termos-v1.html', h)
h, _ = pagina('privacidade', arquivada=True)
gravar('privacidade-v1.html', h)
