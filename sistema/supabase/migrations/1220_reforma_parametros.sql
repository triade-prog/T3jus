-- 1220 · Calculadora da Reforma Tributária, PR 2: as tabelas dos parâmetros tributários com
-- vigência por data, o ISS por município e a lista de municípios (F3.207; CO-13 em parte, FI-26).
-- Plano aprovado em docs/design/aprovadas/portal-reforma-tributaria/PLANO.md (seção 3), com a
-- revisão em REVISAO-PLANO.md (B2: vigência por data; I1: na v1 os parâmetros entram só por
-- migration, e a tela do Console fica na F1.56; I4: a fonte é a norma).
--
--  * reforma_parametros_versoes: cada carga é uma versão (número, data, motivo e migration). A
--    versão é um retrato completo: a emissão do relatório (F3.210) guarda o número e reabre igual.
--  * reforma_parametros_chaves: as chaves que o motor lê (CHAVES_REFORMA em
--    packages/domain/src/reforma_tipos.ts), com o tipo. Chave desconhecida ou com o tipo trocado
--    é recusada pelo banco, como pelo motor (o teste tests/reforma_carga.test.ts confere a lista).
--  * reforma_parametros: versão, chave, valor (taxa numeric(12,8) ou centavos), vale_de (dia 1)
--    e vale_ate (último dia do mês, inclusivo; nulo = aberta), situação (PREMISSA, LEI ou
--    OFICIAL), fonte (norma, artigo e link) e observação. Na mesma versão e chave, as vigências
--    não se sobrepõem.
--  * municipios_ibge: código IBGE, UF e nome, para a escolha do município.
--  * reforma_iss_municipios: o ISS de cada município por versão e vigência (FIXO por UFM ou por
--    valor anual por profissional, ou PERCENTUAL), com a fonte na lei municipal.
--
-- Tudo é global (não é dado de escritório) e só de inserção: uma alíquota nova é uma versão nova,
-- numa migration nova, e as emissões antigas não mudam. Ninguém escreve pelo Portal nem pelo
-- Console: o service_role não tem privilégio nas tabelas e as funções daqui não são security
-- definer, então só as funções da API do PR 4 (F3.208), depois de entrar_escritorio, as chamam.
-- A carga inicial é a 1221, por reforma_carregar_parametros.
--
-- Pode ser colada de novo no SQL Editor sem erro: if not exists, create or replace e on conflict.

-- ---------------------------------------------------------------------------------------
-- 1. Versões.

create table if not exists reforma_parametros_versoes (
  numero        integer primary key check (numero >= 1),
  publicada_em  date not null,
  motivo        text not null check (length(btrim(motivo)) between 10 and 500),
  migration     text not null check (migration ~ '^[0-9]{4}_[a-z0-9_]+\.sql$'),
  criada_em     timestamptz not null default now()
);
call proteger_tabela_global('reforma_parametros_versoes',
  'Versões dos parâmetros tributários da calculadora, iguais para todos os escritórios; só a migration escreve');
create or replace trigger reforma_versoes_so_insercao before update or delete on reforma_parametros_versoes
  for each row execute function somente_insercao();

-- ---------------------------------------------------------------------------------------
-- 2. As chaves que o motor lê (CHAVES_REFORMA). Chave nova no motor é linha nova aqui.

create table if not exists reforma_parametros_chaves (
  chave   text primary key check (chave ~ '^[a-z][a-z0-9_]*$' and length(chave) <= 60),
  tipo    text not null check (tipo in ('TAXA', 'CENTAVOS')),
  rotulo  text not null check (length(btrim(rotulo)) between 2 and 120),
  unique (chave, tipo)
);
call proteger_tabela_global('reforma_parametros_chaves',
  'Lista das chaves de parâmetros tributários que o motor da calculadora lê; só a migration escreve');
create or replace trigger reforma_chaves_so_insercao before update or delete on reforma_parametros_chaves
  for each row execute function somente_insercao();

insert into reforma_parametros_chaves (chave, tipo, rotulo) values
  ('cbs', 'TAXA', 'CBS do ano'),
  ('ibs', 'TAXA', 'IBS do ano'),
  ('ibscbs_referencia_plena', 'TAXA', 'IBS + CBS de referência depois da transição'),
  ('reducao_127_fator', 'TAXA', 'Fator da redução do art. 127 da LC 214/2025'),
  ('iss_mantido', 'TAXA', 'Parte do ISS mantida na transição'),
  ('fornecedor_simples_credito', 'TAXA', 'Crédito do fornecedor do Simples, na alíquota plena'),
  ('simples_sublimite', 'CENTAVOS', 'Sublimite do Simples'),
  ('simples_teto', 'CENTAVOS', 'Teto do Simples'),
  ('simples_iss_teto_efetivo', 'TAXA', 'ISS efetivo máximo no DAS'),
  ('cpp', 'TAXA', 'CPP (contribuição patronal)'),
  ('rat', 'TAXA', 'RAT'),
  ('patronal_folha', 'TAXA', 'Contribuição patronal sobre a folha, no regime regular'),
  ('fgts', 'TAXA', 'FGTS'),
  ('presuncao_servicos', 'TAXA', 'Presunção do lucro de serviços'),
  ('presuncao_acrescimo_irpj', 'TAXA', 'Acréscimo da presunção, IRPJ'),
  ('presuncao_acrescimo_csll', 'TAXA', 'Acréscimo da presunção, CSLL'),
  ('presuncao_acrescimo_limite', 'CENTAVOS', 'Receita a partir da qual vale o acréscimo'),
  ('irpj', 'TAXA', 'IRPJ'),
  ('irpj_adicional', 'TAXA', 'Adicional do IRPJ'),
  ('irpj_adicional_limite', 'CENTAVOS', 'Limite anual do adicional do IRPJ'),
  ('csll', 'TAXA', 'CSLL'),
  ('pis_cofins_cumulativo', 'TAXA', 'PIS/Cofins cumulativo'),
  ('pis_cofins_nao_cumulativo', 'TAXA', 'PIS/Cofins não cumulativo')
on conflict (chave) do nothing;

-- As 6 faixas do Anexo IV da LC 123/2006: limite, nominal, valor a deduzir e a partilha.
insert into reforma_parametros_chaves (chave, tipo, rotulo)
select format('simples_a4_f%s_%s', f, k.sufixo), k.tipo, format('Anexo IV, faixa %s: %s', f, k.rotulo)
  from generate_series(1, 6) f,
       (values ('limite', 'CENTAVOS', 'receita até'), ('nominal', 'TAXA', 'alíquota nominal'),
               ('deduzir', 'CENTAVOS', 'valor a deduzir'), ('irpj', 'TAXA', 'partilha IRPJ'),
               ('csll', 'TAXA', 'partilha CSLL'), ('cofins', 'TAXA', 'partilha COFINS'),
               ('pis', 'TAXA', 'partilha PIS'), ('iss', 'TAXA', 'partilha ISS')) k (sufixo, tipo, rotulo)
on conflict (chave) do nothing;

-- ---------------------------------------------------------------------------------------
-- 3. Os parâmetros com vigência por data.

create table if not exists reforma_parametros (
  id                 bigint generated always as identity primary key,
  versao_parametros  integer not null references reforma_parametros_versoes (numero) on delete restrict,
  chave              text not null,
  tipo               text not null,
  -- TAXA em fração (0.112 = 11,2%), com 8 casas como o motor; CENTAVOS em centavos inteiros.
  valor_taxa         numeric(12, 8) check (valor_taxa between 0 and 1),
  valor_centavos     bigint check (valor_centavos >= 0),
  vale_de            date not null check (extract(day from vale_de) = 1),
  -- Inclusiva; nula = aberta. Sempre o último dia de um mês, como o motor exige.
  vale_ate           date check (vale_ate = (date_trunc('month', vale_ate) + interval '1 month - 1 day')::date),
  situacao           text not null check (situacao in ('PREMISSA', 'LEI', 'OFICIAL')),
  fonte_norma        text not null check (length(btrim(fonte_norma)) between 3 and 160),
  fonte_artigo       text check (length(btrim(fonte_artigo)) between 1 and 160),
  fonte_link         text check (fonte_link ~ '^https://[^\s]{4,}$' and length(fonte_link) <= 500),
  observacao         text check (length(btrim(observacao)) between 3 and 600),
  foreign key (chave, tipo) references reforma_parametros_chaves (chave, tipo),
  check (vale_ate is null or vale_ate >= vale_de),
  check ((tipo = 'TAXA' and valor_taxa is not null and valor_centavos is null)
      or (tipo = 'CENTAVOS' and valor_centavos is not null and valor_taxa is null)),
  unique (versao_parametros, chave, vale_de)
);
call proteger_tabela_global('reforma_parametros',
  'Parâmetros tributários da calculadora (alíquotas com vigência e fonte), iguais para todos os escritórios; só a migration escreve');
create or replace trigger reforma_parametros_so_insercao before update or delete on reforma_parametros
  for each row execute function somente_insercao();

-- Na mesma versão e chave, as vigências não se sobrepõem (o motor também recusa).
create or replace function reforma_parametro_sem_sobrepor() returns trigger
language plpgsql
set search_path = public
as $$
begin
  if exists (select 1 from reforma_parametros p
              where p.versao_parametros = new.versao_parametros and p.chave = new.chave
                and daterange(p.vale_de, p.vale_ate, '[]') && daterange(new.vale_de, new.vale_ate, '[]')) then
    raise exception 'Vigências sobrepostas em % na versão %', new.chave, new.versao_parametros using errcode = 'TC422';
  end if;
  return new;
end $$;
create or replace trigger reforma_parametro_sem_sobrepor before insert on reforma_parametros
  for each row execute function reforma_parametro_sem_sobrepor();

-- ---------------------------------------------------------------------------------------
-- 4. Municípios (IBGE) e o ISS de cada um.

create table if not exists municipios_ibge (
  codigo_ibge  text primary key check (codigo_ibge ~ '^[0-9]{7}$'),
  uf           text not null check (uf ~ '^[A-Z]{2}$'),
  nome         text not null check (length(btrim(nome)) between 2 and 80)
);
call proteger_tabela_global('municipios_ibge',
  'Lista dos municípios do IBGE (código, UF e nome), igual para todos os escritórios; só a migration escreve');
create index if not exists municipios_ibge_uf on municipios_ibge (uf, nome);

create table if not exists reforma_iss_municipios (
  id                                 bigint generated always as identity primary key,
  versao_parametros                  integer not null references reforma_parametros_versoes (numero) on delete restrict,
  codigo_ibge                        text not null references municipios_ibge (codigo_ibge) on delete restrict,
  modalidade                         text not null check (modalidade in ('FIXO', 'PERCENTUAL')),
  -- FIXO por UFM: valor da UFM em reais e quantidade por mês, por profissional habilitado.
  ufm_reais                          numeric(12, 4) check (ufm_reais > 0),
  ufm_por_mes                        integer check (ufm_por_mes between 1 and 10000),
  -- FIXO direto: valor anual por profissional, em centavos (no lugar da UFM).
  valor_anual_profissional_centavos  bigint check (valor_anual_profissional_centavos > 0),
  -- PERCENTUAL: alíquota sobre o preço. Simples acima do sublimite: alíquota fora do DAS.
  aliquota                           numeric(12, 8) check (aliquota between 0 and 0.05),
  aliquota_simples_fora_das          numeric(12, 8) check (aliquota_simples_fora_das between 0 and 0.05),
  vale_de                            date not null check (extract(day from vale_de) = 1),
  vale_ate                           date check (vale_ate = (date_trunc('month', vale_ate) + interval '1 month - 1 day')::date),
  situacao                           text not null check (situacao in ('PREMISSA', 'LEI', 'OFICIAL')),
  fonte_norma                        text not null check (length(btrim(fonte_norma)) between 3 and 160),
  fonte_artigo                       text check (length(btrim(fonte_artigo)) between 1 and 160),
  fonte_link                         text check (fonte_link ~ '^https://[^\s]{4,}$' and length(fonte_link) <= 500),
  observacao                         text check (length(btrim(observacao)) between 3 and 600),
  check (vale_ate is null or vale_ate >= vale_de),
  check (modalidade <> 'FIXO' or ((ufm_reais is not null and ufm_por_mes is not null) <> (valor_anual_profissional_centavos is not null))),
  check (modalidade <> 'FIXO' or (ufm_reais is null) = (ufm_por_mes is null)),
  check (modalidade <> 'PERCENTUAL' or (aliquota is not null and ufm_reais is null and ufm_por_mes is null
                                         and valor_anual_profissional_centavos is null)),
  unique (versao_parametros, codigo_ibge, vale_de)
);
call proteger_tabela_global('reforma_iss_municipios',
  'ISS de cada município para a calculadora (modalidade, UFM ou alíquota, vigência e lei municipal); só a migration escreve');
create or replace trigger reforma_iss_so_insercao before update or delete on reforma_iss_municipios
  for each row execute function somente_insercao();

create or replace function reforma_iss_sem_sobrepor() returns trigger
language plpgsql
set search_path = public
as $$
begin
  if exists (select 1 from reforma_iss_municipios i
              where i.versao_parametros = new.versao_parametros and i.codigo_ibge = new.codigo_ibge
                and daterange(i.vale_de, i.vale_ate, '[]') && daterange(new.vale_de, new.vale_ate, '[]')) then
    raise exception 'Vigências sobrepostas no ISS de % na versão %', new.codigo_ibge, new.versao_parametros using errcode = 'TC422';
  end if;
  return new;
end $$;
create or replace trigger reforma_iss_sem_sobrepor before insert on reforma_iss_municipios
  for each row execute function reforma_iss_sem_sobrepor();

-- ---------------------------------------------------------------------------------------
-- 5. A carga (só migrations chamam: não é security definer, então o service_role não executa).
--
-- Recebe um documento JSON:
--   { "versao": 1, "publicadaEm": "2026-12-04", "motivo": "...", "migration": "1221_x.sql",
--     "municipios": [{ "codigoIbge", "uf", "nome" }],
--     "parametros": [{ "chave", "valor", "valeDe", "valeAte", "situacao", "norma", "artigo", "link", "observacao" }],
--     "iss": [{ "codigoIbge", "modalidade", "ufmReais", "ufmPorMes", "valorAnualProfissionalCentavos",
--               "aliquota", "aliquotaSimplesForaDas", "valeDe", "valeAte", "situacao", "norma", "artigo",
--               "link", "observacao" }] }
-- Os municípios entram com "on conflict do nothing" (a lista pode crescer em qualquer carga). A
-- versão já carregada não é carregada de novo (devolve false): colar a migration duas vezes não
-- duplica nada. O valor da taxa vem como texto ("0.112"), sem ponto flutuante.

create or replace function reforma_carregar_parametros(p_carga jsonb) returns boolean
language plpgsql
set search_path = public
as $$
declare
  v_versao integer := (p_carga ->> 'versao')::integer;
  v_chave text;
begin
  insert into municipios_ibge (codigo_ibge, uf, nome)
  select m ->> 'codigoIbge', m ->> 'uf', m ->> 'nome'
    from jsonb_array_elements(coalesce(p_carga -> 'municipios', '[]')) m
  on conflict (codigo_ibge) do nothing;

  if exists (select 1 from reforma_parametros_versoes where numero = v_versao) then
    return false;
  end if;
  -- Chave desconhecida e valor fora do formato param a carga com a chave no erro (o cast para
  -- numeric(12,8) arredondaria uma 9ª casa sem avisar; o motor recusa).
  select p ->> 'chave' into v_chave
    from jsonb_array_elements(p_carga -> 'parametros') p
    left join reforma_parametros_chaves c on c.chave = p ->> 'chave'
   where c.chave is null
      or (c.tipo = 'TAXA' and coalesce(p ->> 'valor', '') !~ '^[0-9]+(\.[0-9]{1,8})?$')
      or (c.tipo = 'CENTAVOS' and coalesce(p ->> 'valor', '') !~ '^[0-9]+$')
   limit 1;
  if v_chave is not null then
    raise exception 'Parâmetro desconhecido ou com valor fora do formato: %', v_chave using errcode = 'TC422';
  end if;

  insert into reforma_parametros_versoes (numero, publicada_em, motivo, migration)
  values (v_versao, (p_carga ->> 'publicadaEm')::date, p_carga ->> 'motivo', p_carga ->> 'migration');

  insert into reforma_parametros (versao_parametros, chave, tipo, valor_taxa, valor_centavos, vale_de, vale_ate, situacao,
                                  fonte_norma, fonte_artigo, fonte_link, observacao)
  select v_versao, p ->> 'chave', c.tipo,
         case when c.tipo = 'TAXA' then (p ->> 'valor')::numeric(12, 8) end,
         case when c.tipo = 'CENTAVOS' then (p ->> 'valor')::bigint end,
         (p ->> 'valeDe')::date, (p ->> 'valeAte')::date, p ->> 'situacao',
         p ->> 'norma', p ->> 'artigo', p ->> 'link', p ->> 'observacao'
    from jsonb_array_elements(p_carga -> 'parametros') with ordinality as x (p, n)
    left join reforma_parametros_chaves c on c.chave = p ->> 'chave'
   order by n;

  insert into reforma_iss_municipios (versao_parametros, codigo_ibge, modalidade, ufm_reais, ufm_por_mes, valor_anual_profissional_centavos,
                                      aliquota, aliquota_simples_fora_das, vale_de, vale_ate, situacao,
                                      fonte_norma, fonte_artigo, fonte_link, observacao)
  select v_versao, i ->> 'codigoIbge', i ->> 'modalidade', (i ->> 'ufmReais')::numeric(12, 4), (i ->> 'ufmPorMes')::integer,
         (i ->> 'valorAnualProfissionalCentavos')::bigint, (i ->> 'aliquota')::numeric(12, 8),
         (i ->> 'aliquotaSimplesForaDas')::numeric(12, 8), (i ->> 'valeDe')::date, (i ->> 'valeAte')::date,
         i ->> 'situacao', i ->> 'norma', i ->> 'artigo', i ->> 'link', i ->> 'observacao'
    from jsonb_array_elements(coalesce(p_carga -> 'iss', '[]')) i;
  return true;
end $$;

-- ---------------------------------------------------------------------------------------
-- 6. A leitura, no formato que o motor recebe (ParametrosReforma e IssMunicipio). Só leitura e
--    sem security definer: quem chama são as funções da API do PR 4, já dentro do escritório.

-- A versão em vigor: a de maior número já publicada no dia (Brasília).
create or replace function reforma_parametros_versao_atual() returns integer
language sql stable
set search_path = public
as $$ select max(numero) from reforma_parametros_versoes where publicada_em <= hoje_brasilia() $$;

create or replace function reforma_fonte_json(p_norma text, p_artigo text, p_link text) returns jsonb
language sql immutable
set search_path = public
as $$ select jsonb_build_object('norma', p_norma, 'artigo', p_artigo, 'link', p_link) $$;

-- { versaoId, itens: [{ chave, valeDe, valeAte, valor, fonte, situacao, observacao }] }. A taxa
-- sai como texto com 8 casas ("0.11200000") e os centavos como texto inteiro, sem ponto flutuante.
-- Versão nula = a em vigor; versão que não existe = nulo.
create or replace function reforma_parametros_json(p_versao integer default null) returns jsonb
language sql stable
set search_path = public
as $$
  select jsonb_build_object(
    'versaoId', v.numero::text,
    'publicadaEm', v.publicada_em,
    'itens', coalesce((
      select jsonb_agg(jsonb_build_object(
               'chave', p.chave, 'valeDe', p.vale_de, 'valeAte', p.vale_ate,
               'valor', case when p.tipo = 'TAXA' then p.valor_taxa::text else p.valor_centavos::text end,
               'fonte', reforma_fonte_json(p.fonte_norma, p.fonte_artigo, p.fonte_link),
               'situacao', p.situacao, 'observacao', p.observacao) order by p.chave, p.vale_de)
        from reforma_parametros p where p.versao_parametros = v.numero), '[]'::jsonb))
    from reforma_parametros_versoes v
   where v.numero = coalesce(p_versao, reforma_parametros_versao_atual())
$$;

-- O ISS de um município na versão: as vigências como IssMunicipio (origem PARAMETRO). Lista vazia
-- quando o município não tem ISS carregado (o escritório informa).
create or replace function reforma_iss_json(p_codigo_ibge text, p_versao integer default null) returns jsonb
language sql stable
set search_path = public
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'origem', 'PARAMETRO', 'codigoIbge', i.codigo_ibge, 'nome', m.nome, 'uf', m.uf,
           'modalidade', i.modalidade,
           'ufmReais', i.ufm_reais::text, 'ufmPorMes', i.ufm_por_mes,
           'valorAnualProfissionalCentavos', i.valor_anual_profissional_centavos,
           'aliquota', i.aliquota::text, 'aliquotaSimplesForaDas', i.aliquota_simples_fora_das::text,
           'valeDe', i.vale_de, 'valeAte', i.vale_ate,
           'fonte', reforma_fonte_json(i.fonte_norma, i.fonte_artigo, i.fonte_link),
           'situacao', i.situacao, 'observacao', i.observacao) order by i.vale_de), '[]'::jsonb)
    from reforma_iss_municipios i join municipios_ibge m using (codigo_ibge)
   where i.codigo_ibge = p_codigo_ibge and i.versao_parametros = coalesce(p_versao, reforma_parametros_versao_atual())
$$;

-- A lista para a escolha do município, por UF (nula = todas), com a marca de ISS carregado.
create or replace function reforma_municipios_json(p_uf text default null) returns jsonb
language sql stable
set search_path = public
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'codigoIbge', m.codigo_ibge, 'uf', m.uf, 'nome', m.nome,
           'temIss', exists (select 1 from reforma_iss_municipios i
                              where i.codigo_ibge = m.codigo_ibge and i.versao_parametros = reforma_parametros_versao_atual()))
           order by m.uf, m.nome), '[]'::jsonb)
    from municipios_ibge m
   where p_uf is null or m.uf = p_uf
$$;

-- ---------------------------------------------------------------------------------------
-- 7. Inventário (nenhuma guarda dado pessoal; nada entra na exportação do escritório).

insert into inventario_dados (tabela, dado_pessoal, o_que, para_que, base_legal, controlador, prazo, no_fim, situacao, exportar) values
 ('reforma_parametros_versoes', false, 'Versões dos parâmetros tributários da calculadora: número, data, motivo e migration',
  null, null, null, null, null, null, false),
 ('reforma_parametros_chaves', false, 'As chaves de parâmetros que o motor da calculadora lê, com o tipo (taxa ou centavos)',
  null, null, null, null, null, null, false),
 ('reforma_parametros', false, 'Parâmetros tributários da calculadora: chave, valor, vigência, situação e fonte na norma',
  null, null, null, null, null, null, false),
 ('municipios_ibge', false, 'Municípios do IBGE: código, UF e nome',
  null, null, null, null, null, null, false),
 ('reforma_iss_municipios', false, 'ISS de cada município para a calculadora: modalidade, UFM ou alíquota, vigência e lei municipal',
  null, null, null, null, null, null, false)
on conflict (tabela) do nothing;

call fechar_acesso();
