// Capturas do desenho de Termos de uso e Política de privacidade (1440 e 390 px, deviceScaleFactor 2)
// e conferência: axe-core (WCAG 2.0, 2.1 e 2.2, A e AA) se houver, rolagem lateral, alvos menores que 44 px no celular.
// Uso: node capturas.cjs <pasta-do-desenho> <pasta-png-temporaria>   (AXE=<caminho do axe.min.js>, opcional)
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const dir = path.resolve(process.argv[2] || '..');
const tmp = path.resolve(process.argv[3] || path.join(dir, '_png'));
fs.mkdirSync(tmp, { recursive: true });
const AXE = process.env.AXE || '';
const axeSrc = AXE && fs.existsSync(AXE) ? fs.readFileSync(AXE, 'utf8') : null;
const res = [];
const TAM = { computador: { width: 1440, height: 900 }, celular: { width: 390, height: 844 } };

async function conferir(page, estado, tam) {
  const r0 = await page.evaluate((tam) => {
    const de = document.documentElement;
    const pequenos = [...document.querySelectorAll('a[href],button,summary')].filter((e) => {
      const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false;
      if (e.matches('.pular') || e.closest('[hidden],.so-imp')) return false;
      const st = getComputedStyle(e); if (st.visibility === 'hidden' || st.display === 'none') return false;
      if (e.tagName === 'A' && st.display === 'inline') return false; // link dentro de frase (WCAG 2.5.8)
      return tam === 'celular' && r.height < 44;
    }).map((e) => e.tagName + ' ' + Math.round(e.getBoundingClientRect().height) + ' "' + (e.textContent || '').trim().slice(0, 30) + '"');
    return { rolagem: de.scrollWidth - de.clientWidth, pequenos };
  }, tam);
  let viol = [];
  if (axeSrc) {
    if (!(await page.evaluate(() => !!window.axe))) await page.addScriptTag({ content: axeSrc });
    const r = await page.evaluate(async () => await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } }));
    viol = r.violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
  }
  res.push({ estado, tam, ...r0, axe: axeSrc ? viol : 'sem axe' });
  console.log(`${tam} ${estado}: rolagem=${r0.rolagem} axe=${axeSrc ? viol.length : '-'} pequenos=${r0.pequenos.length}${viol.length ? '\n  ' + viol.join('\n  ') : ''}${r0.pequenos.length ? '\n  ' + r0.pequenos.join(' ; ') : ''}`);
}

async function abrir(browser, tam, arq, opts = {}) {
  const ctx = await browser.newContext({ viewport: TAM[tam], deviceScaleFactor: 2, reducedMotion: 'reduce', locale: 'pt-BR' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('ERRO de script', arq, e.message));
  await page.goto('file://' + path.join(dir, arq));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
  return { ctx, page };
}

async function ir(page, sel, folga) {
  await page.evaluate(([sel, folga]) => { const e = document.querySelector(sel); scrollTo(0, e.getBoundingClientRect().top + scrollY - folga); dispatchEvent(new Event('scroll')); }, [sel, folga]);
  await page.waitForTimeout(250);
}

(async () => {
  const browser = await chromium.launch();
  const foto = async (page, nome, full = false) => { await page.screenshot({ path: path.join(tmp, nome + '.png'), fullPage: full }); };
  for (const tam of ['computador', 'celular']) {
    const cel = tam === 'celular';
    for (const doc of ['termos', 'privacidade']) {
      const { ctx, page } = await abrir(browser, tam, doc + '.html');
      await conferir(page, doc, tam);
      await foto(page, `${doc}-abertura-${tam}`);
      await foto(page, `${doc}-completa-${tam}`, true);
      // no meio da leitura
      const alvo = doc === 'termos' ? '#teste-gratis' : '#dados-do-t3jus';
      await ir(page, alvo, cel ? 130 : 100);
      if (!cel) { await page.hover(alvo + ' .sec-t h2'); }
      await foto(page, `${doc}-leitura-${tam}`);
      if (doc === 'termos') {
        // link da seção copiado
        await page.click('#teste-gratis .ancora');
        await page.waitForTimeout(250);
        await ir(page, '#teste-gratis', cel ? 130 : 100);
        await foto(page, `termos-link-copiado-${tam}`);
        await page.evaluate(() => document.querySelector('.copiado').classList.remove('mostra'));
      }
      // frases condicionadas a uma pendência (Pn) e pontos a confirmar
      await ir(page, doc === 'termos' ? '[id="4.8"]' : '#seus-direitos .marcas', cel ? 130 : 100);
      await foto(page, `${doc}-condicionadas-${tam}`);
      if (cel) {
        await ir(page, doc === 'termos' ? '#dados-pessoais' : '#compartilhamento', 130);
        await page.click('.indice-cel summary');
        await page.waitForTimeout(200);
        await conferir(page, doc + ' com o índice aberto', tam);
        await foto(page, `${doc}-indice-aberto-celular`);
        await page.click('.indice-cel summary');
      }
      // fim: registro de mudanças, dados da empresa e rodapé
      await ir(page, '#mudancas', cel ? 130 : 100);
      await foto(page, `${doc}-registro-${tam}`);
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      await page.waitForTimeout(250);
      await foto(page, `${doc}-rodape-${tam}`);
      await ctx.close();
    }
    // chegada pelo convite (Criar senha abre em nova aba)
    {
      const { ctx, page } = await abrir(browser, tam, 'termos.html');
      await page.goto('file://' + path.join(dir, 'termos.html') + '?de=convite');
      await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(150);
      await conferir(page, 'termos vindo do convite', tam);
      await foto(page, `termos-convite-${tam}`);
      await ctx.close();
    }
    // versão antiga guardada (quando houver a versão 2)
    {
      const { ctx, page } = await abrir(browser, tam, 'termos-v1.html');
      await conferir(page, 'termos v1 arquivada', tam);
      await foto(page, `termos-v1-arquivada-${tam}`);
      await ctx.close();
    }
  }
  // impressão e "salvar em PDF": como sai a folha A4 (largura de 794 px)
  {
    const ctx = await browser.newContext({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    for (const doc of ['termos', 'privacidade']) {
      await page.goto('file://' + path.join(dir, doc + '.html'));
      await page.evaluate(() => document.fonts.ready);
      await page.emulateMedia({ media: 'print' });
      await page.pdf({ path: path.join(dir, `${doc}-exemplo-impressao.pdf`), format: 'A4', printBackground: true });
      await page.addStyleTag({ content: 'body{padding:64px 60px!important}' }); // margem da folha, só na captura
      await page.waitForTimeout(150);
      await page.screenshot({ path: path.join(tmp, `${doc}-impressao.png`), clip: { x: 0, y: 0, width: 794, height: 1123 } });
      await page.emulateMedia({ media: 'screen' });
    }
    await ctx.close();
  }
  fs.writeFileSync(path.join(tmp, '_conferencia.json'), JSON.stringify(res, null, 1));
  await browser.close();
})();
