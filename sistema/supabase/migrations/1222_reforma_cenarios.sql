-- 1222 · Calculadora da Reforma Tributária, PR 4: o que o escritório informa, a classificação das
-- despesas e a chave que liga a calculadora (F3.208; FI-26). Plano aprovado em
-- docs/design/aprovadas/portal-reforma-tributaria/PLANO.md (seção 2.2 e 2.3), desenho D46 (index.html)
-- e decisões DC18 a DC21. A leitura do Financeiro, as permissões e as funções da API estão na 1223.
--
--  * reforma_ligada (configuracoes): desligada. Sem ela, as funções da API recusam com
--    REFORMA_DESLIGADA e a aba não aparece (DC20). Liga na F3.214, depois da revisão do contador (E9).
--  * reforma_cenarios: um por escritório, com versão (PT-19). Guarda o regime de hoje e o do 1º
--    semestre de 2027 (a opção fechou em 30/11/2026), o município (IBGE), o ISS informado quando o
--    município não tem parâmetro, as pessoas, a folha e o pró-labore mensais (nulo = usa a sugestão
--    do Financeiro), a parcela de clientes PJ, o RBT12 informado (nulo é diferente de zero), as
--    receitas extraordinárias, o acréscimo de presunção, quais números sugeridos a sócia confirmou,
--    as cinco condições do art. 127 da LC 214/2025 com quem declarou e quando (gravados pelo banco,
--    da sessão) e o aceite do aviso do primeiro uso. **Não guarda a distribuição de lucros** (DC21;
--    revisão do plano, I8).
--  * reforma_classificacoes: a classificação das despesas em dois níveis, por categoria do A pagar
--    (ALUGUEL, FORNECEDORES, TAXAS e OUTRAS) e, se o escritório quiser detalhar, por fornecedor
--    normalizado (reforma_fornecedor_chave). Sem linha, vale o padrão da categoria (1223).
--
-- Base legal (DC21, Carol, 04/12/2026): o pró-labore dos sócios entra por legítimo interesse do
-- escritório, com a finalidade "simulação tributária"; a distribuição de lucros não é guardada.

-- ---------------------------------------------------------------------------------------
-- 1. A chave.

insert into configuracoes (chave, valor, descricao) values
  ('reforma_ligada', 'false',
   'Liga a calculadora da Reforma Tributária no Financeiro do Portal (FI-26). Só liga depois da revisão do contador (E9, F3.214)');

create function reforma_ligada() returns boolean
language sql stable set search_path = public
as $$ select coalesce(configuracao('reforma_ligada') = 'true'::jsonb, false) $$;

-- ---------------------------------------------------------------------------------------
-- 2. O nome do fornecedor normalizado: sem acento, minúsculo e com um espaço só entre as palavras.
--    É a chave da classificação por fornecedor e a forma como a leitura do A pagar agrupa.

create function reforma_fornecedor_chave(p text) returns text
language sql immutable
set search_path = public
as $$
  select nullif(btrim(regexp_replace(lower(translate(coalesce(p, ''),
           'ÁÀÂÃÄáàâãäÉÈÊËéèêëÍÌÎÏíìîïÓÒÔÕÖóòôõöÚÙÛÜúùûüÇçÑñ',
           'AAAAAaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuCcNn')), '\s+', ' ', 'g')), '')
$$;

-- ---------------------------------------------------------------------------------------
-- 3. O cenário do escritório.

create table reforma_cenarios (
  id                       uuid primary key default gen_random_uuid(),
  escritorio_id            uuid not null references escritorios (id) on delete restrict,
  regime_atual             text check (regime_atual in ('SIMPLES_UNIFICADO', 'SIMPLES_HIBRIDO', 'PRESUMIDO', 'REAL')),
  -- O 1º semestre de 2027 no Simples, já decidido (a opção fechou em 30/11/2026).
  simples_2027_s1          text check (simples_2027_s1 in ('UNIFICADO', 'HIBRIDO')),
  municipio_ibge           text references municipios_ibge (codigo_ibge) on delete restrict,
  -- ISS informado pelo escritório, só para o município sem parâmetro em reforma_iss_municipios.
  iss_modalidade           text check (iss_modalidade in ('FIXO', 'PERCENTUAL')),
  iss_anual_profissional   bigint check (iss_anual_profissional between 1 and 100000000),
  iss_aliquota             numeric(12, 8) check (iss_aliquota > 0 and iss_aliquota <= 0.05),
  -- Nulo = a sugestão do Financeiro e da Equipe (1223).
  socios                   smallint check (socios between 0 and 999),
  advogados_nao_socios     smallint check (advogados_nao_socios between 0 and 999),
  empregados               smallint check (empregados between 0 and 9999),
  folha_mensal             bigint check (folha_mensal between 0 and 10000000000),
  pro_labore_mensal        bigint check (pro_labore_mensal between 0 and 10000000000),
  parcela_pj               numeric(12, 8) check (parcela_pj between 0 and 1),
  -- RBT12 informado quando o Financeiro tem menos de 12 meses (nulo é ausente, não zero).
  rbt12                    bigint check (rbt12 between 0 and 100000000000),
  receita_extraordinaria   bigint not null default 0 check (receita_extraordinaria between 0 and 100000000000),
  acrescimo_presuncao      boolean not null default true,
  -- Os números sugeridos que a sócia conferiu na tela ("Confirmado").
  confirmados              text[] not null default '{}'
                           check (confirmados <@ array['RECEITA', 'RBT12', 'DESPESAS', 'FOLHA', 'PRO_LABORE', 'PESSOAS', 'PARCELA_PJ']::text[]),
  -- As cinco condições cumulativas do art. 127, § 1º, II, da LC 214/2025, na ordem do plano (2.2).
  art127_condicoes         boolean[] not null default array[false, false, false, false, false]
                           check (cardinality(art127_condicoes) = 5 and array_position(art127_condicoes, null) is null),
  art127_declarado_por     uuid references pessoas (id) on delete restrict,
  art127_declarado_em      timestamptz,
  aviso_aceito_por         uuid references pessoas (id) on delete restrict,
  aviso_aceito_em          timestamptz,
  atualizado_por           uuid references pessoas (id) on delete restrict,
  atualizado_em            timestamptz not null default app_now(),
  criado_em                timestamptz not null default app_now(),
  versao                   integer not null default 1,
  unique (escritorio_id),
  check ((art127_declarado_por is null) = (art127_declarado_em is null)),
  check ((aviso_aceito_por is null) = (aviso_aceito_em is null)),
  check (simples_2027_s1 is null or regime_atual in ('SIMPLES_UNIFICADO', 'SIMPLES_HIBRIDO')),
  check (case iss_modalidade
           when 'FIXO' then iss_anual_profissional is not null and iss_aliquota is null
           when 'PERCENTUAL' then iss_aliquota is not null and iss_anual_profissional is null
           else iss_anual_profissional is null and iss_aliquota is null end)
);
call proteger_tabela_escritorio('reforma_cenarios');

-- ---------------------------------------------------------------------------------------
-- 4. A classificação das despesas.

create table reforma_classificacoes (
  id               uuid primary key default gen_random_uuid(),
  escritorio_id    uuid not null references escritorios (id) on delete restrict,
  nivel            text not null check (nivel in ('CATEGORIA', 'FORNECEDOR')),
  chave            text not null check (length(chave) between 1 and 120),
  tipo             text not null check (tipo in ('REGULAR', 'SIMPLES', 'NAO_CONTRIBUINTE', 'SEM_CLASSIFICACAO')),
  reducao          smallint not null default 0 check (reducao in (0, 30, 60, 70)),
  creditavel       numeric(12, 8) not null default 1 check (creditavel between 0 and 1),
  pis_cofins_2026  boolean not null default false,
  atualizado_por   uuid references pessoas (id) on delete restrict,
  atualizado_em    timestamptz not null default app_now(),
  versao           integer not null default 1,
  unique (escritorio_id, nivel, chave),
  check (nivel <> 'CATEGORIA' or chave in ('ALUGUEL', 'FORNECEDORES', 'TAXAS', 'OUTRAS')),
  check (nivel <> 'FORNECEDOR' or chave = reforma_fornecedor_chave(chave))
);
call proteger_tabela_escritorio('reforma_classificacoes');

-- ---------------------------------------------------------------------------------------
-- 5. Inventário (PT-11). Base legal pela DC21; exportadas ao escritório (PT-15).

insert into inventario_dados (tabela, dado_pessoal, o_que, para_que, base_legal, controlador, prazo, no_fim, situacao, exportar) values
 ('reforma_cenarios', true,
  'Cenário da calculadora: regime, município, ISS, número de pessoas, folha e pró-labore mensais somados, parcela PJ e art. 127',
  'Simulação tributária do escritório na calculadora da Reforma Tributária (FI-26). Sem a distribuição de lucros',
  'Legítimo interesse do escritório (LGPD, art. 7º, IX), finalidade simulação tributária (DC21)', 'Escritório',
  'Enquanto o escritório for cliente do T3jus e 5 anos depois do fim do contrato',
  'Exportado ao escritório e apagado com ele', 'APROVADO', true),
 ('reforma_classificacoes', true,
  'Como cada categoria do A pagar e cada fornecedor detalhado entram na calculadora (o nome do fornecedor pode ser de pessoa)',
  'Simulação tributária do escritório na calculadora da Reforma Tributária (FI-26)',
  'Legítimo interesse do escritório (LGPD, art. 7º, IX), finalidade simulação tributária (DC21)', 'Escritório',
  'Enquanto o escritório for cliente do T3jus e 5 anos depois do fim do contrato',
  'Exportado ao escritório e apagado com ele', 'APROVADO', true);

call fechar_acesso();
