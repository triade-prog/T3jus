# Converte as capturas PNG em WebP; as mais altas que o limite do WebP (16.383 px) são reduzidas.
# Uso: python3 webp.py <pasta-png> <pasta-saida>
import sys, os, json
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
src, out = sys.argv[1], sys.argv[2]
tam = {}
for n in sorted(os.listdir(src)):
    if not n.endswith('.png'):
        continue
    im = Image.open(os.path.join(src, n)).convert('RGB')
    w, h = im.size
    red = h > 16383
    if red:
        f = 16383 / h
        im = im.resize((max(1, round(w * f)), 16383), Image.LANCZOS)
    nome = n[:-4] + '.webp'
    im.save(os.path.join(out, nome), 'WEBP', quality=84, method=5)
    tam[nome] = [im.size[0], im.size[1], red]
json.dump(tam, open(os.path.join(src, '_tamanhos.json'), 'w'))
print(len(tam), 'imagens')
