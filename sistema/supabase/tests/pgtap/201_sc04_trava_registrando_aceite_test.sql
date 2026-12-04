-- A trava de só consulta (contrato_aceita_escrita) deixa passar o aceite dos Termos (F2.14; SC-04,
-- migration 1210): a marca t3jus.registrando_aceite e as quatro de antes. Quem recriar a função
-- mantém todas.
begin;
select plan(6);

create temp table def as select pg_get_functiondef('contrato_aceita_escrita()'::regprocedure) as t;
select ok((select strpos(t, $q$current_setting('t3jus.registrando_aceite', true) = 'on'$q$) > 0 from def), 'SC-04: a marca do aceite');
select ok((select strpos(t, $q$current_setting('t3jus.aplicando_prazos', true) = 'on'$q$) > 0 from def), 'a marca da rotina dos prazos');
select ok((select strpos(t, $q$current_setting('t3jus.mudando_contrato', true) = 'on'$q$) > 0 from def), 'a marca do contrato');
select ok((select strpos(t, $q$current_setting('t3jus.cobrando', true) = 'on'$q$) > 0 from def), 'a marca da cobrança');
select ok((select strpos(t, $q$current_setting('t3jus.marcando_teste', true) = 'on'$q$) > 0 from def), 'a marca do teste grátis');
-- A marca volta ao valor de antes depois do aceite: aceite_registrar não deixa a porta aberta.
select ok((select strpos(pg_get_functiondef('aceite_registrar(uuid,uuid,text,jsonb)'::regprocedure),
                         $q$set_config('t3jus.registrando_aceite', coalesce(v_antes, ''), true)$q$) > 0),
  'o aceite desliga a marca ao terminar');

select * from finish();
rollback;
