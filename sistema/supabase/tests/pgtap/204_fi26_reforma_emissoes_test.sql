-- Calculadora da Reforma Tributária, o relatório emitido (F3.210; FI-26; migration 1224): só a
-- sócia dona emite, com a chave ligada; a trava dos 5% sem classificação é conferida pelo banco com
-- os dados de agora; a emissão é só de inserção, guarda quem emitiu, a declaração do art. 127 e a
-- versão dos parâmetros, que não muda quando sai uma versão nova; o isolamento entre escritórios
-- (PT-01); o histórico sem valores (PT-13) e o inventário (DC21).
begin;
select plan(38);

select ajustar_relogio(('2026-12-05 10:00-03'::timestamptz - now()));

create temp table ids as select
  teste.pessoa('Marina Ribeiro') as socia,
  teste.pessoa('Diego Almeida') as diego,
  teste.pessoa('Intrusa') as intrusa,
  teste.equipe('Carol', 'ADMINISTRACAO') as carol,
  teste.escritorio('Ribeiro & Matos') as rm,
  teste.escritorio('Outro Escritório') as outro;
select teste.vincular(socia, rm, 'SOCIO'), teste.vincular(intrusa, outro, 'SOCIO'), teste.vincular(carol, rm, 'ADMINISTRACAO') from ids;
select portal_convidar(socia, rm, diego, 'Diego Almeida', array['FINANCEIRO']) from ids;

-- Despesas pagas na janela: R$ 1.000,00 de aluguel e R$ 100,00 em Outras (9,09% do total).
create function pg_temp.conta(p_cat text, p_forn text, p_valor bigint, p_dia date) returns void
language sql as $$
  select portal_financeiro_conta_paga(i.socia, i.rm,
           (portal_financeiro_conta_lancar(i.socia, i.rm, jsonb_build_object('descricao', 'Conta de ' || p_cat, 'categoria', p_cat,
              'fornecedor', p_forn, 'valor', p_valor, 'vencimento', p_dia)) ->> 'id')::uuid,
           jsonb_build_object('pagaEm', p_dia, 'valor', p_valor))
    from ids i
$$;
select pg_temp.conta('ALUGUEL', 'Imobiliária Guaíba', 100000, '2026-03-05');
select pg_temp.conta('OUTRAS', 'Café da Esquina', 10000, '2026-04-05');

-- O corpo que a api-portal manda: o retrato e a série do motor (aqui, um resumo de um ano só).
create function pg_temp.corpo(p_versao_cen int, p_versao_param int default 1) returns jsonb
language sql as $$
  select jsonb_build_object(
    'versaoCenario', p_versao_cen, 'versaoParametros', p_versao_param, 'versaoMotor', 'reforma-1.0.0',
    'entradas', jsonb_build_object('financeiro', jsonb_build_object('receitaServico', 144000000), 'cenario', jsonb_build_object('versao', p_versao_cen)),
    'resultado', jsonb_build_array(jsonb_build_object('ano', 2027, 'versaoParametros', p_versao_param::text, 'versaoMotor', 'reforma-1.0.0',
      'melhor', 'SIMPLES_UNIFICADO', 'regimes', jsonb_build_array(jsonb_build_object('id', 'SIMPLES_UNIFICADO', 'rotulo', 'Simples unificado')))))
$$;

-- ---------------------------------------------------------------------------------------
-- Chave desligada e quem pode.
select is(teste.erro($$ select portal_reforma_emitir(socia, rm, pg_temp.corpo(1)) from ids $$),
  '{"codigo": "TC401", "detalhe": {"motivo": "REFORMA_DESLIGADA"}}'::jsonb, 'FI-26: com reforma_ligada desligada, não emite');
select is(teste.erro($$ select portal_reforma_emissoes(socia, rm) from ids $$) -> 'detalhe' ->> 'motivo', 'REFORMA_DESLIGADA',
  'FI-26: desligada, a lista também recusa');

update configuracoes set valor = 'true' where chave = 'reforma_ligada';

select is(teste.erro($$ select portal_reforma_emitir(socia, rm, pg_temp.corpo(1)) from ids $$) -> 'detalhe' ->> 'motivo', 'CENARIO_INCOMPLETO',
  'FI-26: sem o regime de hoje, não emite');

create temp table c1 as select portal_reforma_cenario_salvar(socia, rm, jsonb_build_object(
  'versao', 0, 'regimeAtual', 'SIMPLES_UNIFICADO', 'simples2027S1', 'UNIFICADO', 'municipioIbge', '4314902',
  'art127', jsonb_build_array(true, true, true, true, true))) j from ids;

select is(teste.erro($$ select portal_reforma_emitir(diego, rm, pg_temp.corpo(1)) from ids $$) ->> 'codigo', 'TC401',
  'FI-26: com o Financeiro, mas sem ser sócia, não emite (DC20)');
insert into funcao_acoes (funcao, acao) values ('EQUIPE', 'reforma.editar');
select is(teste.erro($$ select portal_reforma_emitir(diego, rm, pg_temp.corpo(1)) from ids $$) -> 'detalhe' ->> 'motivo', 'SO_SOCIO_DONO',
  'DC20: mesmo com a ação dada à equipe por engano, só a sócia dona emite');
delete from funcao_acoes where funcao = 'EQUIPE' and acao = 'reforma.editar';
select is(teste.erro($$ select portal_reforma_emitir(carol, rm, pg_temp.corpo(1)) from ids $$) ->> 'codigo', 'TC401',
  'FI-26: a equipe T3jus não emite pelo Portal');
select is(teste.erro($$ select portal_reforma_emitir(intrusa, rm, pg_temp.corpo(1)) from ids $$) ->> 'codigo', 'TC401',
  'PT-01: a sócia de outro escritório não emite neste');

-- ---------------------------------------------------------------------------------------
-- O que o banco confere no corpo.
select is(teste.erro($$ select portal_reforma_emitir(socia, rm, '{"versaoCenario": "1", "versaoMotor": "v1", "entradas": [], "resultado": {}}') from ids $$)
    -> 'detalhe' -> 'campos', '["versaoCenario", "versaoParametros", "versaoMotor", "entradas", "resultado"]'::jsonb,
  'FI-26: os campos errados voltam juntos');
select is(teste.erro($$ select portal_reforma_emitir(socia, rm, jsonb_set(pg_temp.corpo(1), '{resultado,0,versaoParametros}', '"2"')) from ids $$)
    -> 'detalhe' -> 'campos', '["resultado"]'::jsonb, 'FI-26: o resultado precisa ser todo da versão de parâmetros informada');
select is(teste.erro($$ select portal_reforma_emitir(socia, rm, pg_temp.corpo(2)) from ids $$) ->> 'codigo', 'TC409',
  'PT-19: o cenário precisa ser o gravado, na versão que o motor usou');

-- ---------------------------------------------------------------------------------------
-- A trava dos 5%.
select portal_reforma_classificacao_salvar(socia, rm, '{"nivel": "CATEGORIA", "chave": "OUTRAS", "tipo": "SEM_CLASSIFICACAO",
  "reducao": 0, "creditavel": "0", "pisCofins2026": false, "versao": 0}') from ids;
select is(teste.erro($$ select portal_reforma_emitir(socia, rm, pg_temp.corpo(1)) from ids $$),
  '{"codigo": "TC422", "detalhe": {"motivo": "SEM_CLASSIFICACAO"}}'::jsonb,
  'FI-26: com 9,09% das despesas sem classificação, a emissão fica travada');
select is((select array[total, sem] from ids, reforma_sem_classificacao(rm, reforma_dados_financeiro(rm))), array[110000, 10000]::bigint[],
  'FI-26: a conta da trava é a do motor: o resto da categoria sem classificação');
-- O fornecedor detalhado sai da categoria: classificado, a categoria fica sem resto.
select portal_reforma_classificacao_salvar(socia, rm, '{"nivel": "FORNECEDOR", "chave": "Café da Esquina", "tipo": "SIMPLES",
  "reducao": 0, "creditavel": "1", "pisCofins2026": false, "versao": 0}') from ids;
select is((select sem from ids, reforma_sem_classificacao(rm, reforma_dados_financeiro(rm))), 0::bigint,
  'FI-26: o fornecedor classificado sai do sem classificação da categoria');
select portal_reforma_classificacao_salvar(socia, rm, '{"nivel": "FORNECEDOR", "chave": "Café da Esquina", "tipo": "SEM_CLASSIFICACAO",
  "reducao": 0, "creditavel": "0", "pisCofins2026": false, "versao": 1}') from ids;
select is((select sem from ids, reforma_sem_classificacao(rm, reforma_dados_financeiro(rm))), 10000::bigint,
  'FI-26: o fornecedor sem classificação conta, mesmo com a categoria classificada');
select is(array[reforma_emissao_travada(100000, 5000), reforma_emissao_travada(100000, 5001), reforma_emissao_travada(0, 0)],
  array[false, true, false], 'FI-26: até 5% emite; acima de 5%, trava; sem despesas, não trava');
select portal_reforma_classificacao_remover(socia, rm, '{"nivel": "FORNECEDOR", "chave": "cafe da esquina", "versao": 2}') from ids;
select portal_reforma_classificacao_remover(socia, rm, '{"nivel": "CATEGORIA", "chave": "OUTRAS", "versao": 1}') from ids;

-- ---------------------------------------------------------------------------------------
-- A emissão.
create temp table e1 as select portal_reforma_emitir(socia, rm, pg_temp.corpo(1) || jsonb_build_object('escritorioId', outro, 'emitidoPor', intrusa)) j from ids;
select is((select array[j ->> 'numero', j -> 'emitidoPor' ->> 'id', j -> 'versaoParametros' ->> 'numero', j ->> 'versaoMotor', j -> 'melhor2027' ->> 'rotulo'] from e1),
  (select array['1', socia::text, '1', 'reforma-1.0.0', 'Simples unificado'] from ids),
  'FI-26: a emissão nasce com o número 1, a autora da sessão, a versão dos parâmetros e a do motor');
select is((select count(*)::int from reforma_emissoes e, ids where e.escritorio_id = ids.rm), 1, 'PT-01: a emissão fica no escritório da sessão');
select is((select count(*)::int from reforma_emissoes e, ids where e.escritorio_id = ids.outro), 0, 'PT-01: o escritório do corpo é ignorado');
select is((select array[e.art127_condicoes::text, e.art127_declarado_por::text, (e.art127_declarado_em = (c1.j -> 'art127' ->> 'declaradoEm')::timestamptz)::text,
                        e.escritorio ->> 'nome', e.despesas_total::text, e.sem_classificacao::text]
             from reforma_emissoes e, c1, ids where e.escritorio_id = ids.rm),
  (select array['{t,t,t,t,t}', socia::text, 'true', 'Ribeiro & Matos', '110000', '0'] from ids),
  'FI-26: guarda a declaração do art. 127 (quem e quando), o nome do escritório e as despesas, vindos do banco');

select ajustar_relogio(('2026-12-05 11:00-03'::timestamptz - now()));
create temp table e2 as select portal_reforma_emitir(socia, rm, pg_temp.corpo(1)) j from ids;
select is((select j ->> 'numero' from e2), '2', 'FI-26: a emissão seguinte é a de número 2');

-- A lista e reabrir.
create temp table l as select portal_reforma_emissoes(socia, rm) j from ids;
select is((select jsonb_agg(x ->> 'numero') from l, jsonb_array_elements(j -> 'emissoes') x), '["2", "1"]'::jsonb,
  'FI-26: a lista vem da mais nova para a mais antiga');
select is((select j -> 'versaoAtual' ->> 'numero' from l), '1', 'FI-26: a lista diz a versão dos parâmetros em vigor');
select ok((select not (j::text like '%resultado%' or j::text like '%entradas%') from l), 'FI-26: a lista vem sem o retrato nem o resultado');
create temp table r1 as select portal_reforma_emissao(socia, rm, (e1.j ->> 'id')::uuid) j from ids, e1;
select is((select array[j ->> 'numero', j -> 'entradas' -> 'financeiro' ->> 'receitaServico', j -> 'resultado' -> 0 ->> 'melhor',
                        j -> 'art127' -> 'declaradoPor' ->> 'nome', j -> 'parametros' ->> 'versaoId'] from r1),
  array['1', '144000000', 'SIMPLES_UNIFICADO', 'Marina Ribeiro', '1'],
  'FI-26: reabrir traz o retrato, o resultado guardado, a declaração e os parâmetros da versão guardada');
select is(teste.erro($$ select portal_reforma_emissao(socia, rm, gen_random_uuid()) from ids $$) ->> 'codigo', 'TC404',
  'FI-26: emissão que não existe dá não encontrado');

-- ---------------------------------------------------------------------------------------
-- Só inserção.
select is(teste.erro($$ update reforma_emissoes set versao_parametros = versao_parametros $$) ->> 'codigo', 'TC010',
  'FI-26: a emissão não muda');
select is(teste.erro($$ delete from reforma_emissoes $$) ->> 'codigo', 'TC010', 'FI-26: a emissão não se apaga');
select ok(not has_table_privilege('service_role', 'reforma_emissoes', 'select')
      and not has_table_privilege('service_role', 'reforma_emissoes', 'update')
      and not has_table_privilege('service_role', 'reforma_emissoes', 'delete'),
  'o servidor não lê nem muda a tabela direto');

-- ---------------------------------------------------------------------------------------
-- Uma versão nova dos parâmetros não muda o que foi emitido.
select reforma_carregar_parametros('{"versao": 2, "publicadaEm": "2026-12-05", "motivo": "Teste: a CBS de 2027 saiu no Senado",
  "migration": "1229_teste.sql", "parametros": []}');
select is((select portal_reforma_emissoes(socia, rm) -> 'versaoAtual' ->> 'numero' from ids), '2',
  'FI-26: com a versão nova publicada, a lista diz que há parâmetros mais novos');
select is((select array[x.n -> 'versaoParametros' ->> 'numero', x.n -> 'parametros' ->> 'versaoId',
                        (jsonb_array_length(x.n -> 'parametros' -> 'itens') = jsonb_array_length(r1.j -> 'parametros' -> 'itens'))::text,
                        (x.n -> 'resultado' = r1.j -> 'resultado')::text]
             from ids, e1, r1, lateral (select portal_reforma_emissao(socia, rm, (e1.j ->> 'id')::uuid) n) x),
  array['1', '1', 'true', 'true'], 'FI-26: a emissão guardada continua na versão 1, com os mesmos parâmetros e o mesmo resultado');
select is(teste.erro($$ select portal_reforma_emitir(socia, rm, pg_temp.corpo(1)) from ids $$) -> 'detalhe' ->> 'motivo', 'PARAMETROS_MUDARAM',
  'FI-26: calculado com a versão velha, não emite: calcula de novo');
select throws_ok($$ insert into reforma_emissoes (escritorio_id, numero, emitido_por, versao_parametros, versao_motor, versao_cenario, escritorio,
    entradas, art127_condicoes, despesas_total, sem_classificacao, resultado)
  select rm, 9, socia, 99, 'reforma-1.0.0', 1, '{}', '{}', '{f,f,f,f,f}', 0, 0, '[{}]' from ids $$, '23503', null,
  'FI-26: a emissão aponta para uma versão de parâmetros que existe');

-- ---------------------------------------------------------------------------------------
-- Isolamento, histórico e inventário.
select is((select portal_reforma_emissoes(intrusa, outro) -> 'emissoes' from ids), '[]'::jsonb,
  'PT-01: o outro escritório não vê as emissões deste');
select is(teste.erro($$ select portal_reforma_emissao(intrusa, outro, (e1.j ->> 'id')::uuid) from ids, e1 $$) ->> 'codigo', 'TC404',
  'PT-01: o outro escritório não reabre a emissão deste');
select limpar_contexto();
select entrar_escritorio(intrusa, outro, 'reforma.ver') from ids;
create temp table vistos (escritorio_id uuid);
grant insert on vistos to dominio;
set local role dominio;
insert into vistos select escritorio_id from reforma_emissoes;
reset role;
select is((select count(*)::int from vistos), 0, 'PT-01: com o outro escritório no contexto, a tabela não mostra nada deste');
select limpar_contexto();
select is((select count(*)::int from pg_policy where polname = 'isolamento_escritorio' and polrelid = 'reforma_emissoes'::regclass), 1,
  'PT-01: a tabela passa por proteger_tabela_escritorio');
select is((select array_agg(distinct k order by k) from historico h, jsonb_object_keys(h.dados) k where h.acao = 'reforma.relatorio_emitido'),
  array['numero', 'versaoParametros'], 'PT-13: o histórico da emissão vai sem valores');
select is((select tabela || ' ' || dado_pessoal || ' ' || exportar || ' ' || (base_legal like 'Legítimo interesse%') from inventario_dados where tabela = 'reforma_emissoes'),
  'reforma_emissoes true true true', 'DC21: no inventário, por legítimo interesse, e exportada ao escritório');

select * from finish();
rollback;
