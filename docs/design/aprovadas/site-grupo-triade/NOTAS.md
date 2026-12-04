# Rodapé do site: "Uma empresa do Grupo Tríade" (desenho para aprovação)

Desenho feito sobre uma cópia do site, fora do repositório. Nada foi alterado em `/home/user/t3jus`.

## O que muda

- Só a faixa de baixo do rodapé (`.pe`), em todas as páginas que importam `Rodape.astro`. O primeiro item passa de "© 2026 T3jus" para **"© 2026 T3jus · Uma empresa do Grupo Tríade"**, no mesmo `<span>`, então a faixa continua com dois itens e a linha da empresa embaixo.
- Só "Grupo Tríade" é link, para `https://www.grouptriade.com.br/`, na mesma aba (como o resto do site), sem `rel`, sem `nofollow`, sem UTM.
- Só texto: sem logo da TRÍADE (DC6). O logo do T3jus e as colunas de cima não mudam.
- Nada muda na tela de Entrar do Portal e do Console, nos e-mails nem nos metadados.
- Arquivos: `rodape-proposto.astro` (componente inteiro, mudam o comentário e o primeiro `<span>` da `.pe`) e `rodape-proposto.css` (três regras novas em `site.css`).

## Acessibilidade

- **Contraste** (cores do `site.css`, fundo `.rodape` = `--vinho-escuro` #4F1D35):
  texto e link em `--ambar-3` #F2CDB3 = **9,08:1**; link no hover em `--sal` #F1E6DF = **10,98:1**. AA e AAA folgados.
- **Link distinguível sem cor:** sublinhado sempre (1 px, 2 px no hover), porque tem a mesma cor do texto ao redor.
- **Foco:** herda o contorno âmbar-3 de 3 px do rodapé (`.rodape :focus-visible`), com `outline-offset:0` para não encostar em "do" (ver `rodape-foco.png`).
- **Alvo de toque:** 91 × 43 px no computador e no celular (medido no Playwright), maior que os 24 px do WCAG 2.5.8 e perto dos 40 px dos outros links do rodapé, sem aumentar a altura da faixa.
- **Celular (390 px):** a frase cabe numa linha só; a ordem fica "© … Grupo Tríade", "Servidores no Brasil · São Paulo", dados da empresa.

## Como as capturas foram feitas

Não havia `node_modules` para o build do Astro. Por isso o rodapé foi renderizado numa página HTML com o markup do componente proposto (ano 2026, política "em preparação") e o CSS real (`site.css` + `paginas.css`, fontes do próprio site). Capturas com Playwright/Chromium, deviceScaleFactor 2: `rodape-computador.png` (1366), `rodape-celular.png` (390), `rodape-foco.png` (foco pelo Tab, 1366).

## Perguntas para a Carol

1. **Nome:** "Grupo Tríade" (proposto, com acento e em caixa normal como o resto do rodapé) ou só "Tríade"? O site do grupo usa "TRÍADE" no logo e "Tríade" no rodapé.
2. **Vínculo:** o T3jus faz parte de um grupo societário de verdade com a Tríade? A frase é uma afirmação pública (CDC, art. 37) e, num grupo de fato, as empresas podem responder de forma subsidiária (CDC, art. 28, § 2º). Se for só uma marca guarda-chuva, sugerimos "Do Grupo Tríade" ou "Parte do Grupo Tríade". Se o vínculo for formal, dá para declarar `parentOrganization` no JSON-LD do Início.
3. Confirmar: nada na tela de Entrar do Portal e do Console (recomendação: não).

## Aprovação

Aprovado pela Carol em 04/12/2026, 19h24 (Brasília), com "Grupo Tríade". Só texto, nada na tela de Entrar do Portal e do Console. O `parentOrganization` no JSON-LD fica de fora até a Carol confirmar o vínculo formal.

No painel, o desenho é o D48, a entrega o F2.31 e a pendência da Política o F2.32 (a revisão citava D45 e F2.12, que já estavam em uso).
