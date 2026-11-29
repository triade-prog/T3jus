# Monta o index.html: as capturas lado a lado (computador e celular) e as perguntas para a Carol.
# Uso: python3 galeria.py <pasta-png> <pasta-saida>
import sys, os, json
src, out = sys.argv[1], sys.argv[2]
T = json.load(open(os.path.join(src, '_tamanhos.json')))

BLOCOS = [
    ('termos-abertura', 'Termos de uso: a abertura', 'Título, versão e data de vigor, o botão de imprimir ou salvar em PDF e o resumo. O link para as versões anteriores só aparece a partir da versão 2. No computador, o índice fica ao lado; no celular, vira uma barra recolhível.'),
    ('termos-leitura', 'No meio da leitura: o teste grátis', 'A seção 5 com a linha do tempo dos 7 dias, que repete o texto em imagem; o passo do encerramento leva a mesma marca de P12 que o item 5.4. O índice marca a seção que está sendo lida; no celular, a barra mostra o nome dela.'),
    ('termos-condicionadas', 'Frases que dependem de uma pendência', 'Cada frase marcada [CONDICIONADO: Pn] no plano aparece com a pílula branca tracejada "Só entra se Pn ficar pronto" e o trecho sublinhado em tracejado, diferente da etiqueta âmbar "A confirmar". Aqui, a troca de plano (P17) e o reajuste (P18).'),
    ('privacidade-condicionadas', 'Política: direitos e prazos condicionados', 'O prazo de resposta de 15 dias depende de P14; o e-mail do encarregado ainda está a confirmar. Na seção 13, o parágrafo e a lista inteiros dependem de P13.'),
    ('termos-link-copiado', 'Link de cada seção', 'Cada seção tem uma âncora (t3jus.pro/termos#teste-gratis) e cada item tem o próprio número como link (#5.3). Ao tocar no elo, o endereço é copiado.'),
    ('termos-indice-aberto', 'Índice aberto no celular', 'A barra fica no alto ao rolar. Aberta, lista as seções, com a atual marcada, e os atalhos para imprimir e para o outro documento.', 'so-celular'),
    ('termos-registro', 'Fim do texto: registro de mudanças e dados da empresa', 'Cada versão com a data em que passou a valer, o que mudou e o link para o texto fixo. Razão social, CNPJ, endereço e encarregado aparecem como pendentes.'),
    ('termos-rodape', 'Rodapé com os dois documentos ligados', 'Na coluna Contato, "Termos de uso" e "Política de privacidade" viram links (some o "em preparação"); o documento aberto fica sublinhado. Os dados da empresa entram na linha de baixo.'),
    ('termos-convite', 'Chegando pelo convite (Criar senha)', 'O link do convite abre em nova aba com ?de=convite. A página avisa que o convite continua na aba anterior. Sem o parâmetro, o aviso não aparece.'),
    ('termos-v1-arquivada', 'Uma versão antiga (quando houver a versão 2)', 'Em t3jus.pro/termos/v1, depois que a versão 2 valer: as datas em que a versão 1 valeu e o link para a versão em vigor. Datas de exemplo.'),
    ('privacidade-abertura', 'Política de privacidade: a abertura', 'A mesma forma dos Termos. Aqui o "Em resumo" é a seção 1 do texto.'),
    ('privacidade-leitura', 'As tabelas da Política', 'No computador, tabela com cabeçalho. No celular, cada linha vira um cartão com os rótulos, sem rolagem lateral.'),
    ('privacidade-indice-aberto', 'Índice da Política aberto no celular', '15 seções e o registro de mudanças.', 'so-celular'),
    ('privacidade-registro', 'Política: registro de mudanças e dados da empresa', 'O encarregado aparece aqui e na seção 2.'),
    ('termos-completa', 'Termos de uso, a página inteira', 'Reduzida para caber no WebP. Para ler, abra termos.html.'),
    ('privacidade-completa', 'Política de privacidade, a página inteira', 'Reduzida para caber no WebP. Para ler, abra privacidade.html.'),
]
IMP = [('termos-impressao', 'Termos de uso impressos (A4)'), ('privacidade-impressao', 'Política impressa (A4)')]

PERGUNTAS = [
    ('A linha do tempo do teste grátis fica dentro dos Termos?', 'Recomendo que sim, logo depois do item 5.1, com a frase "O texto desta seção vale mais do que a imagem". Ela só repete o texto e deixa claro o que acontece no 8º dia. Se o advogado revisor preferir texto puro, ela sai sem mudar mais nada.'),
    ('O link do convite (Criar senha) abre /termos ou a versão fixa?', 'Recomendo a versão fixa que o convite já vai receber do servidor com P1 (t3jus.pro/termos/v1?de=convite), a mesma que fica gravada no aceite. Assim quem aceita lê exatamente o texto registrado, mesmo que a versão 2 saia no meio do caminho. A caixa passa a dizer "Li e aceito os Termos de uso e li a Política de privacidade" (P8).'),
    ('Mostramos o aviso "Você abriu este texto pelo convite"?', 'Recomendo que sim. A página abre em nova aba, e quem não está acostumado acha que perdeu o convite. O aviso só aparece com ?de=convite.'),
    ('Onde ficam os dois links no rodapé?', 'Recomendo na coluna Contato, onde já está a Política, com os dados da empresa na linha de baixo de todas as páginas. É a menor mudança no rodapé aprovado.'),
    ('"Baixar" é a impressão do navegador ou um PDF gerado por nós?', 'Recomendo o botão "Imprimir ou salvar em PDF", que usa a impressão do navegador com uma folha própria (logo em vinho, endereço da versão, sem menu). Fica sempre igual à página e não há arquivo para manter. O exemplo está nos PDFs desta pasta.'),
    ('A data de vigor vai por extenso?', 'Recomendo por extenso ("em vigor desde 5 de dezembro de 2026"), no topo e no registro de mudanças, como num documento formal.'),
]


def fig(base, tam):
    n = f'{base}-{tam}.webp'
    if n not in T:
        return ''
    w, h, red = T[n]
    nome = 'Computador, 1440 px' if tam == 'computador' else 'Celular, 390 px'
    return f'<figure class="{tam}"><a href="{n}"><img src="{n}" width="{w}" height="{h}" loading="lazy" alt="{nome}"></a><figcaption>{nome}{" (reduzida)" if red else ""}</figcaption></figure>'


secs = []
for b in BLOCOS:
    base, tit, txt = b[:3]
    so_cel = len(b) > 3
    figs = fig(base, 'celular') if so_cel else fig(base, 'computador') + fig(base, 'celular')
    secs.append(f'<section><div class="m"><h2>{tit}</h2><p class="lede">{txt}</p><div class="duas{" uma" if so_cel else ""}">{figs}</div></div></section>')
imp = ''.join(f'<figure><a href="{b}.webp"><img src="{b}.webp" width="{T[b + ".webp"][0]}" height="{T[b + ".webp"][1]}" loading="lazy" alt="{t}"></a><figcaption>{t}. <a href="{b.split("-")[0]}-exemplo-impressao.pdf">Abrir o PDF de exemplo</a></figcaption></figure>' for b, t in IMP)
secs.append(f'<section><div class="m"><h2>Impresso ou salvo em PDF</h2><p class="lede">Sem topo, índice nem rodapé. Leva o símbolo em vinho, o endereço da versão e, no pé, a versão e a data.</p><div class="duas imp">{imp}</div></div></section>')
perg = ''.join(f'<li><b>{q}</b><p>{r}</p></li>' for q, r in PERGUNTAS)

html = f'''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Termos e Privacidade, desenho</title>
<link rel="icon" href="marca/icone-app.svg" type="image/svg+xml">
<style>
@font-face{{font-family:Alegreya;font-weight:500;src:url(fontes/alegreya-500.woff2) format('woff2')}}
@font-face{{font-family:Alegreya;font-style:italic;font-weight:500;src:url(fontes/alegreya-500-italico.woff2) format('woff2')}}
@font-face{{font-family:Poppins;font-weight:400;src:url(fontes/poppins-400.woff2) format('woff2')}}
@font-face{{font-family:Poppins;font-weight:600;src:url(fontes/poppins-600.woff2) format('woff2')}}
:root{{--vinho:#692746;--vinho-escuro:#4F1D35;--ambar-2:#E9AE90;--ambar-3:#F2CDB3;--sal:#F1E6DF;--tinta:#2A1A22;--tinta-2:#6E5562}}
*{{box-sizing:border-box}}
body{{margin:0;background:var(--sal);color:var(--tinta);font:16px/1.6 Poppins,system-ui,sans-serif}}
h1,h2{{font-family:Alegreya,Georgia,serif;font-weight:500;margin:0;line-height:1.1;color:var(--vinho-escuro)}}
a{{color:var(--vinho)}}
:focus-visible{{outline:3px solid #AC3F6B;outline-offset:3px;border-radius:6px}}
.topo{{background:var(--vinho-escuro);color:var(--sal);padding:48px 0 56px}}
.topo :focus-visible{{outline-color:var(--ambar-3)}}
.m{{max-width:1200px;margin:0 auto;padding:0 16px}}
.topo h1{{color:#fff;font-size:clamp(34px,5vw,56px);margin-top:14px}}
.topo h1 em{{color:var(--ambar-3)}}
.sob{{font-size:13px;letter-spacing:.16em;text-transform:uppercase;color:var(--ambar-2)}}
.topo p{{max-width:760px;margin:18px 0 0;font-size:17px}}
.acoes{{display:flex;flex-wrap:wrap;gap:12px;margin-top:26px}}
.btn{{display:inline-flex;align-items:center;min-height:48px;padding:0 20px;border-radius:12px;background:var(--ambar-3);color:var(--vinho-escuro);font-weight:600;text-decoration:none}}
.btn.sec{{background:transparent;color:var(--sal);box-shadow:inset 0 0 0 1.5px var(--ambar-2)}}
.perg{{background:#fff;border-radius:16px;padding:28px 28px 20px;margin-top:40px;box-shadow:0 24px 50px -28px rgba(42,26,34,.5)}}
.perg ol{{margin:16px 0 0;padding-left:22px;display:grid;gap:14px}}
.perg li b{{color:var(--vinho-escuro)}}
.perg li p{{margin:4px 0 0;color:var(--tinta-2);font-size:15px}}
section{{padding:48px 0 0}}
section:last-of-type{{padding-bottom:64px}}
h2{{font-size:clamp(26px,3.2vw,38px)}}
.lede{{margin:10px 0 0;color:var(--tinta-2);max-width:760px}}
.duas{{display:grid;grid-template-columns:2.6fr 1fr;gap:24px;align-items:start;margin-top:20px}}
.duas.uma{{grid-template-columns:minmax(0,390px)}}
.duas.imp{{grid-template-columns:1fr 1fr}}
figure{{margin:0}}
figure > a{{display:block;max-height:1100px;overflow:auto;border-radius:14px;box-shadow:0 24px 50px -28px rgba(42,26,34,.5);background:#fff}}
figure img{{display:block;width:100%;height:auto}}
figcaption{{margin-top:8px;font-size:14px;color:var(--tinta-2)}}
@media (max-width:760px){{.duas,.duas.imp{{grid-template-columns:1fr}}figure > a{{max-height:760px}}}}
</style>
</head>
<body>
<header class="topo"><div class="m">
  <span class="sob">Site comercial · Termos de uso e Política de privacidade · desenho para aprovar</span>
  <h1>Dois textos longos, <em>fáceis de ler e de achar.</em></h1>
  <p>As páginas t3jus.pro/termos e t3jus.pro/privacidade, com o topo, o rodapé, as fontes e os estilos do site no ar. O texto é o final do plano, depois da revisão (plano-v2): 45 pontos a confirmar e 19 frases que só entram se a pendência ficar pronta, cada tipo com a sua marca. Nada mudou no site nem no repositório. As decisões estão em NOTAS.md.</p>
  <div class="acoes"><a class="btn" href="termos.html">Abrir os Termos de uso</a><a class="btn sec" href="privacidade.html">Abrir a Política de privacidade</a><a class="btn sec" href="termos.html?de=convite">Abrir como pelo convite</a></div>
  <div class="perg" style="color:var(--tinta)"><h2 style="font-size:28px">Perguntas para você, com a minha recomendação</h2><ol>{perg}</ol></div>
</div></header>
<main>
{"".join(secs)}
</main>
</body>
</html>
'''
open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(html)
print('index.html')
