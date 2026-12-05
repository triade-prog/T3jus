-- O registro da versão aceita dos Termos de uso e da Política de privacidade no convite (F2.14,
-- frente 1; SC-04, PT-11, PT-20; migrations 1210 e 1211): a tabela só de inserção com o escritório,
-- a versão em vigor e o código do texto em configuracoes, o inventário, o aceite do convite no
-- Portal (papel, versão, código, frase), a versão desatualizada recusada sem gravar nada, o Console
-- sem aceite, a repetição, o aceite com o Portal só para consulta, o escritório do convite nunca
-- fechado, fora dos 6 meses dos registros de entrada, o fim da guarda e a função de 3 argumentos fora.
-- As versões vêm de documentos_vigentes(), nunca fixas (revisão do teste-ligar, mudança 7): a 1215
-- passou à versão 2 sem mudar este arquivo. O endereço de rede e o navegador estão na 212.
begin;
select plan(58);

create function pg_temp.relogio(p text) returns timestamptz language sql as $$ select ajustar_relogio(p::timestamptz - now()) $$;
select pg_temp.relogio('2026-12-02 09:00-03');

create temp table ids as select
  teste.equipe('Carol Andrade', 'ADMINISTRACAO') as adm,
  teste.pessoa('Renata Cedro') as renata,
  teste.pessoa('Bruno Lima') as bruno,
  teste.pessoa('Lia Souza') as lia,
  teste.pessoa('Davi Prado') as davi,
  teste.pessoa('Ana Ipê') as ana,
  teste.pessoa('Eva Nunes') as eva,
  teste.pessoa('Henrique Moura') as henrique,
  teste.pessoa('Fábio Reis') as fabio,
  teste.pessoa('Marcos Teles') as marcos,
  teste.pessoa('Joana Jatobá') as joana;

create temp table c (cedro uuid, ipe uuid, ribeiro uuid, jatoba uuid, angico uuid);
insert into c (cedro, ipe, ribeiro, jatoba)
  select console_criar_escritorio(adm, 'Cedro & Lima Advocacia', 'Recife', 'PE'),
         console_criar_escritorio(adm, 'Ipê Advocacia', 'Brasília', 'DF'),
         console_criar_escritorio(adm, 'Ribeiro & Matos Advocacia', 'São Paulo', 'SP'),
         console_criar_escritorio(adm, 'Jatobá Advogados', 'Ilhéus', 'BA') from ids;
update configuracoes set valor = 'true' where chave = 'teste_gratis_ligado';
update c set angico = console_criar_escritorio(adm, 'Angico Advocacia', 'Aracaju', 'SE') from ids;
update configuracoes set valor = 'false' where chave = 'teste_gratis_ligado';
select limpar_contexto();

-- Cedro: Renata é a primeira sócia (a responsável), Bruno o segundo; Lia e Davi da equipe.
insert into vinculos (pessoa_id, escritorio_id, funcao, criado_por, criado_em)
            select renata, cedro, 'SOCIO', adm, app_now() - interval '2 days' from ids, c
  union all select bruno, cedro, 'SOCIO', adm, app_now() - interval '1 day' from ids, c
  union all select ana, ipe, 'SOCIO', adm, app_now() - interval '1 day' from ids, c
  union all select henrique, angico, 'SOCIO', adm, app_now() from ids, c
  union all select joana, jatoba, 'SOCIO', adm, app_now() - interval '1 day' from ids, c
  -- Marcos: o vínculo mais antigo no Ribeiro (aberto) e o mais novo no Jatobá (fechado abaixo).
  union all select marcos, ribeiro, 'SOCIO', adm, app_now() - interval '1 day' from ids, c
  union all select marcos, jatoba, 'SOCIO', adm, app_now() from ids, c;
update pessoas set senha_criada_em = now() where id in (select unnest(array[henrique]) from ids);
select portal_convidar(renata, cedro, lia, 'Lia Souza', array['COMERCIAL']),
       portal_convidar(renata, cedro, davi, 'Davi Prado', array['COMERCIAL']) from ids, c;
select limpar_contexto();

-- O Jatobá fechou há 40 dias (o acesso do Portal acabou).
select set_config('t3jus.mudando_contrato', 'on', true);
update escritorios set contrato_fim_em = hoje_brasilia() - 40 where id = (select jatoba from c);
select set_config('t3jus.mudando_contrato', '', true);

-- A versão em vigor de cada documento mais um desvio (0 = a em vigor).
create function pg_temp.v(p_doc text) returns integer language sql as $$ select (documentos_vigentes() -> p_doc ->> 'versao')::int $$;
create function pg_temp.dados(p_mais_termos integer, p_mais_privacidade integer) returns jsonb language sql as $$
  select jsonb_build_object('versaoTermos', pg_temp.v('termos') + p_mais_termos, 'versaoPrivacidade', pg_temp.v('privacidade') + p_mais_privacidade,
           'frase', 'Li e aceito os Termos de uso e a Política de privacidade.') $$;
create function pg_temp.aceitar(p_pessoa uuid, p_nome text, p_sistema text, p_dados jsonb) returns jsonb language sql as $$
  select teste.erro(format('select aceitar_convite(%L, %L, %L, %L)', p_pessoa, p_nome, p_sistema, p_dados)) $$;
create function pg_temp.aceites(p_pessoa uuid) returns integer language sql as $$
  select count(*)::int from aceites_documentos where pessoa_id = p_pessoa $$;
create function pg_temp.aceites_esc(p_esc uuid) returns integer language sql as $$
  select count(*)::int from aceites_documentos where escritorio_id = p_esc $$;
create function pg_temp.motivo(p jsonb) returns text language sql as $$ select coalesce(p -> 'detalhe' ->> 'motivo', p ->> 'codigo', 'ok') $$;

-- ---------------------------------------------------------------------------------------
-- 1. Estrutura
select ok((select attnotnull from pg_attribute where attrelid = 'aceites_documentos'::regclass and attname = 'escritorio_id'),
  'PT-01: escritorio_id não nulo');
select ok(exists (select 1 from pg_constraint where conrelid = 'aceites_documentos'::regclass and contype = 'f'
                   and confrelid = 'escritorios'::regclass), 'com chave para escritorios');
select ok((select relrowsecurity and relforcerowsecurity from pg_class where oid = 'aceites_documentos'::regclass), 'RLS forçado');
select is((select array_agg(polname::text order by polname) from pg_policy where polrelid = 'aceites_documentos'::regclass),
  array['fim_da_guarda', 'isolamento_escritorio'], 'isolamento por escritório e a saída no fim da guarda');
select is((select array_agg(tgname::text order by tgname) from pg_trigger where tgrelid = 'aceites_documentos'::regclass and not tgisinternal),
  array['aceites_somente_insercao', 'contrato_aceita_escrita'], 'a trava de só consulta e só inserção, sem controle de edição (a linha não muda)');
select ok(exists (select 1 from pg_index where indrelid = 'aceites_documentos'::regclass and indisunique and indnkeyatts = 6),
  'índice único do aceite');
select is((select array_agg(attname::text order by attname) from pg_attribute where attrelid = 'aceites_documentos'::regclass and attname in ('ip', 'navegador') and not attisdropped),
  array['ip', 'navegador'], 'SC-04: com o endereço de rede e o navegador desde a 1215 (F2.30)');

-- 2. A versão em vigor
select is(documentos_vigentes(), jsonb_build_object(
    'termos', jsonb_build_object('versao', configuracao('termos_versao'), 'vigencia', configuracao('termos_vigencia'), 'sha256', configuracao('termos_sha256')),
    'privacidade', jsonb_build_object('versao', configuracao('privacidade_versao'), 'vigencia', configuracao('privacidade_vigencia'), 'sha256', configuracao('privacidade_sha256'))),
  'SC-04: documentos_vigentes devolve versão, vigência e código de cada documento');
select ok((select bool_and(jsonb_typeof(valor) = 'number' and (valor #>> '{}')::numeric = (valor #>> '{}')::int)
             from configuracoes where chave in ('termos_versao', 'privacidade_versao')), 'a versão é um inteiro');
select ok((select bool_and(valor #>> '{}' ~ '^[0-9a-f]{64}$') from configuracoes where chave in ('termos_sha256', 'privacidade_sha256')),
  'o código tem 64 hexadecimais');
select ok((select bool_and((valor #>> '{}')::date is not null) from configuracoes where chave in ('termos_vigencia', 'privacidade_vigencia')),
  'a vigência é uma data');

-- 3. Inventário
select is((select row(situacao, controlador, exportar)::text from inventario_dados where tabela = 'aceites_documentos'),
  row('APROVADO', 'T3jus', false)::text, 'PT-11: prazo aprovado, o T3jus é o controlador e não sai na exportação');
select ok((select base_legal like '%art. 7º, VI%' and prazo like '%5 anos depois do fim do contrato%'
             and prazo like '%no teste grátis não assinado, 12 meses depois de o acesso fechar%'
             from inventario_dados where tabela = 'aceites_documentos'), 'PT-11: base legal e prazo com o teste não assinado');

-- ---------------------------------------------------------------------------------------
-- 4. Convite no Portal com as versões certas
select is((select dados_convite(renata, 'PORTAL') ->> 'escritorio' from ids), 'Cedro & Lima Advocacia', 'o convite mostra o Cedro');
select is((select pg_temp.aceitar(renata, 'Renata Cedro', 'PORTAL', pg_temp.dados(0, 0)) from ids), null, 'SC-04: Renata aceita');
select is((select array_agg(documento || '|' || contexto || '|' || papel || '|' || versao_documento order by documento)
             from aceites_documentos a, ids where a.pessoa_id = ids.renata),
  array['PRIVACIDADE|CONVITE|SOCIO_RESPONSAVEL|' || pg_temp.v('privacidade'), 'TERMOS|CONVITE|SOCIO_RESPONSAVEL|' || pg_temp.v('termos')],
  'SC-04: duas linhas do convite, com o papel de sócia responsável');
select ok((select bool_and(a.sha256 = configuracao(lower(a.documento) || '_sha256') #>> '{}') from aceites_documentos a, ids where a.pessoa_id = ids.renata),
  'SC-04: o código do texto é o de configuracoes');
select ok((select bool_and(a.escritorio_id = c.cedro and a.frase = 'Li e aceito os Termos de uso e a Política de privacidade.')
             from aceites_documentos a, ids, c where a.pessoa_id = ids.renata), 'no escritório que o convite mostrou, com a frase marcada');
select is((select h.dados - 'sistema' from historico h, ids where h.acao = 'acesso.convite_aceito' and h.entidade_id = ids.renata::text),
  jsonb_build_object('termos_aceitos', true, 'termos_versao', pg_temp.v('termos'), 'privacidade_versao', pg_temp.v('privacidade')),
  'PT-03: o evento leva as versões, sem endereço de rede');
select ok((select senha_criada_em is not null and nome = 'Renata Cedro' from pessoas, ids where id = ids.renata), 'e a senha fica criada');
select is((select pg_temp.aceitar(bruno, 'Bruno Lima', 'PORTAL', pg_temp.dados(0, 0)) from ids), null, 'Bruno aceita');
select is((select array_agg(distinct papel) from aceites_documentos a, ids where a.pessoa_id = ids.bruno), array['SOCIO'], 'o segundo sócio fica como SOCIO');
select is((select pg_temp.aceitar(lia, 'Lia Souza', 'PORTAL', pg_temp.dados(0, 0)) from ids), null, 'Lia aceita');
select is((select array_agg(distinct papel) from aceites_documentos a, ids where a.pessoa_id = ids.lia), array['USUARIO'],
  'quem não é sócio fica como USUARIO');

-- 5. Versão errada ou ausente: nada gravado
create temp table e1 as select pg_temp.aceitar(davi, 'Davi P.', 'PORTAL', pg_temp.dados(1, 0)) as j from ids;
select is((select j ->> 'codigo' from e1), 'TC422', 'versão velha: recusada');
select is((select j -> 'detalhe' from e1), jsonb_build_object('motivo', 'TERMOS_DESATUALIZADOS', 'termos', documentos_vigentes() -> 'termos',
  'privacidade', documentos_vigentes() -> 'privacidade'), 'SC-04: com o motivo e as versões em vigor para a tela');
select is((select pg_temp.motivo(pg_temp.aceitar(davi, 'Davi P.', 'PORTAL', '{"frase": "Li e aceito os Termos de uso e a Política de privacidade."}')) from ids),
  'TERMOS_DESATUALIZADOS', 'sem as versões: recusado');
select is((select pg_temp.motivo(pg_temp.aceitar(davi, 'Davi P.', 'PORTAL', pg_temp.dados(0, 1))) from ids),
  'TERMOS_DESATUALIZADOS', 'Política velha: recusada');
select is((select pg_temp.aceitar(davi, 'Davi P.', 'PORTAL', pg_temp.dados(0, 0) - 'frase') -> 'detalhe' -> 'campos' from ids),
  '["frase"]'::jsonb, 'sem a frase: recusado');
select ok((select nome = 'Davi Prado' and senha_criada_em is null from pessoas, ids where id = ids.davi)
          and (select pg_temp.aceites(davi) = 0 from ids)
          and not exists (select 1 from historico h, ids where h.acao = 'acesso.convite_aceito' and h.entidade_id = ids.davi::text),
  'recusado: sem nome, senha_criada_em, evento nem aceite');

-- 6. Console: como antes, sem aceite
select is((select pg_temp.aceitar(adm, 'Carol Andrade', 'CONSOLE', '{}') from ids), null, 'o Console aceita sem versões');
select is((select pg_temp.aceites(adm) from ids), 0, 'F2.26: no Console, nenhum aceite');

-- 7. Repetir
select is((select pg_temp.aceitar(renata, 'Renata Cedro', 'PORTAL', pg_temp.dados(0, 0)) from ids), null, 'repetir não falha');
select is((select pg_temp.aceites(renata) from ids), 2, 'e continuam duas linhas');

-- O escritório do convite nunca é um fechado (revisão, mudança 2).
select is((select dados_convite(marcos, 'PORTAL') ->> 'escritorio' from ids), 'Ribeiro & Matos Advocacia',
  'o convite mostra o escritório aberto, não o mais novo fechado');
select is((select pg_temp.aceitar(marcos, 'Marcos Teles', 'PORTAL', pg_temp.dados(0, 0)) from ids), null, 'e o aceite não falha');
select ok((select pg_temp.aceites_esc(ribeiro) = 2 and pg_temp.aceites_esc(jatoba) = 0 from c), 'o aceite fica no escritório aberto');

-- O aceite exige o contexto do escritório.
select is((select teste.erro(format('select aceite_registrar(%L, %L, ''CONVITE'', %L)', cedro, davi, pg_temp.dados(0, 0))) ->> 'codigo' from ids, c),
  'TC401', 'sem entrar no escritório, aceite_registrar recusa');

-- 13. Exportação
select ok((select not (exportar_escritorio(renata, cedro) -> 'tabelas' ? 'aceites_documentos') from ids, c), 'PT-15: a exportação não traz os aceites');
select limpar_contexto();

-- ---------------------------------------------------------------------------------------
-- 8. Portal só para consulta: o aceite grava com a marca; sem ela, a mesma inserção é recusada.
-- Ipê: o contrato terminou hoje (30 dias de consulta).
select console_encerrar_contrato(adm, ipe, cl.versao, jsonb_build_object('fimEm', hoje_brasilia(), 'motivo', 'Distrato', 'nomeConfirmado', 'Ipê Advocacia'))
  from ids, c, clientes cl where cl.escritorio_id = c.ipe;
select limpar_contexto();
-- O fim cancela os convites pendentes; Eva entra depois, como sócia vinculada pela equipe nos 30 dias.
select set_config('t3jus.mudando_contrato', 'on', true);
insert into vinculos (pessoa_id, escritorio_id, funcao, criado_por) select eva, ipe, 'SOCIO', adm from ids, c;
select set_config('t3jus.mudando_contrato', '', true);
select is((select contrato_situacao(ipe) from c), 'CONSULTA', 'o Ipê está nos 30 dias de consulta');
select is((select pg_temp.aceitar(eva, 'Eva Nunes', 'PORTAL', pg_temp.dados(0, 0)) from ids), null, 'Eva aceita o convite nos 30 dias');
select is((select pg_temp.aceites(eva) from ids), 2, 'o aceite fica gravado');
select entrar_escritorio(eva, ipe, 'escritorio.ver') from ids, c;
select is(pg_temp.motivo(teste.erro(format(
  $q$insert into aceites_documentos (escritorio_id, pessoa_id, papel, documento, versao_documento, sha256, contexto, frase)
     values (%L, %L, 'USUARIO', 'TERMOS', 1, repeat('a', 64), 'VERSAO_NOVA', 'Li e aceito os Termos de uso.')$q$, (select ipe from c), (select eva from ids)))),
  'CONTRATO_ENCERRADO', 'sem a marca, a mesma inserção é recusada');
select limpar_contexto();

-- Angico: o teste grátis acabou (dia 9, TESTE_ENCERRADO).
select escolher_escritorio(henrique, gen_random_uuid(), angico) from ids, c;
select portal_convidar(henrique, angico, fabio, 'Fábio Reis', array['COMERCIAL']) from ids, c;
select limpar_contexto();
select pg_temp.relogio('2026-12-11 09:00-03');
select is((select portal_trava_escrita(angico) from c), 'TESTE_ENCERRADO', 'o teste do Angico acabou');
select is((select pg_temp.aceitar(fabio, 'Fábio Reis', 'PORTAL', pg_temp.dados(0, 0)) from ids), null, 'Fábio aceita o convite no dia 9');
select is((select pg_temp.aceites(fabio) from ids), 2, 'o aceite fica gravado');
select entrar_escritorio(fabio, angico, 'escritorio.ver') from ids, c;
select is(pg_temp.motivo(teste.erro(format(
  $q$insert into aceites_documentos (escritorio_id, pessoa_id, papel, documento, versao_documento, sha256, contexto, frase)
     values (%L, %L, 'USUARIO', 'TERMOS', 1, repeat('a', 64), 'VERSAO_NOVA', 'Li e aceito os Termos de uso.')$q$, (select angico from c), (select fabio from ids)))),
  'TESTE_ENCERRADO', 'sem a marca, a inserção é recusada pela trava do teste');
select limpar_contexto();

-- Só inserção.
select is((teste.erro($$ update aceites_documentos set frase = 'Outra frase qualquer' $$)) ->> 'codigo', 'TC010', 'PT-03: o aceite não muda');
select is((teste.erro($$ delete from aceites_documentos $$)) ->> 'codigo', 'TC010', 'PT-03: nem sai');

-- O Angico encerrado como teste não assinado: guarda curta.
select console_encerrar_contrato(adm, angico, cl.versao, jsonb_build_object('fimEm', hoje_brasilia(), 'motivo', 'Teste acabou sem assinatura',
         'nomeConfirmado', 'Angico Advocacia', 'testeNaoAssinado', true))
  from ids, c, clientes cl where cl.escritorio_id = c.angico;
select limpar_contexto();

-- ---------------------------------------------------------------------------------------
-- 11. Fora dos 6 meses dos registros de entrada
select pg_temp.relogio('2027-06-03 09:00-03');
select aplicar_prazos();
select ok(not exists (select 1 from historico h, ids where h.acao = 'acesso.convite_aceito' and h.entidade_id = ids.renata::text),
  'PT-11: o evento do convite sai em 6 meses');
select is((select pg_temp.aceites(renata) from ids), 2, 'SC-04: os aceites ficam');

-- 12. Fim da guarda
select pg_temp.relogio('2028-01-11 04:00-03');
select aplicar_prazos();
select is((select pg_temp.aceites_esc(angico) from c), 0, 'PT-11: no teste não assinado, saem 12 meses depois de o acesso fechar');
select is((select pg_temp.aceites_esc(ipe) from c), 2, 'os do Ipê (guarda de 5 anos) ficam');

select pg_temp.relogio('2031-12-03 04:00-03');
select aplicar_prazos();
select is((select pg_temp.aceites_esc(ipe) from c), 0, 'PT-11: 5 anos depois do fim, os aceites saem com o escritório');
select is((select pg_temp.aceites_esc(cedro) from c), 6, 'os do escritório que continua cliente ficam');

-- ---------------------------------------------------------------------------------------
-- 14 e 15. Quem pode chamar
select ok((select not prosecdef from pg_proc where oid = 'aceite_registrar(uuid,uuid,text,jsonb)'::regprocedure)
          and (select not prosecdef from pg_proc where oid = 'escritorio_do_convite(uuid)'::regprocedure),
  'aceite_registrar e escritorio_do_convite não são security definer');
select ok(not has_function_privilege('service_role', 'aceite_registrar(uuid,uuid,text,jsonb)', 'execute')
          and not has_function_privilege('service_role', 'escritorio_do_convite(uuid)', 'execute')
          and has_function_privilege('service_role', 'aceitar_convite(uuid,text,text,jsonb)', 'execute')
          and has_function_privilege('service_role', 'documentos_vigentes()', 'execute'),
  'a API chama aceitar_convite e documentos_vigentes, nunca aceite_registrar');
select is(to_regprocedure('aceitar_convite(uuid,text,text)'), null, '1211: a aceitar_convite sem versões não existe mais');

select * from finish();
rollback;
