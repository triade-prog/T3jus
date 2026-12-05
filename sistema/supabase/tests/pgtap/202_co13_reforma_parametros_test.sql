-- Calculadora da Reforma Tributária, parâmetros por migration (F3.207; CO-13 em parte, FI-26;
-- migrations 1220 e 1221): tabelas globais só de inserção, vigência por data sem sobreposição,
-- chaves iguais às do motor, leitura no formato do motor sem acesso pelo servidor e a carga inicial
-- com fonte na norma. O motor rodando com esta carga está em tests/reforma_carga.test.ts (vitest).
begin;
select plan(48);

-- ---------------------------------------------------------------------------------------
-- Tabelas globais, fechadas para a API.
select is((select array_agg(tabela order by tabela) from tabelas_sem_escritorio
            where tabela in ('reforma_parametros_versoes', 'reforma_parametros_chaves', 'reforma_parametros',
                             'municipios_ibge', 'reforma_iss_municipios')),
  array['municipios_ibge', 'reforma_iss_municipios', 'reforma_parametros', 'reforma_parametros_chaves', 'reforma_parametros_versoes'],
  'CO-13: as cinco tabelas são globais, com o motivo registrado');
select is((select count(*)::int from inventario_dados
            where tabela in ('reforma_parametros_versoes', 'reforma_parametros_chaves', 'reforma_parametros',
                             'municipios_ibge', 'reforma_iss_municipios') and not dado_pessoal and not exportar),
  5, 'CO-13: no inventário, sem dado pessoal e fora da exportação');
select ok(not has_function_privilege('service_role', 'reforma_parametros_json(integer)', 'execute')
      and not has_function_privilege('service_role', 'reforma_iss_json(text, integer)', 'execute')
      and not has_function_privilege('service_role', 'reforma_municipios_json(text)', 'execute'),
  'CO-13: o servidor não lê os parâmetros direto; só as funções da API (PR 4) depois de entrar no escritório');
select ok(not has_function_privilege('service_role', 'reforma_carregar_parametros(jsonb)', 'execute'),
  'CO-13: nem o Portal nem o Console carregam parâmetros; só a migration');
select ok(not has_table_privilege('service_role', 'reforma_parametros', 'insert')
      and not has_table_privilege('service_role', 'reforma_parametros', 'select'),
  'CO-13: o service_role não escreve nem lê a tabela');

-- ---------------------------------------------------------------------------------------
-- A carga inicial (1221).
select is((select row(numero, publicada_em, migration)::text from reforma_parametros_versoes),
  row(1, date '2026-12-04', '1221_reforma_parametros_carga.sql')::text, 'CO-13: a 1221 cria a versão 1, com a migration de origem');
select is((select count(*)::int from reforma_parametros where versao_parametros = 1), 85, 'CO-13: a versão 1 tem 85 parâmetros');
select is((select count(*)::int from reforma_parametros_chaves), 71, 'CO-13: 71 chaves, as de CHAVES_REFORMA (23 + 6 faixas × 8)');
select is((select array_agg(c.chave order by c.chave) from reforma_parametros_chaves c
            where not exists (select 1 from reforma_parametros p where p.versao_parametros = 1 and p.chave = c.chave)),
  null, 'CO-13: toda chave do motor tem valor na versão 1');
select is((select array_agg(distinct chave order by chave) from reforma_parametros p
            where versao_parametros = 1 and not exists (select 1 from reforma_parametros q where q.versao_parametros = 1 and q.chave = p.chave and q.vale_ate is null)),
  array['pis_cofins_cumulativo', 'pis_cofins_nao_cumulativo'], 'CO-13: só o PIS/Cofins acaba (em 2026); o resto fica aberto');
select is((select count(*)::int from (
            select vale_de, lag(vale_ate) over (partition by chave order by vale_de) as antes from reforma_parametros where versao_parametros = 1) x
          where antes is not null and vale_de <> antes + 1), 0, 'CO-13: nenhuma chave tem buraco entre as vigências');
select is((select count(*)::int from reforma_parametros where versao_parametros = 1 and situacao <> 'PREMISSA' and fonte_link is null), 0,
  'CO-13: toda linha de lei tem o link da norma');

-- Valores conferidos com a norma.
create function pg_temp.v(p_chave text, p_dia date) returns text language sql as $$
  select coalesce(valor_taxa::text, valor_centavos::text) || ' ' || situacao from reforma_parametros
   where versao_parametros = 1 and chave = p_chave and vale_de <= p_dia and (vale_ate is null or vale_ate >= p_dia) $$;
select is(pg_temp.v('cbs', '2026-06-01'), null, 'FI-26: sem CBS em 2026 (vale a regra de antes, com PIS/Cofins)');
select is(pg_temp.v('cbs', '2027-01-01'), '0.11200000 PREMISSA', 'FI-26: CBS de 11,20% em 2027, premissa até a resolução do Senado');
select is(pg_temp.v('cbs', '2028-12-01'), '0.11200000 PREMISSA', 'FI-26: CBS de 11,20% em 2028 (referência menos 0,1 ponto, art. 347)');
select is(pg_temp.v('cbs', '2029-01-01'), '0.11300000 PREMISSA', 'FI-26: CBS de 11,30% de 2029 em diante, premissa');
select is(pg_temp.v('ibs', '2027-05-01'), '0.00100000 LEI', 'FI-26: IBS de 0,1% em 2027 (LC 214/2025, art. 344)');
select is(pg_temp.v('ibs', '2031-01-01'), '0.05610000 PREMISSA', 'FI-26: IBS de 2031 = 30% da referência de 18,70%, premissa');
select is(pg_temp.v('ibs', '2040-01-01'), '0.18700000 PREMISSA', 'FI-26: IBS de 18,70% a partir de 2033, premissa');
select is(pg_temp.v('iss_mantido', '2028-01-01') || ' | ' || pg_temp.v('iss_mantido', '2029-01-01') || ' | ' || pg_temp.v('iss_mantido', '2032-01-01') || ' | ' || pg_temp.v('iss_mantido', '2033-01-01'),
  '1.00000000 LEI | 0.90000000 LEI | 0.60000000 LEI | 0.00000000 LEI', 'FI-26: ISS em 100% até 2028, 90% em 2029, 60% em 2032 e extinto em 2033');
select is(pg_temp.v('reducao_127_fator', '2027-01-01'), '0.70000000 LEI', 'FI-26: redução de 30% do art. 127 (fator 0,70)');
select is(pg_temp.v('simples_a4_f4_nominal', '2027-01-01') || ' | ' || pg_temp.v('simples_a4_f4_deduzir', '2027-01-01'),
  '0.14000000 LEI | 3978000 LEI', 'FI-26: Anexo IV, 4ª faixa: 14% e R$ 39.780,00');
select is((select sum(valor_taxa) from reforma_parametros where versao_parametros = 1 and chave in ('simples_a4_f4_pis', 'simples_a4_f4_cofins')),
  0.23::numeric, 'FI-26: na 4ª faixa, PIS + Cofins = 23,00% (não 23,05%)');
select is((select array_agg(s order by f) from (
            select f, (select sum(valor_taxa) from reforma_parametros where versao_parametros = 1 and chave like format('simples_a4_f%s_%%', f)
                         and chave !~ '_(limite|nominal|deduzir)$') as s from generate_series(1, 6) f) x),
  array[1, 1, 1, 1, 1, 1]::numeric[], 'FI-26: a partilha de cada faixa soma 100%');
select is(pg_temp.v('presuncao_acrescimo_irpj', '2026-12-01') || ' | ' || pg_temp.v('presuncao_acrescimo_irpj', '2027-01-01'),
  '0.10000000 LEI | 0.20000000 LEI', 'FI-26: acréscimo do IRPJ de 10% em 2026 e 20% desde 01/01/2027 (LC 239/2026)');
select is(pg_temp.v('presuncao_acrescimo_csll', '2026-03-01') || ' | ' || pg_temp.v('presuncao_acrescimo_csll', '2026-04-01') || ' | '
          || pg_temp.v('presuncao_acrescimo_csll', '2027-02-01') || ' | ' || pg_temp.v('presuncao_acrescimo_csll', '2027-03-01'),
  '0.00000000 LEI | 0.10000000 LEI | 0.10000000 LEI | 0.20000000 LEI', 'FI-26: CSLL sem acréscimo até mar/2026, 10% até fev/2027 e 20% desde 01/03/2027');
select is((select fonte_norma from reforma_parametros where versao_parametros = 1 and chave = 'presuncao_acrescimo_csll' and vale_de = '2027-03-01'),
  'LC 224/2025, alterada pela LC 239/2026', 'FI-26: a fonte do acréscimo é a LC 224/2025 alterada pela LC 239/2026');
select is(pg_temp.v('presuncao_acrescimo_limite', '2027-01-01'), '500000000 LEI', 'FI-26: o acréscimo vale acima de R$ 5 milhões');
select is(pg_temp.v('pis_cofins_cumulativo', '2026-06-01') || ' | ' || coalesce(pg_temp.v('pis_cofins_cumulativo', '2027-01-01'), 'nada'),
  '0.03650000 LEI | nada', 'FI-26: PIS/Cofins cumulativo de 3,65% só até 2026');

-- Porto Alegre.
select is((select row(uf, nome)::text from municipios_ibge where codigo_ibge = '4314902'), row('RS', 'Porto Alegre')::text,
  'CO-13: Porto Alegre está na lista do IBGE');
select is((select count(*)::int from reforma_iss_municipios), 2, 'CO-13: só Porto Alegre tem ISS carregado (2026 e 2027 em diante)');
select is((select jsonb_agg(jsonb_build_object('m', i ->> 'modalidade', 'ufm', i ->> 'ufmReais', 'qtd', i -> 'ufmPorMes', 's', i ->> 'situacao', 'de', i ->> 'valeDe'))
             from jsonb_array_elements(reforma_iss_json('4314902')) i),
  '[{"m": "FIXO", "de": "2026-01-01", "s": "LEI", "qtd": 35, "ufm": "6.0411"}, {"m": "FIXO", "de": "2027-01-01", "s": "PREMISSA", "qtd": 35, "ufm": "6.0411"}]'::jsonb,
  'CO-13: ISS fixo de 35 UFM de R$ 6,0411; de 2027 em diante a UFM é premissa');
select is(reforma_iss_json('3550308'), '[]'::jsonb, 'CO-13: município sem ISS carregado devolve lista vazia (o escritório informa)');
select is(reforma_municipios_json('RS'), '[{"uf": "RS", "nome": "Porto Alegre", "temIss": true, "codigoIbge": "4314902"}]'::jsonb,
  'CO-13: a lista de municípios por UF diz quem tem ISS carregado');

-- ---------------------------------------------------------------------------------------
-- A leitura no formato do motor (ParametrosReforma).
select is(reforma_parametros_versao_atual(), 1, 'CO-13: a versão em vigor é a 1');
select is((select jsonb_array_length(reforma_parametros_json() -> 'itens')), 85, 'CO-13: a leitura traz os 85 itens');
select is((select i from jsonb_array_elements(reforma_parametros_json(1) -> 'itens') i where i ->> 'chave' = 'cbs' and i ->> 'valeDe' = '2027-01-01'),
  jsonb_build_object('chave', 'cbs', 'valeDe', '2027-01-01', 'valeAte', '2028-12-31', 'valor', '0.11200000', 'situacao', 'PREMISSA',
    'fonte', jsonb_build_object('norma', 'LC 214/2025', 'artigo', 'arts. 14 e 347', 'link', 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm'),
    'observacao', (select observacao from reforma_parametros where chave = 'cbs' and vale_de = '2027-01-01')),
  'CO-13: cada item vem com chave, vigência, valor em texto com 8 casas, fonte e situação');
select is((select i ->> 'valor' from jsonb_array_elements(reforma_parametros_json(1) -> 'itens') i where i ->> 'chave' = 'simples_teto'),
  '480000000', 'CO-13: valor em centavos sai como texto inteiro');
select is(reforma_parametros_json(99), null, 'CO-13: versão que não existe não devolve nada');

-- ---------------------------------------------------------------------------------------
-- Só de inserção, sem sobreposição e sem chave ou valor errado.
select throws_ok($$ update reforma_parametros set valor_taxa = 0.5 where chave = 'cbs' $$, 'TC010', null,
  'CO-13: parâmetro publicado não muda (alíquota nova é versão nova)');
select throws_ok($$ delete from reforma_parametros_versoes $$, 'TC010', null, 'CO-13: versão publicada não se apaga');
select throws_ok($$ insert into reforma_parametros (versao_parametros, chave, tipo, valor_taxa, vale_de, vale_ate, situacao, fonte_norma)
                    values (1, 'cbs', 'TAXA', 0.1, '2028-06-01', '2029-05-31', 'PREMISSA', 'Teste de sobreposição') $$,
  'TC422', null, 'CO-13: vigências sobrepostas na mesma versão e chave são recusadas');
select throws_ok($$ insert into reforma_parametros (versao_parametros, chave, tipo, valor_centavos, vale_de, situacao, fonte_norma)
                    values (1, 'pis_cofins_cumulativo', 'CENTAVOS', 9, '2040-01-01', 'LEI', 'Tipo trocado') $$,
  '23503', null, 'CO-13: chave com o tipo trocado é recusada (taxa não vira centavos)');
select throws_ok($$ insert into reforma_parametros (versao_parametros, chave, tipo, valor_taxa, vale_de, vale_ate, situacao, fonte_norma)
                    values (1, 'pis_cofins_cumulativo', 'TAXA', 0.09, '2040-01-15', null, 'LEI', 'Meio do mês') $$, '23514', null,
  'CO-13: a vigência começa no dia 1');
select throws_ok($$ insert into reforma_parametros (versao_parametros, chave, tipo, valor_taxa, vale_de, vale_ate, situacao, fonte_norma)
                    values (1, 'pis_cofins_cumulativo', 'TAXA', 0.09, '2040-01-01', '2040-02-27', 'LEI', 'Fim fora do mês') $$, '23514', null,
  'CO-13: a vigência termina no último dia de um mês');

-- O carregador: versão repetida não duplica; chave desconhecida e 9 casas são recusadas.
select is(reforma_carregar_parametros('{"versao": 1, "publicadaEm": "2026-12-04", "motivo": "Colada de novo no SQL Editor", "migration": "1221_reforma_parametros_carga.sql", "parametros": []}'),
  false, 'CO-13: colar a carga de novo não carrega a versão outra vez');
select is(teste.erro($$ select reforma_carregar_parametros('{"versao": 2, "publicadaEm": "2026-12-05", "motivo": "Chave com erro de digitação", "migration": "1229_teste.sql",
                         "parametros": [{"chave": "cbs_2027", "valor": "0.1", "valeDe": "2027-01-01", "situacao": "PREMISSA", "norma": "Teste"}]}') $$) ->> 'codigo',
  'TC422', 'CO-13: chave desconhecida é recusada (erro de digitação não vira alíquota zero)');
select is(teste.erro($$ select reforma_carregar_parametros('{"versao": 2, "publicadaEm": "2026-12-05", "motivo": "Nona casa decimal na taxa", "migration": "1229_teste.sql",
                         "parametros": [{"chave": "cbs", "valor": "0.112000001", "valeDe": "2027-01-01", "situacao": "PREMISSA", "norma": "Teste"}]}') $$) ->> 'codigo',
  'TC422', 'CO-13: taxa com mais de 8 casas é recusada (o banco não arredonda calado)');

select * from finish();
rollback;
