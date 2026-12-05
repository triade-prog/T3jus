-- O endereço de rede e o navegador no registro do aceite, e a versão 2 em vigor (F2.30, com o F2.4;
-- SC-04, PT-11; migration 1215): as colunas novas (nulas para os aceites de antes), o endereço e o
-- navegador gravados no convite e no "Quero assinar" (que repassa p_dados - 'recado', 1212), o
-- endereço inválido vira nulo, o navegador sai sem caracteres de controle e cortado em 300, o banco
-- recusa navegador fora da regra numa inserção direta, a versão anterior é recusada, e o inventário e
-- configuracoes com o texto novo. As versões vêm de documentos_vigentes(), nunca fixas.
begin;
select plan(24);

create function pg_temp.relogio(p text) returns timestamptz language sql as $$ select ajustar_relogio(p::timestamptz - now()) $$;
select pg_temp.relogio('2026-12-16 09:00-03');

create temp table ids as select
  teste.equipe('Carol Andrade', 'ADMINISTRACAO') as adm,
  teste.pessoa('Renata Cedro') as renata,
  teste.pessoa('Bruno Lima') as bruno,
  teste.pessoa('Lia Souza') as lia,
  teste.pessoa('Davi Prado') as davi,
  teste.pessoa('Marina Ribeiro') as marina;

create temp table c (cedro uuid, ipe uuid, ribeiro uuid);
insert into c (cedro, ipe) select console_criar_escritorio(adm, 'Cedro & Lima Advocacia', 'Recife', 'PE'),
  console_criar_escritorio(adm, 'Ipê Advocacia', 'Brasília', 'DF') from ids;
update configuracoes set valor = 'true' where chave = 'teste_gratis_ligado';
update c set ribeiro = console_criar_escritorio(adm, 'Ribeiro & Matos Advocacia', 'São Paulo', 'SP') from ids;
update configuracoes set valor = 'false' where chave = 'teste_gratis_ligado';
select limpar_contexto();
insert into vinculos (pessoa_id, escritorio_id, funcao, criado_por, criado_em)
            select renata, cedro, 'SOCIO', adm, app_now() - interval '2 days' from ids, c
  union all select bruno, cedro, 'SOCIO', adm, app_now() - interval '1 day' from ids, c
  union all select lia, ipe, 'SOCIO', adm, app_now() - interval '1 day' from ids, c
  union all select davi, ipe, 'SOCIO', adm, app_now() from ids, c
  union all select marina, ribeiro, 'SOCIO', adm, app_now() - interval '1 day' from ids, c;
update pessoas set senha_criada_em = now() where id = (select marina from ids);

create function pg_temp.motivo(p jsonb) returns text language sql as $$ select coalesce(p -> 'detalhe' ->> 'motivo', p ->> 'codigo', 'ok') $$;
create function pg_temp.aceitar(p_pessoa uuid, p_dados jsonb) returns jsonb language sql as $$
  select teste.erro(format('select aceitar_convite(%L, %L, %L, %L)', p_pessoa, 'Nome', 'PORTAL', p_dados)) $$;
create function pg_temp.rede(p_pessoa uuid, p_contexto text) returns text[] language sql as $$
  select array_agg(documento || '|' || coalesce(host(ip), '-') || '|' || coalesce(navegador, '-') order by documento)
    from aceites_documentos where pessoa_id = p_pessoa and contexto = p_contexto $$;

-- ---------------------------------------------------------------------------------------
-- 1. Estrutura, versão em vigor e inventário
select is((select array_agg(attname || ':' || format_type(atttypid, atttypmod) || ':' || attnotnull order by attname) from pg_attribute
            where attrelid = 'aceites_documentos'::regclass and attname in ('ip', 'navegador') and not attisdropped),
  array['ip:inet:false', 'navegador:text:false'], 'F2.30: ip (inet) e navegador (texto), nulos para os aceites de antes');
select ok(exists (select 1 from pg_constraint where conrelid = 'aceites_documentos'::regclass and contype = 'c'
                   and pg_get_constraintdef(oid) like '%navegador%300%'), 'F2.30: a check do navegador (até 300, sem controle)');
select is((select (documentos_vigentes() -> 'termos' ->> 'versao') || '|' || (documentos_vigentes() -> 'privacidade' ->> 'versao')), '2|2',
  'SC-04: Termos e Política na versão 2 (1215)');
select is((select array_agg(distinct d ->> 'vigencia') from jsonb_each(documentos_vigentes()) e (k, d)), array['2026-12-15'],
  'SC-04: a vigência da versão 2 é a do cabeçalho dos v2.md');
select ok((select o_que like '%endereço de rede e navegador%' and base_legal like '%art. 7º, VI%' and base_legal like '%art. 7º, V)%'
             and prazo like '%no teste grátis não assinado, 12 meses depois de o acesso fechar%' and situacao = 'APROVADO' and not exportar
             from inventario_dados where tabela = 'aceites_documentos'),
  'PT-11: o inventário diz endereço de rede e navegador, com as bases da Política v2, o mesmo prazo e fora da exportação');

-- ---------------------------------------------------------------------------------------
-- 2. Convite
select is(pg_temp.aceitar((select renata from ids),
            teste.convite_dados() || '{"ip": "200.1.2.3", "navegador": "Mozilla/5.0 (X11; Linux x86_64) Teste/1.0"}'), null,
  'SC-04: Renata aceita o convite com o endereço e o navegador do repasse');
select is((select pg_temp.rede(renata, 'CONVITE') from ids),
  array['PRIVACIDADE|200.1.2.3|Mozilla/5.0 (X11; Linux x86_64) Teste/1.0', 'TERMOS|200.1.2.3|Mozilla/5.0 (X11; Linux x86_64) Teste/1.0'],
  'F2.30: os dois documentos com o endereço e o navegador');
select is(pg_temp.aceitar((select bruno from ids), teste.convite_dados() || '{"ip": "2804:14c:5b:a::1"}'), null, 'Bruno aceita com IPv6 e sem navegador');
select is((select pg_temp.rede(bruno, 'CONVITE') from ids), array['PRIVACIDADE|2804:14c:5b:a::1|-', 'TERMOS|2804:14c:5b:a::1|-'],
  'F2.30: IPv6 gravado; sem navegador, nulo');
select is(pg_temp.aceitar((select lia from ids),
            teste.convite_dados() || jsonb_build_object('ip', 'não é endereço', 'navegador', E'Mozilla\t5.0\n' || repeat('x', 400))), null,
  'endereço inválido não impede o aceite');
select is((select array_agg(distinct (ip is null) || '|' || length(navegador) || '|' || (navegador !~ '[[:cntrl:]]') || '|' || left(navegador, 11)) from aceites_documentos a, ids where a.pessoa_id = ids.lia),
  array['true|300|true|Mozilla5.0x'], 'F2.30: endereço inválido vira nulo; o navegador sai sem caracteres de controle e cortado em 300');
select is(pg_temp.aceitar((select davi from ids), teste.convite_dados()), null, 'Davi aceita sem os dois (repasse sem cabeçalho)');
select is((select pg_temp.rede(davi, 'CONVITE') from ids), array['PRIVACIDADE|-|-', 'TERMOS|-|-'], 'F2.30: sem os cabeçalhos, nulos');

-- A versão anterior é recusada: o convite aberto antes da 1215 vê a recusa com as versões em vigor.
select is(pg_temp.motivo(pg_temp.aceitar((select davi from ids),
            teste.convite_dados() || jsonb_build_object('versaoTermos', (documentos_vigentes() -> 'termos' ->> 'versao')::int - 1))),
  'TERMOS_DESATUALIZADOS', 'SC-04: os Termos da versão anterior são recusados');

-- ---------------------------------------------------------------------------------------
-- 3. "Quero assinar" (1212 repassa p_dados - 'recado')
select escolher_escritorio(marina, gen_random_uuid(), ribeiro) from ids, c;
select limpar_contexto();
select is((select portal_quero_assinar(marina, ribeiro, teste.quero_assinar_dados('Depois das 18h')
             || '{"ip": "189.4.5.6", "navegador": "Mozilla/5.0 (iPhone) Safari/605.1.15"}') ->> 'novo' from ids, c), 'true',
  'CO-09: a sócia pede a assinatura com o endereço e o navegador');
select is((select pg_temp.rede(marina, 'ASSINATURA') from ids),
  array['PRIVACIDADE|189.4.5.6|Mozilla/5.0 (iPhone) Safari/605.1.15', 'TERMOS|189.4.5.6|Mozilla/5.0 (iPhone) Safari/605.1.15'],
  'F2.30: o aceite ASSINATURA grava o endereço e o navegador');
select ok((select bool_and(versao_documento = (documentos_vigentes() -> lower(documento) ->> 'versao')::int
                           and sha256 = configuracao(lower(documento) || '_sha256') #>> '{}')
             from aceites_documentos a, ids where a.pessoa_id = ids.marina), 'SC-04: na versão 2 em vigor e com o código dela');
select ok(not exists (select 1 from aceites_documentos a, ids where a.pessoa_id = ids.marina and a.navegador like '%18h%'),
  'o recado não vai ao aceite');

-- ---------------------------------------------------------------------------------------
-- 4. O banco recusa navegador fora da regra numa inserção direta (aceite_registrar corta antes)
select entrar_escritorio(renata, cedro, 'escritorio.ver') from ids, c;
-- O código do erro (sqlstate) ou 'ok'. Sem teste.erro: o detalhe da check não é JSON.
create function pg_temp.inserir(p_navegador text, p_ip text default null) returns text language plpgsql as $$
declare v text;
begin
  insert into aceites_documentos (escritorio_id, pessoa_id, papel, documento, versao_documento, sha256, contexto, frase, ip, navegador)
  values ((select cedro from c), (select renata from ids), 'SOCIO_RESPONSAVEL', 'TERMOS', 9, repeat('a', 64), 'VERSAO_NOVA',
          'Li e aceito os Termos de uso.', p_ip::inet, p_navegador);
  return 'ok';
exception when others then
  get stacked diagnostics v = returned_sqlstate;
  return v;
end $$;
select is(pg_temp.inserir(repeat('x', 301)), '23514', 'F2.30: navegador com 301 letras recusado pela check');
select is(pg_temp.inserir(E'Mozilla\n5.0'), '23514', 'F2.30: navegador com caractere de controle recusado');
select is(pg_temp.inserir(''), '23514', 'F2.30: navegador vazio recusado (nulo, não vazio)');
select is(pg_temp.inserir('não é endereço', '200.1.2.3'), 'ok', 'com até 300 letras e endereço válido, a inserção passa');
select is(pg_temp.inserir('Mozilla', 'não é endereço'), '22P02', 'o tipo inet recusa endereço inválido na inserção direta');
select limpar_contexto();

-- O evento do convite continua sem endereço de rede (os registros de entrada têm o deles, 6 meses).
select ok(not exists (select 1 from historico h, ids where h.acao = 'acesso.convite_aceito' and h.entidade_id = ids.renata::text
                       and (h.dados ? 'ip' or h.dados ? 'navegador')), 'PT-11: o evento do convite não copia o endereço nem o navegador');

select * from finish();
rollback;
