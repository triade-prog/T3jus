# Gera index.html dos desenhos D49, D50 e D51 (prévia estática, não é código do sistema).
import base64, re, sys, pathlib

REPO = pathlib.Path("/home/user/t3jus-fim")
SAIDA = pathlib.Path(sys.argv[1])
FONTES = REPO / "docs/design/aprovadas/site-termos/fontes"
MARCA = REPO / "docs/marca/svg"


def b64(p):
    return base64.b64encode(pathlib.Path(p).read_bytes()).decode()


def fonte(fam, arq, peso, estilo="normal"):
    return f"@font-face{{font-family:{fam};src:url(data:font/woff2;base64,{b64(FONTES/arq)}) format('woff2');font-weight:{peso};font-style:{estilo};font-display:block}}"


FONTES_CSS = "".join([
    fonte("Alegreya", "alegreya-500.woff2", 500), fonte("Alegreya", "alegreya-600.woff2", 600),
    fonte("Alegreya", "alegreya-500-italico.woff2", 500, "italic"),
    fonte("Poppins", "poppins-400.woff2", 400), fonte("Poppins", "poppins-500.woff2", 500), fonte("Poppins", "poppins-600.woff2", 600),
])

LOGO_COMPACTO = "data:image/svg+xml;base64," + b64(MARCA / "logo-compacto-sobre-vinho.svg")
LOGO_COMPLETO = "data:image/svg+xml;base64," + b64(MARCA / "logo-completo-sobre-vinho.svg")

# ---------------------------------------------------------------- ícones (de packages/ui/src/Icone.tsx)
IC = {
    "cadeado": '<path d="M5 10.5h14v10H5Z"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/><path d="M12 14v3"/>',
    "envelope": '<path d="M3 5.5h18v13H3Z"/><path d="m3 5.5 9 7 9-7"/>',
    "alerta": '<path d="M12 3.5 21.5 20h-19Z"/><path d="M12 10v4.5M12 16.8v.8"/>',
    "check": '<path d="m4.5 12.5 4.5 4.5L19.5 6.5"/>',
    "balanca": '<path d="M12 3.5v16M7.5 20.5h9M4.5 7h15"/><path d="M4.5 7 2 13h5ZM19.5 7 17 13h5Z"/><path d="M2 13a2.5 2.5 0 0 0 5 0M17 13a2.5 2.5 0 0 0 5 0"/>',
    "relogio": '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    "ajuda": '<circle cx="12" cy="12" r="8.5"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.4 2.3c-.6.3-.9.8-.9 1.5v.7"/><path d="M12 16.6v.8"/>',
    "reenviar": '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/>',
    "doc": '<path d="M5.5 3h9l4 4v14h-13Z"/><path d="M14.5 3v4h4M8.5 12h7M8.5 15.5h7"/>',
    "baixar": '<path d="M12 4v11M7 10.5l5 5 5-5"/><path d="M4.5 19.5h15"/>',
    "enviar": '<path d="M12 15.5V4.5M7 9l5-5 5 5"/><path d="M4.5 14v5.5h15V14"/>',
    "lapis": '<path d="M4 20h4L19.5 8.5l-4-4L4 16Z"/><path d="m13.5 6.5 4 4"/>',
    "assinar": '<path d="M3.5 19.5h17"/><path d="m6 15.5 9.5-9.5 2.5 2.5L8.5 18H6Z"/><path d="m13.5 8 2.5 2.5"/>',
    "historico": '<path d="M4 12a8 8 0 1 0 2.3-5.6"/><path d="M4 4v4.5h4.5"/><path d="M12 8v4.5l3 2"/>',
    "sino": '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15Z"/><path d="M10 21h4"/>',
    "fim": '<path d="M5 3.5h10l4 4V20.5H5Z"/><path d="M15 3.5v4h4"/><path d="m9 12.5 6 6M15 12.5l-6 6"/>',
    "guardar": '<path d="M3.5 4.5h17v4h-17Z"/><path d="M5 8.5v11h14v-11"/><path d="M9.5 12.5h5"/>',
    "fatura": '<path d="M5.5 3h13v18l-2.2-1.5L14 21l-2-1.5L10 21l-2.3-1.5L5.5 21Z"/><path d="M8.5 8h7M8.5 11.5h7M8.5 15h4"/>',
    "ampulheta": '<path d="M6.5 3h11M6.5 21h11"/><path d="M7.5 3v3.5L12 12l4.5-5.5V3"/><path d="M7.5 21v-3.5L12 12l4.5 5.5V21"/>',
    "x": '<path d="m6 6 12 12M18 6 6 18"/>',
    "busca": '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    "casa": '<path d="M4 11 12 4l8 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5.5h4V20"/>',
    "conversas": '<path d="M4 5h16v11H9l-5 4Z"/><path d="M8 9h8M8 12h5"/>',
    "pessoas": '<circle cx="9" cy="8" r="3.2"/><path d="M3 20v-1.5A4.5 4.5 0 0 1 7.5 14h3a4.5 4.5 0 0 1 4.5 4.5V20"/><path d="M15 4.9a3.2 3.2 0 0 1 0 6.2"/><path d="M18 14.2a4.5 4.5 0 0 1 3 4.3V20"/>',
    "agenda": '<path d="M4 6h16v14H4Z"/><path d="M4 10h16M8 3.5V7M16 3.5V7"/>',
    "coluna": '<path d="M4 4h16l-1.5 2.5h-13Z"/><path d="M7 6.5v11M10.3 6.5v11M13.7 6.5v11M17 6.5v11"/><path d="M5.5 17.5h13L20 20H4Z"/>',
    "maleta": '<path d="M3.5 7.5h17v12h-17Z"/><path d="M9 7.5V5h6v2.5M3.5 12.5h17"/>',
    "moeda": '<circle cx="12" cy="12" r="8.5"/><path d="M14.5 9.2c-.5-.9-1.4-1.4-2.5-1.4-1.5 0-2.5.8-2.5 2s1 1.7 2.5 2 2.6.8 2.6 2.1-1.1 2.1-2.6 2.1c-1.2 0-2.2-.5-2.7-1.5M12 6v1.8M12 16.2V18"/>',
    "escudo": '<path d="M12 3.5 19.5 6v6c0 4.5-3.2 7.5-7.5 8.5C7.7 19.5 4.5 16.5 4.5 12V6Z"/>',
    "menu": '<path d="M4 7h16M4 12h16M4 17h16"/>',
    "seta": '<path d="m9 5 7 7-7 7"/>',
    "volta": '<path d="m15 5-7 7 7 7"/>',
    "imprimir": '<path d="M7 9V3.5h10V9"/><path d="M5 9h14v8h-2.5M7.5 17H5V9"/><path d="M7.5 14h9v6.5h-9Z"/>',
    "repetido": '<path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5"/><path d="M20 3.5v5h-5"/><path d="M20 12a8 8 0 0 1-13.7 5.6L4 15.5"/><path d="M4 20.5v-5h5"/>',
}


def i(nome, cls="ico"):
    return f'<svg class="{cls}" viewBox="0 0 24 24" aria-hidden="true">{IC[nome]}</svg>'


# ---------------------------------------------------------------- CSS
CSS = r"""
:root{--vinho:#692746;--vinho-2:#87335B;--vinho-3:#AC3F6B;--vinho-4:#AC788D;--vinho-escuro:#4F1D35;--ambar:#DD9760;--ambar-2:#E9AE90;--ambar-3:#F2CDB3;--sal:#F1E6DF;--sal-2:#F2ECE8;--tinta:#2A1A22;--tinta-2:#6E5562;--papel:#fff;
--serifa:Alegreya,Georgia,serif;--sans:Poppins,"Segoe UI",system-ui,sans-serif}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--sal);color:var(--tinta);font:15px/1.6 var(--sans)}
h1,h2,h3,h4{font-family:var(--serifa);font-weight:500;margin:0}
p{margin:0}
ul,ol{margin:0;padding:0;list-style:none}
.ico{width:20px;height:20px;flex:none;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:square;stroke-linejoin:miter}
a:focus-visible,button:focus-visible{outline:3px solid #AC3F6B;outline-offset:2px;border-radius:6px}

/* ---------------- página de aprovação ---------------- */
.pg-cab{background:var(--vinho);color:#fff;padding:32px 48px 36px}
.pg-cab .logo{height:44px;display:block;margin-bottom:22px}
.pg-cab .sobre{font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:var(--ambar-2);margin-bottom:6px}
.pg-cab h1{font-size:42px;line-height:1.1}
.pg-cab .fio{display:block;width:72px;height:3px;background:var(--ambar);margin:16px 0}
.pg-cab p.int{color:var(--sal);max-width:92ch}
.pg-cab nav{display:flex;flex-wrap:wrap;gap:8px;margin-top:20px}
.pg-cab nav a{display:inline-flex;align-items:center;min-height:44px;padding:0 18px;border-radius:22px;background:var(--vinho-2);color:#fff;text-decoration:none;font-weight:500}
.pg-cab nav a:focus-visible{outline-color:var(--ambar-3)}
.pg-main{padding:8px 48px 72px;max-width:1880px}
.frase{margin:-1px 0 0;background:var(--ambar-3);border-radius:0 0 18px 18px;padding:26px 48px 28px}
.frase .sobre{font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:var(--vinho-escuro);font-weight:500}
.frase blockquote{margin:10px 0 8px;font:500 30px/1.3 var(--serifa);color:var(--vinho-escuro);max-width:42ch}
.frase blockquote u{text-decoration-thickness:1px;text-underline-offset:5px}
.frase p{color:var(--tinta);max-width:100ch;font-size:14.5px}
.secao{margin-top:56px}
.secao>.sobre{font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:var(--vinho-2);font-weight:500}
.secao>h2{font-size:36px;color:var(--vinho);line-height:1.15;margin-top:4px}
.secao>.sub{color:var(--tinta-2);max-width:105ch;margin-top:8px}
.prancha{background:#fff;border-radius:16px;padding:24px;margin-top:22px;box-shadow:0 1px 0 rgba(42,26,34,.04),0 10px 28px -18px rgba(42,26,34,.25)}
.pr-cab{display:grid;grid-template-columns:auto 1fr;gap:4px 16px;align-items:start;max-width:120ch}
.pr-cod{grid-row:span 3;display:grid;place-items:center;min-width:76px;height:44px;padding:0 12px;border-radius:22px;background:var(--vinho);color:#fff;font:600 16px/1 var(--sans);letter-spacing:.02em}
.pr-cab h3{font-size:24px;color:var(--vinho);line-height:1.25}
.pr-cab p{color:var(--tinta)}
.pr-cab .origem{font-size:13px;color:var(--tinta-2)}
.telas{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,390px);gap:24px;margin-top:20px;align-items:start}
.telas.so-pc{grid-template-columns:minmax(0,1fr)}
.telas.so-cel{grid-template-columns:repeat(auto-fill,minmax(0,390px))}
.telas.duas-cel{grid-template-columns:repeat(2,minmax(0,390px))}
figure.tela{margin:0;min-width:0}
figure.tela figcaption{font-size:13px;color:var(--tinta-2);margin-top:8px;display:flex;flex-wrap:wrap;gap:4px 14px}
figure.tela figcaption b{color:var(--tinta);font-weight:500}
figure.tela figcaption a{color:var(--vinho);font-weight:500}
.enc{width:100%;overflow:hidden;border-radius:12px;box-shadow:0 0 0 1px #E6D9D1}
.nota-pr{margin-top:16px;display:flex;gap:10px;background:var(--sal-2);border-radius:12px;padding:12px 16px;font-size:14px;max-width:120ch}
.nota-pr .ico{color:var(--vinho);margin-top:2px}
.real .telas{display:block}.real .enc{overflow:visible;width:max-content;box-shadow:none;border-radius:0}.real figure.tela{margin-bottom:40px}
.rodape-pg{margin-top:56px;color:var(--tinta-2);font-size:13px}
@media (max-width:1100px){.telas{grid-template-columns:minmax(0,1fr)}.telas .cel{order:-1;max-width:390px}.telas.duas-cel{grid-template-columns:minmax(0,1fr)}}
@media (max-width:700px){.pg-cab{padding:24px 16px 28px}.pg-cab h1{font-size:32px}.pg-main{padding:8px 16px 56px}.frase{padding:22px 16px 24px}.frase blockquote{font-size:23px}
.prancha{padding:16px;border-radius:14px}.pr-cab{grid-template-columns:1fr}.pr-cod{grid-row:auto;justify-self:start;min-width:0}.secao>h2{font-size:28px}}

/* ---------------- quadros (as telas) ---------------- */
.q{--folha:#fff;--campo:#F1E6DF;--reb:#F2ECE8;--texto:#2A1A22;--texto-2:#6E5562;--acao:#692746;--titulo:#692746;--sobre:#87335B;--borda:#AC788D;--div:#E9DDD5;--urg:#AC3F6B;--urg-txt:#AC3F6B;--urg-fundo:#FBEEF3;--moldura:#692746;
position:relative;overflow:hidden;background:var(--campo);color:var(--texto);font:14px/1.57 var(--sans);text-align:left}
.q.escuro{--folha:#26141D;--campo:#1C0F16;--reb:#331E28;--texto:#F3EAE5;--texto-2:#C9A9B6;--acao:#E9AE90;--titulo:#F2CDB3;--sobre:#E9AE90;--borda:#AC788D;--div:#4A3540;--urg:#AC3F6B;--urg-txt:#FFB3C4;--urg-fundo:#3E2230;--moldura:#2A1620}
.q.pc{width:1440px}.q.cel{width:390px}.q.rec{width:840px;padding:24px;background:var(--campo)}.q.rec-cel{width:390px;padding:16px}
.q b,.q strong{font-weight:600}
.q .ico{width:20px;height:20px}
/* moldura */
.rail{position:absolute;left:0;top:0;bottom:0;width:256px;background:var(--moldura);color:#fff;padding:26px 18px}
.rail .lg{height:46px;display:block;margin:0 0 6px 8px}
.rail .lg-rot{font-size:11px;letter-spacing:.2em;color:var(--ambar-2);margin:4px 0 22px 10px;display:flex;align-items:center;gap:10px}
.rail .lg-rot::before{content:"";width:22px;height:1px;background:var(--ambar-2)}
.rail .esc{display:flex;gap:12px;align-items:center;background:var(--vinho-2);border-radius:12px;padding:12px 14px;margin:14px 0 18px}
.rail .esc .mono{width:38px;height:38px;border-radius:50%;background:var(--ambar);color:var(--vinho-escuro);display:grid;place-items:center;font:600 15px var(--serifa)}
.rail .esc b{display:block;font:500 16px/1.2 var(--serifa)}
.rail .esc small{color:var(--ambar-3);font-size:12px}
.rail nav a{display:flex;align-items:center;gap:14px;min-height:46px;padding:0 14px;border-radius:10px;color:#fff;text-decoration:none;font-size:15px;position:relative}
.rail nav a .ico{color:var(--ambar-3)}
.rail nav a.at{background:var(--vinho-2)}
.rail nav a.at::before{content:"";position:absolute;left:-18px;top:8px;bottom:8px;width:3px;background:var(--ambar)}
.rail nav a .cont{margin-left:auto;width:24px;height:24px;border-radius:50%;background:var(--ambar);color:var(--tinta);display:grid;place-items:center;font-size:12px;font-weight:600}
.rail .grupo{font-size:11px;letter-spacing:.2em;color:var(--ambar-2);margin:18px 0 6px 14px}
.q.escuro .rail .esc{background:#3A2230}
.miolo{position:absolute;left:256px;right:0;top:0;bottom:0}
.topo{height:64px;display:flex;align-items:center;gap:18px;padding:0 48px;border-bottom:1px solid var(--div)}
.topo .trilha{font-size:14px;color:var(--texto-2);display:flex;gap:10px;align-items:center}
.topo .trilha b{color:var(--acao);font-weight:500}
.topo .busca{white-space:nowrap;margin-left:auto;width:340px;height:42px;border-radius:10px;background:var(--folha);display:flex;align-items:center;gap:10px;padding:0 14px;color:var(--texto-2);font-size:13.5px}
.topo .busca .k{margin-left:auto;font-size:11px;background:var(--reb);border-radius:5px;padding:1px 6px}
.topo .sino{color:var(--acao)}
.faixa-t{display:flex;align-items:center;gap:14px;padding:14px 48px;background:var(--reb);border-left:4px solid var(--ambar);font-size:14.5px}
.faixa-t .ico{color:var(--acao)}
.faixa-t .btn .ico{color:#fff}
.faixa-t .lk{margin-left:auto;color:var(--acao);font-weight:500;text-decoration:underline;text-underline-offset:3px}
.bloco{position:absolute;border-radius:16px}
.veu{position:absolute;inset:0;background:rgba(42,26,34,.52);z-index:1}
.q.escuro .veu{background:rgba(8,3,6,.62)}
/* celular */
.topcel{height:58px;background:var(--moldura);display:flex;align-items:center;gap:10px;padding:0 16px;color:#fff}
.topcel img{height:32px}
.topcel .rot{font-size:10.5px;letter-spacing:.2em;color:var(--ambar-2)}
.topcel .ico{margin-left:auto;color:var(--ambar-3)}
.topcel .ico+.ico{margin-left:12px}
.faixa-cel{padding:12px 16px;background:var(--reb);border-left:4px solid var(--ambar);font-size:14px}
/* janela */
.janela{position:relative;z-index:2;background:var(--folha);border-radius:16px;box-shadow:0 30px 80px -20px rgba(42,26,34,.55)}
.q.pc .janela.portal{width:744px;margin:150px auto 72px;left:128px}
.q.pc .janela.console{width:960px;margin:72px auto 72px;left:128px}
.q.cel .janela{margin:150px 0 0;border-radius:18px 18px 0 0}
.j-cab{padding:28px 32px 0;position:relative}
.q.cel .j-cab{padding:24px 18px 0}
.j-cab .sobre,.sobre-m{font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:var(--sobre);font-weight:500}
.j-cab h2{font-size:31px;line-height:1.2;color:var(--titulo);margin-top:4px;padding-right:48px}
.q.cel .j-cab h2{font-size:27px}
.j-fechar{position:absolute;top:20px;right:20px;width:44px;height:44px;display:grid;place-items:center;color:var(--acao)}
.j-corpo{padding:14px 32px 26px;display:grid;gap:18px}
.q.cel .j-corpo{padding:12px 18px 22px;gap:16px}
.j-corpo>p.desc{color:var(--texto-2);font-size:15px}
.j-pe{display:flex;justify-content:flex-end;gap:12px;padding:18px 32px;background:var(--reb);border-top:1px solid var(--div);border-radius:0 0 16px 16px}
.q.cel .j-pe{padding:14px 18px 22px;border-radius:0;display:grid;grid-template-columns:1fr 1.5fr}
.conta{border:1px solid var(--div);border-radius:12px;padding:10px 20px}
.conta li{display:flex;justify-content:space-between;gap:16px;padding:6px 0}
.conta li b{text-align:right;font-weight:600}
.conta small{display:block;color:var(--texto-2);font-weight:500;font-size:12.5px}
.oque{background:var(--reb);border-radius:12px;padding:14px 18px;display:grid;gap:10px}
.oque li{display:grid;grid-template-columns:20px 1fr;gap:14px}
.oque .ico{color:var(--acao);margin-top:2px;width:18px;height:18px}
.campo label.rot{display:block;font-weight:500;margin-bottom:6px}
.campo .opc{color:var(--texto-2);font-weight:400}
.entrada{display:block;width:100%;min-height:48px;border:1px solid var(--borda);border-radius:10px;background:var(--folha);padding:11px 14px;color:var(--texto);font:14.5px/1.5 var(--sans)}
textarea.entrada,div.entrada.area{min-height:76px}
.entrada.trava{background:var(--reb);border-color:var(--div);color:var(--texto-2)}
.ajuda{font-size:13px;color:var(--texto-2);margin-top:6px}
/* a caixa do aceite (irmã da .ac-aceite do convite) */
.aceite-bloco{border-top:1px solid var(--div);padding-top:18px;display:grid;gap:4px}
.aceite{display:flex;align-items:flex-start;gap:12px;min-height:44px;font-size:14.5px;line-height:1.55;cursor:pointer}
.cx{flex:none;width:22px;height:22px;margin-top:1px;border:1.5px solid var(--borda);border-radius:5px;background:var(--folha);display:grid;place-items:center}
.cx .ico{width:16px;height:16px;stroke:#fff;stroke-width:2.4;opacity:0}
.cx.marcada{background:var(--vinho);border-color:var(--vinho)}
.q.escuro .cx.marcada{background:var(--ambar-2);border-color:var(--ambar-2)}
.q.escuro .cx.marcada .ico{stroke:var(--vinho-escuro)}
.cx.marcada .ico{opacity:1}
.cx.inval{border:2px solid var(--urg);box-shadow:0 0 0 1px var(--urg)}
.cx.foco{outline:3px solid #AC3F6B;outline-offset:3px}
.q.escuro .cx.foco{outline-color:#F2CDB3}
.cx.off{background:var(--reb);border-color:var(--div)}
.cx.travada{opacity:.6}
.aceite a{color:var(--acao);font-weight:500;text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:1px}
.aceite.off{color:var(--texto-2);cursor:default}
.aceite.off .doc-nome{font-weight:500}
.versoes{margin-left:34px;font-size:12.5px;color:var(--texto-2);display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px}
.versoes .giro{width:14px;height:14px}
.selo-nova{display:inline-flex;align-items:center;gap:6px;background:var(--ambar-2);color:var(--tinta);border-radius:12px;padding:1px 10px;font-weight:600;font-size:12px}
.erro-campo{margin-left:34px;display:flex;gap:6px;align-items:flex-start;color:var(--urg-txt);font-weight:500;font-size:13px;line-height:1.5}
.erro-campo .ico{width:16px;height:16px;margin-top:2px}
.aviso{display:flex;gap:12px;padding:12px 16px;border-radius:10px;border-left:3px solid var(--vinho);background:var(--reb);font-size:14px}
.aviso.urg{border-left-color:var(--urg);background:var(--urg-fundo)}
.aviso.urg>.ico{color:var(--urg-txt)}
.aviso>.ico{margin-top:1px;color:var(--acao)}
.aviso b.t{display:block;font-weight:600}
.aviso .acoes-av{margin-top:10px}
/* botões */
.btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:48px;padding:0 22px;border-radius:10px;font:500 15px/1 var(--sans);border:0;white-space:nowrap;text-decoration:none}
.btn .ico{width:19px;height:19px}
.btn.pri{background:var(--vinho);color:#fff;box-shadow:inset 0 -2px 0 var(--vinho-escuro)}
.btn.fan{background:transparent;color:var(--acao)}
.btn.sec{background:var(--folha);color:var(--acao);box-shadow:inset 0 0 0 1px var(--borda)}
.btn.perigo{background:var(--vinho-3);color:#fff;box-shadow:inset 0 -2px 0 #7E2A4C}
.btn.off{background:var(--ambar-3);color:var(--vinho-escuro);box-shadow:none}
.q.escuro .btn.off{background:#3A2430;color:#C9A9B6}
.btn.fan.off{background:transparent;color:var(--texto-2);opacity:.7}
.btn.peq{min-height:44px;padding:0 16px;font-size:14px}
.giro{display:inline-block;width:18px;height:18px;border-radius:50%;border:2px solid currentColor;border-right-color:transparent;flex:none}
/* selos */
.selo{display:inline-flex;align-items:center;gap:6px;border-radius:14px;padding:3px 11px;font-size:12.5px;font-weight:500;line-height:1.4;white-space:nowrap}
.selo .ico{width:15px;height:15px}
.selo.atencao{background:var(--ambar-2);color:var(--tinta)}
.selo.urgente{background:var(--vinho-3);color:#fff}
.selo.neutro{background:var(--reb);color:var(--texto)}
.selo.contorno{box-shadow:inset 0 0 0 1px var(--borda);color:var(--vinho-2);background:var(--folha)}
.selo.claro{background:var(--sal);color:var(--vinho)}
.selo.ambar3{background:var(--ambar-3);color:var(--vinho-escuro)}

/* ---------- Console: janela Encerrar ---------- */
.fc-duas{display:grid;grid-template-columns:1.08fr 1fr;gap:32px;align-items:start}
.q.cel .fc-duas{grid-template-columns:1fr;gap:22px}
.fc-col>h4,.h-sobre{font:500 12px/1.3 var(--sans);letter-spacing:.18em;text-transform:uppercase;color:var(--sobre);margin-bottom:12px}
.datas{display:grid;gap:2px;border-radius:12px;overflow:hidden}
.datas li{display:grid;grid-template-columns:118px 1fr;gap:12px;padding:14px 16px;background:var(--reb);font-size:14px}
.q.cel .datas li{grid-template-columns:96px 1fr;padding:12px 14px}
.datas .d{font:500 18px/1.2 var(--serifa);color:var(--titulo)}
.datas .d small{display:block;font:400 12.5px/1.4 var(--sans);color:var(--texto-2);margin-top:3px}
.datas li.guarda{background:var(--ambar-3)}
.datas li.guarda .d{color:var(--vinho-escuro)}
.datas li.guarda .d small{color:#5E3A48}
.nota{display:flex;gap:10px;font-size:13px;color:var(--texto-2);margin-top:12px}
.nota .ico{width:18px;height:18px;color:var(--vinho-4);margin-top:1px}
.linha-fixa{display:grid;grid-template-columns:40px 1fr;gap:12px;padding:14px 16px;border-radius:12px;background:var(--reb);box-shadow:inset 3px 0 0 var(--vinho-2);margin-bottom:18px}
.linha-fixa .disco{width:40px;height:40px;border-radius:50%;background:var(--ambar-3);color:var(--vinho);display:grid;place-items:center}
.linha-fixa .t{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;font-weight:600}
.linha-fixa p{font-size:13.5px;margin-top:4px}
.linha-fixa .quem{display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:500;color:var(--texto-2)}
.linha-fixa .quem .ico{width:14px;height:14px}
.conf{border:1px solid var(--vinho-4);border-radius:12px;padding:16px 18px;margin-top:18px}
.conf .nome{font:500 19px/1.3 var(--serifa);color:var(--titulo)}
.ok-linha{display:flex;gap:8px;align-items:center;margin-top:8px;font-weight:500;font-size:13.5px}
.ok-linha .ico{width:17px;height:17px}
.cont{float:right;font-size:12.5px;color:var(--texto-2);font-weight:400}

/* ---------- Console: ficha, carteira, faixa ---------- */
.conteudo{position:relative;padding:32px 48px 48px}
.cab-ficha{border-radius:18px;overflow:hidden;display:grid;grid-template-columns:1.15fr 1fr;min-height:300px;position:relative;background:linear-gradient(104deg,var(--vinho) 0 55%,var(--ambar) 55.05%)}
.cab-ficha .esq{padding:36px 40px;color:#fff;position:relative}
.cab-ficha .esq .vol{color:var(--ambar-3);font-size:14px;display:flex;gap:6px;align-items:center}
.cab-ficha .esq .sobre-m{color:var(--ambar-2);margin-top:22px}
.cab-ficha h2{font-size:52px;line-height:1.1;margin-top:2px}
.cab-ficha .selos{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px;align-items:center}
.cab-ficha .meta{color:var(--ambar-3);font-size:13.5px;margin-top:14px}
.cab-ficha .estatua{position:absolute;right:40px;top:40px;width:200px;height:200px;stroke:#87335B;stroke-width:1.1;fill:none;opacity:.9}
.cab-ficha .dir{padding:40px 40px 32px 60px;color:var(--tinta)}
.cab-ficha .dir .sobre-m{color:var(--vinho-escuro)}
.cab-ficha .dir p.grande{font:500 46px/1.1 var(--serifa);color:var(--vinho);margin-top:10px}
.cab-ficha .grande small{font:500 17px var(--sans);color:var(--vinho-escuro)}
.cab-ficha .dir p{margin-top:10px;font-size:14.5px;max-width:46ch}
.tira-l{display:flex;gap:14px;align-items:center;background:var(--folha);border-radius:14px;box-shadow:inset 4px 0 0 var(--vinho);padding:16px 22px;margin-top:22px}
.tira-l .ico{color:var(--vinho)}
.tira-l a{margin-left:auto;color:var(--acao);font-weight:500;white-space:nowrap;display:flex;gap:8px;align-items:center}
.folha{background:var(--folha);border-radius:16px;box-shadow:0 1px 0 rgba(42,26,34,.05),0 14px 30px -24px rgba(42,26,34,.35)}
.folha-cab{padding:22px 28px 14px;border-bottom:1px solid var(--div)}
.folha-cab h3{font-size:24px;color:var(--titulo)}
.folha-cab p{color:var(--texto-2);font-size:13.5px}
.tempo-fim{padding:8px 28px 22px}
.tempo-fim li{display:grid;grid-template-columns:150px 28px 1fr;gap:14px;padding:14px 0;border-bottom:1px solid var(--div)}
.tempo-fim li:last-child{border-bottom:0}
.tempo-fim .d{font:500 18px/1.2 var(--serifa);color:var(--titulo)}
.tempo-fim .d small{display:block;font:400 12.5px var(--sans);color:var(--texto-2);margin-top:4px}
.tempo-fim .pt{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:var(--reb);color:var(--vinho)}
.tempo-fim .pt .ico{width:16px;height:16px}
.tempo-fim li.hoje .pt{background:var(--ambar);color:var(--tinta)}
.tempo-fim li.fimg{background:var(--ambar-3);margin:6px -16px 0;padding:14px 16px;border-radius:12px;border:0}
.tempo-fim li.fimg .d{color:var(--vinho-escuro)}
.tempo-fim li.fimg .d small{color:#5E3A48}
.tempo-fim .tt{font-weight:600}
.tempo-fim .tx{font-size:13.5px;color:var(--texto-2)}
.tempo-fim li.fimg .tx{color:var(--tinta)}
.tempo-fim .chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.grid-ficha{display:grid;grid-template-columns:minmax(0,1fr) 380px;gap:24px;margin-top:24px;align-items:start}
.resumo li{display:flex;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid var(--div);font-size:14px}
.resumo li:last-child{border:0}
.resumo li span{color:var(--texto-2)}
/* carteira */
.cab-cart{background:var(--ambar);border-radius:18px;padding:40px 48px 120px;position:relative;overflow:hidden}
.cab-cart .sobre-m{color:var(--vinho-escuro)}
.cab-cart h2{font-size:52px;color:var(--vinho);line-height:1.1;margin-top:4px}
.cab-cart .fio{display:block;width:72px;height:3px;background:var(--vinho);margin:16px 0}
.cab-cart p{max-width:62ch;font-size:15.5px}
.padrao{position:absolute;right:0;top:0;width:52%;height:100%;opacity:.28;color:var(--vinho);display:grid;grid-template-columns:repeat(6,1fr);place-items:center;padding:20px;-webkit-mask-image:linear-gradient(90deg,transparent,#000 40%);mask-image:linear-gradient(90deg,transparent,#000 40%)}
.padrao .ico{width:30px;height:30px}
.numeros{position:relative;margin:-84px 34px 0;background:var(--folha);border-radius:16px;display:grid;grid-template-columns:repeat(5,1fr);box-shadow:0 14px 30px -20px rgba(42,26,34,.4)}
.numeros div{display:flex;align-items:center;gap:14px;padding:22px 20px;border-right:1px solid var(--div);position:relative}
.numeros div:last-child{border:0}
.numeros .n{width:58px;height:58px;border-radius:50%;background:var(--ambar-3);display:grid;place-items:center;font:500 30px/1 var(--serifa);color:var(--vinho);flex:none}
.numeros .at .n{background:var(--sal-2)}
.numeros .at{font-weight:600;color:var(--vinho)}
.numeros .at::after{content:"";position:absolute;left:24px;right:24px;bottom:0;height:3px;background:var(--vinho);border-radius:2px}
.tabela{margin-top:26px}
.tab-filtros{display:flex;gap:14px;padding:18px 24px;align-items:center}
.tab-filtros .busca-c{flex:0 0 360px;height:46px;border:1px solid var(--borda);border-radius:10px;display:flex;align-items:center;gap:10px;padding:0 14px;color:var(--texto-2)}
.tab-filtros .ord{height:46px;border:1px solid var(--borda);border-radius:10px;display:flex;align-items:center;gap:10px;padding:0 16px}
.tab-filtros .seg{margin-left:auto;display:flex;gap:8px}
.tab-filtros .seg span{display:inline-flex;align-items:center;min-height:44px;padding:0 18px;border-radius:22px;box-shadow:inset 0 0 0 1px var(--div)}
.tab-filtros .seg span.at{background:var(--ambar-3);box-shadow:none;color:var(--vinho-escuro);font-weight:500}
table.t{width:100%;border-collapse:collapse}
table.t th{background:var(--reb);text-align:left;font:500 12px var(--sans);letter-spacing:.14em;text-transform:uppercase;color:var(--texto-2);padding:14px 16px}
table.t td{padding:16px;border-top:1px solid var(--div);vertical-align:top;font-size:14px}
table.t th:first-child,table.t td:first-child{padding-left:24px}
.nome-esc{display:flex;gap:14px;align-items:flex-start}
.nome-esc .mono{width:44px;height:44px;border-radius:50%;box-shadow:inset 0 0 0 1.5px var(--vinho-4);display:grid;place-items:center;font:600 17px var(--serifa);color:var(--vinho);flex:none}
.nome-esc b{display:block;font:500 19px/1.2 var(--serifa);color:var(--titulo)}
.sub2{display:block;color:var(--texto-2);font-size:13px;margin-top:5px}
.pilha{display:flex;flex-direction:column;align-items:flex-start;gap:6px}
.nota-lista{display:flex;gap:10px;padding:16px 24px;border-top:1px solid var(--div);font-size:14px}
.nota-lista .ico{color:var(--vinho-4);margin-top:2px}
.rodape-t{padding:16px 24px;border-top:1px solid var(--div);color:var(--texto-2);font-size:14px}
.card-esc{background:var(--folha);border-radius:14px;padding:16px;display:grid;gap:10px}
.card-esc+.card-esc{margin-top:12px}
/* faixas da aba Assinatura */
.f-ass{border-radius:16px;overflow:hidden;background:var(--folha)}
.faixa{display:grid;grid-template-columns:24px 1fr auto;gap:16px;align-items:center;padding:18px 24px;border-left:4px solid var(--vinho-3);background:var(--urg-fundo)}
.faixa.ped{border-left-color:var(--vinho);background:var(--folha)}
.faixa>.ico{color:var(--vinho-3);align-self:start;margin-top:2px}
.faixa.ped>.ico{color:var(--vinho)}
.faixa .ft{font-weight:600}
.faixa p{font-size:13.5px;margin-top:4px}
.faixa .prazo{margin-top:10px;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.q.rec-cel .faixa{grid-template-columns:22px 1fr;padding:16px}
.q.rec-cel .faixa .btn{grid-column:1/-1;width:100%}
.resto{padding:20px 24px;border-top:1px solid var(--div);color:var(--texto-2);display:flex;gap:16px;align-items:center}
.resto .disco{width:64px;height:64px;border-radius:50%;background:var(--vinho-3);color:#fff;display:grid;place-items:center;font:500 22px/1 var(--serifa);text-align:center}
.resto .disco small{display:block;font:400 11px var(--sans)}
.resto h4{font-size:22px;color:var(--titulo)}
.rotulo-var{font:600 12px var(--sans);letter-spacing:.14em;text-transform:uppercase;color:var(--vinho-2);margin:0 0 8px}
.q.rec .var+.var,.q.rec-cel .var+.var{margin-top:26px}
.relogio-var{font-weight:400;letter-spacing:0;text-transform:none;color:var(--texto-2)}

/* ---------- Portal: fim do contrato ---------- */
.tira-p{display:flex;align-items:center;gap:12px;padding:13px 48px;background:var(--ambar-3);color:var(--tinta);font-size:14.5px}
.tira-p .ico{color:var(--vinho)}
.tira-p a{margin-left:auto;color:var(--vinho);font-weight:500;text-decoration:underline;text-underline-offset:3px;white-space:nowrap}
.q.cel .tira-p{padding:12px 16px;display:grid;grid-template-columns:20px 1fr;align-items:start}
.q.cel .tira-p a{grid-column:2;margin:4px 0 0}
.cab-esc{background:var(--ambar);border-radius:18px;padding:40px 48px 36px;position:relative;overflow:hidden}
.cab-esc h2{font-size:50px;color:var(--vinho);line-height:1.1;margin-top:4px}
.cab-esc .sobre-m{color:var(--vinho-escuro)}
.cab-esc .fio{display:block;width:72px;height:3px;background:var(--vinho);margin:14px 0}
.fim-p{display:grid;grid-template-columns:120px 1fr 380px;gap:28px;align-items:center;padding:30px 34px;border-radius:16px;background:var(--folha);box-shadow:inset 5px 0 0 var(--vinho),0 14px 30px -24px rgba(42,26,34,.35);margin-top:28px}
.fim-p .disco{width:112px;height:112px;border-radius:50%;background:var(--ambar-3);display:grid;place-items:center;text-align:center;font:500 38px/1 var(--serifa);color:var(--vinho)}
.fim-p .disco small{display:block;font:400 13px var(--sans);color:var(--tinta);margin-top:2px}
.fim-p h3{font-size:30px;color:var(--titulo);line-height:1.2;margin-top:4px}
.fim-p .txt{margin-top:8px;font-size:15px}
.fim-p .datas-l{display:flex;flex-wrap:wrap;gap:8px 22px;margin-top:12px;color:var(--texto-2);font-size:13.5px}
.fim-p .datas-l span{display:inline-flex;gap:6px;align-items:center}
.fim-p .datas-l b{color:var(--texto)}
.fim-p .datas-l .ico{width:16px;height:16px}
.fim-p .ac{display:grid;gap:12px}
.fim-p .ac .btn{width:100%}
.fim-p .ac small{text-align:center;color:var(--texto-2);font-size:13px}
.q.cel .fim-p{grid-template-columns:1fr;margin:16px;padding:22px 18px;gap:14px}
.q.cel .fim-p .disco{width:84px;height:84px;font-size:30px}
.q.cel .fim-p h3{font-size:24px}
mark.novo{background:linear-gradient(transparent 58%,rgba(233,174,144,.75) 58%);color:inherit;padding:0 1px}

/* ---------- Site ---------- */
.s-topo{height:84px;display:flex;align-items:center;padding:0 120px;background:#5E2240;border-bottom:1px solid rgba(241,230,223,.15);color:var(--sal)}
.s-topo img{height:56px}
.s-topo nav{margin-left:auto;display:flex;gap:34px;align-items:center;font-size:15.5px}
.s-topo .btn{background:var(--ambar-3);color:var(--vinho-escuro);min-height:48px;font-size:15px}
.s-abre{background:var(--vinho);color:var(--sal);padding:44px 120px 150px;position:relative;overflow:hidden}
.s-abre .tr{font-size:14px;display:flex;gap:10px}
.s-abre .tr a{color:var(--sal)}
.s-abre .sobre-m{color:var(--ambar-2);margin-top:14px}
.s-abre h1{font-size:58px;color:#fff;line-height:1.1;margin-top:10px}
.s-abre h1 i{color:var(--ambar-3)}
.s-abre .fio{display:block;width:62px;height:3px;background:var(--ambar);margin:22px 0}
.s-abre .versao{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;font-size:15px}
.s-abre .versao b{color:#fff;font-weight:500}
.s-abre .versao .sep{width:4px;height:4px;border-radius:50%;background:var(--ambar)}
.s-abre .estatua{position:absolute;right:130px;top:120px;width:300px;height:300px;stroke:#87335B;stroke-width:.9;fill:none}
.aviso-doc{display:flex;gap:14px;align-items:flex-start;margin-top:22px;padding:16px 18px;border-radius:12px;background:var(--ambar-3);color:var(--tinta);font-size:15px;line-height:1.55;max-width:660px;position:relative}
.aviso-doc .ico{width:22px;height:22px;color:var(--vinho);margin-top:1px}
.aviso-doc b{color:var(--vinho-escuro);font-weight:600}
.aviso-doc a{color:var(--vinho);font-weight:500}
.chip-ex{display:inline-flex;align-items:center;gap:6px;border:1px dashed rgba(233,174,144,.8);border-radius:8px;padding:0 8px;font-size:13px;color:var(--ambar-3)}
.s-doc{position:relative;margin:-104px 120px 0;display:grid;grid-template-columns:260px minmax(0,1fr);gap:44px;padding-bottom:64px}
.s-ind{background:#fff;border-radius:14px;padding:6px;align-self:start;box-shadow:0 10px 26px -18px rgba(42,26,34,.4)}
.s-ind a{display:flex;gap:10px;align-items:center;min-height:44px;padding:0 12px;border-radius:10px;color:var(--tinta);font-size:14.5px;text-decoration:none}
.s-ind a.at{background:var(--vinho);color:#fff;font-weight:500}
.s-ind a .ico{width:18px;height:18px;color:var(--vinho-4)}
.s-ind a.at .ico{color:var(--ambar-2)}
.s-folha{background:#fff;border-radius:22px;padding:48px 56px 56px;box-shadow:0 10px 26px -18px rgba(42,26,34,.4)}
.s-sec-t{display:flex;gap:16px;align-items:flex-start}
.s-sec-t .disco{flex:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:var(--ambar-3);color:var(--vinho);font:500 21px/1 var(--serifa)}
.s-sec-t h2{font-size:30px;color:var(--vinho);line-height:1.15;padding-top:4px}
.clausula{display:grid;grid-template-columns:44px minmax(0,1fr);gap:0 10px;margin-top:16px}
.clausula .num{font:600 14px/1 var(--sans);color:var(--vinho-2);padding-top:7px}
.clausula p{font-size:16px;line-height:1.75;max-width:70ch}
.clausula strong{color:var(--vinho-escuro)}
.clausula.nova{background:#FBF4EF;border-radius:12px;padding:12px 14px 14px 0;box-shadow:inset 0 0 0 1px rgba(172,120,141,.45)}
.clausula .marca-conf{display:inline-flex;gap:6px;align-items:center;border:1px dashed var(--vinho-4);border-radius:8px;padding:1px 8px;font-size:12.5px;color:var(--vinho-escuro);background:#fff;margin-bottom:6px}
.clausula .marca-conf .ico{width:14px;height:14px}
.tempo{margin:22px 0 6px;padding:22px 22px 18px;background:var(--sal-2);border-radius:14px}
.tempo ol{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:12px;position:relative}
.tempo ol::before{content:"";position:absolute;left:22px;right:22px;top:21px;height:2px;background:linear-gradient(90deg,var(--vinho),var(--vinho-2) 30%,var(--ambar) 55%,var(--ambar-2) 78%,var(--ambar-3))}
.tempo li{position:relative;font-size:14px;line-height:1.45}
.tempo .d{position:relative;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font:500 16px/1 var(--serifa);background:var(--vinho);color:#fff;box-shadow:0 0 0 4px var(--sal-2)}
.tempo .d .ico{width:19px;height:19px}
.tempo .c2 .d{background:var(--vinho-2)}
.tempo .cA .d{background:var(--ambar);color:var(--tinta)}
.tempo .cB .d{background:var(--ambar-2);color:var(--tinta)}
.tempo .cP .d{background:#fff;color:var(--vinho);box-shadow:0 0 0 4px var(--sal-2),inset 0 0 0 1.5px var(--vinho-4)}
.tempo li.novo .d{box-shadow:0 0 0 4px var(--sal-2),0 0 0 6px var(--vinho-2)}
.tempo b{display:block;margin-top:12px;font-weight:600;color:var(--vinho-escuro);font-size:14px}
.tempo span.t{display:block;color:var(--tinta-2);font-size:13.5px}
.tempo .volta{display:flex;align-items:center;gap:8px;margin-top:14px;padding-top:12px;border-top:1px solid var(--sal);font-size:13.5px;color:var(--vinho)}
.tempo .volta .ico{width:18px;height:18px}
.tempo figcaption{margin-top:12px;font-size:13px;color:var(--tinta-2)}
.tag-novo{display:inline-block;margin-top:6px;font-size:11px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:var(--vinho-2)}
.q.cel .s-topo{height:64px;padding:0 16px}
.q.cel .s-topo img{height:40px}
.q.cel .s-topo nav{gap:0}
.q.cel .s-abre{padding:28px 16px 40px}
.q.cel .s-abre h1{font-size:38px}
.q.cel .s-abre .estatua{display:none}
.q.cel .s-doc{margin:0;display:block;padding:0 0 32px}
.q.cel .s-ind{display:none}
.q.cel .s-folha{border-radius:0;padding:28px 16px 32px}
.q.cel .s-sec-t h2{font-size:25px}
.q.cel .clausula{grid-template-columns:34px 1fr}
.q.cel .clausula p{font-size:15px}
.q.cel .tempo{padding:18px 16px}
.q.cel .tempo ol{grid-template-columns:1fr;gap:14px}
.q.cel .tempo ol::before{left:21px;right:auto;top:22px;bottom:22px;width:2px;height:auto;background:linear-gradient(180deg,var(--vinho),var(--vinho-2) 30%,var(--ambar) 55%,var(--ambar-2) 78%,var(--ambar-3))}
.q.cel .tempo li{display:grid;grid-template-columns:44px 1fr;gap:0 14px;align-items:center}
.q.cel .tempo li .d{grid-row:span 3}
.q.cel .tempo b{margin-top:0}
.q.cel .tempo .tag-novo{margin-top:2px}
.q.cel .indice-cel{margin:0 16px;transform:translateY(-22px);background:#fff;border-radius:12px;padding:12px 14px;box-shadow:0 10px 26px -18px rgba(42,26,34,.4);display:flex;justify-content:space-between;align-items:center;font-size:14px}
.indice-cel{display:none}
.q.cel .indice-cel small{display:block;color:var(--tinta-2);font-size:12px;letter-spacing:.12em;text-transform:uppercase}
"""

# ---------------------------------------------------------------- peças comuns
ESTATUA_COLUNA = '<svg class="estatua" viewBox="0 0 24 24" aria-hidden="true">' + IC["coluna"] + "</svg>"
ESTATUA_BALANCA = '<svg class="estatua" viewBox="0 0 24 24" aria-hidden="true">' + IC["balanca"] + "</svg>"


def rail_portal(esc="Ribeiro &amp; Matos", ini="R", pessoas="7 pessoas", atual="Início"):
    itens = [("casa", "Início"), ("conversas", "Conversas"), ("pessoas", "Clientes"), ("agenda", "Agenda")]
    areas = [("maleta", "Comercial"), ("lapis", "Contratos"), ("fatura", "Financeiro"), ("balanca", "Jurídico")]
    nav = "".join(f'<a class="{"at" if t == atual else ""}">{i(ic)}{t}{"<span class=cont>3</span>" if t == "Conversas" else ""}</a>' for ic, t in itens)
    nav2 = "".join(f'<a>{i(ic)}{t}</a>' for ic, t in areas)
    extra = f'<div class="grupo">ESCRITÓRIO</div><a class="at">{i("coluna")}Escritório</a>' if atual == "Escritório" else ""
    return (f'<aside class="rail"><img class="lg" src="{LOGO_COMPACTO}" alt="T3jus">'
            f'<div class="esc"><span class="mono">{ini}</span><span><b>{esc}</b><small>Advocacia · {pessoas}</small></span></div>'
            f'<nav>{nav}<div class="grupo">ÁREAS</div>{nav2}{extra}</nav></aside>')


def rail_console(atual="Clientes"):
    itens = [("casa", "Início"), ("coluna", "Clientes"), ("fatura", "Cobrança")]
    nav = "".join(f'<a class="{"at" if t == atual else ""}">{i(ic)}{t}{"<span class=cont>4</span>" if t in ("Clientes", "Cobrança") else ""}</a>' for ic, t in itens)
    nav2 = "".join(f'<a>{i(ic)}{t}</a>' for ic, t in [("maleta", "Comercial"), ("moeda", "Financeiro"), ("escudo", "Suporte")])
    return (f'<aside class="rail"><img class="lg" src="{LOGO_COMPACTO}" alt="T3jus"><div class="lg-rot">CONSOLE</div>'
            f'<nav>{nav}<div class="grupo">ÁREAS</div>{nav2}</nav></aside>')


def topo(trilha, busca="Buscar cliente, processo ou contrato"):
    partes = trilha.split(" › ")
    tr = "".join(f'<span>{p}</span>{i("seta")}' for p in partes[:-1]) + f"<b>{partes[-1]}</b>"
    return (f'<div class="topo"><div class="trilha">{tr}</div><div class="busca">{i("busca")}{busca}<span class="k">Ctrl K</span></div>'
            f'<span class="sino">{i("sino")}</span></div>')


def topcel(rot="PORTAL"):
    return f'<div class="topcel"><img src="{LOGO_COMPACTO}" alt="T3jus"><span class="rot">{rot}</span>{i("busca")}{i("sino")}</div>'


FRASE_HTML = ('Li e aceito os <a href="#">Termos de uso</a> em nome do escritório e li a '
              '<a href="#">Política de privacidade</a>.')
FRASE_OFF = ('Li e aceito os <span class="doc-nome">Termos de uso</span> em nome do escritório e li a '
             '<span class="doc-nome">Política de privacidade</span>.')


def caixa(estado):
    """Estados: livre, marcada, sem-marcar, enviando, carregando, falhou, nova, ja-assinado."""
    cx_cls, label_cls, txt, versoes, erro = "cx", "aceite", FRASE_HTML, "", ""
    v1 = 'Em vigor: Termos de uso, versão 1 · Política de privacidade, versão 1'
    versoes = f'<p class="versoes">{v1}</p>'
    if estado in ("marcada", "ja-assinado"):
        cx_cls += " marcada"
    if estado == "sem-marcar":
        cx_cls += " inval foco"
        erro = f'<p class="erro-campo" id="e">{i("alerta")}Marque a caixa para enviar o pedido.</p>'
    if estado == "enviando":
        cx_cls += " marcada travada"
    if estado in ("carregando", "falhou"):
        cx_cls += " off"
        label_cls += " off"
        txt = FRASE_OFF
        versoes = (f'<p class="versoes"><span class="giro"></span>Carregando as versões em vigor dos Termos e da Política…</p>'
                   if estado == "carregando" else "")
    if estado == "nova":
        versoes = ('<p class="versoes"><span class="selo-nova">' + i("historico") .replace('class="ico"', 'class="ico" style="width:14px;height:14px"') +
                   'Versão nova</span>Em vigor: Termos de uso, versão 2 · Política de privacidade, versão 2</p>')
    chk = f'<span class="{cx_cls}">{i("check")}</span>'
    return f'<div class="aceite-bloco"><label class="{label_cls}">{chk}<span>{txt}</span></label>{erro}{versoes}</div>'


def janela_quero(estado, cel=False, acabou=False):
    aviso_topo = ""
    if estado == "nova":
        aviso_topo = (f'<div class="aviso urg" role="alert">{i("alerta")}<span><b class="t">Não deu para enviar o pedido.</b>'
                      'Os Termos de uso ou a Política de privacidade mudaram enquanto esta janela estava aberta. Leia a versão nova nos links abaixo e marque a caixa de novo.</span></div>')
    if estado == "ja-assinado":
        aviso_topo = (f'<div class="aviso urg" role="alert">{i("alerta")}<span><b class="t">Não deu para enviar o pedido.</b>'
                      'A assinatura deste escritório já foi confirmada. Recarregue a página para ver quem confirmou.</span></div>')
    falha = ""
    if estado == "falhou":
        falha = (f'<div class="aviso urg" role="alert">{i("alerta")}<span><b class="t">Não deu para carregar os Termos de uso e a Política de privacidade.</b>'
                 'Sem eles, o pedido não pode ser enviado. O recado que você escreveu continua aqui.'
                 f'<span class="acoes-av" style="display:block"><span class="btn sec peq">{i("reenviar")}Tentar de novo</span></span></span></div>')
    if acabou:
        linhas = [("Seu teste foi até", "Quinta-feira, 03/12/2026")]
        oque = [("sino", "Avisamos a equipe do T3jus agora. <b>Rafael Teles</b> confirma com você o plano, a forma de pagamento e o e-mail das faturas."),
                ("fatura", "<b>Nada foi cobrado no teste.</b> A cobrança começa no dia em que a equipe confirmar a assinatura."),
                ("cadeado", "Até a equipe confirmar, o Portal continua só para consulta.")]
    else:
        linhas = [("Seu teste vai até", "Quinta-feira, 03/12/2026")]
        oque = [("sino", "Avisamos a equipe do T3jus agora. <b>Rafael Teles</b> confirma com você o plano, a forma de pagamento e o e-mail das faturas."),
                ("fatura", "<b>Nada é cobrado durante o teste.</b> A cobrança começa no dia seguinte ao fim, 04/12."),
                ("cadeado", "Até a equipe confirmar, nada muda no Portal.")]
    conta = ('<ul class="conta"><li><span>Plano preparado pela equipe</span><b>Escritório · R$ 490,00 por mês<small>valor de exemplo</small></b></li>'
             + "".join(f"<li><span>{a}</span><b>{b}</b></li>" for a, b in linhas)
             + '<li><span>Primeira fatura</span><b>Janeiro de 2027 · vence em 10/01/2027</b></li></ul>')
    oq = '<ul class="oque">' + "".join(f"<li>{i(ic)}<span>{t}</span></li>" for ic, t in oque) + "</ul>"
    recado_txt = "Prefiro falar depois das 14h, pelo telefone do escritório." if estado != "livre" and estado != "carregando" else ""
    trava = estado == "enviando"
    recado = (f'<div class="campo"><label class="rot">Recado para a equipe <span class="opc">(opcional)</span></label>'
              f'<div class="entrada area{" trava" if trava else ""}">{recado_txt}</div>'
              '<p class="ajuda">Por exemplo, o melhor horário para falar com você.</p></div>')
    if estado == "enviando":
        pe = f'<span class="btn fan off">Cancelar</span><span class="btn pri" aria-busy="true"><span class="giro"></span>Enviando…</span>'
    elif estado in ("carregando", "falhou"):
        pe = f'<span class="btn fan">Cancelar</span><span class="btn off" aria-disabled="true">{i("enviar")}Enviar o pedido</span>'
    else:
        pe = f'<span class="btn fan">Cancelar</span><span class="btn pri">{i("enviar")}Enviar o pedido</span>'
    return (f'<div class="janela portal" role="dialog"><div class="j-cab"><p class="sobre">Teste grátis</p><h2>Quero assinar o T3jus</h2>'
            f'<span class="j-fechar">{i("x")}</span></div><div class="j-corpo"><p class="desc">Você pede, e a equipe do T3jus confirma a assinatura com você.</p>'
            f'{aviso_topo}{conta}{oq}{recado}{falha}{caixa(estado)}</div><div class="j-pe">{pe}</div></div>')


def fundo_portal_pc(escuro=False):
    return (rail_portal() + '<div class="miolo">' + topo("Início") +
            f'<div class="faixa-t">{i("ampulheta")}<span><b>Teste grátis do T3jus até quinta-feira, 03/12.</b> Faltam 2 dias, contando hoje.</span>'
            f'<span class="lk">Ver o plano</span><span class="btn pri">{i("assinar")}Quero assinar</span></div>'
            '<div class="bloco" style="left:48px;top:200px;width:740px;height:330px;background:var(--vinho)"></div>'
            '<div class="bloco" style="left:780px;top:200px;width:360px;height:330px;background:var(--ambar)"></div>'
            '<div class="bloco" style="left:48px;top:600px;width:530px;height:300px;background:var(--folha)"></div>'
            '<div class="bloco" style="left:600px;top:600px;width:540px;height:300px;background:var(--folha)"></div>'
            '<div class="bloco" style="left:48px;top:930px;width:1092px;height:400px;background:var(--folha)"></div>'
            '</div><div class="veu"></div>')


def fundo_portal_cel():
    return (topcel() + f'<div class="faixa-cel"><b>Teste grátis do T3jus até quinta-feira, 03/12.</b> Faltam 2 dias, contando hoje.</div>'
            '<div class="veu"></div>')


def quadro(conteudo, tipo, cap_id, escuro=False, estilo=""):
    return f'<div class="q {tipo}{" escuro" if escuro else ""}" data-cap="{cap_id}" style="{estilo}">{conteudo}</div>'


def tela(q, legenda, png, cls=""):
    return (f'<figure class="tela {cls}"><div class="enc">{q}</div><figcaption><b>{legenda}</b>'
            f'<a href="capturas/{png}.png">abrir a captura em tamanho real</a></figcaption></figure>')


def prancha(cod, titulo, texto, origem, telas_html, nota="", classe_telas=""):
    nota_html = f'<p class="nota-pr">{i("ajuda")}<span>{nota}</span></p>' if nota else ""
    return (f'<article class="prancha" id="{cod.replace(".", "-")}"><header class="pr-cab"><span class="pr-cod">{cod}</span>'
            f'<h3>{titulo}</h3><p>{texto}</p><p class="origem">{origem}</p></header>'
            f'<div class="telas {classe_telas}">{telas_html}</div>{nota_html}</article>')


def d49(cod, est, titulo, texto, origem, nota="", acabou=False):
    k = cod.replace(".", "-")
    pc = quadro(fundo_portal_pc() + janela_quero(est, acabou=acabou), "pc", f"{k}-computador")
    cel = quadro(fundo_portal_cel() + janela_quero(est, cel=True, acabou=acabou), "cel", f"{k}-celular")
    return prancha(cod, titulo, texto, origem,
                   tela(pc, "Computador · 1440", f"{k}-computador", "pc") + tela(cel, "Celular · 390", f"{k}-celular", "cel"), nota)


# ---------------------------------------------------------------- D50: Encerrar
def janela_encerrar(caso, cel=False):
    if caso == "buriti":
        nome, curto, guarda_txt = "Buriti Advocacia", "Buriti", "02/12/2031"
        guarda = ('<li class="guarda"><span class="d">até 02/12/2031<small>5 anos depois do fim</small></span>')
        fixa = ""
        motivo = "A sócia Helena Buriti pediu o fim por e-mail em 30/11: o escritório vai se juntar a outro. Distrato assinado."
        n_mot = 108
    else:
        nome = "Ipê Advocacia" if caso in ("ipe", "recusa") else "Sucupira Advocacia"
        curto = nome.split()[0]
        guarda_txt = "01/01/2028"
        guarda = ('<li class="guarda"><span class="d">até 01/01/2028<small>12 meses depois de o acesso fechar</small></span>')
        if caso == "sucupira":
            fixa_txt = ("O escritório está em teste (dia 9 de 11, até 04/12) e desiste antes de assinar. Pelos Termos (5.4), sem assinatura os dados ficam guardados "
                        "12 meses depois de o acesso fechar.")
            motivo = "A sócia Lia Sucupira pediu por e-mail em 01/12 para encerrar: o escritório vai continuar com o sistema que já usa."
            n_mot = 117
            sel = f'<span class="selo atencao">{i("ampulheta")}Em teste · dia 9 de 11</span>'
        else:
            fixa_txt = "O teste acabou em domingo, 29/11, sem assinatura. Pelos Termos (5.4), os dados ficam guardados 12 meses depois de o acesso fechar."
            motivo = "Teste acabou em 29/11 sem assinatura. Ana Lúcia respondeu ao e-mail de 30/11: o escritório não vai seguir agora."
            n_mot = 113
            sel = f'<span class="selo urgente">{i("alerta")}Acabou em 29/11 · sem assinar</span>'
        fixa = (f'<div class="linha-fixa"><span class="disco">{i("ampulheta")}</span><div><p class="t">Teste grátis não assinado {sel}</p>'
                f'<p>{fixa_txt}</p><span class="quem">{i("cadeado")}Vem da situação do teste. Não é uma escolha desta janela.</span></div></div>')
    if caso == "buriti":
        fixa = (f'<div class="linha-fixa" style="box-shadow:inset 3px 0 0 var(--vinho-4)"><span class="disco">{i("check")}</span><div><p class="t">Piloto · teste grátis dispensado</p>'
                f'<p>Sem teste a terminar: vale a guarda de 5 anos depois do fim do contrato (Termos, seção 13).</p></div></div>')
    datas = ('<ul class="datas">'
             '<li><span class="d">02/12/2026<small>data do fim</small></span><span>O Portal do escritório passa a <b>só leitura</b>. A equipe dele consulta e baixa os dados; ninguém cria nem muda nada. Convites pendentes deixam de valer.</span></li>'
             '<li><span class="d">até 31/12<small>30 dias</small></span><span><b>Prazo para baixar os dados.</b> A sócia dona exporta pelo Portal.</span></li>'
             '<li><span class="d">01/01<small>2027</small></span><span><b>O acesso fecha.</b> Nenhum dado é apagado: o escritório pode pedir uma cópia pelo contato do T3jus.</span></li>'
             '<li><span class="d">01/04<small>2027</small></span><span><b>E-mail e senha</b> de quem só tinha este escritório são apagados (90 dias sem acesso). O nome fica como autor no histórico.</span></li>'
             f'{guarda}<span><b>Fica guardado, só para a equipe T3jus:</b> clientes, atendimentos e pedidos de exclusão do escritório, o cadastro, as notas internas, os documentos e o histórico. Até aqui, a Administração pode reabrir.</span></li></ul>')
    aviso = ""
    if caso == "recusa":
        aviso = (f'<div class="aviso urg" role="alert">{i("alerta")}<span><b class="t">Não deu para encerrar agora.</b>'
                 'A situação do teste mudou enquanto a janela estava aberta. Nada foi encerrado e o que você escreveu continua aqui. '
                 'Recarregue a janela para ver a situação nova e os prazos certos antes de encerrar.</span></div>')
    pe_btn = (f'<span class="btn pri">{i("reenviar")}Recarregar a janela</span>' if caso == "recusa"
              else f'<span class="btn perigo">{i("fim")}Encerrar o contrato</span>')
    col_dir = (f'<div class="fc-col"><h4>O fim do contrato</h4>{fixa}'
               '<div class="campo"><label class="rot">Último dia do contrato</label><div class="entrada" style="max-width:300px">02/12/2026</div>'
               '<p class="ajuda">Dia, mês e ano (dd/mm/aaaa), hoje ou depois. Até essa data, tudo segue normal para o escritório. As datas do quadro “O que acontece e quando” mudam com ela.</p></div>'
               f'<div class="campo" style="margin-top:16px"><label class="rot">Motivo <span class="cont">{n_mot} de 300 caracteres</span></label><div class="entrada area">{motivo}</div>'
               '<p class="ajuda">Obrigatório. Fica no histórico do cliente, com seu nome e a data. O escritório não vê.</p></div>'
               f'<div class="conf"><p>Para confirmar, escreva o nome do escritório: <span class="nome">{nome}</span></p>'
               f'<div class="campo" style="margin-top:10px"><label class="rot">Nome do escritório</label><div class="entrada">{nome}</div></div>'
               f'<p class="ok-linha">{i("check")}O nome confere.</p></div></div>')
    col_esq = (f'<div class="fc-col"><h4>O que acontece e quando</h4>{datas}'
               f'<p class="nota">{i("ajuda")}<span>São os prazos do inventário de dados. Os dados dos clientes ficam guardados com o resto e saem todos juntos no fim da guarda.</span></p></div>')
    return (f'<div class="janela console" role="dialog"><div class="j-cab"><p class="sobre">Encerrar contrato</p><h2>Encerrar o contrato da {curto}?</h2>'
            f'<span class="j-fechar">{i("x")}</span></div><div class="j-corpo"><p class="desc">O escritório deixa de ser cliente. Nada é apagado: são 30 dias só para consulta; '
            f'depois o acesso fecha e o T3jus guarda os dados até <b>{guarda_txt}</b>.</p>{aviso}<div class="fc-duas">{col_esq}{col_dir}</div></div>'
            f'<div class="j-pe"><span class="btn sec">Cancelar</span>{pe_btn}</div></div>')


def fundo_console_pc(trilha):
    return (rail_console() + '<div class="miolo">' + topo(trilha, "Buscar escritório, pessoa ou CNPJ") +
            '<div class="bloco" style="left:48px;top:100px;width:1088px;height:290px;background:linear-gradient(104deg,var(--vinho) 0 55%,var(--ambar) 55.05%)"></div>'
            '<div class="bloco" style="left:48px;top:470px;width:700px;height:900px;background:var(--folha)"></div>'
            '<div class="bloco" style="left:776px;top:470px;width:360px;height:300px;background:var(--folha)"></div>'
            '</div><div class="veu"></div>')


def d50_janela(cod, caso, titulo, texto, origem, nota="", com_cel=True):
    k = cod.replace(".", "-")
    trilhas = {"ipe": "Ipê Advocacia", "recusa": "Ipê Advocacia", "sucupira": "Sucupira Advocacia", "buriti": "Buriti Advocacia"}
    pc = quadro(fundo_console_pc(f"Console › Clientes › {trilhas[caso]}") + janela_encerrar(caso), "pc", f"{k}-computador")
    telas_html = tela(pc, "Computador · 1440", f"{k}-computador", "pc")
    if com_cel:
        cel = quadro(topcel("CONSOLE") + '<div class="veu"></div>' + janela_encerrar(caso, cel=True).replace('margin', 'margin'), "cel", f"{k}-celular",
                     estilo="")
        telas_html += tela(cel, "Celular · 390", f"{k}-celular", "cel")
    return prancha(cod, titulo, texto, origem, telas_html, nota, "" if com_cel else "so-pc")


# ---------------------------------------------------------------- D50.5 ficha
def ficha_pc():
    selos = (f'<span class="selo claro">{i("cadeado")}Encerrado</span><span class="selo ambar3">{i("ampulheta")}Teste não assinado</span>'
             '<span class="meta" style="margin:0 0 0 6px">Brasília, DF · 18.330.462/0001-05</span>')
    cab = (f'<div class="cab-ficha"><div class="esq">{ESTATUA_COLUNA}<p class="vol">{i("volta")}Carteira de escritórios</p><p class="sobre-m">Escritório</p>'
           f'<h2>Ipê Advocacia</h2><div class="selos">{selos}</div><p class="meta">desde 05/11/2026 · teste de 23/11 a 29/11</p></div>'
           '<div class="dir"><p class="sobre-m">Contrato encerrado</p><p class="grande">02/12 <small>de 2026 · fim do contrato</small></p>'
           '<p>Até <b>31/12/2026</b> o escritório só consulta e baixa os dados. Em <b>01/01/2027</b> o acesso fecha; os dados ficam guardados até <b>01/01/2028</b>, '
           '12 meses depois, porque o teste não foi assinado.</p></div></div>')
    tira = (f'<div class="tira-l">{i("cadeado")}<span><b>Só leitura.</b> Contrato encerrado em 02/12/2026 por Carol Andrade, como teste grátis não assinado. '
            f'Ficha, contrato e equipe não mudam mais; notas e documentos continuam.</span><a>{i("historico")}Ver a linha do tempo</a></div>')
    linhas = [
        ("hoje", "02/12/2026", "hoje", "fim", "Fim do contrato", "O Portal passa a só leitura. Saíram os dois e-mails do fim com o texto do teste.", []),
        ("", "31/12/2026", "30 dias", "baixar", "Último dia para baixar os dados", "A sócia dona, Ana Lúcia Prado, ainda não baixou.", []),
        ("", "01/01/2027", "", "cadeado", "O acesso fecha", "Nenhum dado é apagado nesse dia.", []),
        ("", "01/04/2027", "90 dias sem acesso", "pessoas", "E-mail e senha", "Quem tem outro escritório no T3jus continua entrando nele normalmente.", ["Sai: e-mail e senha", "Fica: o nome, como autor no histórico"]),
        ("", "30/06/2027", "6 meses", "historico", "Registros de entrada no sistema", "Cada entrada sai 6 meses depois, o mínimo do Marco Civil (art. 15).", []),
        ("fimg", "01/01/2028", "12 meses depois de o acesso fechar", "guardar", "Fim da guarda",
         "Tudo o que o T3jus guardou do escritório e dos clientes dele sai 12 meses depois de o acesso fechar, como dizem os Termos (5.4) para o teste não assinado. Daí em diante, não dá mais para reabrir.",
         ["Clientes", "Atendimentos", "Notas internas", "Documentos e arquivos", "Histórico do escritório"]),
    ]
    lis = ""
    for cls, d, sub, ic, tt, tx, chips in linhas:
        ch = ('<div class="chips">' + "".join(f'<span class="selo {"neutro" if cls != "fimg" else "claro"}">{c}</span>' for c in chips) + "</div>") if chips else ""
        lis += (f'<li class="{cls}"><span class="d">{d}<small>{sub}</small></span><span class="pt">{i(ic)}</span>'
                f'<span><span class="tt">{tt}</span><span class="tx" style="display:block">{tx}</span>{ch}</span></li>')
    tempo = (f'<section class="folha"><div class="folha-cab"><h3>Linha do tempo do fim</h3><p>Os prazos vêm do inventário de dados. Esta guarda é a do teste não assinado.</p></div>'
             f'<ol class="tempo-fim">{lis}</ol></section>')
    resumo = ('<section class="folha"><div class="folha-cab"><h3>Resumo</h3></div><ul class="resumo" style="padding:4px 28px 14px">'
              '<li><span>Estágio</span><b>Encerrado</b></li><li><span>Motivo</span><b>Teste não assinado</b></li>'
              '<li><span>Guarda</span><b>até 01/01/2028</b></li><li><span>Sócia dona</span><b>Ana Lúcia Prado</b></li>'
              '<li><span>Encerrado por</span><b>Carol Andrade</b></li></ul></section>')
    return (rail_console() + '<div class="miolo" style="position:relative;left:auto;margin-left:256px">' + topo("Console › Clientes › Ipê Advocacia", "Buscar escritório, pessoa ou CNPJ")
            + f'<div class="conteudo">{cab}{tira}<div class="grid-ficha">{tempo}{resumo}</div></div></div>')


def ficha_cel():
    cab = (f'<div style="background:var(--vinho);color:#fff;padding:22px 16px 18px"><p class="sobre-m" style="color:var(--ambar-2)">Escritório</p>'
           f'<h2 style="font-size:32px;line-height:1.15">Ipê Advocacia</h2><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px">'
           f'<span class="selo claro">{i("cadeado")}Encerrado</span><span class="selo ambar3">{i("ampulheta")}Teste não assinado</span></div></div>'
           '<div style="background:var(--ambar);padding:18px 16px 20px;color:var(--tinta)"><p class="sobre-m" style="color:var(--vinho-escuro)">Contrato encerrado</p>'
           '<p style="font:500 34px/1.1 var(--serifa);color:var(--vinho);margin-top:6px">02/12 <small style="font:500 15px var(--sans);color:var(--vinho-escuro)">de 2026</small></p>'
           '<p style="margin-top:8px">Até <b>31/12/2026</b> o escritório só consulta e baixa os dados. Em <b>01/01/2027</b> o acesso fecha; os dados ficam guardados até <b>01/01/2028</b>, 12 meses depois, porque o teste não foi assinado.</p></div>')
    lis = ""
    for cls, d, sub, tt in [("hoje", "02/12/2026", "hoje", "Fim do contrato"), ("", "31/12/2026", "30 dias", "Último dia para baixar"),
                            ("", "01/01/2027", "", "O acesso fecha"), ("", "01/04/2027", "90 dias", "E-mail e senha"),
                            ("", "30/06/2027", "6 meses", "Registros de entrada"), ("fimg", "01/01/2028", "12 meses depois de o acesso fechar", "Fim da guarda")]:
        lis += f'<li class="{cls}" style="grid-template-columns:118px 1fr"><span class="d">{d}<small>{sub}</small></span><span class="tt">{tt}</span></li>'
    return (topcel("CONSOLE") + cab + f'<div style="padding:16px"><section class="folha"><div class="folha-cab" style="padding:18px 18px 12px"><h3>Linha do tempo do fim</h3></div>'
            f'<ol class="tempo-fim" style="padding:4px 18px 18px">{lis}</ol></section></div>')


# ---------------------------------------------------------------- D50.6 carteira
LINHAS_CART = [
    ("I", "Ipê Advocacia", "Brasília, DF", "02/12/2026", True, ("atencao", "relogio", "Só leitura até 31/12"), "Acesso fecha em 01/01/2027<br>guarda até 01/01/2028", "Ana Lúcia Prado", "Ainda não baixou os dados", "hoje, 9h40"),
    ("C", "Cedro &amp; Lima Advocacia", "Recife, PE", "19/11/2026", False, ("atencao", "relogio", "Só leitura até 18/12"), "Acesso fecha em 19/12/2026<br>guarda até 19/11/2031", "Renata Lima", "Baixou os dados em 19/11", "ontem, 16h05"),
    ("A", "Angico Advocacia", "Salvador, BA", "20/09/2026", True, ("neutro", "guardar", "Guarda até 20/10/2027"), "Acesso fechado em 20/10/2026<br>dá para reabrir", "Henrique Moura", "Sem acesso desde 20/10", "20/10/2026"),
    ("M", "Mangaba Advocacia", "Natal, RN", "02/08/2026", False, ("neutro", "guardar", "Guarda até 02/08/2031"), "Acesso fechado em 01/09/2026<br>dá para reabrir", "Luís Mangabeira", "Sem acesso desde 01/09", "01/09/2026"),
]
NOTA_CART = ("Encerrados não entram em “Todos os escritórios” nem nos outros números. Cada um fica aqui até o fim da própria guarda, com a data na linha: "
             "12 meses depois de o acesso fechar, no teste não assinado, e 5 anos depois do fim, nos outros. Depois, sai tudo, menos o nome.")


def carteira_pc():
    padrao = '<div class="padrao">' + "".join(i(n) for n in ["balanca", "coluna", "lapis", "escudo", "balanca", "coluna"] * 3) + "</div>"
    nums = "".join(f'<div class="{"at" if t == "Encerrados" else ""}"><span class="n">{n}</span><span>{t}</span></div>' for n, t in
                   [("12", "Todos os escritórios"), ("5", "Em implantação"), ("7", "Ativos"), ("4", "Com pendência"), ("4", "Encerrados")])
    rows = ""
    for mono, nome, cid, em, teste, chip, prox, socio, sub, ativ in LINHAS_CART:
        st = f'<span class="selo ambar3">{i("ampulheta")}Teste não assinado</span>' if teste else ""
        rows += (f'<tr><td><div class="nome-esc"><span class="mono">{mono}</span><span><b>{nome}</b><span class="sub2">{cid}</span></span></div></td>'
                 f'<td><div class="pilha"><span class="selo contorno">{i("cadeado")}Encerrado</span><span class="sub2" style="margin:0">em {em}</span>{st}</div></td>'
                 f'<td><div class="pilha"><span class="selo {chip[0]}">{i(chip[1])}{chip[2]}</span><span class="sub2" style="margin:0">{prox}</span></div></td>'
                 f'<td>{socio}<span class="sub2">{sub}</span></td><td>{ativ}</td></tr>')
    tabela = (f'<section class="folha tabela"><div class="tab-filtros"><span class="busca-c">{i("busca")}Nome, cidade ou CNPJ</span><span class="ord">Fim mais recente</span>'
              '<span class="seg"><span class="at">Todos</span><span>Só os meus</span></span></div>'
              '<table class="t"><thead><tr><th>Escritório</th><th>Estágio</th><th>Próximo passo</th><th>Sócio dono</th><th>Atividade</th></tr></thead>'
              f'<tbody>{rows}</tbody></table><p class="nota-lista">{i("ajuda")}<span>{NOTA_CART}</span></p>'
              '<p class="rodape-t">Mostrando 4 de 4 escritórios encerrados</p></section>')
    cab = (f'<div class="cab-cart">{padrao}<p class="sobre-m">Clientes</p><h2>Carteira de escritórios</h2><span class="fio"></span>'
           '<p>Os escritórios que contrataram o T3jus, da implantação ao uso diário, e os que já encerraram.</p></div>'
           f'<div class="numeros">{nums}</div>')
    return (rail_console() + '<div class="miolo" style="position:relative;left:auto;margin-left:256px">' + topo("Console › Clientes", "Buscar escritório, pessoa ou CNPJ")
            + f'<div class="conteudo">{cab}{tabela}</div></div>')


def carteira_cel():
    cards = ""
    for mono, nome, cid, em, teste, chip, prox, socio, sub, ativ in LINHAS_CART[:3]:
        st = f'<span class="selo ambar3">{i("ampulheta")}Teste não assinado</span>' if teste else ""
        cards += (f'<div class="card-esc"><div class="nome-esc"><span class="mono">{mono}</span><span><b>{nome}</b><span class="sub2">{cid} · encerrado em {em}</span></span></div>'
                  f'<div style="display:flex;flex-wrap:wrap;gap:6px"><span class="selo contorno">{i("cadeado")}Encerrado</span>{st}</div>'
                  f'<div class="pilha"><span class="selo {chip[0]}">{i(chip[1])}{chip[2]}</span><span class="sub2" style="margin:0">{prox.replace("<br>", " · ")}</span></div></div>')
    return (topcel("CONSOLE") + '<div style="background:var(--ambar);padding:22px 16px 26px"><p class="sobre-m" style="color:var(--vinho-escuro)">Clientes</p>'
            '<h2 style="font-size:32px;color:var(--vinho);line-height:1.15">Carteira de escritórios</h2></div>'
            '<div style="padding:16px"><div style="display:flex;gap:8px;overflow:hidden;margin-bottom:14px">'
            '<span class="selo neutro" style="padding:8px 14px">Todos 12</span><span class="selo neutro" style="padding:8px 14px">Ativos 7</span>'
            '<span class="selo" style="padding:8px 14px;background:var(--vinho);color:#fff">Encerrados 4</span></div>'
            f'{cards}<p class="nota" style="margin-top:14px">{i("ajuda")}<span>{NOTA_CART}</span></p></div>')


# ---------------------------------------------------------------- D50.7 faixas
def faixas(cel=False):
    txt_teste = ("Ao encerrar, com o motivo “teste não assinado”, o escritório tem 30 dias para consultar e baixar os dados, com os e-mails do fim, "
                 "e depois o acesso fecha. Os dados ficam guardados 12 meses depois disso. Se o escritório ainda quiser assinar, prorrogue: a escrita volta na hora.")
    btn_enc = f'<span class="btn pri">{i("fim")}Encerrar o contrato</span>'
    btn_conf = f'<span class="btn pri">{i("assinar")}Confirmar a assinatura</span>'
    resto_ipe = ('<div class="resto"><span class="disco">{N}<small>dias</small></span><span><span class="sobre-m">Teste grátis de 7 dias</span>'
                 '<h4>Acabou sem assinar no domingo, 29/11</h4></span></div>')
    resto_rib = ('<div class="resto"><span class="disco" style="background:var(--ambar-3);color:var(--vinho)">{N}<small>dias</small></span><span><span class="sobre-m">Teste grátis de 7 dias</span>'
                 '<h4>Acabou na quinta-feira, 03/12, com pedido para assinar</h4></span></div>')
    v = [
        ("a", "Teste acabou, dentro do prazo", "relógio do Console: quarta-feira, 02/12/2026",
         f'<div class="faixa">{i("alerta")}<div><p class="ft">O teste acabou em 29/11 sem assinatura. Proposta: encerrar como fim de contrato.</p>'
         f'<div class="prazo"><span class="selo atencao">{i("relogio")}Encerrar até 29/12/2026 · prazo dos Termos</span></div><p>{txt_teste}</p></div>{btn_enc}</div>' + resto_ipe.replace('{N}', '3')),
        ("b", "Teste acabou, prazo vencido", "relógio do Console: quarta-feira, 30/12/2026",
         f'<div class="faixa">{i("alerta")}<div><p class="ft">O prazo dos Termos para encerrar passou em 29/12/2026. Encerre como fim de contrato.</p>'
         f'<div class="prazo"><span class="selo urgente">{i("alerta")}Prazo vencido há 1 dia</span></div>'
         '<p>O teste acabou em 29/11 sem assinatura, e os Termos (5.4) pedem o encerramento em até 30 dias. A guarda continua certa: ao encerrar, os dados ficam guardados 12 meses depois de o acesso fechar. '
         f'Se o escritório ainda quiser assinar, prorrogue: a escrita volta na hora.</p></div>{btn_enc}</div>' + resto_ipe.replace('{N}', '31')),
        ("c", "Teste acabou com pedido “Quero assinar” pendente", "relógio do Console: sábado, 05/12/2026",
         f'<div class="faixa ped">{i("assinar")}<div><p class="ft">Marina Ribeiro pediu para assinar · 01/12, às 16h20, pelo Portal</p>'
         f'<div class="prazo"><span class="selo atencao">{i("relogio")}Confirmar ou encerrar até 02/01/2027 · prazo dos Termos</span></div>'
         '<p>O teste acabou em 03/12 e o Portal está só para consulta. A assinatura já está preparada (plano Escritório). Confirme com ela a forma de pagamento e o e-mail de cobrança, e depois confirme aqui. '
         f'Se não houver assinatura até o prazo, encerre como fim de contrato.</p></div>{btn_conf}</div>' + resto_rib.replace('{N}', '2')),
        ("d", "Com pedido pendente, prazo vencido", "relógio do Console: domingo, 03/01/2027",
         f'<div class="faixa ped">{i("assinar")}<div><p class="ft">Marina Ribeiro pediu para assinar · 01/12, às 16h20, pelo Portal</p>'
         f'<div class="prazo"><span class="selo urgente">{i("alerta")}Prazo dos Termos vencido em 02/01/2027</span></div>'
         '<p>A assinatura ainda não foi confirmada. Confirme hoje com Marina Ribeiro ou encerre como fim de contrato: a guarda fica certa nos dois casos.</p></div>'
         f'{btn_conf}</div>' + resto_rib.replace('{N}', '31')),
    ]
    out = ""
    for letra, tit, rel, corpo in v:
        out += f'<div class="var"><p class="rotulo-var">{letra}) {tit} <span class="relogio-var">· {rel}</span></p><div class="f-ass folha">{corpo}</div></div>'
    return out


# ---------------------------------------------------------------- D50.8 Portal
TXT_FIM = ("Até <b>31/12/2026</b>, o Portal fica só para consulta: dá para ver tudo e baixar os dados, mas ninguém cria nem muda nada. "
           "Em <b>01/01/2027</b>, o acesso fecha para toda a equipe. <mark class=novo>Os dados ficam guardados pelo T3jus até 01/01/2028</mark>, e o escritório pode pedir uma cópia até lá pelo contato do T3jus.")
DATAS_FIM = (f'<p class="datas-l"><span>{i("cadeado")}Só consulta: <b>02/12 a 31/12/2026</b></span><span>{i("cadeado")}Acesso fecha: <b>01/01/2027</b></span>'
             f'<span>{i("guardar")}Dados guardados pelo T3jus até <b>01/01/2028</b></span></p>')
TIRA = (f'<div class="tira-p">{i("cadeado")}<span><b>Só consulta até 31/12/2026.</b> O contrato com o T3jus terminou; em 01/01/2027 o acesso fecha e '
        '<mark class=novo>os dados ficam guardados pelo T3jus até 01/01/2028</mark>.</span><a>{link}</a></div>')


def portal_fim_pc():
    fim = (f'<div class="fim-p"><span class="disco">29<small>dias</small></span><div><p class="sobre-m">Fim do contrato</p><h3>O contrato com o T3jus terminou em 02/12/2026</h3>'
           f'<p class="txt">{TXT_FIM}</p>{DATAS_FIM}</div><div class="ac"><span class="btn pri">{i("baixar")}Baixar os dados</span>'
           f'<span class="btn sec">{i("envelope")}Falar com o T3jus</span><small>Arquivo JSON com tudo o que o escritório guardou</small></div></div>')
    padrao = '<div class="padrao">' + "".join(i(n) for n in ["balanca", "coluna", "lapis", "escudo", "balanca", "coluna"] * 3) + "</div>"
    cab = (f'<div class="cab-esc">{padrao}<p class="sobre-m">Escritório</p><h2>Ipê Advocacia</h2><span class="fio"></span>'
           '<p>Os dados que aparecem nos contratos, nas procurações e no Portal.</p></div>')
    resto = ('<div style="display:grid;grid-template-columns:1fr 380px;gap:24px;margin-top:28px"><div class="folha" style="height:260px"></div><div class="folha" style="height:260px"></div></div>')
    return (rail_portal("Ipê Advocacia", "I", "4 pessoas", "Escritório") + '<div class="miolo" style="position:relative;left:auto;margin-left:256px">' + topo("Escritório")
            + TIRA.replace("{link}", "Baixar os dados") + f'<div class="conteudo">{cab}{fim}{resto}</div></div>')


def portal_fim_cel():
    fim = (f'<div class="fim-p"><span class="disco">29<small>dias</small></span><div><p class="sobre-m">Fim do contrato</p><h3>O contrato com o T3jus terminou em 02/12/2026</h3>'
           f'<p class="txt">{TXT_FIM}</p>{DATAS_FIM}<p class="txt" style="margin-top:10px">Quem baixa os dados é <b>Ana Lúcia Prado</b>, a sócia dona. Ela ainda não baixou.</p></div>'
           f'<div class="ac"><span class="btn sec">{i("envelope")}Falar com o T3jus</span></div></div>')
    return topcel() + TIRA.replace("{link}", "Ver o aviso") + fim


# ---------------------------------------------------------------- D51 site
def site_topo(cel=False):
    if cel:
        return f'<div class="s-topo"><img src="{LOGO_COMPLETO}" alt="T3jus, Sistema jurídico"><nav>{i("menu")}</nav></div>'
    return (f'<div class="s-topo"><img src="{LOGO_COMPLETO}" alt="T3jus, Sistema jurídico"><nav><span>O sistema</span><span>Como funciona</span><span>Para quem é</span>'
            f'<span>Entrar</span><span class="btn">Pedir demonstração</span></nav></div>')


def tempo_html(v):
    if v == 2:
        passos = [("", "1-7", "Dias 1 a 7", "Usa o Portal inteiro, sem pagar.", False),
                  ("c2", "8", "A partir do 8º dia", "Só consulta. Os sócios baixam os dados.", False),
                  ("cA", "37", "Até o 37º dia", "Encerrado como fim de contrato, com 30 dias para consultar e baixar.", True),
                  ("cB", i("cadeado"), "Acesso fechado", "Dados guardados por 12 meses.", False),
                  ("cP", i("x"), "Fim da guarda", "Os dados são apagados de vez.", False)]
    else:
        passos = [("", "1-7", "Dias 1 a 7", "Usa o Portal inteiro, sem pagar.", False),
                  ("c2", "8", "A partir do 8º dia", "Só consulta. Os sócios baixam os dados.", False),
                  ("cB", i("cadeado"), "Acesso fechado", "Dados guardados por 12 meses.", False),
                  ("cP", i("x"), "Fim da guarda", "Os dados são apagados de vez.", False)]
    lis = "".join(f'<li class="{c}{" novo" if n else ""}"><span class="d">{d}</span><b>{t}</b><span class="t">{tx}</span>'
                  f'{"<span class=tag-novo>Novo na versão 2</span>" if n else ""}</li>' for c, d, t, tx, n in passos)
    return (f'<figure class="tempo" style="--n:{len(passos)}"><ol>{lis}</ol><p class="volta">{i("check")}Assinou? O Portal volta a funcionar por inteiro na hora.</p>'
            '<figcaption>O teste grátis em imagem. O texto desta seção vale mais do que a imagem.</figcaption></figure>')


def site_pagina(v, cel=False):
    if v == 2:
        versao = ('<p class="versao"><span><b>Versão 2</b></span><span class="sep"></span><span>em vigor desde 16 de dezembro de 2026</span>'
                  '<span class="chip-ex">data de exemplo</span></p>')
        aviso = ""
        folha = ('<div class="s-sec-t"><span class="disco">5</span><h2>Teste grátis de 7 dias</h2></div>'
                 '<div class="clausula"><span class="num">5.1.</span><p><strong>Quando começa e quanto dura.</strong> O escritório cadastrado com o teste grátis usa o Portal por 7 dias sem pagar nada. Os 7 dias contam a partir do primeiro acesso de um sócio ao Portal…</p></div>'
                 + tempo_html(2) +
                 '<div class="clausula"><span class="num">5.3.</span><p><strong>Depois do 7º dia, sem assinatura.</strong> A partir do 8º dia, à 0h de Brasília, o Portal fica só para consulta…</p></div>'
                 f'<div class="clausula nova"><span class="num" style="padding-left:12px">5.4.</span><div><span class="marca-conf">{i("alerta")}A confirmar: texto do advogado</span>'
                 '<p><strong>Se o escritório não assinar.</strong> Se a assinatura não for confirmada, o T3jus encerra o uso como um fim de contrato em até 30 dias depois do 7º dia, '
                 'com aviso por e-mail ao sócio responsável e sem o aviso de 60 dias da seção 13.2. A partir do encerramento, o escritório tem 30 dias para consultar e baixar os seus dados (seção 13.3). '
                 'Passados esses 30 dias, o acesso ao Portal é fechado (seção 13.4), e valem as seções 13.3 a 13.6.</p></div></div>')
    else:
        versao = ('<p class="versao"><span><b>Versão 1</b></span><span class="sep"></span><span>valeu de 01/12/2026 a 15/12/2026 (até 15/01/2027 para quem já era cliente)</span></p>')
        aviso = (f'<div class="aviso-doc" role="note">{i("historico")}<span><b>Esta é uma versão antiga, guardada como foi publicada.</b> '
                 'Para escritórios que já eram clientes antes de 16/12/2026, esta versão vale até 15/01/2027; para os demais, valeu até 15/12/2026. '
                 '<a>Ler a versão 2, em vigor</a>.</span></div>')
        folha = ('<div class="s-sec-t"><span class="disco">5</span><h2>Teste grátis de 7 dias</h2></div>'
                 '<div class="clausula"><span class="num">5.1.</span><p><strong>Quando começa e quanto dura.</strong> O escritório cadastrado com o teste grátis usa o Portal por 7 dias sem pagar nada…</p></div>'
                 + tempo_html(1) +
                 '<div class="clausula"><span class="num">5.4.</span><p><strong>Por quanto tempo os dados ficam guardados.</strong> Se o uso terminar sem assinatura, depois de o acesso fechar os dados que o escritório guardou no T3jus ficam guardados por mais 12 meses…</p></div>')
    titulo_ver = ", versão 1" if v == 1 else ""
    trilha = f'<p class="tr"><a>Início</a><span>/</span><span>Termos de uso{titulo_ver}</span></p>'
    abre = (f'<div class="s-abre">{ESTATUA_BALANCA}{trilha}<p class="sobre-m">Documentos do T3jus · 18 seções · leitura de cerca de 20 minutos</p>'
            f'<h1>Termos de uso <i>do T3jus</i></h1><span class="fio"></span>{versao}{aviso}</div>')
    ind = (f'<nav class="s-ind"><a class="at">{i("doc")}Termos de uso</a><a>{i("escudo")}Política de privacidade</a></nav>')
    indcel = f'<div class="indice-cel"><span><small>Índice · 18 seções</small>5. Teste grátis de 7 dias</span>{i("seta")}</div>'
    return site_topo(cel) + abre + indcel + f'<div class="s-doc">{ind}<article class="s-folha">{folha}</article></div>'


# ---------------------------------------------------------------- montagem
def montar():
    p = []
    # ---- D49
    p.append(d49("D49.1", "livre", "Em teste: a caixa desmarcada",
                 "A janela de hoje ganha a caixa do aceite entre o recado e os botões. Os links abrem a versão que o servidor diz estar em vigor, em aba nova. "
                 "Embaixo da caixa, a linha “Em vigor” diz qual versão a pessoa está aceitando.",
                 "Plano D49, estado 1, com o 2 (dia 8) junto, como pediu a revisão. Ribeiro &amp; Matos, dia 6 de 7, quarta-feira, 02/12/2026.",
                 nota="No dia 8 (teste acabou, Portal só consulta) a caixa, a linha “Em vigor” e os botões são os mesmos. Mudam só três frases que já existem: "
                      "“Seu teste foi até”, “Nada foi cobrado no teste. A cobrança começa no dia em que a equipe confirmar a assinatura.” e "
                      "“Até a equipe confirmar, o Portal continua só para consulta.”"))
    p.append(d49("D49.2", "carregando", "Carregando as versões",
                 "Enquanto as versões não chegam, a caixa e o envio ficam indisponíveis, sem aviso. A frase já aparece, sem os links, e a linha de baixo diz o que está acontecendo. "
                 "O botão desabilitado segue o conceito: fundo âmbar claro e o motivo escrito ao lado.",
                 "Estado novo pedido pela revisão. Costuma durar menos de um segundo."))
    p.append(d49("D49.3", "sem-marcar", "“Enviar o pedido” sem marcar",
                 "O erro fica preso à caixa, com o foco nela. O botão continua ativo, como em todas as janelas aprovadas. Nada foi enviado.",
                 "Plano D49, estado 3."))
    p.append(d49("D49.4", "enviando", "Enviando",
                 "Botão ocupado com “Enviando…”. Caixa, recado e Cancelar ficam travados até a resposta.",
                 "Plano D49, estado 5."))
    p.append(d49("D49.5", "nova", "A versão mudou com a janela aberta",
                 "O servidor recusa com as versões novas. Aviso de urgência no alto, a caixa volta desmarcada, os links passam a abrir a versão 2, "
                 "e a linha “Em vigor” ganha o selo “Versão nova”. O recado continua lá. Nem o pedido nem o aceite foram gravados.",
                 "Plano D49, estado 6 (TERMOS_DESATUALIZADOS). O texto é o do convite, com “janela” no lugar de “página”."))
    p.append(d49("D49.6", "falhou", "Não deu para carregar as versões",
                 "O aviso fica logo acima da caixa, perto do botão que ele explica, com “Tentar de novo”. A caixa e o envio seguem indisponíveis até carregar.",
                 "Plano D49, estado 7."))
    p.append(d49("D49.7", "ja-assinado", "Recusa do servidor com a caixa marcada",
                 "O aviso de hoje (JA_ASSINADO). A caixa continua marcada: a versão não mudou, então não há o que reler.",
                 "Plano D49, estado 8."))
    k = "D49-8"
    esc = quadro(fundo_portal_cel() + janela_quero("livre", cel=True), "cel", f"{k}-escuro-livre", escuro=True)
    esc2 = quadro(fundo_portal_cel() + janela_quero("sem-marcar", cel=True), "cel", f"{k}-escuro-erro", escuro=True)
    p.append(prancha("D49.8", "Modo escuro: a caixa e o erro",
                     "No escuro, a ação passa para o âmbar claro (links e a caixa marcada), o botão principal continua vinho e o erro usa o rosa claro do tema.",
                     "Conferência do conceito (modo escuro). Não é estado novo: são o D49.1 e o D49.3.",
                     tela(esc, "Celular · 390 · escuro · D49.1", f"{k}-escuro-livre") + tela(esc2, "Celular · 390 · escuro · D49.3", f"{k}-escuro-erro"),
                     classe_telas="duas-cel"))
    d49_html = "".join(p)

    # ---- D50
    p = []
    p.append(d50_janela("D50.1", "ipe", "Encerrar: teste que acabou sem assinatura",
                        "A linha fixa “Teste grátis não assinado” aparece sozinha no alto da coluna da direita. Não é caixa para desmarcar: quem decide é o servidor, pela situação do teste. "
                        "O quadro “O que acontece e quando” termina na guarda de 12 meses depois de o acesso fechar, com a data. Nenhum “5 anos” na janela.",
                        "Plano D50, estado 1. Ipê Advocacia, teste acabou em 29/11; relógio do Console quarta-feira, 02/12/2026."))
    p.append(d50_janela("D50.2", "sucupira", "Encerrar: desistência durante o teste",
                        "A mesma janela com o escritório ainda em teste. O selo da linha fixa diz o dia, e o texto explica que a guarda curta vale também na desistência.",
                        "Plano D50, estado 2 (a pergunta 1 foi decidida “sim” pela revisão, com os Termos 5.4).", com_cel=False))
    p.append(d50_janela("D50.3", "buriti", "Encerrar: escritório sem teste a terminar",
                        "A janela de hoje, com o texto da guarda pela data (02/12/2031) no topo e no quadro. Para piloto, teste dispensado ou assinado, a linha fixa só confirma que vale a guarda de 5 anos.",
                        "Plano D50, estado 3. Buriti, piloto com teste dispensado.", com_cel=False,
                        nota="A linha fixa “Piloto · teste grátis dispensado” é opcional. Sem ela, a janela fica igual à aprovada, só com a data no lugar de “por 5 anos”. Recomendo manter: ela mostra que o sistema conferiu o teste."))
    p.append(d50_janela("D50.4", "recusa", "Encerrar: a situação do teste mudou (TESTE_NAO_ACABOU)",
                        "Por exemplo, a assinatura foi confirmada ou o teste foi dispensado enquanto a janela estava aberta. Aviso de urgência, nada encerrado, o que foi escrito continua. "
                        "O botão vira “Recarregar a janela”, porque tentar de novo daria a mesma recusa.",
                        "Plano D50, estado 4, com o texto geral da mudança 4b da revisão."))
    k = "D50-5"
    p.append(prancha("D50.5", "Ficha do escritório encerrado como teste não assinado",
                     "O cabeçalho âmbar diz as três datas e o porquê da guarda curta. O selo “Teste não assinado” fica ao lado de “Encerrado”. "
                     "Na linha do tempo do fim, o último passo é “Fim da guarda · 01/01/2028 · 12 meses depois de o acesso fechar”.",
                     "Plano D50, estado 5.",
                     tela(quadro(ficha_pc(), "pc", f"{k}-computador"), "Computador · 1440", f"{k}-computador", "pc")
                     + tela(quadro(ficha_cel(), "cel", f"{k}-celular"), "Celular · 390", f"{k}-celular", "cel")))
    k = "D50-6"
    p.append(prancha("D50.6", "Carteira › Encerrados",
                     "O texto de baixo deixa de dizer “5 anos”: cada linha mostra a data da própria guarda. O selo “Teste não assinado” fica no estágio.",
                     "Plano D50, estado 6. Ipê e Angico são testes não assinados; Cedro &amp; Lima e Mangaba seguem os 5 anos.",
                     tela(quadro(carteira_pc(), "pc", f"{k}-computador"), "Computador · 1440", f"{k}-computador", "pc")
                     + tela(quadro(carteira_cel(), "cel", f"{k}-celular"), "Celular · 390", f"{k}-celular", "cel")))
    k = "D50-7"
    p.append(prancha("D50.7", "Faixa do teste que acabou, com o prazo dos Termos",
                     "O prazo (fim do teste + 30 dias) entra como selo: âmbar dentro do prazo, rosa urgente depois dele, sempre com a data escrita. "
                     "Com “Quero assinar” pendente, a faixa do pedido também mostra o prazo. O botão “Encerrar o contrato” abre a janela do D50.1 direto.",
                     "Plano D50, estado 7, com a variante do pedido pendente (mudança 9). Sem o item do sino: a revisão cortou o lembrete.",
                     tela(quadro(faixas(), "rec", f"{k}-computador"), "Computador · recorte da aba Assinatura", f"{k}-computador", "pc")
                     + tela(quadro(faixas(cel=True), "rec-cel", f"{k}-celular"), "Celular · 390", f"{k}-celular", "cel")))
    k = "D50-8"
    p.append(prancha("D50.8", "Portal: só consulta e o aviso do fim, com a data da guarda",
                     "A tira do alto e o aviso do Escritório trocam “por 5 anos” por “até {data}”. É uma frase só, sem ramo por tipo, e fica certa nos dois casos porque a data vem do servidor. "
                     "O trecho que muda está grifado só neste desenho.",
                     "Plano D50, estados 9 e 10 numa prancha só. Computador: a sócia dona. Celular: alguém da equipe.",
                     tela(quadro(portal_fim_pc(), "pc", f"{k}-computador"), "Computador · 1440 · sócia dona", f"{k}-computador", "pc")
                     + tela(quadro(portal_fim_cel(), "cel", f"{k}-celular"), "Celular · 390 · equipe", f"{k}-celular", "cel")))
    d50_html = "".join(p)

    # ---- D51
    p = []
    k = "D51-1"
    p.append(prancha("D51.1", "Termos v2: a linha do tempo do teste com 5 passos",
                     "O passo novo “Até o 37º dia” entra entre o 8º dia e o acesso fechado, em âmbar, na escala de tons. O item 5.4 novo aparece marcado “A confirmar” até o advogado devolver o texto. "
                     "A página da v1 continua com os 4 passos de quando foi publicada (D51.2).",
                     "Plano D51, estado 1. O texto do 5.4 é o da mudança 3 da revisão.",
                     tela(quadro(site_pagina(2), "pc", f"{k}-computador"), "Computador · 1440 · /termos", f"{k}-computador", "pc")
                     + tela(quadro(site_pagina(2, cel=True), "cel", f"{k}-celular"), "Celular · 390", f"{k}-celular", "cel"),
                     nota="O rótulo “Novo na versão 2” e o grifo do 5.4 são só do desenho. No ar, o passo novo fica igual aos outros."))
    k = "D51-2"
    p.append(prancha("D51.2", "Termos v1 durante a transição: o aviso da versão antiga",
                     "O site é gerado no build e não troca o texto sozinho no dia 15/01. Por isso o aviso diz uma frase que é verdadeira antes e depois da data, "
                     "e o “valeu de … a …” do cabeçalho diz o mesmo. Nada muda no arquivo da v1.",
                     "Plano D51, estado 2, com o texto estático da mudança 6 da revisão. Datas de exemplo: v2 em 16/12/2026.",
                     tela(quadro(site_pagina(1), "pc", f"{k}-computador"), "Computador · 1440 · /termos/v1", f"{k}-computador", "pc")
                     + tela(quadro(site_pagina(1, cel=True), "cel", f"{k}-celular"), "Celular · 390", f"{k}-celular", "cel")))
    d51_html = "".join(p)

    nav = "".join(f'<a href="#{a}">{t}</a>' for a, t in [("frase", "A frase"), ("d49", "D49 · Quero assinar"), ("d50", "D50 · Teste não assinado"), ("d51", "D51 · Termos v2")])
    html = f"""<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Teste grátis: aceite e fim</title>
<style>{FONTES_CSS}{CSS}</style></head><body>
<header class="pg-cab"><img class="logo" src="{LOGO_COMPLETO}" alt="T3jus, Sistema jurídico">
<p class="sobre">T3jus · D49, D50 e D51 · para aprovação da Carol</p><h1>Ligar o teste grátis: o aceite e o fim</h1><span class="fio"></span>
<p class="int">Três desenhos para ligar o teste de 7 dias: a caixa do aceite na janela “Quero assinar” (D49), o teste que termina sem assinatura no Console e no Portal (D50) e a versão 2 dos Termos no site (D51). Os estados seguem o plano com as mudanças da revisão. Todos os nomes e datas são de exemplo.</p>
<nav aria-label="Ir para">{nav}</nav></header>
<section class="frase" id="frase"><p class="sobre">Frase para aprovar junto com o D49</p>
<blockquote>“Li e aceito os <u>Termos de uso</u> em nome do escritório e li a <u>Política de privacidade</u>.”</blockquote>
<p>É a frase da caixa do “Quero assinar”, gravada com o aceite (tipo ASSINATURA). Os dois nomes sublinhados são os links. “Em nome do escritório” deixa claro que o sócio aceita pelo escritório, que é quem contrata. “Li a Política” separa os dois atos: os Termos se aceitam; a Política se lê (o T3jus informa, não pede consentimento). Ela é irmã da frase do convite, que já está no ar.</p></section>
<main class="pg-main">
<section class="secao" id="d49"><p class="sobre">Portal · janela “Quero assinar o T3jus”</p><h2>D49 · A caixa do aceite</h2>
<p class="sub">Parte da janela aprovada no teste grátis e da caixa do convite (Criar senha). Saem do plano o estado 2 (dia 8, que vira nota no D49.1), o 4 (o recado já não deixa passar de 300 letras) e o 9 (o aviso de pedido enviado não muda). Entra “carregando”.</p>{d49_html}</section>
<section class="secao" id="d50"><p class="sobre">Console e Portal</p><h2>D50 · O teste que termina sem assinatura</h2>
<p class="sub">Parte da janela Encerrar, da ficha, da Carteira e do Portal aprovados no fim de contrato, e da faixa aprovada no teste grátis. A regra dos textos: a guarda sempre pela data, nunca “5 anos” fixo.</p>{d50_html}</section>
<section class="secao" id="d51"><p class="sobre">Site · t3jus.pro/termos</p><h2>D51 · Termos, versão 2</h2>
<p class="sub">Parte das páginas /termos e /termos/v1 aprovadas.</p>{d51_html}</section>
<p class="rodape-pg">Prévia estática em HTML, feita para aprovar. Não é código do sistema. Fontes e logo vêm do repositório, embutidas nesta página.</p>
</main>
<script>
(function(){{
  var real=/[?&]real=1/.test(location.search);if(real)document.documentElement.classList.add('real');
  function ajustar(){{document.querySelectorAll('.enc').forEach(function(e){{var q=e.firstElementChild;q.style.zoom=1;if(real)return;var w=q.offsetWidth,c=e.clientWidth;q.style.zoom=c<w?(c/w):1;}});}}
  ajustar();addEventListener('resize',ajustar);if(document.fonts)document.fonts.ready.then(ajustar);
}})();
</script>
</body></html>"""
    return html


SAIDA.mkdir(parents=True, exist_ok=True)
(SAIDA / "index.html").write_text(montar(), encoding="utf-8")
print("ok", (SAIDA / "index.html").stat().st_size)
