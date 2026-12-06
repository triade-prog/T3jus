#!/bin/sh
# Refaz o DEPOIS (Mercado Pago, decisões da Carol de 05/12/2026): os três modelos A4, as cópias de ficha.html e
# portal-escritorio.html com os textos novos, o index.html, as capturas WebP (computador 1440 e celular 390, escala 2),
# as miniaturas e o _conferencia.json (axe, rolagem lateral, alvos). As imagens do ANTES em antes/ são cópias das aprovadas.
# Uso: sh gerar.sh <pasta-saida>   Precisa: python3 com Pillow e segno (PYLIBS), node com playwright, AXE_DIR com @axe-core/playwright.
# fatura_a4.py, recibo_a4.py, carne_a4.py e cob_dados.py são os do desenho aprovado (docs/design/aprovadas/cobranca-pdfs/_fonte), já com as mudanças.
set -e
cd "$(dirname "$0")"
S="${1:-..}"
python3 fatura_a4.py "$S"; python3 recibo_a4.py "$S"; python3 carne_a4.py "$S"; python3 telas_mp.py "$S"; python3 index_mp.py "$S"
node fotos_mp.cjs "$S"; node miniaturas_mp.cjs "$S"; python3 webp.py "$S"
node fotos_mp.cjs "$S" index
