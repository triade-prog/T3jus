-- O aceite dos Termos de uso e da Política de privacidade no "Quero assinar" do Portal (F2.29; SC-04,
-- CO-09; migration 1212, desenho D49): o pedido exige as versões em vigor e grava o aceite ASSINATURA
-- na mesma transação (versão, código do texto, papel, frase); versão ausente ou velha recusa com
-- TERMOS_DESATUALIZADOS e as versões em vigor, sem pedido, sem evento e sem aceite; a repetição não
-- duplica, mas grava a versão nova; o dia 8 (só consulta) grava pedido e aceite; a equipe, outro
-- escritório e quem não pode pedir são recusados antes do aceite. As versões vêm de
-- documentos_vigentes(), nunca fixas (revisão do plano, mudança 7).
begin;
select plan(27);

create function pg_temp.relogio(p text) returns timestamptz language sql as $$ select ajustar_relogio(p::timestamptz - now()) $$;
select pg_temp.relogio('2026-11-20 09:00-03');

create temp table ids as select
  teste.equipe('Carol Andrade', 'ADMINISTRACAO') as adm,
  teste.pessoa('Marina Ribeiro') as marina,
  teste.pessoa('Bruno Matos') as bruno,
  teste.pessoa('Larissa Costa') as lara,
  teste.pessoa('Ana Lúcia Prado') as ana,
  teste.pessoa('Lucas Buriti') as lucas;

create temp table c (ribeiro uuid, ipe uuid, buriti uuid);
update configuracoes set valor = 'true' where chave = 'teste_gratis_ligado';
insert into c select console_criar_escritorio(adm, 'Ribeiro & Matos Advocacia', 'São Paulo', 'SP'),
  console_criar_escritorio(adm, 'Ipê Advocacia', 'Brasília', 'DF'),
  console_criar_escritorio(adm, 'Buriti Advocacia', 'Fortaleza', 'CE') from ids;
update configuracoes set valor = 'false' where chave = 'teste_gratis_ligado';
select limpar_contexto();
insert into vinculos (pessoa_id, escritorio_id, funcao, criado_por, criado_em)
            select marina, ribeiro, 'SOCIO', adm, app_now() - interval '2 days' from ids, c
  union all select bruno, ribeiro, 'SOCIO', adm, app_now() - interval '1 day' from ids, c
  union all select lara, ribeiro, 'EQUIPE', adm, app_now() from ids, c
  union all select ana, ipe, 'SOCIO', adm, app_now() from ids, c
  union all select lucas, buriti, 'SOCIO', adm, app_now() from ids, c;
update pessoas set senha_criada_em = now() where id in (select unnest(array[marina, bruno, lara, ana, lucas]) from ids);

create function pg_temp.t(p_esc uuid) returns testes_gratis language sql as $$ select * from testes_gratis where escritorio_id = p_esc $$;
create function pg_temp.motivo(p jsonb) returns text language sql as $$ select coalesce(p -> 'detalhe' ->> 'motivo', p ->> 'codigo', 'ok') $$;
create function pg_temp.quero(p_pessoa uuid, p_esc uuid, p_dados jsonb) returns jsonb language sql as $$
  select teste.erro(format('select portal_quero_assinar(%L, %L, %L)', p_pessoa, p_esc, p_dados)) $$;
-- O corpo certo com a versão em vigor mais um desvio (0 = a em vigor).
create function pg_temp.dados(p_mais_termos integer default 0, p_mais_privacidade integer default 0) returns jsonb language sql as $$
  select teste.quero_assinar_dados('Depois das 18h')
    || jsonb_build_object('versaoTermos', (documentos_vigentes() -> 'termos' ->> 'versao')::int + p_mais_termos,
                          'versaoPrivacidade', (documentos_vigentes() -> 'privacidade' ->> 'versao')::int + p_mais_privacidade) $$;
create function pg_temp.aceites(p_esc uuid) returns integer language sql as $$
  select count(*)::int from aceites_documentos where escritorio_id = p_esc and contexto = 'ASSINATURA' $$;

-- O primeiro acesso em 27/11: Ribeiro e Ipê em teste até 03/12. A Buriti é piloto (dispensado).
select console_teste_dispensar(adm, buriti, (pg_temp.t(buriti)).versao, 'Escritório piloto: o combinado de fundador está no desconto') from ids, c;
select pg_temp.relogio('2026-11-27 10:00-03');
select escolher_escritorio(marina, gen_random_uuid(), ribeiro), escolher_escritorio(ana, gen_random_uuid(), ipe) from ids, c;
select limpar_contexto();
select pg_temp.relogio('2026-12-01 16:20-03');

-- ---------------------------------------------------------------------------------------
-- 1. Versão errada, ausente, sem frase: nada gravado
create temp table e1 as select pg_temp.quero(marina, ribeiro, pg_temp.dados(1, 0)) as j from ids, c;
select is((select j ->> 'codigo' from e1), 'TC422', 'SC-04: Termos de outra versão, o pedido é recusado');
select is((select j -> 'detalhe' from e1), jsonb_build_object('motivo', 'TERMOS_DESATUALIZADOS', 'termos', documentos_vigentes() -> 'termos',
  'privacidade', documentos_vigentes() -> 'privacidade'), 'SC-04: com TERMOS_DESATUALIZADOS e as versões em vigor para a janela');
select is((select pg_temp.motivo(pg_temp.quero(marina, ribeiro, pg_temp.dados(0, -1))) from ids, c), 'TERMOS_DESATUALIZADOS',
  'Política de outra versão: recusada');
select is((select pg_temp.motivo(pg_temp.quero(marina, ribeiro, '{"recado": "Depois das 18h"}')) from ids, c), 'TERMOS_DESATUALIZADOS',
  'CO-09: sem as versões (o pedido de antes da 1212), recusado');
select is((select pg_temp.quero(marina, ribeiro, pg_temp.dados() - 'frase') -> 'detalhe' -> 'campos' from ids, c), '["frase"]'::jsonb,
  'sem a frase: recusado');
select ok((select (pg_temp.t(ribeiro)).quer_assinar_em is null from c)
          and (select pg_temp.aceites(ribeiro) = 0 from c)
          and not exists (select 1 from historico h, c where h.escritorio_id = c.ribeiro and h.acao = 'teste.quer_assinar'),
  'SC-04: recusado, sem pedido, sem evento e sem aceite');

-- 2. Versões certas: o pedido e o aceite juntos
select is((select portal_quero_assinar(marina, ribeiro, pg_temp.dados()) ->> 'novo' from ids, c), 'true', 'SC-04: a sócia pede com a caixa marcada');
select is((select array_agg(documento || '|' || contexto || '|' || papel || '|' || versao_documento order by documento)
             from aceites_documentos a, c where a.escritorio_id = c.ribeiro),
  array['PRIVACIDADE|ASSINATURA|SOCIO_RESPONSAVEL|' || (documentos_vigentes() -> 'privacidade' ->> 'versao'),
        'TERMOS|ASSINATURA|SOCIO_RESPONSAVEL|' || (documentos_vigentes() -> 'termos' ->> 'versao')],
  'SC-04: duas linhas ASSINATURA, na versão em vigor, com o papel de sócia responsável');
select ok((select bool_and(a.sha256 = configuracao(lower(a.documento) || '_sha256') #>> '{}' and a.pessoa_id = ids.marina)
             from aceites_documentos a, ids, c where a.escritorio_id = c.ribeiro), 'SC-04: o código do texto é o de configuracoes, e a pessoa é a da sessão');
select ok((select bool_and(a.frase = 'Li e aceito os Termos de uso em nome do escritório e li a Política de privacidade.')
             from aceites_documentos a, c where a.escritorio_id = c.ribeiro), 'SC-04: a frase da caixa (FRASE_ACEITE_ASSINATURA) fica gravada');
select is((select t.quer_assinar_recado || ' ' || (t.quer_assinar_por = ids.marina) from ids, c, pg_temp.t(ribeiro) t),
  'Depois das 18h true', 'CO-09: o pedido guarda o recado e quem pediu; o recado não vai ao aceite');
select is((select count(*)::int from historico h, c where h.escritorio_id = c.ribeiro and h.acao = 'teste.quer_assinar'), 1,
  'o pedido vai ao histórico interno uma vez');

-- 3. Repetição
select is((select portal_quero_assinar(marina, ribeiro, pg_temp.dados()) ->> 'novo' from ids, c), 'false', 'CO-09: apertar de novo não cria pedido');
select is((select pg_temp.aceites(ribeiro) from c), 2, 'SC-04: e não duplica o aceite da mesma versão');
select is((select pg_temp.motivo(pg_temp.quero(marina, ribeiro, pg_temp.dados(1, 0))) from ids, c), 'TERMOS_DESATUALIZADOS',
  'SC-04: com o pedido já feito, a versão continua conferida');
select is((select portal_quero_assinar(bruno, ribeiro, pg_temp.dados()) ->> 'novo' from ids, c), 'false', 'o segundo sócio também pode pedir');
select is((select array_agg(distinct papel) from aceites_documentos a, ids where a.pessoa_id = ids.bruno and a.contexto = 'ASSINATURA'),
  array['SOCIO'], 'SC-04: e o aceite dele fica como SOCIO');

-- 4. A versão nova com a janela aberta: recusa a velha e grava a nova
update configuracoes set valor = to_jsonb((valor #>> '{}')::int + 1) where chave = 'termos_versao';
update configuracoes set valor = to_jsonb(repeat('a', 64)) where chave = 'termos_sha256';
select is((select pg_temp.quero(marina, ribeiro, pg_temp.dados(-1, 0)) -> 'detalhe' -> 'termos' -> 'versao' from ids, c),
  documentos_vigentes() -> 'termos' -> 'versao', 'SC-04: a versão de antes é recusada, e a recusa traz a nova');
select is((select portal_quero_assinar(marina, ribeiro, pg_temp.dados()) ->> 'novo' from ids, c), 'false', 'com a versão nova, a sócia pede de novo');
select is((select count(*)::int from aceites_documentos a, ids where a.pessoa_id = ids.marina and a.contexto = 'ASSINATURA' and a.documento = 'TERMOS'), 2,
  'SC-04: fica a linha da versão nova dos Termos, ao lado da antiga');

-- 5. Quem não pode pedir: recusado antes do aceite
select is((select pg_temp.motivo(pg_temp.quero(lara, ribeiro, pg_temp.dados())) from ids, c), 'TC401', 'CO-09: a equipe do escritório não pede');
select is((select count(*)::int from aceites_documentos a, ids where a.pessoa_id = ids.lara), 0,
  'nem grava aceite');
select is((select pg_temp.motivo(pg_temp.quero(marina, ipe, pg_temp.dados())) from ids, c), 'TC401', 'PT-01: outro escritório é recusado');
select is((select pg_temp.motivo(pg_temp.quero(lucas, buriti, pg_temp.dados())) from ids, c), 'QUERO_ASSINAR_FORA_DO_TESTE',
  'CO-09: o piloto dispensado não pede');
select is((select pg_temp.aceites(buriti) from c), 0, 'e a recusa não grava aceite');

-- 6. O dia 8 (só consulta): grava pedido e aceite
select pg_temp.relogio('2026-12-04 09:30-03');
select is((select teste_situacao(ipe) from c), 'ACABOU', 'a Ipê está no dia 8, só consulta');
select is((select portal_quero_assinar(ana, ipe, pg_temp.dados()) ->> 'novo' || ' ' || (pg_temp.aceites(ipe)) from ids, c), 'true 2',
  'SC-04: no dia 8 a sócia pede, e o pedido e o aceite ficam gravados');

select * from finish();
rollback;
