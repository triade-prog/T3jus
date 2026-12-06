// Capturas do DEPOIS (computador 1440 e celular 390, deviceScaleFactor 2) e conferências: axe (WCAG 2.0/2.1/2.2 A e AA),
// rolagem lateral, alvos menores que 44 px e erros de script. Uso: node fotos_mp.cjs <pasta-saida>
// AXE_DIR = node_modules com @axe-core/playwright.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const { AxeBuilder } = require(path.join(process.env.AXE_DIR, '@axe-core/playwright'));
const dir = path.resolve(process.argv[2]);
const filtro = process.argv[3] || '';
const F = 'fatura-a4.html?estado=', R = 'recibo-a4.html?estado=', C = 'carne-a4.html?estado=';
const casos = [
  ['fatura-padrao', F + 'padrao'], ['fatura-atraso', F + 'atraso'], ['fatura-sem-endereco', F + 'sem-endereco'], ['fatura-carne', F + 'carne'],
  ['fatura-sem-codigos', F + 'sem-codigos'], ['fatura-cancelada', F + 'cancelada'],
  ['recibo-padrao', R + 'padrao'], ['recibo-carne', R + 'carne'],
  ['carne-padrao', C + 'padrao'], ['carne-hoje', C + 'hoje'], ['carne-sem-codigos', C + 'sem-codigos'],
  ['endereco-ver', 'ficha.html?aba=assinatura&estado=cb-em-dia', 'dt:text("Forma de pagamento")'],
  ['endereco-falta', 'ficha.html?aba=assinatura&estado=cb-sem-endereco', 'dt:text("Forma de pagamento")'],
  ['endereco-editar', 'ficha.html?aba=assinatura&estado=cb-editar', 'legend:text("Forma de pagamento")'],
  ['assinatura-editar-carne', 'ficha.html?aba=assinatura&estado=cb-editar-carne', 'legend:text("Forma de pagamento")'],
  ['nasce-console-carne', 'ficha.html?aba=assinatura&estado=cb-carne', '.cb-carne-acoes'],
  ['portal-plano', 'portal-escritorio.html?estado=cb-plano', '.cb-tab, .cb-cartoes'],
  ['portal-pagar', 'portal-escritorio.html?estado=cb-pagar', null],
  ['portal-atraso', 'portal-escritorio.html?estado=cb-atraso', '.cb-pt-atraso'],
  ['portal-carne', 'portal-escritorio.html?estado=cb-carne', '.cb-carne-pt'],
  ['index', 'index.html', null, true],
];
(async () => {
  const browser = await chromium.launch();
  const conf = [];
  for (const [nome, url, foco, soConferir] of casos) {
    if (filtro && !nome.includes(filtro)) continue;
    const a4 = /-a4\.html/.test(url);
    for (const tam of ['computador', 'celular']) {
      const vp = tam === 'computador' ? { width: 1440, height: 900 } : { width: 390, height: 844 };
      const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, reducedMotion: 'reduce', locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' });
      const page = await ctx.newPage();
      const erros = [];
      page.on('pageerror', e => erros.push(String(e)));
      await page.goto('file://' + path.join(dir, url.split('?')[0]) + (url.includes('?') ? '?' + url.split('?')[1] : ''));
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(400);
      const rolagem = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      const pequenos = await page.evaluate(() => [...document.querySelectorAll('a[href],button,input,select,textarea,summary')].filter(e => {
        const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false;
        if (getComputedStyle(e).visibility === 'hidden') return false;
        if (e.matches('input[type=checkbox],input[type=radio]')) return false;
        if (e.closest('.trilha') || (e.closest('p,td,dd,li,figcaption') && e.tagName === 'A' && !e.classList.contains('btn'))) return false;
        if (e.closest('td a')) return false;
        return r.height < 24 || r.width < 24 || (r.height < 44 && !e.classList.contains('btn-compacto'));
      }).map(e => e.tagName + ' ' + Math.round(e.getBoundingClientRect().height) + ' "' + (e.textContent || '').trim().slice(0, 30) + '"'));
      if (!soConferir) {
        const png = path.join(dir, `${nome}-${tam}.png`);
        if (foco) {
          const el = page.locator(foco + ' >> visible=true').first();
          await el.scrollIntoViewIfNeeded();
          await page.evaluate(m => window.scrollBy(0, -m), tam === 'computador' ? 220 : 120);
          await page.waitForTimeout(150);
          await page.screenshot({ path: png });
        } else if (a4 || tam === 'celular') {
          const h = await page.evaluate(() => document.documentElement.scrollHeight);
          if (tam === 'celular') { await page.setViewportSize({ width: vp.width, height: Math.min(h, 9000) }); await page.waitForTimeout(150); await page.screenshot({ path: png }); }
          else await page.screenshot({ path: png, fullPage: true });
        } else {
          await page.screenshot({ path: png });
        }
        await page.evaluate(() => window.scrollTo(0, 0));
      }
      let viol = [];
      try {
        const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
        viol = r.violations.map(v => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 2).map(n => n.target.join(' ')).join(' | ')}`);
      } catch (e) { viol = ['axe falhou: ' + e.message]; }
      conf.push({ nome, tam, rolagem, viol, erros, pequenos });
      console.log(`${nome} ${tam} rolagem=${rolagem} axe=${viol.length} pequenos=${pequenos.length}${viol.length ? '\n   ' + viol.join('\n   ') : ''}${pequenos.length ? '\n   ' + pequenos.join(' ; ') : ''}${erros.length ? '\n   JS: ' + erros.join(' ') : ''}`);
      await ctx.close();
    }
  }
  if (!filtro) fs.writeFileSync(path.join(dir, '_conferencia.json'), JSON.stringify({ capturas: conf, resumo: {
    capturas: conf.length, violacoes_axe: conf.reduce((s, c) => s + c.viol.length, 0), rolagem_lateral: conf.filter(c => c.rolagem > 0).length,
    erros_de_script: conf.reduce((s, c) => s + c.erros.length, 0), alvos_pequenos: conf.reduce((s, c) => s + c.pequenos.length, 0) } }, null, 1));
  await browser.close();
})();
