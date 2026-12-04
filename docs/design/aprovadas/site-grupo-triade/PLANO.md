# Plano: mostrar que o T3jus é uma empresa do Grupo Tríade

Pedido da Carol (04/12/2026, 19h05 em Brasília): "Consegue incluir no [site] do t3jus que é uma empresa do https://www.grouptriade.com.br/?"

Leitura adotada: o site comercial `t3jus.pro` (e talvez o Portal e o Console) passa a dizer que o T3jus é uma empresa do Grupo Tríade, com link para o site do grupo.

## O que o site do grupo mostra (lido em 04/12/2026)

- Título da página: "TRÍADE - Estruturação e Inteligência Operacional". O site chama a marca de "Tríade" (rodapé: "© 2026 Tríade"); o domínio é `grouptriade.com.br`.
- Logo: "TRÍADE" em letras brancas, com o A trocado por uma seta/triângulo laranja (`#FF6600` aprox.), sobre fundo preto. Ícone: a seta preta sobre quadrado laranja. Cópias em `referencia/`.
- Fundo escuro, laranja de destaque. Nada disso combina com o vinho/âmbar do T3jus, então o logo do grupo só entra pequeno e, se entrar, sem recolorir (marca de terceiro não se redesenha).

## Onde entra

1. **Site comercial, rodapé (`sistema/apps/site/src/components/Rodape.astro`)**: uma linha na faixa de baixo (`.pe`), junto do "© 2026 T3jus": "Uma empresa do Grupo Tríade", com link para `https://www.grouptriade.com.br/` (abre em nova aba, `rel="noopener"`). Aparece em todas as páginas, porque o rodapé é comum. Nenhuma mudança no logo do T3jus.
   - Opção A: só texto (sal sobre vinho, como o resto da faixa). Mais sóbria, segue a identidade.
   - Opção B: texto + logo do grupo pequeno (altura ~16 px), na versão branca/laranja original, sobre o vinho.
2. **Termos de uso e Política de privacidade**: não mexer agora. Quem responde pelos dados é a empresa do CNPJ que já está no rodapé; dizer "Grupo Tríade" ali teria efeito jurídico. Fica como pergunta.
3. **Portal e Console**: proposta opcional, uma linha discreta "Uma empresa do Grupo Tríade" só na tela de Entrar (embaixo do cartão). Não na moldura interna, para não pesar o dia a dia do escritório. Fica como pergunta, desenhada para a Carol ver.

## Perguntas para a Carol

1. O nome é "Grupo Tríade" ou só "Tríade" ("Uma empresa Tríade")? O site do grupo usa "Tríade"; o domínio diz "group".
2. Opção A (só texto) ou B (com o logo do grupo)?
3. Também na tela de Entrar do Portal e do Console?

## Ideia e painel

- Nova ideia no `IDEIAS.md`, seção 9: **SC-08** "O site diz que o T3jus é uma empresa do Grupo Tríade, com link para o site do grupo" (contagem da seção 9 passa a 8; total 149). Se a Carol quiser no Portal/Console, a ideia cita os dois.
- Item novo no painel com desenho (D-próximo) e entrega (F2-próximo), refs SC-08.

## Programação (depois da aprovação)

- Só HTML/CSS no `Rodape.astro` (e no CSS do site). Se for a opção B, logo do grupo em `public/marca/grupo-triade.png` (ou SVG), com `alt="Grupo Tríade"`, `width/height` fixos, `loading="lazy"`.
- Testes: conferir com `conferir-site.mjs` / build do Astro que o link aparece em todas as páginas; contraste AA do texto na faixa (sal sobre vinho já é 8,7:1+).
- Sem migration, sem função publicada. Publicação: a Vercel publica o site ao mesclar.
- Cópia do desenho aprovado em `docs/design/aprovadas/site-grupo-triade/`.

## Riscos

- Logo laranja do grupo pode brigar com o vinho; por isso a opção A é a recomendada.
- Se o grupo mudar o logo ou o domínio, o link quebra; o link aponta para a raiz do domínio, que é o mais estável.
