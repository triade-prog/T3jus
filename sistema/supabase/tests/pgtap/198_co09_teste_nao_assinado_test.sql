-- O teste grátis que não vira assinatura (F1.37; CO-09, DC12, migration 1164), decisões 4 e 5 da
-- Carol: a Administração encerra como fim de contrato, com a marca do teste não assinado (30 dias
-- de consulta, os e-mails com o texto próprio, o acesso fechado e a reabertura), e os dados ficam
-- guardados 12 meses depois de o acesso fechar, em vez de 5 anos depois do fim. Só a marca muda a
-- guarda, só no teste que acabou sem assinatura; a rotina nunca apaga antes, a reabertura tira a
-- marca e nada encerra sozinho.
begin;
select plan(55);

create function pg_temp.relogio(p text) returns timestamptz language sql as $$ select ajustar_relogio(p::timestamptz - now()) $$;
select pg_temp.relogio('2026-11-20 09:00-03');

create temp table ids as select
  teste.equipe('Carol Andrade', 'ADMINISTRACAO') as adm,
  teste.equipe('Rafael Teles', 'IMPLANTACAO') as impl,
  teste.pessoa('Marina Ribeiro') as marina,
  teste.pessoa('Ana Lúcia Prado') as ana,
  teste.pessoa('Lia Cedro') as lia,
  teste.pessoa('Lucas Buriti') as lucas;

-- Cedro é de antes da chave (sem teste); Ribeiro, Ipê e Buriti têm teste.
create temp table c (cedro uuid, ribeiro uuid, ipe uuid, buriti uuid);
insert into c (cedro) select console_criar_escritorio(adm, 'Cedro & Lima Advocacia', 'Recife', 'PE') from ids;
update configuracoes set valor = 'true' where chave = 'teste_gratis_ligado';
update c set ribeiro = console_criar_escritorio(adm, 'Ribeiro & Matos Advocacia', 'São Paulo', 'SP'),
             ipe = console_criar_escritorio(adm, 'Ipê Advocacia', 'Brasília', 'DF'),
             buriti = console_criar_escritorio(adm, 'Buriti Advocacia', 'Fortaleza', 'CE') from ids;
update configuracoes set valor = 'false' where chave = 'teste_gratis_ligado';
insert into vinculos (pessoa_id, escritorio_id, funcao, criado_por)
            select marina, ribeiro, 'SOCIO', adm from ids, c union all select ana, ipe, 'SOCIO', adm from ids, c
  union all select lia, cedro, 'SOCIO', adm from ids, c union all select lucas, buriti, 'SOCIO', adm from ids, c
  union all select impl, ribeiro, 'IMPLANTACAO', adm from ids, c;
update pessoas set senha_criada_em = now() where id in (select unnest(array[marina, ana, lia, lucas]) from ids);

create function pg_temp.entrar(p_pessoa uuid, p_esc uuid) returns void language sql as $$
  select escolher_escritorio(p_pessoa, gen_random_uuid(), p_esc) $$;
create function pg_temp.cliente(p_pessoa uuid, p_esc uuid, p_nome text) returns jsonb language sql as $$
  select teste.erro(format('select portal_cliente_cadastrar(%L, %L, %L)', p_pessoa, p_esc,
    jsonb_build_object('tipo', 'PF', 'nome', p_nome, 'origem', 'SITE',
      'contatos', jsonb_build_array(jsonb_build_object('nome', p_nome, 'telefone', '+5571988812345', 'principal', true))))) $$;
create function pg_temp.motivo(p jsonb) returns text language sql as $$ select coalesce(p -> 'detalhe' ->> 'motivo', p ->> 'codigo', 'ok') $$;
create function pg_temp.versao(p_esc uuid) returns integer language sql as $$ select versao from clientes where escritorio_id = p_esc $$;
create function pg_temp.dados(p_esc uuid, p_teste jsonb) returns jsonb language sql as $$
  select jsonb_build_object('fimEm', hoje_brasilia(), 'motivo', 'Teste grátis acabou sem assinatura',
           'nomeConfirmado', (select nome from escritorios where id = p_esc))
         || case when p_teste is null then '{}'::jsonb else jsonb_build_object('testeNaoAssinado', p_teste) end $$;
create function pg_temp.encerrar(p_pessoa uuid, p_esc uuid, p_teste jsonb) returns jsonb language sql as $$
  select console_encerrar_contrato(p_pessoa, p_esc, pg_temp.versao(p_esc), pg_temp.dados(p_esc, p_teste)) $$;
create function pg_temp.erro_encerrar(p_pessoa uuid, p_esc uuid, p_teste jsonb) returns jsonb language sql as $$
  select teste.erro(format('select pg_temp.encerrar(%L, %L, %L)', p_pessoa, p_esc, p_teste)) $$;
-- Quanto o escritório tem, em todas as tabelas de escritório (como o 047).
create function pg_temp.linhas(p_esc uuid) returns bigint language plpgsql as $$
declare t regclass; n bigint; v bigint := 0;
begin
  for t in select k.oid::regclass from pg_class k join pg_namespace s on s.oid = k.relnamespace
             join pg_attribute a on a.attrelid = k.oid and a.attname = 'escritorio_id' and not a.attisdropped
            where s.nspname = 'public' and k.relkind = 'r' loop
    execute format('select count(*) from %s where escritorio_id = $1', t) into n using p_esc;
    v := v + n;
  end loop;
  return v;
end $$;

-- ---------------------------------------------------------------------------------------
-- A conta da guarda.
select is(guarda_ate('2026-12-01'::date, false), '2031-12-01'::date, 'sem a marca, a guarda de sempre: 5 anos depois do fim');
select is(guarda_ate('2026-12-01'::date, null), '2031-12-01'::date, 'marca nula conta como sem marca');
select is(guarda_ate('2026-12-01'::date, true), '2027-12-31'::date,
  'decisão 5: com a marca, 12 meses depois de o acesso fechar (fim + 30 dias)');
select is(guarda_ate(null::date, true), null::date, 'sem fim, sem guarda');
update configuracoes set valor = '100' where chave = 'prazo_guarda_teste_meses';
select is(guarda_ate('2026-12-01'::date, true), '2031-12-01'::date, 'a guarda curta nunca passa da guarda normal');
update configuracoes set valor = '12' where chave = 'prazo_guarda_teste_meses';

-- ---------------------------------------------------------------------------------------
-- O teste começa (dia 1 = 20/11, dia 7 = 26/11) e o escritório põe dados.
select pg_temp.entrar(marina, ribeiro), pg_temp.entrar(ana, ipe), pg_temp.entrar(lucas, buriti) from ids, c;
select is((select pg_temp.cliente(marina, ribeiro, 'Helena Prado') from ids, c), null, 'no teste, a sócia cadastra clientes');
select is((select pg_temp.cliente(lia, cedro, 'Joana Pereira') from ids, c), null, 'o escritório sem teste também');

-- A desistência durante o teste também é teste não assinado (F1.57, 1213, pgTAP 211); o teste
-- dispensado (piloto) não é, e a marca vinda do Console é recusada.
select console_teste_dispensar(adm, buriti, (select versao from testes_gratis where escritorio_id = c.buriti), 'Piloto: o combinado está no desconto') from ids, c;
select limpar_contexto();
select is(pg_temp.motivo((select pg_temp.erro_encerrar(adm, buriti, 'true') from ids, c)), 'TESTE_NAO_ACABOU',
  'CO-09: com o teste dispensado, não se encerra como teste não assinado');
select ok((select fim_motivo is null from clientes, c where escritorio_id = c.buriti), 'e a recusa desfaz o encerramento inteiro');
select ok((select contrato_fim_em is null and not fim_teste_nao_assinado from escritorios, c where id = c.buriti), 'sem fim e sem marca');
select is(pg_temp.motivo((select pg_temp.erro_encerrar(adm, cedro, 'true') from ids, c)), 'TESTE_NAO_ACABOU', 'o escritório sem teste também não');

-- ---------------------------------------------------------------------------------------
-- Dia 8 e a demora da equipe: só consulta pela data, sem rotina e sem encerramento automático.
select pg_temp.relogio('2026-11-27 00:05-03');
select is((select portal_trava_escrita(ribeiro) from c), 'TESTE_ENCERRADO', 'CO-09: no dia 8, a trava vale pela data');
select pg_temp.relogio('2026-12-01 10:00-03');
select ok((select (contrato_avisos_rotina() ? 'testeEnfileirados') from c), 'a rotina das 8h roda');
select aplicar_prazos() is not null;
select ok((select contrato_fim_em is null from escritorios, c where id = c.ribeiro),
  'decisão 4: nada encerra sozinho, nem a rotina das 8h nem a da noite');
select is(pg_temp.motivo((select pg_temp.cliente(marina, ribeiro, 'Outra Pessoa') from ids, c)), 'TESTE_ENCERRADO',
  'a demora da equipe não dá mais dias: continua só consulta');
select ok((select exists (select 1 from avisos_console a where a.tipo = 'TESTE_ACABOU' and a.teste_id = t.id)
             from testes_gratis t, c where t.escritorio_id = c.ribeiro), 'o sino TESTE_ACABOU propõe encerrar (1163)');

-- Quem encerra e o que confere.
select is(pg_temp.motivo((select pg_temp.erro_encerrar(impl, ribeiro, 'true') from ids, c)), 'TC401', 'só a Administração encerra');
select is(((select pg_temp.erro_encerrar(adm, ribeiro, '"sim"') from ids, c)) -> 'detalhe' -> 'campos', '["testeNaoAssinado"]'::jsonb,
  'a marca é verdadeiro ou falso');
select ok((select contrato_fim_em is null from escritorios, c where id = c.ribeiro), 'e a marca errada desfaz tudo');

-- ---------------------------------------------------------------------------------------
-- Encerrar como teste não assinado (Ribeiro, fim 01/12/2026).
create temp table enc as select pg_temp.encerrar(adm, ribeiro, 'true') as j from ids, c;
select is((select j -> 'encerramento' ->> 'situacao' from enc), 'CONSULTA', 'decisão 4: como fim de contrato, 30 dias só de consulta');
select is((select j -> 'encerramento' ->> 'acessoFechaEm' from enc), '2026-12-31', 'o acesso fecha em 30 dias');
select is((select j -> 'encerramento' ->> 'guardaAte' from enc), '2027-12-31', 'decisão 5: a guarda vai até 12 meses depois de o acesso fechar');
select is((select j -> 'encerramento' -> 'testeNaoAssinado' from enc), 'true'::jsonb, 'a ficha diz que foi teste não assinado');
select is((select j -> 'versao' from enc), to_jsonb((select pg_temp.versao(ribeiro) from c)), 'a versão é a de agora');
select ok((select fim_teste_nao_assinado from escritorios, c where id = c.ribeiro), 'a marca fica no escritório');
select is((select estado from clientes, c where escritorio_id = c.ribeiro), 'ENCERRADO', 'o estágio vira Encerrado');
select is((select h.dados ->> 'guarda_ate' from historico h, c where h.escritorio_id = c.ribeiro and h.acao = 'contrato.teste_nao_assinado' and h.interno),
  '2027-12-31', 'CO-04: o encerramento por teste não assinado vai ao histórico interno, com a guarda');
select is(pg_temp.motivo((select pg_temp.cliente(marina, ribeiro, 'Outra Pessoa') from ids, c)), 'CONTRATO_ENCERRADO', 'o contrato encerrado vence a trava do teste');
select ok((select exportar_escritorio(marina, ribeiro) is not null from ids, c), 'PT-15: a exportação continua');
select is((select console_ficha(adm, ribeiro) -> 'encerramento' ->> 'guardaAte' from ids, c), '2027-12-31', 'a ficha do Console mostra a guarda curta');
select is((select encerramento ->> 'guardaAte' from ids, console_carteira(adm) where nome = 'Ribeiro & Matos Advocacia'), '2027-12-31',
  'a carteira também');
select is((select portal_escritorio(marina, ribeiro) -> 'encerramento' ->> 'guardaAte' from ids, c), '2027-12-31', 'e o Portal');
select is(guarda_do_escritorio((select ribeiro from c)), '2027-12-31'::date, 'guarda_do_escritorio dá a mesma data');

-- O mesmo dia, sem a marca (Cedro, fim 01/12/2026): a guarda de sempre.
create temp table enc2 as select pg_temp.encerrar(adm, cedro, 'false') as j from ids, c;
select is((select j -> 'encerramento' ->> 'guardaAte' from enc2), '2031-12-01', 'sem a marca, 5 anos depois do fim');
select ok((select not (j -> 'encerramento' ? 'testeNaoAssinado') from enc2), 'e as datas ficam como eram');

-- Os e-mails do fim: a marca e a guarda curta vão para o texto próprio.
select ok((contrato_avisos_rotina() ->> 'enfileirados')::int >= 2, 'os dois avisos do dia do fim entram na fila');
create temp table fila as select x from jsonb_array_elements(rotina_contrato_avisos_pendentes(20)) x where x ->> 'tipo' = 'FIM';
select is((select x ->> 'guardaAte' from fila, c where x ->> 'escritorio' = 'Ribeiro & Matos Advocacia'), '2027-12-31', 'o e-mail leva a guarda curta');
select is((select x -> 'testeNaoAssinado' from fila where x ->> 'escritorio' = 'Ribeiro & Matos Advocacia'), 'true'::jsonb,
  'e a marca do teste não assinado');
select is((select x -> 'testeNaoAssinado' from fila where x ->> 'escritorio' = 'Cedro & Lima Advocacia'), 'false'::jsonb,
  'o fim de contrato comum vai sem a marca');

-- ---------------------------------------------------------------------------------------
-- Reabrir tira a marca (Ipê): volta ao estágio de antes, o teste segue acabado e um encerramento
-- comum depois tem a guarda normal.
select pg_temp.encerrar(adm, ipe, 'true') from ids, c;
select console_reabrir_contrato(adm, ipe, pg_temp.versao(ipe), 'O escritório decidiu assinar') from ids, c;
select ok((select contrato_fim_em is null and not fim_teste_nao_assinado from escritorios, c where id = c.ipe), 'reabrir tira o fim e a marca');
select is((select estado from clientes, c where escritorio_id = c.ipe), 'IMPLANTACAO', 'e volta ao estágio de antes');
select is((select portal_trava_escrita(ipe) from c), 'TESTE_ENCERRADO', 'o teste continua acabado: só consulta até a assinatura');
-- Dispensado depois (vira piloto), o encerramento seguinte tem a guarda de sempre (F1.57: sem a
-- dispensa, a marca entraria sozinha).
select console_teste_dispensar(adm, ipe, (select versao from testes_gratis where escritorio_id = c.ipe), 'Virou piloto') from ids, c;
select limpar_contexto();
select is((select pg_temp.encerrar(adm, ipe, null) -> 'encerramento' ->> 'guardaAte' from ids, c), '2031-12-01',
  'encerrado de novo com o teste dispensado, a guarda é a de sempre');

-- ---------------------------------------------------------------------------------------
-- A rotina que apaga: nunca antes, no dia certo, só para quem tem a marca.
select pg_temp.relogio('2026-12-31 03:00-03');
select aplicar_prazos();
select ok((select acesso_fechado_em is not null from escritorios, c where id = c.ribeiro), 'no 30º dia, o acesso fecha');
select is((select encerramento ->> 'guardaAte' from ids, escritorios_para_escolher(marina) where escritorio_id = (select ribeiro from c)),
  '2027-12-31', 'a escolha do escritório mostra a guarda curta');

create temp table antes as select pg_temp.linhas(ribeiro) ribeiro, pg_temp.linhas(cedro) cedro, pg_temp.linhas(ipe) ipe from c;
select pg_temp.relogio('2027-12-30 23:30-03');
select is((aplicar_prazos() -> 'contratos' ->> 'guardas_terminadas'), '0', 'na véspera do fim da guarda curta, nada sai');
select ok((select guarda_terminada_em is null from escritorios, c where id = c.ribeiro) and (select pg_temp.linhas(c.ribeiro) >= a.ribeiro from antes a, c),
  'nunca apaga antes: os dados do teste continuam');

select pg_temp.relogio('2027-12-31 02:00-03');
select is(pg_temp.motivo(teste.erro($$ select console_reabrir_contrato(adm, ribeiro, pg_temp.versao(ribeiro), 'Quer voltar') from ids, c $$)),
  'PRAZO_TERMINOU', 'no fim da guarda curta, não reabre mais');
select is((aplicar_prazos() -> 'contratos' ->> 'guardas_terminadas'), '1', 'decisão 5: no dia, a rotina apaga o escritório do teste não assinado');
select ok((select guarda_terminada_em is not null from escritorios, c where id = c.ribeiro), 'a guarda do Ribeiro terminou');
select is((select count(*)::int from clientes_escritorio, c where escritorio_id = c.ribeiro), 0, 'os clientes dele saíram');
select ok((select pg_temp.linhas(c.cedro) = a.cedro and pg_temp.linhas(c.ipe) = a.ipe from antes a, c),
  'os escritórios sem a marca não perdem nada (guarda de 5 anos)');

-- ---------------------------------------------------------------------------------------
-- O inventário diz o prazo do teste não assinado em todas as linhas da guarda do escritório.
select is((select count(*)::int from inventario_dados where prazo like '%5 anos depois do fim do contrato%'
             and prazo not like '%no teste grátis não assinado, 12 meses depois de o acesso fechar%'), 0,
  'PT-11: toda linha com a guarda de 5 anos diz também a do teste não assinado (tabela nova usa o texto novo)');
select ok((select prazo like '%teste grátis não assinado, 12 meses%' from inventario_dados where tabela = 'testes_gratis'),
  'a linha do teste grátis no inventário');
insert into inventario_dados (tabela, dado_pessoal, o_que, para_que, base_legal, controlador, prazo, no_fim, situacao, exportar) values
 ('tabela_de_outra_frente', true, 'Algo do escritório', 'Testar o texto do prazo', 'Execução de contrato (LGPD, art. 7º, V)', 'T3jus',
  'Enquanto o escritório for cliente do T3jus e 5 anos depois do fim do contrato', 'Apagada no fim da guarda', 'APROVADO', false);
select is((select prazo from inventario_dados where tabela = 'tabela_de_outra_frente'),
  'Enquanto o escritório for cliente do T3jus e 5 anos depois do fim do contrato (no teste grátis não assinado, 12 meses depois de o acesso fechar)',
  'a linha nova com o texto de antes ganha o prazo do teste não assinado sozinha, uma vez só');
delete from inventario_dados where tabela = 'tabela_de_outra_frente';

select * from finish();
rollback;
