# Site comercial · Termos de uso e Política de privacidade · notas do desenho

> **Aprovado pela Carol em 29/11/2026, 19h32 (horário da Bahia)**, com a mensagem "aprovado", que vale para o texto (`PLANO.md`, seção 3), o desenho e todas as recomendações das perguntas abaixo e do plano (DC17). Programado em `sistema/apps/site` (F2.4): `src/documentos/<documento>/v1.md`, `src/lib/documentos.ts`, `src/components/Documento.astro` e `src/styles/termos.css`. No código saíram a faixa "Só no desenho" e as etiquetas, os pontos a confirmar foram preenchidos ou reescritos e as frases condicionadas cuja pendência não ficou pronta saíram (lista no histórico do painel, F2.4). Aqui ficam só as capturas da abertura; as demais, os PDFs de exemplo e as capturas da página inteira estão em `t3jus/telas/site-termos/desenho/` nos arquivos do projeto. `PLANO.md` e `REVISAO.md` são o plano-v2 e a revisão do texto.

Desenho para a Carol aprovar, feito em 29/11/2026 e refeito no mesmo dia com o texto final, depois da revisão: a seção 3 de `../plano-v2.md`, usada como está. Aqui vale a forma. Nada mudou em `sistema/apps/site`, nada foi publicado e nenhum repositório foi alterado.

## Como abrir

- `index.html`: a galeria, com as capturas no computador (1440 px) e no celular (390 px) lado a lado e as perguntas.
- `termos.html` e `privacidade.html`: as duas páginas inteiras, navegáveis (índice, âncoras, imprimir).
- `termos.html?de=convite`: como a página abre pelo link da tela Criar senha.
- `termos-v1.html` e `privacidade-v1.html`: como fica uma versão antiga depois que a versão 2 valer (datas de exemplo).
- `termos-exemplo-impressao.pdf` e `privacidade-exemplo-impressao.pdf`: o que sai do botão "Imprimir ou salvar em PDF".
- `_fonte/gerar.sh` refaz tudo: `montar.py` lê o texto do plano-v2 (ou `PLANO=<arquivo>`) e as peças do site (`site.css`, `paginas.css`, `Icones.astro`, sem mudança), `termos.css` tem só o que é destas páginas, `capturas.cjs` fotografa e confere, `webp.py` converte, `galeria.py` monta a galeria.

## O que foi reaproveitado do site

O topo, o rodapé, as fontes, os ícones, o logo oficial (`public/marca`, sem redesenho) e a abertura das páginas internas (campo vinho com corte, trilha, sobretítulo, título em Alegreya e fio âmbar), iguais aos de Como funciona e Para quem é. O topo encolhe e mostra a barra âmbar da leitura como no site no ar. O topo não ganha item novo nem marca página atual: Termos e Política não são páginas do menu. O topo segue o do site no ar sem "Preços"; quando a página de preços (F2.8) entrar, ele ganha o item como no desenho aprovado.

## Decisões de desenho

1. **Folha branca sobre o sal**, como na papelaria do Gabinete. A folha sobe por cima do corte vinho da abertura. A medida do texto é de no máximo 70 caracteres, em Poppins 16,5 px com entrelinha 1,75 no computador e 16 px no celular.
2. **Índice lateral no computador**, fixo ao rolar, com a seção lida marcada por um fio âmbar. Acima dele, a troca entre os dois documentos. Embaixo, imprimir e o endereço fixo da versão. Como pede o plano-v2, o link "Versões anteriores" só aparece a partir da versão 2; na versão 1, o registro de mudanças fica só no pé.
3. **Índice recolhível no celular**: uma barra branca que fica logo abaixo do topo e mostra o nome da seção que está sendo lida. Tocada, abre a lista com a seção atual marcada, os atalhos para imprimir e para o outro documento. Ao escolher uma seção, ela fecha sozinha.
4. **Cabeçalho do documento**: "Versão 1 · em vigor desde [data]", o número de seções e o tempo de leitura (cerca de 20 minutos nos Termos e 12 na Política), e dois botões: "Imprimir ou salvar em PDF" e o outro documento.
5. **Resumo** no campo âmbar claro (#F2CDB3, texto tinta), com marcas de conferido. Nos Termos ele vem antes da seção 1, como no plano; na Política é a própria seção 1.
6. **Seções numeradas com o número dentro do disco âmbar** (o recurso de "número dentro do círculo" do Gabinete). Cada item (5.1, 5.2...) tem o próprio número como link.
7. **Âncoras**: cada seção tem endereço curto e legível (`/termos#teste-gratis`, `/privacidade#cookies`) e cada item usa o número (`/termos#5.3`). O elo ao lado do título copia o link e avisa "Link da seção copiado". As remissões do texto ("seção 13", "seção 4.10", "Termos de uso (seção 10)") viram links. Como o Portal vai apontar para a versão fixa (`/termos/v1#5.3`), a numeração não quebra quando a versão 2 vier.
8. **Teste grátis**: a seção 5 ganha, logo depois do item 5.1, uma linha do tempo com os 5 momentos (dias 1 a 7, só consulta a partir do 8º dia, 30 dias para baixar, 12 meses guardados, apagados), na sequência de tons vinho para âmbar, e a frase "Assinou? O Portal volta a funcionar por inteiro na hora". O passo do encerramento ("em até 30 dias depois do 7º dia") leva a mesma marca de P12 que o item 5.4 e sai junto com ele. A legenda diz que o texto vale mais do que a imagem (pergunta 1).
9. **Tabelas da Política**: no computador, tabela com cabeçalho e linhas alternadas. No celular, cada linha vira um cartão com o "Quem" no alto e os rótulos acima de cada valor, sem rolagem lateral.
10. **Campos a confirmar** aparecem como etiqueta âmbar com borda tracejada vinho, ícone de alerta e "A confirmar:", inclusive no topo da página (data), no texto (razão social, CNPJ, endereço, encarregado, prazos) e no rodapé (no fundo vinho, a mesma etiqueta em contorno). São 19 nos Termos e 26 na Política. No código, a montagem da página deve falhar se sobrar algum "[A CONFIRMAR".
10a. **Frases condicionadas** ([CONDICIONADO: Pn] no plano, 19 no total: 13 nos Termos e 6 na Política) têm outra marca, para não confundir com o que falta preencher: uma pílula branca com borda tracejada vinho-2 (#87335B), ícone de relógio e "Só entra se Pn ficar pronto", seguida do trecho que depende da pendência, em fundo sal com sublinhado tracejado. Quando a marca abre o item (4.8, 4.9, 5.4, 10.7, a linha da tabela), o trecho vai até o fim do item; no meio de um item, vai até o fim da frase; no 13.5 há duas marcas na mesma frase, cada uma com o seu pedaço; no 10.10, o trecho vai até o fim do item (as duas frases dependem de P4); na Política 13, o parágrafo e a lista inteiros dependem de P13; na linha do Vercel (P9), a marca vem depois do trecho e vale para ele. Na tabela de fornecedores, só a célula do Banco Inter está marcada, mas a linha inteira sai sem P16. Essa leitura dos limites é minha; o revisor do texto confere.
10b. **A faixa do desenho** (só no desenho, não vai ao ar) conta as duas coisas em cada página: pontos a confirmar e frases condicionadas, com uma amostra de cada marca. No código, a frase condicionada entra ou sai inteira conforme a pendência; nenhuma marca vai ao ar.
11. **Pé do documento**: o registro de mudanças (versão, em vigor desde, o que mudou, link "Ler a versão 1"), o cartão com os dados da empresa (razão social, CNPJ, endereço, contato, encarregado, endereço desta versão) e um convite para ler o outro documento.
12. **Versões antigas**: `/termos/v1` mostra o mesmo texto. Enquanto a versão 1 for a atual, não há aviso. Quando a versão 2 valer, a v1 mostra as datas em que valeu e um aviso âmbar "Esta é uma versão antiga, guardada como foi publicada. Ela não vale mais", com o link para a versão em vigor. No desenho, o link "Ler a versão 1" do registro leva a esse estado futuro, para você ver como fica.
13. **Rodapé**: na coluna Contato, "Termos de uso" e "Política de privacidade" passam a ser links, e o "em preparação" sai. O documento aberto fica sublinhado em âmbar. Os dados da empresa entram na linha de baixo, como no desenho de preços.
14. **Chegada pelo convite**: a tela Criar senha abre o link em nova aba. Com `?de=convite`, a página mostra no topo "Você abriu este texto pelo convite do T3jus. Ele está numa aba nova: o convite continua aberto na aba anterior". A tela Criar senha não muda, só o endereço do link (pergunta 2).
15. **Impressão e PDF**: o botão usa a impressão do navegador com uma folha própria: símbolo do T3jus em vinho (a versão toda em vinho, como manda a IDENTIDADE para impressão), o endereço da versão, título, versão e data, o texto inteiro, sem topo, índice, botões nem rodapé, e no pé "Versão 1 · em vigor desde... · t3jus.pro/termos/v1".
16. **Ícones novos**, no mesmo traço: elo (link da seção), impressora e seta para baixo (abrir o índice). Os demais vêm de `Icones.astro`.

## Perguntas para a Carol

1. **A linha do tempo do teste grátis fica dentro dos Termos?**
   Recomendo que sim, logo depois do item 5.1, com a frase "O texto desta seção vale mais do que a imagem". Ela só repete o texto. Se o advogado revisor preferir texto puro, ela sai sem mudar mais nada.

2. **O link do convite (Criar senha) abre `/termos` ou a versão fixa?**
   Recomendo a versão fixa que o convite já vai receber do servidor com P1 (`t3jus.pro/termos/v1?de=convite` e `/privacidade/v1?de=convite`), a mesma gravada no aceite. Assim quem aceita lê exatamente o texto registrado, mesmo que uma versão nova saia no meio do caminho. A caixa passa a dizer "Li e aceito os Termos de uso e li a Política de privacidade" (P8). O rodapé da tela de entrar pode seguir em `/termos`.

3. **Mostramos o aviso "Você abriu este texto pelo convite"?**
   Recomendo que sim. A página abre em nova aba, e quem não está acostumado acha que perdeu o convite. O aviso só aparece com `?de=convite`.

4. **Onde ficam os dois links no rodapé?**
   Recomendo na coluna Contato, onde a Política já está, com os dados da empresa na linha de baixo de todas as páginas. É a menor mudança no rodapé aprovado.

5. **"Baixar" é a impressão do navegador ou um PDF gerado por nós?**
   Recomendo o botão "Imprimir ou salvar em PDF", com a impressão do navegador e a folha própria. Fica sempre igual à página, e não há arquivo para gerar e manter a cada versão. O exemplo está nos dois PDFs desta pasta.

6. **A data de vigor vai por extenso?**
   Recomendo por extenso ("em vigor desde 5 de dezembro de 2026"), no topo e no registro de mudanças, como num documento formal.

## Para quem programar (não são perguntas)

- O texto vem de um arquivo por versão (Markdown com `versao` e `vigencia`), como diz o plano. As âncoras das seções ficam fixas no arquivo, não saem do título.
- A montagem falha se sobrar "[A CONFIRMAR" em qualquer versão publicada.
- `privacidadePronta` em `config.ts` liga os links do rodapé; com ele `false`, o rodapé continua como hoje.
- No celular, os links do rodapé e da trilha passam a ter 44 px de alvo (hoje são 40 e 21 px), como o desenho de preços já pedia.
- O índice e a marcação da seção lida usam um script pequeno; sem script, o índice continua funcionando como lista de links (o do celular abre e fecha pelo próprio `details`).

## Conferência

- **axe-core 4.10.2** (WCAG 2.0, 2.1 e 2.2, A e AA) em 10 estados, em 1440 e 390 px, refeita com o texto final: as duas páginas (com as frases condicionadas), o índice aberto no celular, a chegada pelo convite e a versão antiga. **Nenhuma violação.** Resultado em `_conferencia.json`.
- **Rolagem lateral:** 0 px em todos os estados.
- **Toque:** nenhum alvo abaixo de 44 px no celular (links dentro de frase contam pela linha, WCAG 2.5.8).
- **Contraste:** só os pares da IDENTIDADE e do Gabinete (a pílula condicionada é #87335B sobre branco, 7,9:1). Nenhum âmbar como texto sobre fundo claro, nenhum texto branco sobre âmbar, #AC788D só em borda e ícone.
- **Erros de script:** nenhum.
- **Capturas** com deviceScaleFactor 2 e "menos movimento". As páginas inteiras passam do limite do WebP (16.383 px) e foram reduzidas; para ler, abra os HTML.
- **Sem travessão** nos textos do desenho.
