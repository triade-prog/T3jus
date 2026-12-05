// Captura cada quadro (data-cap) em tamanho real, com deviceScaleFactor 2, e a página em 390 e 1440.
const { chromium } = require('playwright');
const path = require('path'); const fs = require('fs');
(async () => {
  const dir = process.argv[2]; const out = path.join(dir, 'capturas'); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 2 });
  const erros = []; p.on('pageerror', e => erros.push(String(e)));
  await p.goto('file://' + path.join(dir, 'index.html') + '?real=1'); await p.evaluate(() => document.fonts.ready);
  const ids = await p.$$eval('[data-cap]', qs => qs.map(q => q.dataset.cap));
  for (const id of ids) { const el = await p.$(`[data-cap="${id}"]`); await el.screenshot({ path: path.join(out, id + '.png') }); }
  for (const w of [390, 1440]) {
    const pg = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1 });
    await pg.goto('file://' + path.join(dir, 'index.html')); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(300);
    const lado = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    console.log('pagina', w, 'rolagem lateral', lado);
    await pg.screenshot({ path: path.join(dir, `_pagina-${w}.png`), clip: { x: 0, y: 0, width: w, height: 2600 } });
  }
  console.log(ids.length, 'quadros', erros);
  await b.close();
})();
