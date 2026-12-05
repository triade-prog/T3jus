# Contexto do projeto — T3jus

Resumo para quem continuar o trabalho (pessoa ou nova sessão do Claude). Atualizado em 17/11/2026 (horário de Brasília), com o passo 0 (fundação) construído e o passo 1 começado pelo servidor do Console.

## Onde está cada coisa

| O quê | Onde |
|---|---|
| Visão, público, primeira versão e plano de validação | `docs/01-ideias-e-direcionamento.md` |
| Funcionalidades de 12 sistemas jurídicos | `docs/02-pesquisa-12-sistemas.md` |
| Análise crítica, preços de concorrentes e próximos passos | `docs/03-analise-critica.md` |
| O que dois TCCs sobre escritórios de advocacia trazem ao T3jus | `docs/04-analise-tccs.md` |
| Todas as ideias, com código por seção | `IDEIAS.md` |
| Painel de execução (fases, entregas, testes, publicação, dependências, decisões, histórico) | `docs/painel/dados/` (montado por `docs/painel/painel.py`; ver `docs/painel/LEIA-ME.md`) |
| Código do sistema (como rodar, como a base funciona, tabela nova passo a passo) | `sistema/` e o `README.md` dele |
| CI (lint, tipos, testes, banco, ponta a ponta, painel, segredos) | `.github/workflows/ci.yml` |
| Instruções para toda sessão do Claude | `CLAUDE.md` |
| Prévia clicável para a advogada parceira e o script da planilha de respostas | `prototipo/` e `apps-script/` |

## Decisões fechadas

As mesmas decisões estão no painel de execução (DC1 a DC12). Mudar qualquer uma atualiza primeiro este arquivo e o painel.

- **DC1 · Três frentes** (Carol, 17/11/2026): o **Portal do advogado** (o app que o escritório usa), o **Console T3jus** (sistema interno da equipe) e o **site comercial** (divulgação e entrada de novos clientes, como o site do TRÍADE Condo). A Base comum são as regras que o Portal e o Console seguem por baixo; não é mais um sistema.
- **DC2 · O cliente é o escritório.** É a unidade que contrata e a unidade de separação dos dados: toda informação pertence a um escritório e nunca aparece em outro (PT-01). Uma pessoa pode ter vínculo com mais de um escritório (PT-22).
- **DC3 · Repositório privado** (Carol, 17/11/2026). O código e a arquitetura de segurança ficam fora do acesso público.
- **DC4 · Painel de execução e forma de trabalho iguais aos do TRÍADE Condo** (Carol, 17/11/2026): um JSON por registro em `docs/painel/dados/`, atualizado no mesmo commit de cada entrega, conferido pelo `painel.py` e pelo CI.
- **DC5 · Tecnologia igual à do TRÍADE Condo** (que veio do T-shirt Club): TypeScript em tudo; Next.js 16 + React 19 + Tailwind 4 nas telas; Supabase (PostgreSQL 17, região São Paulo `sa-east-1`) com Edge Functions (Deno + Hono) como servidor; monorepo pnpm com `apps/` e `packages/` (`domain`, `ui`, `servidor`); testes com Vitest, pgTAP e Playwright com axe; publicação na Vercel. Atende PT-05, PT-06 e PT-16.
- **DC6 · Do TRÍADE Condo vem só a fundação genérica** (o passo 0 dele, de 16/10/2026, com as correções genéricas feitas depois): acesso só pelo servidor, isolamento por escritório, permissões, histórico só de inserção, guardião de transições, controle de versão, relógio da aplicação, dinheiro em centavos, login, cabeçalhos de segurança e CI. "Condomínio" virou "escritório" e "síndico" virou "sócio". Nada do domínio do condomínio (WhatsApp, portaria, comunicados, preços) nem a identidade visual da TRÍADE.
- **DC7 · Ordem de construção por dependência, começando pequeno** (revista pela Carol em 17/11/2026): fechar a Fundação (F0) → Design do frontend (fase D: cada tela desenhada e aprovada antes do código) → passo 1, o Console com a parte de Clientes, que cadastra o escritório e cria o acesso do sócio ao Portal → toda a estrutura do Portal do advogado, em áreas → site comercial (depende do logo, E3). O T3jus ainda não validou o público (ver `docs/03`), então cada peça de negócio entra depois do que os pilotos mostrarem.
- **DC8 · Quadro de permissões e fluxos detalhados só quando houver funcionalidade pronta para eles.** A fundação traz o mecanismo de permissão (pessoa + função + escritório + ação, negar por padrão), não a tabela completa de quem pode o quê.
- **DC9 · Rastreio até a ideia.** O `IDEIAS.md` é a fonte única. Cada entrega do painel cita em `refs` os códigos das ideias que atende; cada regra vira teste automático com o código da ideia no nome.
- **DC10 · Identidade visual** (Carol, 17/11/2026). Vinho `#692746` para ação e destaque, âmbar `#DD9760` só como decoração e areia `#F1E6DF` como fundo de apoio. Títulos em serifa (Alegreya, confirmada pela Carol em 18/11/2026 no lugar da Libre Caslon Text), texto em Poppins e ícones de traço. A personalidade é elegante, sóbria, confiável, técnica e atual. A referência foi o manual de marca de um escritório de advocacia: dele vêm a paleta, a tipografia e o estilo, mas não o monograma nem as peças. Detalhes e regras de contraste estão em `docs/IDENTIDADE.md`. O logo do T3jus continua em aberto (E3).
- **DC11 · Nome T3jus e domínio `t3jus.pro`** (Carol, 17/11/2026). O produto se chama **T3jus** (antes escrito "T3 Just"). O site comercial fica no próprio `t3jus.pro`, o Portal do advogado em `app.t3jus.pro` e o Console em `console.t3jus.pro` (aprovados pela Carol). Os e-mails do login saem como `T3jus <nao-responda@t3jus.pro>` pelo Resend (domínio verificado pela Carol em 20/11/2026; passo a passo em `docs/EMAILS.md`). O repositório no GitHub continua `triade-prog/t3just`; renomear é com a Carol.
- **DC12 · Teste grátis de 7 dias** (Carol, 27/11/2026, CO-09; muda a decisão 3 da cobrança de 20/11/2026, que era sem período grátis). Os 7 dias contam do primeiro acesso de um sócio ao Portal. Nenhuma fatura sai no teste, e a primeira mensalidade é a do mês seguinte ao fim. Por agora, a equipe confirma a assinatura no Console depois do "Quero assinar" do Portal. No 8º dia sem assinatura, o Portal fica só para consulta, sem apagar nada. Sem assinatura, a Administração encerra como fim de contrato (30 dias de consulta), e os dados ficam guardados 12 meses depois do fechamento; os Termos de uso dizem isso antes de o teste ser ligado. Mais dias ou teste repetido só pela Administração, com motivo. Pilotos e fundadores têm o teste dispensado, e o combinado com eles fica no desconto. Plano em `t3jus/co-09/plano-v2.md` nos arquivos do projeto.
- **DC18 a DC20 · Calculadora da Reforma Tributária** (Carol, 03 e 04/12/2026, FI-26). Fica dentro do Portal, no Financeiro, só para a sócia dona, com os dados reais do escritório; não é ferramenta grátis no site, porque a OAB/RS e a OAB/SP já oferecem a delas. A primeira versão compara os 4 regimes de 2027 a 2033 (base 2026), com memória de cálculo e PDF pela impressão do navegador, e mira março de 2027. Fica desligada até um contador de piloto revisar (E9). Os parâmetros têm vigência por data e fonte na norma (CO-13). Desenho, plano e revisões em `docs/design/aprovadas/portal-reforma-tributaria/`.
- **DC21 · Base legal do pró-labore na calculadora** (Carol, 04/12/2026, FI-26). O pró-labore dos sócios entra por **legítimo interesse do escritório**, com a finalidade "simulação tributária", registrado no inventário de dados. A distribuição de lucros **não é guardada**.
- **DC22 · Desenho para ligar o teste grátis** (Carol, 04/12/2026 22h26, horário da Bahia, CO-09 e SC-04; D49 a D51). A caixa do "Quero assinar" diz "Li e aceito os Termos de uso em nome do escritório e li a Política de privacidade.", com a linha "Em vigor" e as versões embaixo. Na recusa do Encerrar, o botão é "Recarregar a janela"; a janela Encerrar mostra "Piloto · teste grátis dispensado" (ou "Assinado"); o Portal do escritório encerrado como teste não assinado mantém o título "O contrato com o T3jus terminou em {data}". Desenho em `docs/design/aprovadas/teste-ligar/`.
- **DC23 · Termos de uso e Política de privacidade v2 publicados antes da revisão do advogado** (Carol, 04/12/2026; SC-04, CO-09). Os textos aprovados em 04/12/2026, 23h27 (horário da Bahia), vão ao ar sem esperar o advogado; o que ele pedir depois vira uma versão 3. A v2 vale no dia da publicação para escritórios novos e 30 dias depois do aviso por e-mail para quem já era cliente (Termos 15.1). Textos em `sistema/apps/site/src/documentos/`.

## Em aberto

| O quê | Quem | Trava |
|---|---|---|
| Projeto Supabase de desenvolvimento em São Paulo (E1) | Carol | Publicar qualquer coisa |
| Projetos na Vercel (E2) | Carol | Publicar as telas |
| Logo do T3jus (E3) | Carol | Marca definitiva nas telas e no site |
| DNS do `t3jus.pro`, `app.t3jus.pro` e `console.t3jus.pro` apontando para a Vercel (E4) | Carol | Publicar com o domínio |
| Primeira peça de negócio depois do site | Carol, com a advogada parceira | Passo 3 |
| Área jurídica dos pilotos | Carol | Escolha da primeira peça |

## Situação

**17/11/2026.** O passo 0 (fundação) está construído e testado localmente: lint, tipos, Vitest, Deno, pgTAP, edição simultânea e ponta a ponta passando. Ainda não há projeto no Supabase nem na Vercel.

**17/11/2026, noite.** O passo 1 começou pelo servidor do Console: cadastro e ficha do escritório com CNPJ, carteira com estágio e situações, notas e histórico internos, equipe interna com funções e convite do sócio (ideias CO-01 a CO-04 no `IDEIAS.md`). Testado localmente. Faltam as telas do Console e do login (F1.4 e F1.5), o convite da equipe pelo sócio no Portal (F1.6) e o suporte de acesso (F1.3).
