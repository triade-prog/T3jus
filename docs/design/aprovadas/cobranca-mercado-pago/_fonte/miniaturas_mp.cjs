// Miniatura da primeira folha de cada estado A4 (como no desenho aprovado). Uso: node miniaturas_mp.cjs <pasta-saida>
const { chromium } = require('playwright'); const path = require('path');
const dir = path.resolve(process.argv[2]);
const L = [['fatura-padrao','fatura-a4.html?estado=padrao'],['fatura-atraso','fatura-a4.html?estado=atraso'],['fatura-sem-endereco','fatura-a4.html?estado=sem-endereco'],
 ['fatura-carne','fatura-a4.html?estado=carne'],['fatura-sem-codigos','fatura-a4.html?estado=sem-codigos'],['fatura-cancelada','fatura-a4.html?estado=cancelada'],
 ['recibo-padrao','recibo-a4.html?estado=padrao'],['recibo-carne','recibo-a4.html?estado=carne'],
 ['carne-padrao','carne-a4.html?estado=padrao'],['carne-hoje','carne-a4.html?estado=hoje'],['carne-sem-codigos','carne-a4.html?estado=sem-codigos']];
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:1000,height:1200},deviceScaleFactor:520/794});const p=await c.newPage();
for(const [n,u] of L){await p.goto('file://'+path.join(dir,u.split('?')[0])+'?'+u.split('?')[1]);await p.evaluate(()=>document.fonts.ready);
await p.addStyleTag({content:'.dp-barra,.dp-var,.dp-aviso-tela{display:none!important}'});
await p.locator('#slot .dp-folha').first().screenshot({path:path.join(dir,n+'-miniatura.png')});}
await b.close();})();
