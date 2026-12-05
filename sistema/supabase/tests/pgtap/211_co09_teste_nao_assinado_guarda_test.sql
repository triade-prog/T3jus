-- O teste grátis sem assinatura sempre com a guarda curta, decidida no servidor (F1.57 e F1.51;
-- CO-09, PT-11, migration 1213; revisão do plano teste-ligar, mudança 4). Encerrar escritório com
-- teste e sem assinatura (previsto, em teste, repetido ou acabado) grava a marca sozinho, com
-- "automatico" no histórico; com a assinatura confirmada, o teste dispensado, sem teste ou sem
-- linha, a guarda é a de 5 anos e a marca vinda do Console é recusada (TESTE_NAO_ACABOU); e a
-- assinatura não se confirma com o encerramento marcado como teste não assinado.
begin;
select plan(39);

create function pg_temp.relogio(p text) returns timestamptz language sql as $$ select ajustar_relogio(p::timestamptz - now()) $$;
select pg_temp.relogio('2026-11-20 09:00-03');

create temp table ids as select
  teste.equipe('Carol Andrade', 'ADMINISTRACAO') as adm,
  teste.pessoa('Marina Ribeiro') as marina,
  teste.pessoa('Ana Lúcia Prado') as ana,
  teste.pessoa('Lia Sucupira') as lia,
  teste.pessoa('Henrique Moura') as henrique,
  teste.pessoa('Lucas Buriti') as lucas,
  teste.pessoa('Rui Cedro') as rui;

-- Cedro é de antes da chave (SEM_TESTE) e Aroeira nem tem linha; os outros têm teste.
create temp table c (cedro uuid, aroeira uuid, ribeiro uuid, ipe uuid, sucupira uuid, angico uuid, buriti uuid, inga uuid);
insert into c (cedro, aroeira) select console_criar_escritorio(adm, 'Cedro & Lima Advocacia', 'Recife', 'PE'),
  console_criar_escritorio(adm, 'Aroeira Advocacia', 'Salvador', 'BA') from ids;
select limpar_contexto();
delete from testes_gratis where escritorio_id = (select aroeira from c);
update configuracoes set valor = 'true' where chave = 'teste_gratis_ligado';
update c set ribeiro = console_criar_escritorio(adm, 'Ribeiro & Matos Advocacia', 'São Paulo', 'SP'),
             ipe = console_criar_escritorio(adm, 'Ipê Advocacia', 'Brasília', 'DF'),
             sucupira = console_criar_escritorio(adm, 'Sucupira Advocacia', 'Vitória da Conquista', 'BA'),
             angico = console_criar_escritorio(adm, 'Angico Advocacia', 'Aracaju', 'SE'),
             buriti = console_criar_escritorio(adm, 'Buriti Advocacia', 'Fortaleza', 'CE'),
             inga = console_criar_escritorio(adm, 'Ingá Advocacia', 'Maceió', 'AL') from ids;
update configuracoes set valor = 'false' where chave = 'teste_gratis_ligado';
select limpar_contexto();
insert into vinculos (pessoa_id, escritorio_id, funcao, criado_por)
            select marina, ribeiro, 'SOCIO', adm from ids, c union all select ana, ipe, 'SOCIO', adm from ids, c
  union all select lia, sucupira, 'SOCIO', adm from ids, c union all select henrique, angico, 'SOCIO', adm from ids, c
  union all select lucas, buriti, 'SOCIO', adm from ids, c union all select rui, cedro, 'SOCIO', adm from ids, c
  union all select rui, aroeira, 'SOCIO', adm from ids, c union all select marina, inga, 'SOCIO', adm from ids, c;
update pessoas set senha_criada_em = now() where id in (select unnest(array[marina, ana, lia, henrique, lucas, rui]) from ids);

create temp table pl as select (console_plano_salvar(adm, null, null, '{"nome":"Escritório","precoCentavos":49900,"pessoasIncluidas":2}') ->> 'id')::uuid as id from ids;
select limpar_contexto();

create function pg_temp.entrar(p_pessoa uuid, p_esc uuid) returns void language sql as $$
  select escolher_escritorio(p_pessoa, gen_random_uuid(), p_esc) $$;
create function pg_temp.motivo(p jsonb) returns text language sql as $$ select coalesce(p -> 'detalhe' ->> 'motivo', p ->> 'codigo', 'ok') $$;
create function pg_temp.vcli(p_esc uuid) returns integer language sql as $$ select versao from clientes where escritorio_id = p_esc $$;
create function pg_temp.vass(p_esc uuid) returns integer language sql as $$ select versao from assinaturas where escritorio_id = p_esc $$;
create function pg_temp.dados(p_esc uuid, p_fim date, p_teste jsonb) returns jsonb language sql as $$
  select jsonb_build_object('fimEm', p_fim, 'motivo', 'O escritório não vai seguir',
           'nomeConfirmado', (select nome from escritorios where id = p_esc))
         || case when p_teste is null then '{}'::jsonb else jsonb_build_object('testeNaoAssinado', p_teste) end $$;
-- Encerra pela Administração e devolve a resposta (ou o erro), sem deixar o contexto para o próximo.
create function pg_temp.encerrar(p_esc uuid, p_fim date, p_teste jsonb) returns jsonb language sql as $$
  select teste.erro(format('select console_encerrar_contrato(%L, %L, %s, %L)', (select adm from ids), p_esc, pg_temp.vcli(p_esc),
    pg_temp.dados(p_esc, p_fim, p_teste))) $$;
create function pg_temp.enc(p_esc uuid, p_fim date, p_teste jsonb) returns jsonb language plpgsql as $$
declare v jsonb;
begin
  v := console_encerrar_contrato((select adm from ids), p_esc, pg_temp.vcli(p_esc), pg_temp.dados(p_esc, p_fim, p_teste));
  perform limpar_contexto();
  return v;
end $$;
create function pg_temp.preparar(p_esc uuid) returns void language plpgsql as $$
begin
  perform console_assinatura_salvar((select adm from ids), p_esc, null, jsonb_build_object('planoId', (select id from pl), 'diaVencimento', 10,
    'forma', 'PIX', 'emailCobranca', 'financeiro@exemplo.com.br'));
  perform limpar_contexto();
end $$;
create function pg_temp.confirmar(p_esc uuid) returns jsonb language sql as $$
  select teste.erro(format('select console_assinatura_confirmar(%L, %L, %s, %L)', (select adm from ids), p_esc, coalesce(pg_temp.vass(p_esc)::text, 'null'),
    jsonb_build_object('como', 'EMAIL', 'detalhe', 'Respondeu ao e-mail com o plano e a forma de pagamento'))) $$;
create function pg_temp.marca(p_esc uuid) returns boolean language sql as $$ select fim_teste_nao_assinado from escritorios where id = p_esc $$;
create function pg_temp.hist(p_esc uuid) returns jsonb language sql as $$
  select dados from historico where escritorio_id = p_esc and acao = 'contrato.teste_nao_assinado' and interno order by ocorrido_em desc limit 1 $$;

-- ---------------------------------------------------------------------------------------
-- O dia 1 (20/11): Ribeiro, Ipê e Sucupira começam; Angico fica previsto; Buriti é dispensado
-- (piloto); Marina, que já começou o teste na Ribeiro, deixa o da Ingá repetido.
select pg_temp.entrar(marina, ribeiro), pg_temp.entrar(ana, ipe), pg_temp.entrar(lia, sucupira) from ids, c;
select pg_temp.entrar(marina, inga) from ids, c;
select limpar_contexto();
select console_teste_dispensar(adm, buriti, (select versao from testes_gratis where escritorio_id = c.buriti), 'Piloto: o combinado está no desconto') from ids, c;
select limpar_contexto();
select pg_temp.preparar(ribeiro), pg_temp.preparar(sucupira) from c;
select is(pg_temp.motivo((select pg_temp.confirmar(ribeiro) from c)), 'ok', 'a Ribeiro assina no dia 1');
select limpar_contexto();

select is((select array[teste_situacao(ribeiro), teste_situacao(ipe), teste_situacao(sucupira), teste_situacao(angico),
                        teste_situacao(buriti), teste_situacao(inga), teste_situacao(cedro), coalesce(teste_situacao(aroeira), 'SEM_LINHA')] from c),
  array['ASSINADO', 'EM_TESTE', 'EM_TESTE', 'PREVISTO', 'DISPENSADO', 'REPETIDO', 'SEM_TESTE', 'SEM_LINHA'],
  'as situações de partida');

-- ---------------------------------------------------------------------------------------
-- A desistência durante o teste (Sucupira, em teste, fim marcado para 25/11): a marca entra
-- sozinha, sem vir do Console (a rota manda falso quando a tela não manda nada).
create temp table suc as select pg_temp.enc(sucupira, '2026-11-25', 'false') as j from c;
select is((select j -> 'encerramento' ->> 'situacao' from suc), 'MARCADO', 'CO-09: o fim da Sucupira fica marcado para 25/11');
select is((select j -> 'encerramento' ->> 'guardaAte' from suc), '2027-12-25',
  'F1.57: desistência durante o teste, sem a marca do Console: a guarda é a curta (12 meses depois de o acesso fechar)');
select is((select j -> 'encerramento' -> 'testeNaoAssinado' from suc), 'true'::jsonb, 'as datas dizem que é teste não assinado');
select ok((select pg_temp.marca(sucupira) from c), 'a marca fica no escritório');
select is((select pg_temp.hist(sucupira) ->> 'automatico' from c), 'true', 'CO-04: o histórico diz que a marca entrou sozinha');
select is((select pg_temp.hist(sucupira) ->> 'situacao_teste' from c), 'EM_TESTE', 'e a situação do teste naquela hora');
select is((select pg_temp.hist(sucupira) ->> 'guarda_ate' from c), '2027-12-25', 'e a guarda');

-- Com o encerramento marcado como teste não assinado, a assinatura não se confirma.
select is(pg_temp.motivo((select pg_temp.confirmar(sucupira) from c)), 'ENCERRAMENTO_TESTE_MARCADO',
  'F1.57: com o encerramento marcado como teste não assinado, confirmar a assinatura é recusado');
select limpar_contexto();
select ok((select assinada_em is null from assinaturas, c where escritorio_id = c.sucupira), 'e nada foi confirmado');
select is((select teste_situacao(sucupira) from c), 'EM_TESTE', 'o teste segue sem assinatura');
-- Desmarcar tira a marca; daí a assinatura se confirma.
select console_reabrir_contrato(adm, sucupira, pg_temp.vcli(sucupira), 'Ela decidiu assinar') from ids, c;
select limpar_contexto();
select ok((select not pg_temp.marca(sucupira) from c), 'desmarcar tira a marca');
select is(pg_temp.motivo((select pg_temp.confirmar(sucupira) from c)), 'ok', 'depois de desmarcar, a assinatura se confirma');
select limpar_contexto();
select is((select teste_situacao(sucupira) from c), 'ASSINADO', 'a Sucupira fica assinada');

-- ---------------------------------------------------------------------------------------
-- Previsto e repetido também são teste sem assinatura; a marca do Console é aceita.
create temp table ang as select pg_temp.enc(angico, '2026-11-20', 'true') as j from c;
select is((select j -> 'encerramento' ->> 'guardaAte' from ang), '2027-12-20', 'F1.57: o teste previsto encerrado tem a guarda curta');
select is((select pg_temp.hist(angico) ->> 'automatico' from c), 'false', 'com a marca vinda do Console, automatico é falso');
select is((select pg_temp.hist(angico) ->> 'situacao_teste' from c), 'PREVISTO', 'a situação do previsto vai ao histórico');
create temp table ing as select pg_temp.enc(inga, '2026-11-20', null) as j from c;
select is((select j -> 'encerramento' ->> 'guardaAte' from ing), '2027-12-20', 'o teste repetido, sem a marca no corpo, também');
select is((select pg_temp.hist(inga) ->> 'situacao_teste' from c), 'REPETIDO', 'com a situação REPETIDO no histórico');

-- ---------------------------------------------------------------------------------------
-- Os que ficam com 5 anos: a marca do Console é recusada e nada é encerrado.
select is(pg_temp.motivo((select pg_temp.encerrar(ribeiro, '2026-11-20', 'true') from c)), 'TESTE_NAO_ACABOU',
  'F1.57: assinado, a marca do Console é recusada (a situação mudou com a janela aberta)');
select ok((select fim_motivo is null from clientes, c where escritorio_id = c.ribeiro), 'e a recusa desfaz o encerramento inteiro');
select ok((select contrato_fim_em is null and not fim_teste_nao_assinado from escritorios, c where id = c.ribeiro), 'sem fim e sem marca');
select is(pg_temp.motivo((select pg_temp.encerrar(buriti, '2026-11-20', 'true') from c)), 'TESTE_NAO_ACABOU', 'dispensado (piloto), também');
select is(pg_temp.motivo((select pg_temp.encerrar(cedro, '2026-11-20', 'true') from c)), 'TESTE_NAO_ACABOU', 'sem teste, também');
select is(pg_temp.motivo((select pg_temp.encerrar(aroeira, '2026-11-20', 'true') from c)), 'TESTE_NAO_ACABOU', 'sem linha de teste, também');
select limpar_contexto();

create temp table cinco as select c.ribeiro e, pg_temp.enc(ribeiro, '2026-11-20', 'false') j from c
  union all select c.buriti, pg_temp.enc(buriti, '2026-11-20', null) from c
  union all select c.cedro, pg_temp.enc(cedro, '2026-11-20', 'false') from c
  union all select c.aroeira, pg_temp.enc(aroeira, '2026-11-20', null) from c;
select is((select count(*)::int from cinco where j -> 'encerramento' ->> 'guardaAte' = '2031-11-20'), 4,
  'assinado, dispensado, sem teste e sem linha: guarda de 5 anos depois do fim');
select is((select count(*)::int from cinco where j -> 'encerramento' ? 'testeNaoAssinado'), 0, 'sem a marca nas datas');
select is((select count(*)::int from escritorios, cinco where id = cinco.e and fim_teste_nao_assinado), 0, 'nem no escritório');
select is((select count(*)::int from historico, cinco where escritorio_id = cinco.e and acao = 'contrato.teste_nao_assinado'), 0,
  'nem no histórico');

-- ---------------------------------------------------------------------------------------
-- O teste que acabou (Ipê, dia 8 = 27/11), encerrado sem a marca: a guarda curta.
select pg_temp.relogio('2026-11-28 10:00-03');
select is((select teste_situacao(ipe) from c), 'ACABOU', 'o teste da Ipê acabou');
create temp table ipe as select pg_temp.enc(ipe, '2026-11-28', 'false') as j from c;
select is((select j -> 'encerramento' ->> 'guardaAte' from ipe), '2027-12-28', 'F1.57: acabou sem assinar, sem a marca: guarda curta mesmo assim');
select is((select pg_temp.hist(ipe) ->> 'automatico' from c), 'true', 'com automatico no histórico');
select is((select console_ficha(adm, ipe) -> 'encerramento' ->> 'guardaAte' from ids, c), '2027-12-28', 'a ficha do Console mostra a guarda curta');
select limpar_contexto();
select is((select encerramento ->> 'guardaAte' from ids, console_carteira(adm) where nome = 'Ipê Advocacia'), '2027-12-28', 'a carteira também');
select limpar_contexto();
select is((select portal_escritorio(ana, ipe) -> 'encerramento' ->> 'guardaAte' from ids, c), '2027-12-28', 'e o Portal');
select limpar_contexto();

-- ---------------------------------------------------------------------------------------
-- A conta da guarda em 29/02, a mesma do datasDoFim (packages/domain): sem data que não existe.
select is(guarda_ate('2028-02-29'::date, false), '2033-02-28'::date, '5 anos depois de 29/02 é 28/02');
select is(guarda_ate('2028-02-29'::date, true), '2029-03-30'::date, 'a guarda curta de 29/02: 30/03 do ano seguinte');
select is(guarda_ate('2027-01-31'::date, true), '2028-03-02'::date, 'a guarda curta de 31/01: 02/03 do ano seguinte');

select * from finish();
rollback;
