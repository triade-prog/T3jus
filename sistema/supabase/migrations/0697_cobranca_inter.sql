-- O Inter de verdade (F1.21, CO-06): o que a conferência da API de Cobrança v3 do Inter mostrou
-- e a revisão do plano pediu (t3jus/f1-21-inter/plano.md, 29/11/2026). O meio continua
-- DESLIGADO; nada disto muda a cobrança de hoje até a Carol ligar o Inter.
--
--  * Falha de emissão (FALHA_EMISSAO no Inter): o código é apagado, a Administração recebe o
--    evento para conferir e a fatura ou parcela só volta para a fila quando a assinatura mudar
--    (a versão da assinatura no momento da falha fica guardada). Sem contador de tentativas.
--  * O que o Inter não aceita não vai: pagador sem CNPJ ou sem endereço (o boleto registrado
--    pede os dois), vencimento no passado, vencimento hoje depois das 19h de
--    Brasília (o Inter só aceita até 19h59) e valor entre R$ 0,01 e R$ 2,49 viram evento para
--    conferir. Total zero (isenção) não emite nada, sem evento.
--  * A fila também cancela no Inter a cobrança da fatura ou parcela que recebeu baixa manual, para
--    o escritório não pagar duas vezes. Se ela já tiver sido paga lá, a baixa automática responde
--    PAGA_EM_DOBRO e manda conferir.
--  * A baixa feita à mão no próprio Inter (MARCADO_RECEBIDO) nunca dá baixa aqui: vai conferir.
--  * O aviso de emissão do Inter (A_RECEBER) já grava os códigos, sempre relidos lá.
--  * Conciliação diária: a rota da api-console lê no Inter as cobranças recebidas nos últimos dias
--    e dá baixa no que o aviso não trouxe (a baixa automática já ignora aviso repetido).

alter table faturas add column pagamento_falha_versao integer;
-- A fila agora olha a versão da assinatura, também só para leitura e só dentro das funções abaixo.
create policy rotina_pagamento on assinaturas for select to dominio
  using (current_setting('t3jus.rotina_pagamento', true) = 'on');
alter table assinatura_carne_parcelas add column pagamento_falha_versao integer;

insert into configuracoes (chave, valor, descricao) values
  ('cobranca_conciliar_url', '"https://console.t3jus.pro/api/v1/rotina/pagamento-conciliar"',
   'Rota da api-console que confere no meio de pagamento as cobranças recebidas nos últimos dias (vazio: não confere)');

-- O Inter só aceita a cobrança que vence hoje até 19h59; a rotina roda aos 20 minutos de cada hora,
-- então depois das 19h a de hoje já não vai.
create function cobranca_vencimento_aceito(p_vencimento date) returns boolean
language sql
stable
set search_path = public
as $$
  select p_vencimento > hoje_brasilia()
      or (p_vencimento = hoje_brasilia() and (app_now() at time zone 'America/Sao_Paulo')::time < time '19:00')
$$;

-- Evento para a Administração conferir, uma vez só por cobrança e motivo.
create function cobranca_para_conferir(p_assinatura uuid, p_fatura uuid, p_dados jsonb) returns void
language plpgsql
set search_path = public
as $$
begin
  if exists (select 1 from fatura_eventos where assinatura_id = p_assinatura and acao = 'pagamento.para_conferir'
                and dados ->> 'motivo' = p_dados ->> 'motivo'
                and coalesce(dados ->> 'pagamentoId', dados ->> 'itemId', '') = coalesce(p_dados ->> 'pagamentoId', p_dados ->> 'itemId', '')) then
    return;
  end if;
  perform cobranca_evento(p_assinatura, p_fatura, 'pagamento.para_conferir', p_dados, true);
end $$;

-- Marca a falha na fatura ou parcela (apaga o código lá, guarda a versão da assinatura) e manda
-- conferir. Roda já dentro do escritório (entrar_escritorio_servico e cobranca_marcar).
create function cobranca_marcar_falha(p_tipo text, p_id uuid, p_motivo text, p_dados jsonb default '{}'::jsonb) returns void
language plpgsql
set search_path = public
as $$
declare
  v_assinatura uuid;
  v_versao integer;
  v_fatura uuid;
begin
  if p_tipo = 'FATURA' then
    select a.id, a.versao, f.id into v_assinatura, v_versao, v_fatura
      from faturas f join assinaturas a on a.id = f.assinatura_id where f.id = p_id;
    update faturas set pagamento_provedor = null, pagamento_id = null, pix_copia_cola = null, linha_boleto = null,
           boleto_codigo_barras = null, boleto_url = null, pagamento_falha_versao = v_versao
     where id = p_id and situacao = 'A_VENCER';
  else
    select a.id, a.versao, p.fatura_id into v_assinatura, v_versao, v_fatura
      from assinatura_carne_parcelas p join assinatura_carnes c on c.id = p.carne_id
      join assinaturas a on a.id = c.assinatura_id where p.id = p_id;
    update assinatura_carne_parcelas set pagamento_provedor = null, pagamento_id = null, pix_copia_cola = null, linha_boleto = null,
           boleto_codigo_barras = null, boleto_url = null, pagamento_falha_versao = v_versao
     where id = p_id and situacao = 'A_VENCER';
  end if;
  if v_assinatura is null then return; end if;
  perform cobranca_para_conferir(v_assinatura, v_fatura, coalesce(p_dados, '{}'::jsonb) || jsonb_build_object(
    'motivo', p_motivo, 'itemId', p_id, 'item', p_tipo, 'versaoAssinatura', v_versao));
end $$;

-- A fila do meio de pagamento, com as regras novas. Antes de listar, marca o que o Inter não
-- aceitaria (vencimento ou valor), para não pedir em vão a cada hora.
create or replace function rotina_cobranca_codigos_pendentes(p_limite integer default 20) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_meio text := meio_pagamento_ligado();
  v_lim integer := greatest(least(p_limite, 50), 1);
  r record;
  v_lista jsonb;
  v_barrar jsonb;
  v_saida jsonb := '[]'::jsonb;
begin
  if v_meio is null then return '[]'::jsonb; end if;
  perform limpar_contexto();
  perform set_config('t3jus.rotina_pagamento', 'on', true);

  -- O que o Inter recusaria: vencido, hoje tarde demais, ou valor abaixo do mínimo dele.
  select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) into v_barrar from (
    (select 'FATURA' as tipo, f.id, f.escritorio_id as e,
            case when a.cnpj_nota is null then 'PAGADOR_SEM_CNPJ' when a.end_cep is null then 'PAGADOR_SEM_ENDERECO'
                 when f.total_centavos < 250 then 'VALOR_ABAIXO_DO_MINIMO' else 'VENCIMENTO_FORA_DO_PRAZO' end as motivo,
            f.vencimento, f.total_centavos as centavos
       from faturas f join assinaturas a on a.id = f.assinatura_id
      where f.situacao = 'A_VENCER' and f.carne_parcela_id is null and f.pagamento_id is null and f.total_centavos > 0
        and (f.pagamento_falha_versao is null or a.versao > f.pagamento_falha_versao)
        and (a.cnpj_nota is null or a.end_cep is null or f.total_centavos < 250 or not cobranca_vencimento_aceito(f.vencimento))
      limit v_lim)
    union all
    (select 'PARCELA', p.id, p.escritorio_id,
            case when a.cnpj_nota is null then 'PAGADOR_SEM_CNPJ' when a.end_cep is null then 'PAGADOR_SEM_ENDERECO'
                 when p.valor_centavos < 250 then 'VALOR_ABAIXO_DO_MINIMO' else 'VENCIMENTO_FORA_DO_PRAZO' end,
            p.vencimento, p.valor_centavos
       from assinatura_carne_parcelas p join assinatura_carnes c on c.id = p.carne_id join assinaturas a on a.id = c.assinatura_id
      where p.situacao = 'A_VENCER' and c.substituido_em is null and p.pagamento_id is null and p.valor_centavos > 0
        and (p.pagamento_falha_versao is null or a.versao > p.pagamento_falha_versao)
        and (a.cnpj_nota is null or a.end_cep is null or p.valor_centavos < 250 or not cobranca_vencimento_aceito(p.vencimento))
      limit v_lim)) x;

  select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) into v_lista from (
    (select 'EMITIR_FATURA' as acao, f.id, f.escritorio_id as e, f.vencimento as ordem
       from faturas f join assinaturas a on a.id = f.assinatura_id
      where f.situacao = 'A_VENCER' and f.carne_parcela_id is null and f.total_centavos >= 250
        and (f.pagamento_id is null or (f.pagamento_provedor = v_meio and f.pix_copia_cola is null and f.linha_boleto is null))
        and (f.pagamento_id is not null or (cobranca_vencimento_aceito(f.vencimento) and a.cnpj_nota is not null and a.end_cep is not null
             and (f.pagamento_falha_versao is null or a.versao > f.pagamento_falha_versao)))
      order by f.vencimento limit v_lim)
    union all
    (select 'EMITIR_PARCELA', p.id, p.escritorio_id, p.vencimento
       from assinatura_carne_parcelas p join assinatura_carnes c on c.id = p.carne_id join assinaturas a on a.id = c.assinatura_id
      where p.situacao = 'A_VENCER' and c.substituido_em is null and p.valor_centavos >= 250
        and (p.pagamento_id is null or (p.pagamento_provedor = v_meio and p.pix_copia_cola is null and p.linha_boleto is null))
        and (p.pagamento_id is not null or (cobranca_vencimento_aceito(p.vencimento) and a.cnpj_nota is not null and a.end_cep is not null
             and (p.pagamento_falha_versao is null or a.versao > p.pagamento_falha_versao)))
      order by p.vencimento limit v_lim)
    union all
    -- Cancelada no T3jus, ou paga por baixa manual: a cobrança lá não pode continuar valendo.
    (select 'CANCELAR_FATURA', f.id, f.escritorio_id, f.vencimento from faturas f
      where (f.situacao = 'CANCELADA' or (f.situacao = 'PAGA' and f.baixa = 'MANUAL'))
        and f.pagamento_id is not null and f.pagamento_cancelado_em is null and f.pagamento_provedor = v_meio limit v_lim)
    union all
    (select 'CANCELAR_PARCELA', p.id, p.escritorio_id, p.vencimento from assinatura_carne_parcelas p
       left join faturas f on f.id = p.fatura_id
      where (p.situacao = 'CANCELADA' or (p.situacao = 'PAGA' and f.baixa = 'MANUAL'))
        and p.pagamento_id is not null and p.pagamento_cancelado_em is null and p.pagamento_provedor = v_meio limit v_lim)
    order by ordem limit v_lim) x;
  perform set_config('t3jus.rotina_pagamento', '', true);

  for r in select * from jsonb_to_recordset(v_barrar) as y(tipo text, id uuid, e uuid, motivo text, vencimento date, centavos integer) loop
    perform entrar_escritorio_servico(r.e);
    perform cobranca_marcar(true);
    perform cobranca_marcar_falha(r.tipo, r.id, r.motivo, jsonb_build_object('vencimento', r.vencimento, 'valorCentavos', r.centavos));
    perform cobranca_marcar(false);
    perform limpar_contexto();
  end loop;

  for r in select * from jsonb_to_recordset(v_lista) as y(acao text, id uuid, e uuid) loop
    perform entrar_escritorio_servico(r.e);
    v_saida := v_saida || (
      select jsonb_build_object(
        'acao', r.acao, 'id', r.id, 'provedor', v_meio,
        'pagamentoId', coalesce(f.pagamento_id, p.pagamento_id),
        'valorCentavos', coalesce(f.total_centavos, p.valor_centavos),
        'vencimento', coalesce(f.vencimento, p.vencimento),
        'descricao', case when f.id is not null then 'T3jus · fatura de ' || mes_por_extenso(f.competencia)
                          else 'T3jus · parcela ' || p.numero || ' de ' || c.parcelas || ' do carnê ' || c.numero
                               || ' · ' || mes_por_extenso(p.competencia) end,
        'pagador', jsonb_build_object('nome', es.nome, 'cnpj', a.cnpj_nota, 'email', a.email_cobranca,
                                      'endereco', assinatura_endereco_json(a)))
        from (select 1) um
        left join faturas f on r.acao like '%FATURA' and f.id = r.id
        left join assinatura_carne_parcelas p on r.acao like '%PARCELA' and p.id = r.id
        left join assinatura_carnes c on c.id = p.carne_id
        join assinaturas a on a.id = coalesce(f.assinatura_id, c.assinatura_id)
        join escritorios es on es.id = a.escritorio_id);
  end loop;
  perform limpar_contexto();
  return v_saida;
end $$;

-- Gravar ganha a falha de emissão (FALHA_FATURA, FALHA_PARCELA); o resto segue como na 0693.
alter function rotina_cobranca_codigos_gravar(text, uuid, text, jsonb) rename to rotina_cobranca_codigos_gravar_0693;
revoke all on function rotina_cobranca_codigos_gravar_0693(text, uuid, text, jsonb) from public;

create function rotina_cobranca_codigos_gravar(p_acao text, p_id uuid, p_provedor text, p_dados jsonb) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_e uuid;
begin
  if p_acao not in ('FALHA_FATURA', 'FALHA_PARCELA') then
    perform rotina_cobranca_codigos_gravar_0693(p_acao, p_id, p_provedor, p_dados);
    return;
  end if;
  perform limpar_contexto();
  if p_provedor is distinct from meio_pagamento_ligado() then
    raise exception 'O meio de pagamento não é o ligado' using errcode = 'TC422', detail = '{"motivo":"MEIO_DE_PAGAMENTO_DESLIGADO"}';
  end if;
  perform set_config('t3jus.rotina_pagamento', 'on', true);
  if p_acao = 'FALHA_FATURA' then select escritorio_id into v_e from faturas where id = p_id;
  else select escritorio_id into v_e from assinatura_carne_parcelas where id = p_id; end if;
  perform set_config('t3jus.rotina_pagamento', '', true);
  if v_e is null then raise exception 'Fatura ou parcela não encontrada' using errcode = 'TC404'; end if;
  perform entrar_escritorio_servico(v_e);
  perform cobranca_marcar(true);
  perform cobranca_marcar_falha(case when p_acao = 'FALHA_FATURA' then 'FATURA' else 'PARCELA' end, p_id, 'FALHA_EMISSAO',
    jsonb_build_object('provedor', p_provedor, 'pagamentoId', p_dados ->> 'pagamentoId'));
  perform cobranca_marcar(false);
  perform limpar_contexto();
end $$;

-- O aviso de emissão (ou de falha) chegou: acha a fatura ou parcela pelo código lá e grava os
-- códigos relidos (ou a falha). Responde GRAVADA, FALHA, JA_TINHA ou NAO_ENCONTRADA.
create function rotina_cobranca_aviso_emissao(p_provedor text, p_pagamento_id text, p_dados jsonb) returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_fatura uuid;
  v_parcela uuid;
  v_tem boolean;
begin
  perform limpar_contexto();
  perform set_config('t3jus.rotina_pagamento', 'on', true);
  select id, (pix_copia_cola is not null or linha_boleto is not null) into v_fatura, v_tem
    from faturas where pagamento_provedor = p_provedor and pagamento_id = p_pagamento_id and situacao = 'A_VENCER';
  if v_fatura is null then
    select id, (pix_copia_cola is not null or linha_boleto is not null) into v_parcela, v_tem
      from assinatura_carne_parcelas where pagamento_provedor = p_provedor and pagamento_id = p_pagamento_id and situacao = 'A_VENCER';
  end if;
  perform set_config('t3jus.rotina_pagamento', '', true);
  if v_fatura is null and v_parcela is null then return 'NAO_ENCONTRADA'; end if;
  if coalesce((p_dados ->> 'falha')::boolean, false) then
    perform rotina_cobranca_codigos_gravar(case when v_fatura is not null then 'FALHA_FATURA' else 'FALHA_PARCELA' end,
                                           coalesce(v_fatura, v_parcela), p_provedor, jsonb_build_object('pagamentoId', p_pagamento_id));
    return 'FALHA';
  end if;
  if v_tem then return 'JA_TINHA'; end if;
  perform rotina_cobranca_codigos_gravar(case when v_fatura is not null then 'EMITIR_FATURA' else 'EMITIR_PARCELA' end,
                                         coalesce(v_fatura, v_parcela), p_provedor, p_dados || jsonb_build_object('pagamentoId', p_pagamento_id));
  return 'GRAVADA';
end $$;

-- Pagamento que pede o olho da Administração (MARCADO_RECEBIDO lá, pago em dobro): grava o
-- evento uma vez só e não muda a fatura.
create function cobranca_pagamento_conferir(p_provedor text, p_pagamento_id text, p_motivo text, p_dados jsonb default '{}'::jsonb)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_e uuid;
  v_assinatura uuid;
  v_fatura uuid;
begin
  if p_motivo not in ('MARCADO_RECEBIDO_NO_MEIO', 'PAGA_EM_DOBRO') then
    raise exception 'Motivo inválido' using errcode = 'TC422';
  end if;
  perform limpar_contexto();
  perform set_config('t3jus.rotina_pagamento', 'on', true);
  select f.escritorio_id, f.assinatura_id, f.id into v_e, v_assinatura, v_fatura
    from faturas f where f.pagamento_provedor = p_provedor and f.pagamento_id = p_pagamento_id;
  if v_e is null then
    select p.escritorio_id, c.assinatura_id, p.fatura_id into v_e, v_assinatura, v_fatura
      from assinatura_carne_parcelas p join assinatura_carnes c on c.id = p.carne_id
     where p.pagamento_provedor = p_provedor and p.pagamento_id = p_pagamento_id;
  end if;
  perform set_config('t3jus.rotina_pagamento', '', true);
  if v_e is null then return 'NAO_ENCONTRADA'; end if;
  perform entrar_escritorio_servico(v_e);
  perform cobranca_marcar(true);
  perform cobranca_para_conferir(v_assinatura, v_fatura, coalesce(p_dados, '{}'::jsonb)
    || jsonb_build_object('motivo', p_motivo, 'provedor', p_provedor, 'pagamentoId', p_pagamento_id));
  perform cobranca_marcar(false);
  perform limpar_contexto();
  return p_motivo;
end $$;

-- A baixa automática ganha o pago em dobro: a fatura já tinha baixa manual e a cobrança lá também
-- foi paga. Nada muda na fatura; a Administração confere (devolução ou crédito).
alter function cobranca_baixa_automatica(text, text, date, integer, text) rename to cobranca_baixa_automatica_0693;
revoke all on function cobranca_baixa_automatica_0693(text, text, date, integer, text) from public;

create function cobranca_baixa_automatica(p_provedor text, p_pagamento_id text, p_pago_em date,
                                          p_valor_centavos integer, p_forma text) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_baixa text;
  v_fatura uuid;
begin
  perform limpar_contexto();
  perform set_config('t3jus.rotina_pagamento', 'on', true);
  select f.id, f.baixa into v_fatura, v_baixa from faturas f
   where f.pagamento_provedor = p_provedor and f.pagamento_id = p_pagamento_id and f.situacao = 'PAGA';
  if v_fatura is null then
    select f.id, f.baixa into v_fatura, v_baixa from assinatura_carne_parcelas p join faturas f on f.id = p.fatura_id
     where p.pagamento_provedor = p_provedor and p.pagamento_id = p_pagamento_id and f.situacao = 'PAGA';
  end if;
  perform set_config('t3jus.rotina_pagamento', '', true);
  perform limpar_contexto();
  if v_baixa = 'MANUAL' then
    perform cobranca_pagamento_conferir(p_provedor, p_pagamento_id, 'PAGA_EM_DOBRO', jsonb_build_object(
      'pagoEm', p_pago_em, 'valorCentavos', p_valor_centavos, 'forma', p_forma));
    return jsonb_build_object('resultado', 'PAGA_EM_DOBRO', 'faturaId', v_fatura);
  end if;
  return cobranca_baixa_automatica_0693(p_provedor, p_pagamento_id, p_pago_em, p_valor_centavos, p_forma);
end $$;

-- A rotina dos códigos também é chamada quando há cobrança de fatura paga à mão para cancelar lá.
create or replace function cobranca_codigos_chamar() returns boolean
language plpgsql
set search_path = public
as $$
declare v_url text := nullif(btrim((select valor #>> '{}' from configuracoes where chave = 'cobranca_codigos_url')), '');
begin
  if meio_pagamento_ligado() is null or v_url is null or not exists (select 1 from pg_extension where extname = 'pg_net') then
    return false;
  end if;
  perform set_config('t3jus.rotina_pagamento', 'on', true);
  if not exists (select 1 from faturas where situacao = 'A_VENCER' and carne_parcela_id is null and total_centavos > 0
                   and (pagamento_id is null or (pix_copia_cola is null and linha_boleto is null)))
     and not exists (select 1 from assinatura_carne_parcelas p join assinatura_carnes c on c.id = p.carne_id
                      where p.situacao = 'A_VENCER' and c.substituido_em is null and p.valor_centavos > 0
                        and (p.pagamento_id is null or (p.pix_copia_cola is null and p.linha_boleto is null)))
     and not exists (select 1 from faturas where (situacao = 'CANCELADA' or (situacao = 'PAGA' and baixa = 'MANUAL'))
                       and pagamento_id is not null and pagamento_cancelado_em is null)
     and not exists (select 1 from assinatura_carne_parcelas p left join faturas f on f.id = p.fatura_id
                      where (p.situacao = 'CANCELADA' or (p.situacao = 'PAGA' and f.baixa = 'MANUAL'))
                        and p.pagamento_id is not null and p.pagamento_cancelado_em is null) then
    perform set_config('t3jus.rotina_pagamento', '', true);
    return false;
  end if;
  perform set_config('t3jus.rotina_pagamento', '', true);
  execute 'select net.http_post(url := $1, body := ''{}''::jsonb, timeout_milliseconds := 30000)' using v_url;
  return true;
end $$;

-- A conciliação do dia: só com o meio ligado.
create function cobranca_conciliar_chamar() returns boolean
language plpgsql
set search_path = public
as $$
declare v_url text := nullif(btrim((select valor #>> '{}' from configuracoes where chave = 'cobranca_conciliar_url')), '');
begin
  if meio_pagamento_ligado() is null or v_url is null or not exists (select 1 from pg_extension where extname = 'pg_net') then
    return false;
  end if;
  execute 'select net.http_post(url := $1, body := ''{}''::jsonb, timeout_milliseconds := 30000)' using v_url;
  return true;
end $$;

-- Todo dia às 7h40 de Brasília (10h40 UTC), antes da rotina da cobrança das 8h.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('t3jus-cobranca-conciliar', '40 10 * * *', 'select public.cobranca_conciliar_chamar()');
  end if;
end $$;

call fechar_acesso();
