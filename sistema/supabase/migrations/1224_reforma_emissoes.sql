-- 1224 · Calculadora da Reforma Tributária, PR 6: o relatório emitido e guardado (F3.210; FI-26).
-- Plano aprovado em docs/design/aprovadas/portal-reforma-tributaria/PLANO.md (seções 2.3, 6.7 e 7),
-- desenho D46 e decisões DC18 a DC21 (DC20: o PDF sai pela impressão do navegador, com a emissão
-- guardada no servidor para reabrir igual).
--
--  * reforma_emissoes: cada relatório emitido, só de inserção (nem a sócia muda nem apaga; só o fim
--    da guarda, que desliga as travas, leva junto). Guarda quem emitiu e quando (da sessão), o
--    número do relatório no escritório, o retrato das entradas que o motor usou (o Financeiro, o
--    cenário e a classificação, como a api-portal leu), a declaração do art. 127 (as cinco
--    condições, quem declarou e quando, copiadas do cenário pelo banco), o nome do escritório no
--    dia, a versão dos parâmetros (chave estrangeira para reforma_parametros_versoes, que também é
--    só de inserção), a versão do motor e o resultado completo de 2026 a 2033 com a memória.
--    Reabrir lê o retrato: não recalcula.
--  * portal_reforma_emitir: só a sócia dona, com reforma.editar e a chave ligada (reforma_entrar,
--    1223). O escritório é sempre o da sessão. Quem roda o motor é a api-portal, com os dados que
--    acabou de ler do banco (nunca o resultado vindo do navegador); aqui o banco confere de novo
--    o que pode conferir sozinho: a versão dos parâmetros é a em vigor, o cenário é o que está
--    gravado (a versão lida) e as despesas sem classificação não passam de 5% (plano, 2.2), com a
--    mesma conta do motor (reforma_sem_classificacao).
--  * portal_reforma_emissoes (a lista, com a versão em vigor para o aviso de parâmetros novos) e
--    portal_reforma_emissao (uma, com os parâmetros da versão guardada, para reabrir igual).
--
-- O histórico vai sem valores (PT-13): reforma.relatorio_emitido com o número e a versão.

-- ---------------------------------------------------------------------------------------
-- 1. A tabela.

create table reforma_emissoes (
  id                    uuid primary key default gen_random_uuid(),
  escritorio_id         uuid not null references escritorios (id) on delete restrict,
  numero                integer not null check (numero >= 1),
  emitido_por           uuid not null references pessoas (id) on delete restrict,
  emitido_em            timestamptz not null default app_now(),
  versao_parametros     integer not null references reforma_parametros_versoes (numero) on delete restrict,
  versao_motor          text not null check (versao_motor ~ '^reforma-[0-9]+\.[0-9]+\.[0-9]+$'),
  versao_cenario        integer not null check (versao_cenario >= 1),
  -- O nome do escritório no dia (a capa reabre igual, mesmo que a ficha mude depois).
  escritorio            jsonb not null check (jsonb_typeof(escritorio) = 'object'),
  -- O retrato das entradas: financeiro, cenário, classificações, município, ISS, origens e a
  -- entrada do motor, como a api-portal leu e calculou.
  entradas              jsonb not null check (jsonb_typeof(entradas) = 'object'),
  -- A declaração do art. 127 da LC 214/2025, copiada do cenário pelo banco na hora da emissão.
  art127_condicoes      boolean[] not null
                        check (cardinality(art127_condicoes) = 5 and array_position(art127_condicoes, null) is null),
  art127_declarado_por  uuid references pessoas (id) on delete restrict,
  art127_declarado_em   timestamptz,
  -- As despesas do ano e o que ficou sem classificação (a trava dos 5%), conferidos pelo banco.
  despesas_total        bigint not null check (despesas_total >= 0),
  sem_classificacao     bigint not null check (sem_classificacao >= 0 and sem_classificacao <= despesas_total),
  -- O resultado completo do motor, de 2026 a 2033, com a memória de cada linha.
  resultado             jsonb not null check (jsonb_typeof(resultado) = 'array' and jsonb_array_length(resultado) between 1 and 8),
  unique (escritorio_id, numero),
  check ((art127_declarado_por is null) = (art127_declarado_em is null))
);
create index reforma_emissoes_escritorio_idx on reforma_emissoes (escritorio_id, emitido_em desc);
call proteger_tabela_escritorio('reforma_emissoes');
create trigger reforma_emissoes_so_insercao before update or delete on reforma_emissoes
  for each row execute function somente_insercao();

-- ---------------------------------------------------------------------------------------
-- 2. A trava dos 5%: a mesma conta de despesasReforma (packages/domain/src/reforma_dados.ts) e do
--    motor. O fornecedor detalhado sai da categoria dele; o resto da categoria segue a
--    classificação da categoria (sem linha, o padrão, que nunca é "sem classificação"). Recebe a
--    leitura do Financeiro (reforma_dados_financeiro) e o escritório já conferido.

create function reforma_sem_classificacao(p_escritorio uuid, p_financeiro jsonb, out total bigint, out sem bigint)
language sql stable
set search_path = public
as $$
  with cat as (
    select d ->> 'categoria' categoria, (d ->> 'valor')::bigint valor, d -> 'fornecedores' fornecedores
      from jsonb_array_elements(coalesce(p_financeiro -> 'despesas', '[]'::jsonb)) d),
  forn as (
    select cat.categoria, (f ->> 'valor')::bigint valor, c.tipo
      from cat cross join lateral jsonb_array_elements(cat.fornecedores) f
      join reforma_classificacoes c on c.escritorio_id = p_escritorio and c.nivel = 'FORNECEDOR' and c.chave = f ->> 'chave'),
  resto as (
    select cat.categoria, cat.valor - coalesce((select sum(forn.valor) from forn where forn.categoria = cat.categoria), 0) valor, c.tipo
      from cat
      left join reforma_classificacoes c on c.escritorio_id = p_escritorio and c.nivel = 'CATEGORIA' and c.chave = cat.categoria)
  select coalesce((select sum(valor) from cat), 0)::bigint,
         (coalesce((select sum(valor) from forn where tipo = 'SEM_CLASSIFICACAO'), 0)
          + coalesce((select sum(valor) from resto where tipo = 'SEM_CLASSIFICACAO' and valor > 0), 0))::bigint
$$;

-- Acima de 5% das despesas, a emissão fica travada. A fração arredonda meio para cima em 10⁻⁸,
-- como o motor (dividir em reforma_regras.ts), e o limite é o LIMITE_SEM_CLASSIFICACAO (0,05).
create function reforma_emissao_travada(p_total bigint, p_sem bigint) returns boolean
language sql immutable
set search_path = public
as $$ select p_total > 0 and round(p_sem::numeric * 100000000 / p_total) > 5000000 $$;

-- ---------------------------------------------------------------------------------------
-- 3. Em JSON.

-- O resumo de uma emissão, para a lista: sem o retrato nem o resultado.
create function reforma_emissao_resumo(e reforma_emissoes) returns jsonb
language sql stable
set search_path = public
as $$
  select jsonb_build_object(
    'id', e.id,
    'numero', e.numero,
    'emitidoEm', e.emitido_em,
    'emitidoPor', pessoa_ref(e.emitido_por),
    'versaoParametros', jsonb_build_object('numero', v.numero, 'publicadaEm', v.publicada_em),
    'versaoMotor', e.versao_motor,
    'regimeAtual', e.entradas -> 'cenario' ->> 'regimeAtual',
    'melhor2027', (select jsonb_build_object('id', a ->> 'melhor',
                     'rotulo', (select r ->> 'rotulo' from jsonb_array_elements(a -> 'regimes') r where r ->> 'id' = a ->> 'melhor'))
                     from jsonb_array_elements(e.resultado) a where a ->> 'ano' = '2027' and a ->> 'melhor' is not null))
    from reforma_parametros_versoes v where v.numero = e.versao_parametros
$$;

-- ---------------------------------------------------------------------------------------
-- 4. Funções da API (security definer).

-- Grava o relatório. p_dados = {versaoCenario, versaoParametros, versaoMotor, entradas, resultado},
-- montado pela api-portal a partir de portal_reforma e do motor. O resto vem do banco.
create function portal_reforma_emitir(p_pessoa uuid, p_escritorio uuid, p_dados jsonb) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  c reforma_cenarios;
  e reforma_emissoes;
  v_campos text[] := '{}';
  v_versao_param bigint := json_inteiro(p_dados, 'versaoParametros');
  v_versao_cen bigint := json_inteiro(p_dados, 'versaoCenario');
  v_motor text := p_dados ->> 'versaoMotor';
  v_total bigint;
  v_sem bigint;
  v_numero integer;
begin
  perform reforma_entrar(p_pessoa, p_escritorio, 'reforma.editar');
  perform portal_exigir_escrita(p_pessoa, p_escritorio);

  if v_versao_cen is null or v_versao_cen < 1 then v_campos := v_campos || 'versaoCenario'::text; end if;
  if v_versao_param is null or v_versao_param < 1 then v_campos := v_campos || 'versaoParametros'::text; end if;
  if v_motor is null or v_motor !~ '^reforma-[0-9]+\.[0-9]+\.[0-9]+$' then v_campos := v_campos || 'versaoMotor'::text; end if;
  if jsonb_typeof(p_dados -> 'entradas') is distinct from 'object'
     or jsonb_typeof(p_dados -> 'entradas' -> 'financeiro') is distinct from 'object'
     or jsonb_typeof(p_dados -> 'entradas' -> 'cenario') is distinct from 'object' then
    v_campos := v_campos || 'entradas'::text;
  end if;
  -- O resultado é a série do motor, toda da mesma versão de parâmetros e do mesmo motor.
  if jsonb_typeof(p_dados -> 'resultado') is distinct from 'array'
     or jsonb_array_length(p_dados -> 'resultado') not between 1 and 8
     or exists (select 1 from jsonb_array_elements(p_dados -> 'resultado') a
                 where jsonb_typeof(a) <> 'object' or jsonb_typeof(a -> 'regimes') is distinct from 'array'
                    or a ->> 'versaoParametros' is distinct from v_versao_param::text
                    or a ->> 'versaoMotor' is distinct from v_motor) then
    v_campos := v_campos || 'resultado'::text;
  end if;
  if cardinality(v_campos) > 0 then
    raise exception 'Confira o relatório' using errcode = 'TC422', detail = jsonb_build_object('campos', to_jsonb(v_campos))::text;
  end if;

  -- Os parâmetros são os em vigor: se saiu uma versão nova entre a leitura e a emissão, calcula de novo.
  if v_versao_param <> coalesce(reforma_parametros_versao_atual(), 0) then
    perform recusar_motivo('Os parâmetros mudaram desde o cálculo. Calcule de novo antes de emitir', 'PARAMETROS_MUDARAM');
  end if;

  -- O cenário é o gravado, na versão que a api-portal leu (e precisa existir: o regime vem dele).
  select * into c from reforma_cenarios where escritorio_id = p_escritorio for update;
  if c.id is null or c.regime_atual is null then
    perform recusar_motivo('Informe o regime de hoje antes de emitir', 'CENARIO_INCOMPLETO');
  end if;
  if c.versao <> v_versao_cen or (p_dados -> 'entradas' -> 'cenario' ->> 'versao') is distinct from c.versao::text then
    perform conflito_versao('reforma_cenarios', c.id);
  end if;

  -- A trava dos 5%, com os dados de agora (não com o que veio no pedido).
  select x.total, x.sem into v_total, v_sem from reforma_sem_classificacao(p_escritorio, reforma_dados_financeiro(p_escritorio)) x;
  if reforma_emissao_travada(v_total, v_sem) then
    perform recusar_motivo('Mais de 5% das despesas estão sem classificação. Classifique antes de emitir', 'SEM_CLASSIFICACAO');
  end if;

  -- O número do relatório no escritório. O cenário travado acima serializa duas emissões juntas.
  select coalesce(max(numero), 0) + 1 into v_numero from reforma_emissoes where escritorio_id = p_escritorio;

  insert into reforma_emissoes (escritorio_id, numero, emitido_por, versao_parametros, versao_motor, versao_cenario,
                                escritorio, entradas, art127_condicoes, art127_declarado_por, art127_declarado_em,
                                despesas_total, sem_classificacao, resultado)
  select p_escritorio, v_numero, p_pessoa, v_versao_param, v_motor, c.versao,
         jsonb_build_object('nome', x.nome, 'razaoSocial', x.razao_social, 'cnpj', x.cnpj),
         p_dados -> 'entradas', c.art127_condicoes, c.art127_declarado_por, c.art127_declarado_em,
         v_total, v_sem, p_dados -> 'resultado'
    from escritorios x where x.id = p_escritorio
  returning * into e;

  perform registrar_historico('reforma.relatorio_emitido', 'reforma_emissoes', e.id::text,
    jsonb_build_object('numero', e.numero, 'versaoParametros', e.versao_parametros));
  return reforma_emissao_resumo(e);
end $$;

-- As emissões anteriores, da mais nova para a mais antiga, e a versão dos parâmetros em vigor (a
-- tela avisa quando ela é mais nova que a da última emissão).
create function portal_reforma_emissoes(p_pessoa uuid, p_escritorio uuid) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  perform reforma_entrar(p_pessoa, p_escritorio, 'reforma.ver');
  return jsonb_build_object(
    'versaoAtual', (select jsonb_build_object('numero', v.numero, 'publicadaEm', v.publicada_em)
                      from reforma_parametros_versoes v where v.numero = reforma_parametros_versao_atual()),
    'emissoes', coalesce((select jsonb_agg(reforma_emissao_resumo(e) order by e.numero desc)
                            from reforma_emissoes e where e.escritorio_id = p_escritorio), '[]'::jsonb));
end $$;

-- Uma emissão, para reabrir igual ao emitido: o retrato, o resultado guardado e os parâmetros da
-- versão guardada (as tabelas dos parâmetros são só de inserção, então a versão não muda).
create function portal_reforma_emissao(p_pessoa uuid, p_escritorio uuid, p_id uuid) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare e reforma_emissoes;
begin
  perform reforma_entrar(p_pessoa, p_escritorio, 'reforma.ver');
  select * into e from reforma_emissoes where escritorio_id = p_escritorio and id = p_id;
  if e.id is null then raise exception 'Relatório não encontrado' using errcode = 'TC404'; end if;
  return reforma_emissao_resumo(e) || jsonb_build_object(
    'escritorio', e.escritorio,
    'entradas', e.entradas,
    'art127', jsonb_build_object('condicoes', to_jsonb(e.art127_condicoes),
                                 'declaradoPor', pessoa_ref(e.art127_declarado_por), 'declaradoEm', e.art127_declarado_em),
    'despesasTotal', e.despesas_total,
    'semClassificacao', e.sem_classificacao,
    'parametros', reforma_parametros_json(e.versao_parametros),
    'resultado', e.resultado);
end $$;

-- ---------------------------------------------------------------------------------------
-- 5. Inventário (PT-11). O retrato leva o pró-labore e o nome dos fornecedores: mesma base legal
--    do cenário (DC21). Exportada ao escritório (PT-15).

insert into inventario_dados (tabela, dado_pessoal, o_que, para_que, base_legal, controlador, prazo, no_fim, situacao, exportar) values
 ('reforma_emissoes', true,
  'Relatórios emitidos da calculadora: quem e quando, o retrato das entradas (com pró-labore e art. 127), a versão dos parâmetros e o resultado',
  'Guardar o relatório da simulação tributária para reabrir igual ao entregue ao contador (FI-26). Sem a distribuição de lucros',
  'Legítimo interesse do escritório (LGPD, art. 7º, IX), finalidade simulação tributária (DC21)', 'Escritório',
  'Enquanto o escritório for cliente do T3jus e 5 anos depois do fim do contrato',
  'Exportado ao escritório e apagado com ele', 'APROVADO', true);

call fechar_acesso();
