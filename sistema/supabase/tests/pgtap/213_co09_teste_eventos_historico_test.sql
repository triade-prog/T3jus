-- Os eventos do teste grátis que faltavam no histórico do Console (F1.52; CO-09, DC12, migration
-- 1165): "preparou a assinatura" só em escritório com teste, no escritório da linha e com a equipe
-- no contexto; "deixou o Portal só para consulta" com a hora da 0h do dia 8, gravado junto com o
-- passo TESTE_ACABOU da fila (uma vez por último dia, também com a rotina parada, nunca com a trava
-- da cobrança); "avisou a Administração e a Implantação no sino" só quando alguém recebeu; e o aviso
-- do dia 5 dizendo se a assinatura estava preparada e quantos dias faltavam.
begin;
select plan(32);

create function pg_temp.relogio(p text) returns timestamptz language sql as $$ select ajustar_relogio(p::timestamptz - now()) $$;
select pg_temp.relogio('2026-11-20 09:00-03');

create temp table ids as select
  teste.equipe('Carol Andrade', 'ADMINISTRACAO') as adm,
  teste.equipe('Marta Quintela', 'FINANCEIRO') as fin,
  teste.equipe('Rafael Teles', 'IMPLANTACAO') as impl,
  teste.pessoa('Marina Ribeiro') as marina,
  teste.pessoa('Ana Lúcia Prado') as ana,
  teste.pessoa('Lia Sucupira') as lia,
  teste.pessoa('Lucas Buriti') as lucas,
  teste.pessoa('Henrique Moura') as henrique,
  teste.pessoa('Rui Ingá') as rui;

-- Cedro é de antes da chave (com_teste falso) e Aroeira nem tem linha; os outros têm teste.
create temp table c (cedro uuid, aroeira uuid, ribeiro uuid, ipe uuid, sucupira uuid, buriti uuid, angico uuid, inga uuid);
insert into c (cedro, aroeira) select console_criar_escritorio(adm, 'Cedro & Lima Advocacia', 'Recife', 'PE'),
  console_criar_escritorio(adm, 'Aroeira Advocacia', 'Salvador', 'BA') from ids;
select limpar_contexto();
delete from testes_gratis where escritorio_id = (select aroeira from c);
update configuracoes set valor = 'true' where chave = 'teste_gratis_ligado';
update c set ribeiro = console_criar_escritorio(adm, 'Ribeiro & Matos Advocacia', 'São Paulo', 'SP'),
             ipe = console_criar_escritorio(adm, 'Ipê Advocacia', 'Brasília', 'DF'),
             sucupira = console_criar_escritorio(adm, 'Sucupira Advocacia', 'Vitória da Conquista', 'BA'),
             buriti = console_criar_escritorio(adm, 'Buriti Advocacia', 'Fortaleza', 'CE'),
             angico = console_criar_escritorio(adm, 'Angico Advocacia', 'Aracaju', 'SE'),
             inga = console_criar_escritorio(adm, 'Ingá Advocacia', 'Maceió', 'AL') from ids;
update configuracoes set valor = 'false' where chave = 'teste_gratis_ligado';
select limpar_contexto();
insert into vinculos (pessoa_id, escritorio_id, funcao, criado_por)
            select marina, ribeiro, 'SOCIO', adm from ids, c union all select ana, ipe, 'SOCIO', adm from ids, c
  union all select lia, sucupira, 'SOCIO', adm from ids, c union all select lucas, buriti, 'SOCIO', adm from ids, c
  union all select henrique, angico, 'SOCIO', adm from ids, c union all select rui, inga, 'SOCIO', adm from ids, c
  union all select impl, e, 'IMPLANTACAO', adm from ids, c, unnest(array[ribeiro, ipe]) e;
update pessoas set senha_criada_em = now() where id in (select unnest(array[marina, ana, lia, lucas, henrique, rui]) from ids);
-- A Buriti fica sem Administração nem Implantação.
update vinculos set revogado_em = app_now(), revogado_por = (select adm from ids) where escritorio_id = (select buriti from c) and funcao in ('ADMINISTRACAO', 'IMPLANTACAO');

create temp table pl as select (console_plano_salvar(adm, null, null, '{"nome":"Escritório","precoCentavos":49000,"pessoasIncluidas":8}') ->> 'id')::uuid as id from ids;
select limpar_contexto();

create function pg_temp.entrar(p_pessoa uuid, p_esc uuid) returns void language sql as $$
  select escolher_escritorio(p_pessoa, gen_random_uuid(), p_esc) $$;
create function pg_temp.t(p_esc uuid) returns testes_gratis language sql as $$ select * from testes_gratis where escritorio_id = p_esc $$;
create function pg_temp.preparar(p_pessoa uuid, p_esc uuid) returns jsonb language sql as $$
  select console_assinatura_salvar(p_pessoa, p_esc, null, jsonb_build_object('planoId', (select id from pl), 'diaVencimento', 10,
    'forma', 'PIX', 'emailCobranca', 'financeiro@exemplo.com.br')) $$;
-- A assinatura gravada direto na tabela, com o contexto que o teste montar.
create function pg_temp.assinatura_direta(p_esc uuid) returns void language sql as $$
  insert into assinaturas (escritorio_id, plano_id, preco_centavos, pessoas_incluidas, dia_vencimento, forma, email_cobranca, criado_por)
  select p_esc, (select id from pl), 49000, 8, 10, 'PIX', 'financeiro@exemplo.com.br', (select adm from ids) $$;
create function pg_temp.mandar() returns jsonb language plpgsql as $$
declare v jsonb := rotina_contrato_avisos_pendentes(50); x jsonb;
begin
  for x in select * from jsonb_array_elements(v) loop
    perform rotina_contrato_aviso_registrar((x ->> 'id')::uuid, true);
  end loop;
  return v;
end $$;
create function pg_temp.n(p_esc uuid, p_acao text) returns integer language sql as $$
  select count(*)::int from historico where escritorio_id = p_esc and acao = p_acao $$;
-- A ordem dos eventos do dia 8 de um último dia: as ações na ordem do id.
create function pg_temp.ordem(p_esc uuid, p_fim date) returns text language sql as $$
  select string_agg(acao, ' < ' order by id) from historico
   where escritorio_id = p_esc and dados ->> 'fim' = p_fim::text
     and (acao in ('teste.acabou', 'teste.sino_equipe') or (acao = 'teste.aviso_enviado' and dados ->> 'tipo' = 'TESTE_ACABOU')) $$;

-- ---------------------------------------------------------------------------------------
-- O gatilho fora do contexto da equipe no escritório da linha não grava em lugar errado.
select set_config('app.escritorio_id', (select ipe::text from c), true), set_config('app.pessoa_id', (select adm::text from ids), true),
       set_config('app.equipe', (select adm::text from ids), true);
select pg_temp.assinatura_direta(sucupira) from c;
select limpar_contexto();
select entrar_escritorio_servico(buriti) from c;
select pg_temp.assinatura_direta(buriti) from c;
select limpar_contexto();
select is((select count(*)::int from historico h, c where h.acao = 'teste.assinatura_preparada'), 0,
  'CO-09: a assinatura gravada com o contexto de outro escritório, ou sem a equipe, não vai ao histórico de ninguém');
select is((select count(*)::int from assinaturas a, c where a.escritorio_id in (sucupira, buriti)), 2, 'e a assinatura é salva mesmo assim');

-- Sem teste (a chave desligada no cadastro) ou sem linha de teste, preparar não grava o evento.
select pg_temp.preparar(adm, cedro), pg_temp.preparar(adm, aroeira) from ids, c;
select limpar_contexto();
select is((select pg_temp.n(cedro, 'teste.assinatura_preparada') + pg_temp.n(aroeira, 'teste.assinatura_preparada') from c), 0,
  'CO-09: sem teste, "preparou a assinatura" fica só em Mudanças da assinatura');
select is((select count(*)::int from fatura_eventos f join assinaturas a on a.id = f.assinatura_id, c
            where a.escritorio_id in (cedro, aroeira) and f.acao = 'assinatura.preparada'), 2, 'onde a preparação continua registrada');

-- Os primeiros acessos.
select pg_temp.relogio('2026-11-23 14:20-03');
select pg_temp.entrar(ana, ipe), pg_temp.entrar(lia, sucupira), pg_temp.entrar(lucas, buriti), pg_temp.entrar(rui, inga) from ids, c;
select pg_temp.relogio('2026-11-25 10:00-03');
select console_teste_dispensar(adm, inga, (pg_temp.t(inga)).versao, 'Escritório piloto: o combinado de fundador está no desconto') from ids, c;
select pg_temp.relogio('2026-11-27 08:00-03');
select contrato_avisos_rotina() from c;
select pg_temp.mandar();
select pg_temp.relogio('2026-11-27 23:40-03');
select pg_temp.entrar(marina, ribeiro) from ids, c;
select pg_temp.mandar();

-- O dia 5 da Ipê, sem a assinatura preparada.
select is((select (dados ->> 'assinatura_preparada') || ' ' || (dados ->> 'faltam_dias') from historico, c
            where escritorio_id = ipe and acao = 'teste.aviso_enviado' and dados ->> 'tipo' = 'TESTE_ACABANDO'), 'false 3',
  'CO-09: o aviso do dia 5 diz que a assinatura não estava preparada e que faltavam 3 dias');
select is((select count(*)::int from historico, c where escritorio_id = ribeiro and acao = 'teste.aviso_enviado'
             and dados ->> 'tipo' = 'TESTE_COMECOU' and not dados ? 'assinatura_preparada' and not dados ? 'faltam_dias'), 1,
  'nos outros passos, as duas chaves não vêm');

-- 30/11, 11h30: a Administração prepara a assinatura da Ribeiro, em teste.
select pg_temp.relogio('2026-11-30 11:30-03');
select pg_temp.preparar(adm, ribeiro) from ids, c;
select limpar_contexto();
select is((select count(*)::int || ' ' || bool_and(interno) || ' ' || bool_and(autor_id = (select adm from ids)) || ' ' || max(entidade)
             || ' ' || max(dados ->> 'plano') || ' ' || max(dados ->> 'dia') || ' ' || max(dados ->> 'forma') || ' '
             || bool_and((dados ->> 'teste_id')::uuid = (pg_temp.t(ribeiro)).id) || ' ' || bool_and(not dados ? 'email')
             from historico, c where escritorio_id = ribeiro and acao = 'teste.assinatura_preparada'),
  '1 true true assinaturas Escritório 10 PIX true true',
  'CO-09: preparar a assinatura com teste grava "preparou a assinatura", interno, com quem preparou, o plano, o dia e a forma, sem e-mail');
select is((select ocorrido_em from historico, c where escritorio_id = ribeiro and acao = 'teste.assinatura_preparada'),
  '2026-11-30 11:30-03'::timestamptz, 'na hora em que foi preparada');
select console_assinatura_salvar(adm, ribeiro, (select versao from assinaturas a, c where a.escritorio_id = c.ribeiro),
  jsonb_build_object('planoId', (select id from pl), 'diaVencimento', 15, 'forma', 'PIX', 'emailCobranca', 'financeiro@exemplo.com.br')) from ids, c;
select limpar_contexto();
select is((select pg_temp.n(ribeiro, 'teste.assinatura_preparada') from c), 1, 'editar a assinatura depois não grava outro');

-- A Sucupira fica só para consulta pela cobrança (a trava da Administração), antes do dia 8.
update assinaturas set so_consulta_desde = now(), so_consulta_motivo = 'Faturas em aberto', so_consulta_por = (select adm from ids)
 where escritorio_id = (select sucupira from c);

-- 30/11, 12h: a rotina das 8h atrasou e roda agora (dia 8 da Ipê, da Sucupira e da Buriti).
select pg_temp.relogio('2026-11-30 12:00-03');
select contrato_avisos_rotina() from c;
select is((select count(*)::int || ' ' || bool_and(interno) || ' ' || bool_and(autor_id is null) || ' ' || max(autor_tipo::text) || ' '
                  || max(entidade) || ' ' || bool_and(entidade_id = (pg_temp.t(ipe)).id::text) || ' ' || max(dados ->> 'fim') || ' '
                  || max(dados ->> 'so_consulta_desde') || ' ' || max(dados ->> 'quer_assinar')
             from historico, c where escritorio_id = ipe and acao = 'teste.acabou'),
  '1 true true SISTEMA testes_gratis true 2026-11-29 2026-11-30 false',
  'CO-09: no dia 8, o sistema grava que deixou o Portal só para consulta, interno');
select is((select ocorrido_em from historico, c where escritorio_id = ipe and acao = 'teste.acabou'), '2026-11-30 00:00-03'::timestamptz,
  'CO-09: com a hora da 0h de Brasília do dia 8, quando a trava começou');
select is((select (dados ->> 'tipo') || ' ' || (dados ->> 'proposta') || ' ' || (dados ->> 'assinatura_preparada') || ' '
                  || ((dados ->> 'pessoas')::int = (select count(*) from avisos_console a where a.teste_id = (pg_temp.t(ipe)).id and a.tipo = 'TESTE_ACABOU'))
                  || ' ' || (dados ->> 'pessoas')
             from historico, c where escritorio_id = ipe and acao = 'teste.sino_equipe'),
  'TESTE_ACABOU ENCERRAR false true 2',
  'CO-09: e que avisou a Administração e a Implantação no sino, com quantas pessoas receberam');
select is((select pg_temp.n(sucupira, 'teste.acabou') || ' ' || (select count(*) from contrato_avisos where escritorio_id = sucupira and tipo = 'TESTE_ACABOU') from c),
  '0 1', 'CO-09: com a trava da cobrança (PORTAL_SO_CONSULTA), o passo sai, mas não o "só consulta" do teste');
select is((select pg_temp.n(buriti, 'teste.acabou') || ' ' || pg_temp.n(buriti, 'teste.sino_equipe')
                  || ' ' || (select count(*) from avisos_console where teste_id = (pg_temp.t(buriti)).id) from c), '1 0 0',
  'CO-09: sem Administração nem Implantação, o "só consulta" entra, mas não o "avisou no sino"');
select pg_temp.mandar();
select is((select pg_temp.ordem(ipe, '2026-11-29') from c), 'teste.acabou < teste.sino_equipe < teste.aviso_enviado',
  'CO-09: a ordem do dia 8: só consulta, sino, e-mail');

select contrato_avisos_rotina() from c;
select pg_temp.mandar();
select is((select pg_temp.n(ipe, 'teste.acabou') || ' ' || pg_temp.n(ipe, 'teste.sino_equipe') || ' ' || pg_temp.n(buriti, 'teste.acabou') from c),
  '1 1 1', 'CO-09: rodar a rotina de novo não repete nenhum dos dois');
select is((select count(*)::int from historico, c where acao = 'teste.acabou' and escritorio_id in (cedro, aroeira, ribeiro, angico, inga)), 0,
  'CO-09: sem o evento: sem teste, em teste, sem primeiro acesso e dispensado');

-- 01/12: o dia 5 da Ribeiro, com a assinatura preparada. A Angico começa o teste. A Ipê é prorrogada.
select pg_temp.relogio('2026-12-01 08:00-03');
select contrato_avisos_rotina() from c;
select pg_temp.mandar();
select is((select (dados ->> 'assinatura_preparada') || ' ' || (dados ->> 'faltam_dias') from historico, c
            where escritorio_id = ribeiro and acao = 'teste.aviso_enviado' and dados ->> 'tipo' = 'TESTE_ACABANDO'), 'true 3',
  'CO-09: o aviso do dia 5 diz que a assinatura já estava preparada');
select pg_temp.relogio('2026-12-01 10:00-03');
select pg_temp.entrar(henrique, angico) from ids, c;
select pg_temp.mandar();
select console_teste_prorrogar(adm, ipe, (pg_temp.t(ipe)).versao, '2026-12-05', 'A sócia ficou sem internet na primeira semana') from ids, c;
select limpar_contexto();
select is((select count(*)::int from historico, c where escritorio_id = ipe and acao = 'teste.prorrogado'), 1, 'a prorrogação depois do dia 8');

-- 02/12: a assinatura da Ribeiro é confirmada durante o teste.
select pg_temp.relogio('2026-12-02 09:00-03');
select console_assinatura_confirmar(adm, ribeiro, (select versao from assinaturas a, c where a.escritorio_id = c.ribeiro),
  '{"como":"PORTAL","detalhe":"Marina confirmou por telefone o plano, o Pix e o e-mail"}') from ids, c;
select limpar_contexto();

-- 06/12, 8h: o novo fim da Ipê passou: um segundo "só consulta", com o fim novo. A rotina não
-- rodou no dia 5, e o aviso da Angico sai no dia 6, com faltam 2 dias.
select pg_temp.relogio('2026-12-06 08:00-03');
select contrato_avisos_rotina() from c;
select pg_temp.mandar();
select is((select (dados ->> 'assinatura_preparada') || ' ' || (dados ->> 'faltam_dias') from historico, c
            where escritorio_id = angico and acao = 'teste.aviso_enviado' and dados ->> 'tipo' = 'TESTE_ACABANDO'), 'false 2',
  'CO-09: faltam_dias é o que o e-mail disse no dia do envio (no dia 6, faltam 2)');
select is((select string_agg((dados ->> 'fim') || ' ' || to_char(ocorrido_em at time zone 'America/Sao_Paulo', 'DD/MM HH24:MI'), ', ' order by id)
             from historico, c where escritorio_id = ipe and acao = 'teste.acabou'), '2026-11-29 30/11 00:00, 2026-12-05 06/12 00:00',
  'CO-09: prorrogado depois do dia 8, o fim novo ganha o seu "só consulta"');
select is((select pg_temp.n(ribeiro, 'teste.acabou') || ' ' || pg_temp.n(ribeiro, 'teste.sino_equipe') from c), '0 0',
  'CO-09: com a assinatura confirmada, nem "só consulta" nem o sino');

-- A rotina para do dia 8 ao dia 11 da Angico (último dia 07/12): no dia 11 entram o "só consulta"
-- com a hora da 0h do dia 8, o sino e o e-mail, nessa ordem.
select pg_temp.relogio('2026-12-07 08:00-03');
select contrato_avisos_rotina() from c;
select pg_temp.mandar();
select is((select pg_temp.n(angico, 'teste.acabou') from c), 0, 'CO-09: no último dia ainda não há "só consulta"');
select pg_temp.relogio('2026-12-11 08:00-03');
select contrato_avisos_rotina() from c;
select pg_temp.mandar();
select is((select to_char(ocorrido_em at time zone 'America/Sao_Paulo', 'DD/MM HH24:MI') from historico, c
            where escritorio_id = angico and acao = 'teste.acabou'), '08/12 00:00',
  'CO-09: com a rotina parada, o "só consulta" entra depois, com a hora da 0h do dia 8');
select is((select pg_temp.ordem(angico, '2026-12-07') from c), 'teste.acabou < teste.sino_equipe < teste.aviso_enviado',
  'e na mesma ordem: só consulta, sino, e-mail');
select is((select to_char(ocorrido_em at time zone 'America/Sao_Paulo', 'DD/MM HH24:MI') from historico, c
            where escritorio_id = angico and acao = 'teste.sino_equipe'), '11/12 08:00', 'o sino, na hora em que saiu');
select contrato_avisos_rotina() from c;
select is((select pg_temp.n(angico, 'teste.acabou') || ' ' || pg_temp.n(angico, 'teste.sino_equipe') from c), '1 1',
  'CO-09: uma vez por último dia');

-- O sino da equipe só no TESTE_ACABOU.
select is((select count(*)::int from historico where acao = 'teste.sino_equipe' and dados ->> 'tipo' <> 'TESTE_ACABOU'), 0,
  'CO-09: o sino dos outros passos não vai ao histórico');
select is((select count(*)::int from historico where acao = 'teste.sino_equipe'), 4,
  'só o do dia 8 (a Ipê duas vezes, a Sucupira e a Angico)');

-- As peças da 1165.
select is((select prosecdef and proconfig @> array['search_path=public'] from pg_proc
            where oid = 'rotina_contrato_aviso_registrar(uuid,boolean,text)'::regprocedure), true,
  'a função trocada no texto continua security definer, com o search_path');
select is((select bool_and(not prosecdef and proconfig @> array['search_path=public']) from pg_proc
            where oid in ('teste_aviso_por(testes_gratis,text)'::regprocedure, 'teste_aviso_por_sem_historico(testes_gratis,text)'::regprocedure,
                          'assinatura_preparada_historico()'::regprocedure,
                          'historico_interno_em(uuid,text,text,text,jsonb,timestamptz)'::regprocedure)), true,
  'as novas e a renomeada ficam sem security definer, com o search_path');
select is((select count(*)::int from pg_trigger where tgname = 'assinaturas_historico_teste' and tgrelid = 'assinaturas'::regclass), 1,
  'o gatilho está em assinaturas');

select * from finish();
rollback;
