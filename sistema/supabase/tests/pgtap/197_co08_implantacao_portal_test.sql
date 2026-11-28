-- Implantação assistida, parte 6 (F1.48; CO-08, migration 1185): a leitura do Portal. Só os sócios
-- veem a folha Escritório › Implantação (prazo, quem acompanha, condição sem valor, o que já
-- aconteceu e o convite e o treino de cada pessoa); cada pessoa vê o próprio treino; o sócio não vê
-- quem entrou no Portal nem quando (revisão 10); nada de valores, de ids da equipe T3jus nem do
-- motivo de desfazer; o escritório é o do contexto, com isolamento entre escritórios; a chave
-- implantacao_na_fatura ligada pela 1185.
begin;
select plan(30);

create function pg_temp.relogio(p text) returns timestamptz language sql as $$ select ajustar_relogio(p::timestamptz - now()) $$;
select pg_temp.relogio('2026-12-01 10:00-03');

create temp table ids as select
  teste.equipe('Carol Andrade', 'ADMINISTRACAO') as adm,
  teste.equipe('Rafael Teles', 'IMPLANTACAO') as imp,
  teste.pessoa('Renata Lima') as renata,
  teste.pessoa('Paulo Cedro') as paulo,
  teste.pessoa('Joana Freitas') as joana,
  teste.pessoa('Tiago Ramos') as tiago,
  teste.pessoa('Bia Umbu') as bia;

create temp table c as select
  console_criar_escritorio(adm, 'Cedro & Lima Advocacia', 'Recife', 'PE') as cedro,
  console_criar_escritorio(adm, 'Umbu Advocacia', 'Petrolina', 'PE') as umbu from ids;
select limpar_contexto();
insert into vinculos (pessoa_id, escritorio_id, funcao, criado_por)
            select renata, cedro, 'SOCIO', adm from ids, c
  union all select paulo, cedro, 'SOCIO', adm from ids, c
  union all select joana, cedro, 'EQUIPE', adm from ids, c union all select tiago, cedro, 'EQUIPE', adm from ids, c
  union all select imp, cedro, 'IMPLANTACAO', adm from ids, c union all select imp, umbu, 'IMPLANTACAO', adm from ids, c
  union all select bia, umbu, 'SOCIO', adm from ids, c;
update pessoas set senha_criada_em = '2026-11-30 09:00-03' where id in (select unnest(array[renata, paulo, joana, bia]) from ids);

create function pg_temp.entrar(p_pessoa uuid, p_esc uuid) returns void language sql as $$
  select escolher_escritorio(p_pessoa, gen_random_uuid(), p_esc); select limpar_contexto() $$;
create function pg_temp.pt(p_pessoa uuid, p_esc uuid) returns jsonb language plpgsql as $$
  declare r jsonb; begin r := portal_implantacao(p_pessoa, p_esc); perform limpar_contexto(); return r; end $$;
create function pg_temp.vi(p_esc uuid) returns integer language sql as $$
  select versao from implantacoes where escritorio_id = p_esc and estado = 'ABERTA' $$;

-- ---------------------------------------------------------------------------------------
-- A chave ligada pela 1185.
select ok(implantacao_na_fatura(), 'CO-08: a 1185 liga a chave implantacao_na_fatura (as linhas entram na 1ª fatura)');

-- Antes de abrir: sem implantação.
select is((select pg_temp.pt(renata, cedro) -> 'implantacao' from ids, c), 'null'::jsonb, 'CO-08: sem implantação, o Portal não mostra a folha');

select pg_temp.entrar(renata, cedro), pg_temp.entrar(bia, umbu) from ids, c;
select console_implantacao_responsavel(imp, cedro, imp, pg_temp.vi(cedro)) from ids, c;
select limpar_contexto();
select console_implantacao_treino(imp, cedro, jsonb_build_object('dia', '2026-11-30', 'duracaoMin', 90, 'forma', 'VIDEO',
  'pessoas', jsonb_build_array(renata, joana), 'temas', jsonb_build_array('JURIDICO', 'AGENDA'))) from ids, c;
select limpar_contexto();
-- Um treino desfeito do Tiago: não conta e o motivo não chega ao Portal.
create temp table t2 as select (console_implantacao_treino(imp, cedro, jsonb_build_object('dia', '2026-11-30', 'duracaoMin', 15,
  'forma', 'TELEFONE', 'pessoas', jsonb_build_array(tiago))) -> 'treino' ->> 'id')::uuid as id from ids, c;
select limpar_contexto();
select console_implantacao_treino_desfazer(imp, cedro, t2.id, 'A ligação caiu antes de começar.') from ids, c, t2;
select limpar_contexto();

-- ---------------------------------------------------------------------------------------
-- A sócia: a folha inteira, sem valores.
select is((select r ->> 'socio' from ids, c, pg_temp.pt(renata, cedro) r), 'true', 'CO-08: a sócia vê a folha Implantação');
select is((select r -> 'implantacao' ->> 'estado' || '|' || (r -> 'implantacao' ->> 'prazoAte') || '|' || (r -> 'implantacao' ->> 'condicao')
             || '|' || (r -> 'implantacao' -> 'responsavel' ->> 'nome') from ids, c, pg_temp.pt(renata, cedro) r),
  'ABERTA|2026-12-31|ISENTA|Rafael Teles', 'CO-08: prazo, condição e quem acompanha para a sócia');
select ok((select not (r::text ~ 'valorCentavos|valor_centavos|149000') from ids, c, pg_temp.pt(renata, cedro) r),
  'CO-08: a folha do Portal não traz o valor da implantação');
select ok((select not (r::text like '%' || imp || '%') and not (r::text like '%' || adm || '%') from ids, c, pg_temp.pt(renata, cedro) r),
  'CO-08: o Portal não traz o id de ninguém da equipe T3jus');
select ok((select not (r::text like '%ligação caiu%') from ids, c, pg_temp.pt(renata, cedro) r),
  'CO-08: o motivo do treino desfeito fica no Console');
select is((select (r -> 'situacao' ->> 'treinadas') || ' de ' || (r -> 'situacao' ->> 'total') from ids, c, pg_temp.pt(renata, cedro) r),
  '2 de 4', 'CO-08: X de Y pessoas treinadas, sem o treino desfeito');
select is((select array_agg(p ->> 'nome' || ':' || (p -> 'convite' ->> 'aceitou') || ':' || (p -> 'treino' ->> 'treinada') order by o)
             from ids, c, pg_temp.pt(renata, cedro) r, jsonb_array_elements(r -> 'situacao' -> 'pessoas') with ordinality x(p, o)),
  array['Paulo Cedro:true:false', 'Renata Lima:true:true', 'Joana Freitas:true:true', 'Tiago Ramos:false:false'],
  'CO-08: o convite e o treino de cada pessoa, os sócios primeiro');
select is((select p -> 'treino' ->> 'dia' || '|' || (p -> 'treino' ->> 'forma') || '|' || (p -> 'treino' ->> 'duracaoMin')
             from ids, c, pg_temp.pt(renata, cedro) r, jsonb_array_elements(r -> 'situacao' -> 'pessoas') p where p ->> 'nome' = 'Joana Freitas'),
  '2026-11-30|VIDEO|90', 'CO-08: o dia, a forma e a duração do treino de cada pessoa');

-- O sócio não vê quem entrou no Portal nem quando (revisão 10).
select ok((select bool_and(not (p -> 'convite' ? 'aceitouEm')) from ids, c, pg_temp.pt(renata, cedro) r, jsonb_array_elements(r -> 'situacao' -> 'pessoas') p),
  'CO-08: do convite, só se aceitou, sem a data do aceite');
select ok((select not (r::text like '%2026-11-30T%' or r::text like '%senha%' or r::text like '%sessao%') from ids, c, pg_temp.pt(renata, cedro) r),
  'CO-08: nenhuma hora de acesso nem de senha criada chega ao Portal');
select is((select (r -> 'situacao' -> 'socioEntrou') - 'dia' from ids, c, pg_temp.pt(renata, cedro) r),
  '{"entrou": true, "voce": true}'::jsonb, 'CO-08: o primeiro acesso diz só se foi a própria sócia');
select is((select (r -> 'situacao' -> 'socioEntrou') ->> 'voce' || '|' || ((r -> 'situacao' -> 'socioEntrou') ? 'pessoa')::text
             from ids, c, pg_temp.pt(paulo, cedro) r), 'false|false', 'CO-08: o outro sócio não sabe quem entrou primeiro');
select is((select r -> 'situacao' -> 'socioEntrou' ->> 'dia' from ids, c, pg_temp.pt(paulo, cedro) r), '2026-12-01',
  'CO-08: o dia em que a implantação começou');

-- Cada pessoa vê o próprio treino.
select is((select r -> 'seuTreino' ->> 'dia' || '|' || (r -> 'seuTreino' ->> 'dadoPor') || '|' || (r -> 'seuTreino' -> 'temas')::text
             from ids, c, pg_temp.pt(renata, cedro) r), '2026-11-30|Rafael Teles|["AGENDA", "JURIDICO"]',
  'CO-08: a sócia vê o próprio treino, com quem deu e os temas');
select is((select r -> 'seuTreino' from ids, c, pg_temp.pt(paulo, cedro) r), 'null'::jsonb, 'CO-08: o sócio sem treino não tem treino');

-- A pessoa da equipe: só o próprio treino e o mínimo para o cartão.
select is((select r ->> 'socio' from ids, c, pg_temp.pt(joana, cedro) r), 'false', 'CO-08: a pessoa da equipe não vê a folha dos sócios');
select ok((select not (r ? 'situacao') from ids, c, pg_temp.pt(joana, cedro) r), 'CO-08: sem a situação das outras pessoas');
select is((select (select array_agg(k order by k) from jsonb_object_keys(r -> 'implantacao') k) from ids, c, pg_temp.pt(joana, cedro) r),
  array['concluidaEm', 'estado', 'prazoAte', 'responsavel'], 'CO-08: sem condição, resumo nem número');
select is((select r -> 'seuTreino' ->> 'forma' || '|' || (r -> 'seuTreino' ->> 'duracaoMin') from ids, c, pg_temp.pt(joana, cedro) r),
  'VIDEO|90', 'CO-08: cada pessoa vê o próprio treino');
select ok((select not (r::text like '%Renata%') from ids, c, pg_temp.pt(joana, cedro) r),
  'CO-08: o treino da pessoa não diz quem mais participou');
select is((select r -> 'seuTreino' from ids, c, pg_temp.pt(tiago, cedro) r), 'null'::jsonb,
  'CO-08: o treino desfeito não conta como o treino da pessoa');

-- Isolamento: o escritório é o do contexto; quem não tem vínculo não entra.
select is((teste.erro(format($$ select portal_implantacao(%L, %L) $$, bia, cedro))) ->> 'codigo', 'TC401',
  'CO-08: a sócia de outro escritório não lê a implantação do Cedro') from ids, c;
select is((teste.erro(format($$ select portal_implantacao(%L, %L) $$, imp, cedro))) ->> 'codigo', 'TC401',
  'CO-08: quem atende pela equipe T3jus não lê pelo Portal') from ids, c;
select is((select (r -> 'situacao' ->> 'total') || '|' || coalesce(r -> 'implantacao' -> 'responsavel' ->> 'nome', '-') from ids, c, pg_temp.pt(bia, umbu) r),
  '1|-', 'CO-08: a sócia do Umbu vê só o escritório dela');
select ok((select not (r::text like '%Joana%' or r::text like '%Renata%') from ids, c, pg_temp.pt(bia, umbu) r),
  'CO-08: nada do Cedro aparece no Umbu');
select limpar_contexto();

-- Concluída: o resumo e quem concluiu; pessoa nova volta a contar.
select console_implantacao_concluir(imp, cedro, (select versao from clientes where escritorio_id = c.cedro), pg_temp.vi(cedro),
  'Treinamos as pessoas do escritório.') from ids, c;
select limpar_contexto();
select is((select r -> 'implantacao' ->> 'estado' || '|' || (r -> 'implantacao' ->> 'resumo') || '|' || (r -> 'implantacao' ->> 'concluidaPor')
             from ids, c, pg_temp.pt(paulo, cedro) r), 'CONCLUIDA|Treinamos as pessoas do escritório.|Rafael Teles',
  'CO-08: a concluída mostra o resumo e quem concluiu');
select is((select r -> 'situacao' -> 'diasAtePrazo' from ids, c, pg_temp.pt(paulo, cedro) r), 'null'::jsonb,
  'CO-08: concluída, sem dias até o prazo');

-- Encerrado: a implantação cancelada não aparece.
alter table implantacoes disable trigger implantacao_so_muda_o_permitido;
alter table implantacoes disable trigger guardiao_transicao;
update implantacoes set estado = 'CANCELADA', cancelada_em = now() where escritorio_id = (select umbu from c);
alter table implantacoes enable trigger guardiao_transicao;
alter table implantacoes enable trigger implantacao_so_muda_o_permitido;
select is((select r -> 'implantacao' from ids, c, pg_temp.pt(bia, umbu) r), 'null'::jsonb, 'CO-08: a implantação cancelada não aparece no Portal');

select * from finish();
rollback;
