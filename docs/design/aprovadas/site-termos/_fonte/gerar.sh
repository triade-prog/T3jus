#!/bin/sh
# Refaz o desenho de Termos de uso e Política de privacidade: páginas, capturas (1440 e 390 px, 2x),
# conferência e galeria. Lê as peças do site em $SITE_DIR sem mudar nada lá e o texto final do plano (../../plano-v2.md, ou PLANO=<arquivo>).
# Precisa: node com o playwright, python3 com Pillow. axe-core opcional (AXE=<caminho do axe.min.js>).
set -e
cd "$(dirname "$0")"
T="${TMPDIR:-/tmp}/t3jus-termos"
rm -rf "$T"; mkdir -p "$T"
python3 montar.py ..
node capturas.cjs .. "$T"
python3 webp.py "$T" ..
cp "$T/_conferencia.json" ..
python3 galeria.py "$T" ..
