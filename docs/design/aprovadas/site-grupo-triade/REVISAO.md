# Revisão do plano: "o T3jus é uma empresa do Grupo Tríade"

Revisão independente de `plano.md` (04/12/2026), feita com o código em `/home/user/t3jus` aberto. Nada foi alterado no repositório.

## 1. Leitura do pedido

A leitura está certa: a Carol falou do **site**, e o lugar natural é o rodapé do `t3jus.pro`. O plano faz bem em não mexer no logo do T3jus e em deixar Portal e Console como pergunta.

O plano não traz uma informação que está no próprio repositório e reforça a proposta. O grupo já aparece nos documentos: o T3jus herdou a fundação do **TRÍADE Condo** (DC4, DC5, DC6), e o repositório fica na organização `triade-prog`. A **DC6** diz textualmente "nada do domínio do condomínio **nem a identidade visual da TRÍADE**". Isso decide a pergunta 2 a favor da opção A (só texto). A opção B iria contra uma decisão fechada. Se a Carol ainda quiser o logo, a DC6 precisa ser revista primeiro.

## 2. Lugar escolhido

**O rodapé é comum a todas as páginas?** Sim, mas porque cada página importa o componente, e não pela moldura. `Base.astro` não inclui o `Rodape`. As quatro páginas que existem hoje (`index`, `como-funciona`, `para-quem-e`, `demonstracao`) importam `Rodape.astro` uma por uma. A página `/precos` (SC-07, desenho aprovado em D44) ainda não existe. Quem for construí-la precisa importar o rodapé. Uma página nova que esqueça o import fica sem a linha do grupo. Por isso o teste deve conferir a linha página por página (ver item 8).

**Onde, dentro do rodapé.** A faixa `.pe` hoje tem dois itens com `justify-content: space-between` ("© 2026 T3jus" e "Servidores no Brasil · São Paulo"), mais a linha da empresa em largura total. Um terceiro `<span>` solto muda a distribuição no computador e no celular. Há duas saídas melhores:
- (recomendada) juntar ao mesmo `<span>`: "© 2026 T3jus · Uma empresa do Grupo Tríade". A faixa mantém o equilíbrio, e a afirmação fica colada à marca;
- (alternativa, mais visível) uma linha curta embaixo do texto `.sobre-t` da primeira coluna, ao lado do logo do T3jus. A faixa `.pe` fica só com os dados legais.

**Portal e Console (tela de Entrar).** O plano diz "embaixo do cartão", mas a tela de Entrar dos dois sistemas é uma moldura única, `packages/ui/src/TelaAcesso.tsx`, aprovada em `docs/design/aprovadas/entrar.html`. Essa moldura já tem um rodapé no lado vinho, `.ac-rodape-m` ("© 2026 T3jus · {endereço}"), que fica **escondido no celular** (`display: none` em `acesso.css`, por volta da linha 624). Uma linha "embaixo do cartão" seria um elemento novo no lado claro e mudaria um desenho aprovado. Se a Carol quiser, o certo é acrescentar à `.ac-rodape-m` existente, sabendo que no celular não aparece. Minha recomendação é **não pôr** no Portal nem no Console. O pedido foi para o site. Quem entra no Portal já é cliente. O Console é interno e não precisa disso. A pergunta 3 pode ir para a Carol com "não" como resposta recomendada.

**Outros lugares conferidos:**
- **E-mails** (`supabase/functions/_shared/email.ts` e `supabase/templates/*.html`): o rodapé diz "T3jus · Sistema Jurídico · t3jus.pro". Não mexer. São mensagens de serviço, e uma linha a mais não ajuda.
- **Metadados** (`Base.astro`): `og:site_name`, título e descrição continuam só T3jus. Pôr o grupo ali dilui a busca pelo produto.
- **Dados estruturados** (`index.astro`, `Organization`): dá para acrescentar `"parentOrganization": {"@type": "Organization", "name": "Tríade", "url": "https://www.grouptriade.com.br/"}`. Isso declara o vínculo aos buscadores de forma correta. Faça **só se** a Carol confirmar que o vínculo é formal (ver item 5). Se entrar, a entrega cita também SC-06.
- **Termos e privacidade**: a página ainda não existe (`privacidadePronta = false`; F2.4 pendente, "revisados por profissional"). Ver item 5.

## 3. Texto

"Uma empresa do Grupo Tríade" é curto, claro e segue o tom do site. Pontos a acertar:
- **Nome.** O site do grupo escreve "TRÍADE" no logo e no título e "© 2026 Tríade" no rodapé. O repositório usa "TRÍADE Condo". "Group" só aparece no domínio. A pergunta 1 é necessária. Ao fazê-la, mostre as duas grafias em uso ("Tríade" e "TRÍADE") e sugira "Grupo Tríade", com acento, em caixa normal, como o resto do rodapé.
- **Texto do link.** Ponha o link só em "Grupo Tríade", não na frase inteira. O nome acessível fica igual ao destino.
- A prévia para a Carol deve mostrar a frase exata e as duas posições (faixa `.pe` ou coluna da marca).

## 4. Marca de terceiro

O plano acerta: sem recolorir e, de preferência, sem logo. Somo três pontos:
- a DC6 (item 1) já afasta a identidade visual da TRÍADE;
- o laranja `#FF6600` sobre o vinho-escuro do rodapé (`#4F1D35`) dá só **4,59:1** e briga com a paleta vinho/âmbar;
- se a opção B for escolhida mesmo assim, use o **arquivo oficial fornecido pelo grupo** (de preferência SVG), com autorização, e não o PNG baixado do site (`logo-B5NAR3RP.png`, nome com hash de build, que pode mudar).

## 5. Efeitos jurídicos e LGPD

- **A afirmação precisa ser verdadeira.** O rodapé já identifica quem responde pelo T3jus: "CAROLINA SOARES SANTANA · CNPJ 60.814.144/0001-03". Dizer "uma empresa do Grupo Tríade" é afirmação pública de vínculo societário. Em publicidade, a afirmação precisa corresponder à realidade (CDC, art. 37). Em grupo societário de verdade, as demais empresas podem responder de forma subsidiária perante o consumidor (CDC, art. 28, § 2º). A Carol deve confirmar que o vínculo existe nesses termos. Se for só uma marca guarda-chuva, sem relação societária, prefira algo como "Parte do Grupo Tríade" ou "Do Grupo Tríade". A redação final é dela, e o plano deve registrar a pergunta.
- **Termos e privacidade (F2.4).** Concordo em não mexer agora. Não deixe isso só como "pergunta", porém: acrescente uma nota ao item **F2.4** do painel para o profissional que vai revisar a política. Ele precisa saber (a) se a política deve citar o grupo e (b) se há ou haverá **compartilhamento de dados com outras empresas do grupo**. Pela LGPD (art. 9º, V), compartilhamento precisa estar informado. Se não houver, vale dizer isso na política.
- **O link em si** não envia dado pessoal. A política de referência padrão do navegador (`strict-origin-when-cross-origin`) passa só a origem `https://t3jus.pro`. Não é preciso nada além disso.

## 6. Acessibilidade

- **Contraste.** O plano diz "sal sobre vinho, 8,7:1+", mas o fundo do rodapé é `--vinho-escuro` (`#4F1D35`) e o texto da `.pe` é `--ambar-3` (`#F2CDB3`), o que dá **9,08:1**. A conclusão (AA folgado) continua valendo; corrija o dado no plano.
- **Link distinguível.** Na `.pe`, o texto tem todo a mesma cor. Um link da mesma cor sem sublinhado falha o critério 1.4.1 do WCAG (uso de cor). O link deve vir **sublinhado sempre**, não só no hover, que é como o `.grade-r a` faz hoje. A regra `.rodape .grade-r a` não pega a `.pe`, então é preciso uma regra própria.
- **Foco.** `.rodape :focus-visible` já usa contorno âmbar-3. O link herda isso, então basta conferir na captura.
- **Alvo de toque.** Na `.pe` não há `min-height`. Um link isolado de 14 px fica abaixo dos 24×24 px do critério 2.5.8 (WCAG 2.2), a menos que esteja dentro de uma frase (exceção de texto corrido). Junto do "© 2026 T3jus", é texto corrido, mas dê `display: inline-flex; min-height: 40px; align-items: center` ao link, igual aos links do rodapé, para manter o padrão do site no celular.
- **Nova aba.** O site hoje **não abre nenhum link em nova aba** (não há `target=` em `src/`). Minha recomendação é seguir o padrão e abrir na mesma aba (técnica G200 do WCAG). Se a Carol preferir nova aba, ela precisa ser **avisada**: ícone de seta junto do link e texto escondido "(abre em nova aba)" para leitor de tela. Use o `<svg>` do `Icones.astro`, criando um `#i-externo` se ainda não existir.

## 7. SEO (`rel`)

- `rel="noopener"` é inofensivo, mas desnecessário: navegadores atuais já aplicam isso com `target="_blank"`. Sem nova aba, não precisa de `rel`.
- **Não use** `nofollow` nem `sponsored`. O link não é pago, é entre empresas ligadas, e um link normal é o correto. Um link no rodapé de todas as páginas para a empresa-mãe é prática comum e não traz risco.
- Aponte para `https://www.grouptriade.com.br/`, a raiz, como o plano propõe, sem parâmetros de rastreio (UTM). Se o grupo quiser medir as visitas vindas do T3jus, isso é decisão da Carol.
- O sinal semântico mais útil para buscadores é o `parentOrganization` no JSON-LD (item 2), se o vínculo for formal.

## 8. Ideia SC-08, contagem e painel

- **SC-08 na seção 9, depois da SC-07**: está certo. A contagem vai de 7 para 8 na seção 9 e de **148 para 149** no total, conferido na tabela "Contagem" do `IDEIAS.md`.
- **Faltou:** o parágrafo de abertura do `IDEIAS.md` (linha 5) registra de onde veio cada ideia avulsa ("SC-07 (página de planos e preços)… em 27/11/2026"). Acrescente lá: "SC-08 (o T3jus como empresa do Grupo Tríade) a Carol pediu em 04/12/2026".
- **Texto da ideia.** Escreva a ideia sem depender da resposta sobre o Portal e o Console, para não reescrevê-la depois. Sugestão: "O site diz, em todas as páginas, que o T3jus é uma empresa do Grupo Tríade, com link para o site do grupo (Carol, 04/12/2026) | [V1]".
- **Painel.** "D-próximo" e "F2-próximo" são **D45** e **F2.12** (hoje os últimos são D44 e F2.11). Ambos com refs SC-08, e com SC-06 também se o JSON-LD entrar. A ideia entra no `IDEIAS.md` no commit do desenho (D45). A entrega F2.12 vem depois, com evidência, linha nova de histórico (`painel.py novo-historico`) e `painel.py conferir`, como manda o `CLAUDE.md`.
- **Desenho aprovado.** A mudança altera o rodapé que está em `docs/design/aprovadas/site-comercial/`. A cópia nova em `aprovadas/site-grupo-triade/` está certa. Registre no LEIA-ME/NOTAS dela que ela **substitui** o rodapé do `site-comercial` nesse ponto, e o mesmo para `entrar.html`, se o Portal e o Console entrarem.

## 9. Testes e o que falta no plano

1. `scripts/conferir-site.mjs` hoje só roda o axe, procura rolagem lateral e erros no console das 4 páginas. Ele **não confere conteúdo**. Acrescente uma verificação de que cada página tem `a[href="https://www.grouptriade.com.br/"]` dentro de `footer.rodape`, e inclua `/precos` na lista `paginas` quando essa página existir.
2. Capturas no computador (1440) e no celular (390) do rodapé com a linha nova. Confira a quebra da `.pe` em 390 px.
3. Se a tela de Entrar do Portal/Console for alterada, atualize os testes e2e dela e a cópia aprovada de `entrar.html`.
4. Fora do escopo, só como observação: `TelaAcesso.tsx` traz "© 2026" fixo no código. No rodapé do site, o ano é calculado.

## Veredito

**Aprovar com ajustes:**

1. Recomendar a opção A (só texto) citando a DC6 ("nem a identidade visual da TRÍADE"). A opção B só depois de rever a DC6 e com arquivo oficial e autorização do grupo.
2. Pôr a frase no mesmo `<span>` do "© {ano} T3jus" (ou, como alternativa, embaixo do `.sobre-t`), em vez de um terceiro item solto na `.pe`.
3. Link só em "Grupo Tríade", sempre sublinhado, com alvo mínimo igual ao dos links do rodapé. Abrir na mesma aba, como o resto do site. Se for nova aba, com ícone e aviso "(abre em nova aba)". Sem `nofollow`/`sponsored`.
4. Corrigir o dado de contraste para âmbar-3 sobre vinho-escuro, 9,08:1.
5. Acrescentar à pergunta 1 a confirmação de que o vínculo societário é real e a grafia ("Tríade"/"TRÍADE"). Se for real, oferecer `parentOrganization` no JSON-LD do Início.
6. Em vez de só "pergunta", pôr nota no F2.4 para o revisor da política: citar ou não o grupo, e compartilhamento de dados entre empresas do grupo (LGPD, art. 9º, V).
7. Portal/Console: corrigir a descrição (a moldura é a `TelaAcesso`, com `.ac-rodape-m` escondido no celular, em desenho aprovado). Recomendar "não" à Carol.
8. `IDEIAS.md`: SC-08 com texto que não depende do Portal/Console, contagem 8/149, e a menção no parágrafo de abertura. Painel: D45 e F2.12.
9. Testes: o `conferir-site.mjs` passa a conferir o link em cada página, com `/precos` incluída quando existir, e com capturas em 1440 e 390.
