-- 1165 · Teste grátis de 7 dias, os eventos que faltavam no histórico do Console (F1.52; CO-09,
-- DC12). Plano em project-files t3jus/co-09/f1-52/plano.md com a revisão (f1-52/revisao.md,
-- mudanças 1 a 6 e a sugestão S1) e o desenho aprovado em docs/design/aprovadas/teste-gratis
-- (ficha.html?aba=historico, estados tg-ribeiro e tg-ipe). Parte da 1160, da 1161 e da 1163.
--
-- 1. "Preparou a assinatura" (teste.assinatura_preparada, interno): um gatilho after insert em
--    assinaturas, que vale qualquer que seja a versão de console_assinatura_salvar* (a 1170 a recria
--    e vem depois desta na ordem dos arquivos). Só em escritório com teste (com_teste), no escritório
--    da linha, e só quando o contexto é a equipe nesse mesmo escritório; fora disso, um aviso no log
--    e nada no histórico. Nunca impede a assinatura de ser salva.
-- 2. "Deixou o Portal só para consulta" (teste.acabou, interno, autor o sistema) e "avisou a
--    Administração e a Implantação no sino" (teste.sino_equipe, interno, com tipo TESTE_ACABOU):
--    teste_aviso_por (1163) vira teste_aviso_por_sem_historico e é envolvida. Quando a de antes põe
--    o passo TESTE_ACABOU na fila (devolve true: uma vez por escritório e último dia, pelo índice
--    único da fila, também com duas rotinas ao mesmo tempo), grava o teste.acabou com a hora da 0h
--    de Brasília do dia seguinte ao último dia (inicio_do_dia(fim + 1)), se a trava for a do teste
--    (TESTE_ENCERRADO; a trava da cobrança, PORTAL_SO_CONSULTA, não gera o evento), e depois o
--    teste.sino_equipe, se alguém da Administração ou da Implantação recebeu. Sem janela e sem
--    pg_cron novo: a rotina parada até o dia 11 grava no dia 11 o "só consulta" com a hora do dia
--    8, o sino e o e-mail, nessa ordem de id. O teste que já tinha o passo na fila não ganha o
--    evento (sem retroativo). O teste assinado ou dispensado entre 0h e 8h do dia 8 fica sem ele
--    (o passo nem nasce). O insert com a hora dada passa pela política rotina_prazos_inserir (0210)
--    porque o passo TESTE_ACABOU só nasce na rotina das 8h, que liga t3jus.aplicando_prazos.
-- 3. O aviso do dia 5 (teste.aviso_enviado do TESTE_ACABANDO) ganha assinatura_preparada e
--    faltam_dias, lidos na hora do envio: rotina_contrato_aviso_registrar (1163) é trocada no texto
--    que está no banco (o trecho precisa aparecer uma vez só, senão a migration para).
-- Nada da 1212, da 1213 e da 1215 é tocado (portal_quero_assinar, console_encerrar_contrato,
-- assinatura_confirmar e aceite_registrar ficam como estão), nem o check de tipo de avisos_console
-- e aviso_console_visivel (1186). Quem recriar teste_aviso_por ou rotina_contrato_aviso_registrar
-- parte da versão desta migration.

-- ---------------------------------------------------------------------------------------
-- 1. Evento interno com a hora dada

-- Como historico_do_escritorio (0210), com a entidade e a hora ditas. Quem fez vem do contexto: a
-- pessoa, ou o sistema na rotina.
create function historico_interno_em(p_escritorio uuid, p_acao text, p_entidade text, p_entidade_id text, p_dados jsonb, p_em timestamptz)
returns bigint
language plpgsql
set search_path = public
as $$
declare v_pessoa uuid := contexto_pessoa(); v_id bigint;
begin
  if historico_tem_dado_proibido(coalesce(p_dados, '{}'::jsonb)) then
    raise exception 'O histórico não guarda senha, token nem dado pessoal (use o id)' using errcode = 'TC011';
  end if;
  insert into historico (ocorrido_em, escritorio_id, autor_tipo, autor_id, acao, entidade, entidade_id, dados, interno)
  values (coalesce(p_em, app_now()), p_escritorio, case when v_pessoa is null then 'SISTEMA' else 'PESSOA' end::tipo_autor,
          v_pessoa, p_acao, p_entidade, p_entidade_id, coalesce(p_dados, '{}'::jsonb), true)
  returning id into v_id;
  return v_id;
end $$;

-- ---------------------------------------------------------------------------------------
-- 2. "Preparou a assinatura"

-- A assinatura nasce uma vez por escritório (escritorio_id é unique e a linha não é apagada); mudar
-- depois é update e não grava este evento. Grava no escritório da linha, e só com a equipe no
-- contexto desse escritório: nunca em outro escritório nem sem escritório. Nunca dá erro.
create function assinatura_preparada_historico() returns trigger
language plpgsql
set search_path = public
as $$
declare t testes_gratis;
begin
  begin
    t := teste_ler(new.escritorio_id);
    if t.id is null or not t.com_teste then return null; end if;
    if contexto_escritorio() is distinct from new.escritorio_id or not contexto_equipe() then
      raise warning 'Teste grátis: a assinatura do escritório % foi preparada fora do contexto da equipe nele; o histórico não registrou', new.escritorio_id;
      return null;
    end if;
    perform historico_interno_em(new.escritorio_id, 'teste.assinatura_preparada', 'assinaturas', new.id::text, jsonb_build_object(
      'plano', (select nome from planos where id = new.plano_id), 'dia', new.dia_vencimento, 'forma', new.forma,
      'teste_id', t.id), app_now());
  exception when others then
    raise warning 'Teste grátis: o histórico da assinatura preparada não foi registrado (%)', sqlerrm;
  end;
  return null;
end $$;
create trigger assinaturas_historico_teste after insert on assinaturas
  for each row execute function assinatura_preparada_historico();

-- ---------------------------------------------------------------------------------------
-- 3. O dia 8: "só consulta" e o sino da equipe (teste_aviso_por da 1163, envolvida)

alter function teste_aviso_por(testes_gratis, text) rename to teste_aviso_por_sem_historico;
-- Só a nova chama a de antes (o gatilho testes_gratis_avisos e teste_avisos_enfileirar chamam pelo nome).
alter function teste_aviso_por_sem_historico(testes_gratis, text) security invoker;

create function teste_aviso_por(t testes_gratis, p_tipo text) returns boolean
language plpgsql
set search_path = public
as $$
declare
  v_ass jsonb;
  v_pessoas integer;
  v_acesso text;
begin
  if not teste_aviso_por_sem_historico(t, p_tipo) then return false; end if;
  if p_tipo <> 'TESTE_ACABOU' then return true; end if;

  -- Um problema no histórico não segura a rotina: desfaz só o que este bloco fez.
  begin
    if portal_trava_escrita(t.escritorio_id) = 'TESTE_ENCERRADO' then
      perform historico_interno_em(t.escritorio_id, 'teste.acabou', 'testes_gratis', t.id::text, jsonb_build_object(
        'inicio', t.inicio, 'fim', t.fim, 'so_consulta_desde', t.fim + 1, 'quer_assinar', t.quer_assinar_em is not null),
        inicio_do_dia(t.fim + 1));
    end if;

    v_acesso := current_setting('t3jus.lendo_acesso', true);
    perform set_config('t3jus.lendo_acesso', 'on', true);
    select count(*) into v_pessoas from pessoas_teste_do_escritorio(t.escritorio_id, false);
    perform set_config('t3jus.lendo_acesso', coalesce(v_acesso, ''), true);
    if v_pessoas > 0 then
      v_ass := teste_aviso_assinatura(t.escritorio_id);
      perform historico_interno_em(t.escritorio_id, 'teste.sino_equipe', 'testes_gratis', t.id::text, jsonb_build_object(
        'tipo', p_tipo, 'fim', t.fim, 'pessoas', v_pessoas, 'proposta', 'ENCERRAR',
        'assinatura_preparada', coalesce((v_ass ->> 'assinaturaPreparada')::boolean, false)), app_now());
    end if;
  exception when others then
    raise warning 'Teste grátis: o histórico do fim do teste não foi registrado (%)', sqlerrm;
  end;
  return true;
end $$;

-- ---------------------------------------------------------------------------------------
-- 4. O aviso do dia 5 diz se a assinatura estava preparada e quantos dias faltavam

do $$
declare
  v_def text := pg_get_functiondef('rotina_contrato_aviso_registrar(uuid,boolean,text)'::regprocedure);
  v_de text := $q$'tipo', x.tipo, 'fim', x.fim_em, 'pessoa_id', socio_dono_do_escritorio(x.escritorio_id)));$q$;
  v_para text := $q$'tipo', x.tipo, 'fim', x.fim_em, 'pessoa_id', socio_dono_do_escritorio(x.escritorio_id))
      || case when x.tipo = 'TESTE_ACABANDO' then jsonb_build_object(
           'assinatura_preparada', (assinatura_do_teste(x.escritorio_id)).id is not null,
           'faltam_dias', greatest(x.fim_em - hoje_brasilia() + 1, 0)) else '{}'::jsonb end);$q$;
  v_n integer := (length(v_def) - length(replace(v_def, v_de, ''))) / length(v_de);
begin
  if v_n <> 1 then
    raise exception 'O trecho do teste.aviso_enviado aparece % vezes em rotina_contrato_aviso_registrar (esperado 1): a função mudou, confira', v_n;
  end if;
  execute replace(v_def, v_de, v_para);
end $$;

call fechar_acesso();
