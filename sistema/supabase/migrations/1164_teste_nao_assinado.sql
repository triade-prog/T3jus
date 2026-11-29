-- 1164 · Teste grátis de 7 dias, o teste que não vira assinatura (F1.37; CO-09, DC12). Plano revisado
-- em project-files t3jus/co-09/plano-v2.md (seção 6, 7.3 e "Decisões da Carol", 4 e 5; lá esta
-- migration se chama 1163, mas a 1163 ficou com os avisos). Parte da 1160 a 1163 e da 1186.
--
-- 1. Encerrar pelo caminho que já existe. A Administração encerra como fim de contrato
--    (console_encerrar_contrato, 0210, ação console.contrato.encerrar), com a marca própria
--    "testeNaoAssinado": true nos dados. A da 0210 vira console_encerrar_contrato_sem_teste e é
--    envolvida: ela confere a permissão, a data, o motivo, o nome e a versão como sempre; com a marca,
--    o teste precisa estar ACABOU (começou, passou do último dia e não tem a assinatura confirmada),
--    senão TESTE_NAO_ACABOU. Daí em diante vale tudo o que o fim do contrato já faz: 30 dias só de
--    consulta, com a exportação, os dois e-mails (0780), o acesso fechado no 30º dia e a reabertura
--    com motivo. Nada encerra sozinho (decisão 4): o sino TESTE_ACABOU (1163) propõe e a
--    Administração decide. Entre o dia 8 e o encerramento, a trava TESTE_ENCERRADO (1160) já vale
--    pela data, então a demora da equipe não dá mais dias.
-- 2. A guarda curta (decisão 5): os dados do escritório encerrado por teste não assinado ficam
--    guardados 12 meses depois de o acesso fechar (fim + 30 dias + 12 meses; configuracoes
--    prazo_guarda_teste_meses), e não 5 anos depois do fim. A marca fica em
--    escritorios.fim_teste_nao_assinado (sai no reabrir). guarda_ate(fim, teste) e
--    guarda_do_escritorio(id) dão a data, nunca depois da guarda normal. Usam a data: a rotina que
--    apaga (aplicar_prazos), o reabrir (console_reabrir_contrato) e as datas que as telas e os e-mails
--    mostram (datas_do_contrato com a marca, que ganha guardaAte curto e testeNaoAssinado: true).
-- 3. As funções que leem as datas são trocadas no texto que está no banco (pg_get_functiondef), cada
--    trecho uma vez só: assim vale a versão de hoje de cada uma, seja qual for a migration que a
--    definiu por último. Uma conferência no fim recusa a migration se alguma outra função usar a
--    guarda de 5 anos.
-- 4. Os e-mails do fim do contrato (rota /v1/rotina/avisos-fim-contrato) recebem testeNaoAssinado e
--    a guarda curta; o texto próprio fica em _shared/email.ts (avisoFimContrato).
-- 5. O inventário: onde o prazo diz "5 anos depois do fim do contrato", passa a dizer também o prazo
--    do teste não assinado (o gatilho inventario_prazo_teste acrescenta sozinho na linha nova, também
--    na de migration aplicada depois desta). O limite do prazo sobe de 200 para 300 letras.

-- ---------------------------------------------------------------------------------------
-- 1. O prazo e a marca

insert into configuracoes (chave, valor, descricao) values
  ('prazo_guarda_teste_meses', '12',
   'Meses de guarda dos dados do escritório encerrado por teste grátis não assinado, contados do dia em que o acesso fecha');

alter table escritorios
  add column fim_teste_nao_assinado boolean not null default false,
  add constraint escritorios_teste_nao_assinado_tem_fim check (not fim_teste_nao_assinado or contrato_fim_em is not null);

comment on column escritorios.fim_teste_nao_assinado is
  'O contrato foi encerrado por teste grátis não assinado (F1.37): a guarda é a curta (prazo_guarda_teste_meses depois de o acesso fechar)';

-- ---------------------------------------------------------------------------------------
-- 2. Até quando a guarda vai

-- Com a marca do teste não assinado: 12 meses depois de o acesso fechar, nunca depois da guarda
-- normal. Sem a marca, a de sempre (0540).
create function guarda_ate(p_fim date, p_teste_nao_assinado boolean) returns date
language sql stable set search_path = public
as $$
  select case when coalesce(p_teste_nao_assinado, false)
              then least(guarda_ate(p_fim),
                         (p_fim + prazo_consulta_dias() + make_interval(months => configuracao_int('prazo_guarda_teste_meses')))::date)
              else guarda_ate(p_fim) end
$$;

-- A guarda de um escritório (nula sem fim do contrato).
create function guarda_do_escritorio(p_escritorio uuid) returns date
language plpgsql
set search_path = public
as $$
declare v_fim date; v_teste boolean; v_antes text := current_setting('t3jus.lendo_acesso', true);
begin
  perform set_config('t3jus.lendo_acesso', 'on', true);
  select contrato_fim_em, fim_teste_nao_assinado into v_fim, v_teste from escritorios where id = p_escritorio;
  perform set_config('t3jus.lendo_acesso', coalesce(v_antes, ''), true);
  return guarda_ate(v_fim, v_teste);
end $$;

-- As datas das telas com a marca: o mesmo da 0210, com a guarda curta e testeNaoAssinado.
create function datas_do_contrato(p_fim date, p_fechado timestamptz, p_teste_nao_assinado boolean) returns jsonb
language sql stable set search_path = public
as $$
  select case when p_fim is null then null
              when not coalesce(p_teste_nao_assinado, false) then datas_do_contrato(p_fim, p_fechado)
              else datas_do_contrato(p_fim, p_fechado)
                   || jsonb_build_object('guardaAte', guarda_ate(p_fim, true), 'testeNaoAssinado', true) end
$$;

-- ---------------------------------------------------------------------------------------
-- 3. As funções que usam a guarda, trocadas no texto de hoje

create function t1164_trocar(p_funcao regprocedure, p_de text, p_para text) returns void
language plpgsql
as $$
declare
  v_def text := pg_get_functiondef(p_funcao);
  v_n integer := (length(v_def) - length(replace(v_def, p_de, ''))) / length(p_de);
begin
  if v_n <> 1 then raise exception 'O trecho aparece % vezes em % (esperado 1): %', v_n, p_funcao, left(p_de, 80); end if;
  execute replace(v_def, p_de, p_para);
end $$;

-- A rotina que apaga: a guarda de cada escritório.
select t1164_trocar('aplicar_prazos()',
  $q$hoje_brasilia() >= guarda_ate(e.contrato_fim_em)$q$,
  $q$hoje_brasilia() >= guarda_ate(e.contrato_fim_em, e.fim_teste_nao_assinado)$q$);

-- Reabrir vale até o fim da guarda do escritório, e a marca sai junto com as datas.
select t1164_trocar('console_reabrir_contrato(uuid,uuid,integer,text)',
  $q$hoje_brasilia() >= (v_fim + make_interval(years => configuracao_int('prazo_guarda_anos')))::date$q$,
  $q$hoje_brasilia() >= guarda_do_escritorio(p_escritorio)$q$);
select t1164_trocar('console_reabrir_contrato(uuid,uuid,integer,text)',
  $q$update escritorios set contrato_fim_em = null, acesso_fechado_em = null where id = p_escritorio;$q$,
  $q$update escritorios set contrato_fim_em = null, acesso_fechado_em = null, fim_teste_nao_assinado = false where id = p_escritorio;$q$);

-- As datas que a escolha do escritório, a ficha, a carteira e o Portal mostram.
select t1164_trocar('escritorios_para_escolher(uuid)',
  $q$datas_do_contrato(e.contrato_fim_em, e.acesso_fechado_em)$q$,
  $q$datas_do_contrato(e.contrato_fim_em, e.acesso_fechado_em, e.fim_teste_nao_assinado)$q$);
select t1164_trocar('encerramento_console(uuid)',
  $q$datas_do_contrato(e.contrato_fim_em, e.acesso_fechado_em)$q$,
  $q$datas_do_contrato(e.contrato_fim_em, e.acesso_fechado_em, e.fim_teste_nao_assinado)$q$);
select t1164_trocar('console_carteira(uuid)',
  $q$datas_do_contrato(c.contrato_fim_em, c.acesso_fechado_em)$q$,
  $q$datas_do_contrato(c.contrato_fim_em, c.acesso_fechado_em, c.fim_teste_nao_assinado)$q$);
select t1164_trocar('escritorio_sem_whatsapp(uuid,uuid)',
  $q$datas_do_contrato(e.contrato_fim_em, e.acesso_fechado_em)$q$,
  $q$datas_do_contrato(e.contrato_fim_em, e.acesso_fechado_em, e.fim_teste_nao_assinado)$q$);

-- Os e-mails do fim do contrato: a guarda curta e a marca, para o texto próprio.
select t1164_trocar('rotina_contrato_avisos_pendentes_sem_teste(integer)',
  $q$v_datas := datas_do_contrato(v_fim, null);$q$,
  $q$v_datas := datas_do_contrato(v_fim, null, (select fim_teste_nao_assinado from escritorios where id = x.escritorio_id));$q$);
select t1164_trocar('rotina_contrato_avisos_pendentes_sem_teste(integer)',
  $q$'guardaAte', v_datas ->> 'guardaAte',$q$,
  $q$'guardaAte', v_datas ->> 'guardaAte', 'testeNaoAssinado', coalesce((v_datas ->> 'testeNaoAssinado')::boolean, false),$q$);

drop function t1164_trocar(regprocedure, text, text);

-- Conferência: nenhuma outra função conta a guarda de 5 anos por conta própria nem lê as datas sem
-- a marca. rotina_contrato_aviso_registrar_sem_teste usa só a consulta e o fechamento (iguais).
do $$
declare v text;
begin
  select string_agg(p.oid::regprocedure::text, ', ' order by 1) into v
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public'
     and p.oid not in ('guarda_ate(date)'::regprocedure, 'guarda_ate(date,boolean)'::regprocedure,
                       'datas_do_contrato(date,timestamptz)'::regprocedure,
                       'datas_do_contrato(date,timestamptz,boolean)'::regprocedure,
                       'rotina_contrato_aviso_registrar_sem_teste(uuid,boolean,text)'::regprocedure)
     and (p.prosrc like '%prazo_guarda_anos%'
          or p.prosrc ~ 'datas_do_contrato\([^(),]+,[^(),]+\)'
          or p.prosrc ~ '[^_]guarda_ate\([^(),]+\)');
  if v is not null then raise exception 'Funções que ainda usam a guarda sem a marca do teste não assinado: %', v; end if;
end $$;

-- ---------------------------------------------------------------------------------------
-- 4. Encerrar o teste não assinado

alter function console_encerrar_contrato(uuid, uuid, integer, jsonb) rename to console_encerrar_contrato_sem_teste;
-- Só a nova chama a de antes: sem security definer, a API não pula a conferência do teste.
alter function console_encerrar_contrato_sem_teste(uuid, uuid, integer, jsonb) security invoker;

create function console_encerrar_contrato(p_pessoa uuid, p_escritorio uuid, p_versao integer, p_dados jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v jsonb;
  v_marca jsonb := case when jsonb_typeof(p_dados) = 'object' then p_dados -> 'testeNaoAssinado' end;
begin
  -- A de antes confere a permissão, os campos e a versão, e encerra (ou marca o fim).
  v := console_encerrar_contrato_sem_teste(p_pessoa, p_escritorio, p_versao, p_dados);
  if v_marca is not null and jsonb_typeof(v_marca) not in ('boolean', 'null') then
    perform recusar_campos('Confira o encerramento', 'testeNaoAssinado');
  end if;
  if v_marca is distinct from 'true'::jsonb then return v; end if;

  -- O erro desfaz o encerramento inteiro: a função roda numa transação só.
  if teste_situacao(p_escritorio) is distinct from 'ACABOU' then
    perform recusar_motivo('Só o teste grátis que acabou sem assinatura é encerrado como teste não assinado', 'TESTE_NAO_ACABOU');
  end if;
  perform set_config('t3jus.mudando_contrato', 'on', true);
  update escritorios set fim_teste_nao_assinado = true where id = p_escritorio;
  perform set_config('t3jus.mudando_contrato', '', true);
  perform registrar_historico_interno('contrato.teste_nao_assinado', 'escritorio', p_escritorio::text,
    jsonb_build_object('fim_em', v -> 'encerramento' ->> 'fimEm', 'guarda_ate', guarda_do_escritorio(p_escritorio)));
  return jsonb_build_object('versao', v -> 'versao', 'encerramento', encerramento_console(p_escritorio));
end $$;

-- ---------------------------------------------------------------------------------------
-- 5. O inventário

alter table inventario_dados drop constraint inventario_dados_prazo_check,
  add constraint inventario_dados_prazo_check check (length(btrim(prazo)) between 3 and 300);

-- O texto vem de um lugar só: a linha que diz a guarda de 5 anos ganha o prazo do teste não
-- assinado ao entrar ou mudar, inclusive a de uma migration de outra frente aplicada depois desta
-- (no repositório, a 1180 vem depois da 1164; no Supabase, antes).
create function inventario_prazo_teste() returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.prazo like '%5 anos depois do fim do contrato%' and new.prazo not like '%no teste grátis não assinado%' then
    new.prazo := replace(new.prazo, '5 anos depois do fim do contrato',
                         '5 anos depois do fim do contrato (no teste grátis não assinado, 12 meses depois de o acesso fechar)');
  end if;
  return new;
end $$;
create trigger inventario_prazo_teste before insert or update of prazo on inventario_dados
  for each row execute function inventario_prazo_teste();

update inventario_dados set prazo = prazo where prazo like '%5 anos depois do fim do contrato%';

call fechar_acesso();
