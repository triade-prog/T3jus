-- O meio de pagamento de verdade: Pix pelo Mercado Pago (F1.21, CO-06). Decisão da Carol de
-- 05/12/2026, no lugar do Inter (a 0697 do Inter nunca foi aplicada e saiu do repositório).
-- Plano e revisão em t3jus/f1-21-mercado-pago/plano.md. O meio continua DESLIGADO; nada disto
-- muda a cobrança de hoje até a Carol ligar o Mercado Pago.
--
--  * Só Pix nesta fase. O Pix vale até 23h59 do vencimento (no máximo 30 dias, regra do Mercado
--    Pago): a fila só emite a fatura ou parcela que vence dentro da janela (cobranca_janela_dias,
--    25 dias). O carnê vira calendário: cada parcela ganha o Pix uns 20 dias antes.
--  * 2ª via: o Pix que venceu sem pagamento é cancelado lá e a fatura ou parcela em aberto ganha um
--    Pix novo (a api-console dá 7 dias de validade, sem multa nem juros). O código antigo fica
--    guardado (pagamento_ids_antigos) e um contador de reemissão muda a referência e a chave de
--    idempotência no Mercado Pago. Pagamento que chegar pelo código antigo vai para conferir.
--  * Falha de emissão: o código é apagado, a Administração confere e a fatura ou parcela só volta
--    para a fila quando a assinatura mudar (versão guardada). Valor abaixo do mínimo
--    (cobranca_valor_minimo_centavos) também vai conferir, uma vez só. Total zero não emite.
--  * A fila cancela lá a cobrança da fatura ou parcela que recebeu baixa manual; se ela já tiver
--    sido paga lá, a baixa automática responde PAGA_EM_DOBRO e manda conferir (a devolução é feita
--    pela Carol no painel do Mercado Pago).
--  * Estorno, contestação, baixa feita à mão no meio, pagamento com dados diferentes (outra conta,
--    outra moeda) e pagamento sem cobrança no T3jus nunca dão baixa: vão para a Administração.
--  * Conciliação diária: a rota da api-console relê os pagamentos do T3jus mexidos nos últimos dias.

alter table faturas
  add column pagamento_falha_versao integer,
  add column pagamento_reemissao    integer not null default 0 check (pagamento_reemissao between 0 and 9999),
  add column pagamento_expira_em    timestamptz,
  add column pagamento_ids_antigos  text[] not null default '{}' check (cardinality(pagamento_ids_antigos) <= 200);
alter table assinatura_carne_parcelas
  add column pagamento_falha_versao integer,
  add column pagamento_reemissao    integer not null default 0 check (pagamento_reemissao between 0 and 9999),
  add column pagamento_expira_em    timestamptz,
  add column pagamento_ids_antigos  text[] not null default '{}' check (cardinality(pagamento_ids_antigos) <= 200);
create index faturas_pagamentos_antigos_idx on faturas using gin (pagamento_ids_antigos);
create index parcelas_pagamentos_antigos_idx on assinatura_carne_parcelas using gin (pagamento_ids_antigos);

-- A fila agora olha a versão da assinatura, também só para leitura e só dentro das funções abaixo.
create policy rotina_pagamento on assinaturas for select to dominio
  using (current_setting('t3jus.rotina_pagamento', true) = 'on');

insert into configuracoes (chave, valor, descricao) values
  ('cobranca_conciliar_url', '"https://console.t3jus.pro/api/v1/rotina/pagamento-conciliar"',
   'Rota da api-console que confere no meio de pagamento as cobranças mexidas nos últimos dias (vazio: não confere)'),
  ('cobranca_janela_dias', '25',
   'Quantos dias antes do vencimento o Pix da fatura ou da parcela é emitido (o Mercado Pago aceita no máximo 30)'),
  ('cobranca_valor_minimo_centavos', '100',
   'Valor mínimo de uma cobrança no meio de pagamento; abaixo dele vai para a Administração conferir');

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

-- Tira o código de pagamento da fatura ou parcela em aberto (e os códigos copiados para a fatura do
-- mês, na parcela), guarda o código antigo e soma a reemissão. Roda já dentro do escritório.
create function cobranca_soltar_codigo(p_tipo text, p_id uuid, p_falha_versao integer) returns void
language plpgsql
set search_path = public
as $$
declare v_fatura uuid;
begin
  if p_tipo = 'FATURA' then
    update faturas set pagamento_ids_antigos = case when pagamento_id is null then pagamento_ids_antigos
                                                    else pagamento_ids_antigos || pagamento_id end,
           pagamento_provedor = null, pagamento_id = null, pix_copia_cola = null, linha_boleto = null,
           boleto_codigo_barras = null, boleto_url = null, pagamento_expira_em = null,
           pagamento_reemissao = pagamento_reemissao + 1,
           pagamento_falha_versao = coalesce(p_falha_versao, pagamento_falha_versao)
     where id = p_id and situacao = 'A_VENCER';
  else
    update assinatura_carne_parcelas set pagamento_ids_antigos = case when pagamento_id is null then pagamento_ids_antigos
                                                                      else pagamento_ids_antigos || pagamento_id end,
           pagamento_provedor = null, pagamento_id = null, pix_copia_cola = null, linha_boleto = null,
           boleto_codigo_barras = null, boleto_url = null, pagamento_expira_em = null,
           pagamento_reemissao = pagamento_reemissao + 1,
           pagamento_falha_versao = coalesce(p_falha_versao, pagamento_falha_versao)
     where id = p_id and situacao = 'A_VENCER'
    returning fatura_id into v_fatura;
    if v_fatura is not null then
      update faturas set pix_copia_cola = null, linha_boleto = null, boleto_codigo_barras = null, boleto_url = null
       where id = v_fatura and situacao = 'A_VENCER';
    end if;
  end if;
end $$;

-- Marca a falha na fatura ou parcela (apaga o código, guarda a versão da assinatura) e manda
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
  else
    select a.id, a.versao, p.fatura_id into v_assinatura, v_versao, v_fatura
      from assinatura_carne_parcelas p join assinatura_carnes c on c.id = p.carne_id
      join assinaturas a on a.id = c.assinatura_id where p.id = p_id;
  end if;
  if v_assinatura is null then return; end if;
  perform cobranca_soltar_codigo(p_tipo, p_id, v_versao);
  perform cobranca_para_conferir(v_assinatura, v_fatura, coalesce(p_dados, '{}'::jsonb) || jsonb_build_object(
    'motivo', p_motivo, 'itemId', p_id, 'item', p_tipo, 'versaoAssinatura', v_versao));
end $$;

-- A fila do meio de pagamento (substitui a da 0693):
--   EMITIR_FATURA / EMITIR_PARCELA: em aberto, sem código, vencendo dentro da janela (ou já
--     vencida: 2ª via), acima do mínimo e sem falha desde a última mudança da assinatura. Também a
--     emitida lá e ainda sem os códigos (o pagamentoId vai junto e só os códigos são buscados);
--   REEMITIR_FATURA / REEMITIR_PARCELA: o Pix venceu sem pagamento (a rota confere lá, cancela e
--     solta o código; a rodada seguinte emite a 2ª via);
--   CANCELAR_FATURA / CANCELAR_PARCELA: cancelada no T3jus, ou paga por baixa manual.
-- Antes de listar, marca o valor abaixo do mínimo, para não pedir em vão a cada hora.
create or replace function rotina_cobranca_codigos_pendentes(p_limite integer default 20) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_meio text := meio_pagamento_ligado();
  v_lim integer := greatest(least(p_limite, 50), 1);
  v_ate date := hoje_brasilia() + configuracao_int('cobranca_janela_dias');
  v_min integer := configuracao_int('cobranca_valor_minimo_centavos');
  r record;
  v_lista jsonb;
  v_barrar jsonb;
  v_saida jsonb := '[]'::jsonb;
begin
  if v_meio is null then return '[]'::jsonb; end if;
  perform limpar_contexto();
  perform set_config('t3jus.rotina_pagamento', 'on', true);

  select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) into v_barrar from (
    (select 'FATURA' as tipo, f.id, f.escritorio_id as e, f.vencimento, f.total_centavos as centavos
       from faturas f join assinaturas a on a.id = f.assinatura_id
      where f.situacao = 'A_VENCER' and f.carne_parcela_id is null and f.pagamento_id is null
        and f.total_centavos > 0 and f.total_centavos < v_min and f.vencimento <= v_ate
        and (f.pagamento_falha_versao is null or a.versao > f.pagamento_falha_versao)
      limit v_lim)
    union all
    (select 'PARCELA', p.id, p.escritorio_id, p.vencimento, p.valor_centavos
       from assinatura_carne_parcelas p join assinatura_carnes c on c.id = p.carne_id join assinaturas a on a.id = c.assinatura_id
      where p.situacao = 'A_VENCER' and c.substituido_em is null and p.pagamento_id is null
        and p.valor_centavos > 0 and p.valor_centavos < v_min and p.vencimento <= v_ate
        and (p.pagamento_falha_versao is null or a.versao > p.pagamento_falha_versao)
      limit v_lim)) x;

  select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) into v_lista from (
    (select 'EMITIR_FATURA' as acao, f.id, f.escritorio_id as e, f.vencimento as ordem
       from faturas f join assinaturas a on a.id = f.assinatura_id
      where f.situacao = 'A_VENCER' and f.carne_parcela_id is null and f.total_centavos >= v_min
        and (f.pagamento_id is null or (f.pagamento_provedor = v_meio and f.pix_copia_cola is null and f.linha_boleto is null))
        and (f.pagamento_id is not null or (f.vencimento <= v_ate
             and (f.pagamento_falha_versao is null or a.versao > f.pagamento_falha_versao)))
      order by f.vencimento limit v_lim)
    union all
    (select 'EMITIR_PARCELA', p.id, p.escritorio_id, p.vencimento
       from assinatura_carne_parcelas p join assinatura_carnes c on c.id = p.carne_id join assinaturas a on a.id = c.assinatura_id
      where p.situacao = 'A_VENCER' and c.substituido_em is null and p.valor_centavos >= v_min
        and (p.pagamento_id is null or (p.pagamento_provedor = v_meio and p.pix_copia_cola is null and p.linha_boleto is null))
        and (p.pagamento_id is not null or (p.vencimento <= v_ate
             and (p.pagamento_falha_versao is null or a.versao > p.pagamento_falha_versao)))
      order by p.vencimento limit v_lim)
    union all
    (select 'REEMITIR_FATURA', f.id, f.escritorio_id, f.vencimento from faturas f
      where f.situacao = 'A_VENCER' and f.pagamento_provedor = v_meio and f.pagamento_expira_em < app_now() limit v_lim)
    union all
    (select 'REEMITIR_PARCELA', p.id, p.escritorio_id, p.vencimento from assinatura_carne_parcelas p
      where p.situacao = 'A_VENCER' and p.pagamento_provedor = v_meio and p.pagamento_expira_em < app_now() limit v_lim)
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

  for r in select * from jsonb_to_recordset(v_barrar) as y(tipo text, id uuid, e uuid, vencimento date, centavos integer) loop
    perform entrar_escritorio_servico(r.e);
    perform cobranca_marcar(true);
    perform cobranca_marcar_falha(r.tipo, r.id, 'VALOR_ABAIXO_DO_MINIMO', jsonb_build_object('vencimento', r.vencimento, 'valorCentavos', r.centavos));
    perform cobranca_marcar(false);
    perform limpar_contexto();
  end loop;

  for r in select * from jsonb_to_recordset(v_lista) as y(acao text, id uuid, e uuid) loop
    perform entrar_escritorio_servico(r.e);
    v_saida := v_saida || (
      select jsonb_build_object(
        'acao', r.acao, 'id', r.id, 'provedor', v_meio,
        'pagamentoId', coalesce(f.pagamento_id, p.pagamento_id),
        'reemissao', coalesce(f.pagamento_reemissao, p.pagamento_reemissao),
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

-- Grava o que o meio de pagamento respondeu (substitui a da 0693):
--   EMITIR_*: guarda os códigos e a validade (na parcela que já tem a fatura do mês, copia os
--     códigos para a fatura);
--   REEMITIR_*: o Pix venceu sem pagamento: solta o código (fica nos antigos) para a 2ª via;
--   FALHA_*: a emissão falhou lá;
--   CANCELAR_*: marca a hora do cancelamento lá.
create or replace function rotina_cobranca_codigos_gravar(p_acao text, p_id uuid, p_provedor text, p_dados jsonb) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_e uuid;
  v_fatura uuid;
  v_expira timestamptz := (p_dados ->> 'expiraEm')::timestamptz;
begin
  perform limpar_contexto();
  if p_provedor is distinct from meio_pagamento_ligado() then
    raise exception 'O meio de pagamento não é o ligado' using errcode = 'TC422', detail = '{"motivo":"MEIO_DE_PAGAMENTO_DESLIGADO"}';
  end if;
  perform set_config('t3jus.rotina_pagamento', 'on', true);
  if p_acao like '%FATURA' then select escritorio_id into v_e from faturas where id = p_id;
  else select escritorio_id into v_e from assinatura_carne_parcelas where id = p_id; end if;
  perform set_config('t3jus.rotina_pagamento', '', true);
  if v_e is null then raise exception 'Fatura ou parcela não encontrada' using errcode = 'TC404'; end if;
  perform entrar_escritorio_servico(v_e);
  perform cobranca_marcar(true);
  if p_acao = 'EMITIR_FATURA' then
    update faturas set pagamento_provedor = p_provedor, pagamento_id = p_dados ->> 'pagamentoId',
           pix_copia_cola = p_dados ->> 'pixCopiaCola', linha_boleto = p_dados ->> 'linhaBoleto',
           boleto_codigo_barras = p_dados ->> 'codigoBarras', boleto_url = p_dados ->> 'boletoUrl',
           pagamento_expira_em = v_expira
     where id = p_id and situacao = 'A_VENCER' and (pagamento_id is null or pagamento_id = p_dados ->> 'pagamentoId');
  elsif p_acao = 'EMITIR_PARCELA' then
    update assinatura_carne_parcelas set pagamento_provedor = p_provedor, pagamento_id = p_dados ->> 'pagamentoId',
           pix_copia_cola = p_dados ->> 'pixCopiaCola', linha_boleto = p_dados ->> 'linhaBoleto',
           boleto_codigo_barras = p_dados ->> 'codigoBarras', boleto_url = p_dados ->> 'boletoUrl',
           pagamento_expira_em = v_expira
     where id = p_id and situacao = 'A_VENCER' and (pagamento_id is null or pagamento_id = p_dados ->> 'pagamentoId')
    returning fatura_id into v_fatura;
    if v_fatura is not null then
      update faturas set pix_copia_cola = p_dados ->> 'pixCopiaCola', linha_boleto = p_dados ->> 'linhaBoleto',
             boleto_codigo_barras = p_dados ->> 'codigoBarras', boleto_url = p_dados ->> 'boletoUrl'
       where id = v_fatura and situacao = 'A_VENCER';
    end if;
  elsif p_acao in ('REEMITIR_FATURA', 'REEMITIR_PARCELA') then
    -- Só o código que a rota conferiu: se outra rodada já trocou, nada muda.
    if p_acao = 'REEMITIR_FATURA' then
      perform 1 from faturas where id = p_id and pagamento_id = p_dados ->> 'pagamentoId';
    else
      perform 1 from assinatura_carne_parcelas where id = p_id and pagamento_id = p_dados ->> 'pagamentoId';
    end if;
    if found then
      perform cobranca_soltar_codigo(case when p_acao = 'REEMITIR_FATURA' then 'FATURA' else 'PARCELA' end, p_id, null);
    end if;
  elsif p_acao in ('FALHA_FATURA', 'FALHA_PARCELA') then
    perform cobranca_marcar_falha(case when p_acao = 'FALHA_FATURA' then 'FATURA' else 'PARCELA' end, p_id, 'FALHA_EMISSAO',
      jsonb_build_object('provedor', p_provedor, 'pagamentoId', nullif(p_dados ->> 'pagamentoId', ''), 'erro', p_dados ->> 'erro'));
  elsif p_acao = 'CANCELAR_FATURA' then
    update faturas set pagamento_cancelado_em = app_now() where id = p_id;
  elsif p_acao = 'CANCELAR_PARCELA' then
    update assinatura_carne_parcelas set pagamento_cancelado_em = app_now() where id = p_id;
  else
    raise exception 'Ação desconhecida' using errcode = 'TC422';
  end if;
  perform cobranca_marcar(false);
  perform limpar_contexto();
end $$;

-- O aviso trouxe códigos novos, falha de emissão ou um Pix que morreu lá (vencido ou cancelado
-- fora do T3jus): acha a fatura ou parcela em aberto pelo código atual e grava. Responde GRAVADA,
-- FALHA, MORTA, JA_TINHA ou NAO_ENCONTRADA.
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
  if coalesce((p_dados ->> 'morta')::boolean, false) then
    perform rotina_cobranca_codigos_gravar(case when v_fatura is not null then 'REEMITIR_FATURA' else 'REEMITIR_PARCELA' end,
                                           coalesce(v_fatura, v_parcela), p_provedor, jsonb_build_object('pagamentoId', p_pagamento_id));
    return 'MORTA';
  end if;
  if v_tem then return 'JA_TINHA'; end if;
  perform rotina_cobranca_codigos_gravar(case when v_fatura is not null then 'EMITIR_FATURA' else 'EMITIR_PARCELA' end,
                                         coalesce(v_fatura, v_parcela), p_provedor, p_dados || jsonb_build_object('pagamentoId', p_pagamento_id));
  return 'GRAVADA';
end $$;

-- Acha a fatura ou parcela de um código, atual ou antigo (pagamento_ids_antigos). Só para as
-- funções abaixo, com a marca da rotina ligada.
create function cobranca_dono_do_codigo(p_provedor text, p_pagamento_id text,
  out o_escritorio uuid, out o_assinatura uuid, out o_fatura uuid, out o_antigo boolean)
language plpgsql
stable
set search_path = public
as $$
begin
  select f.escritorio_id, f.assinatura_id, f.id, f.pagamento_id is distinct from p_pagamento_id
    into o_escritorio, o_assinatura, o_fatura, o_antigo
    from faturas f
   where (f.pagamento_provedor = p_provedor and f.pagamento_id = p_pagamento_id) or p_pagamento_id = any (f.pagamento_ids_antigos)
   order by (f.pagamento_id = p_pagamento_id) desc nulls last limit 1;
  if o_escritorio is null then
    select p.escritorio_id, c.assinatura_id, p.fatura_id, p.pagamento_id is distinct from p_pagamento_id
      into o_escritorio, o_assinatura, o_fatura, o_antigo
      from assinatura_carne_parcelas p join assinatura_carnes c on c.id = p.carne_id
     where (p.pagamento_provedor = p_provedor and p.pagamento_id = p_pagamento_id) or p_pagamento_id = any (p.pagamento_ids_antigos)
     order by (p.pagamento_id = p_pagamento_id) desc nulls last limit 1;
  end if;
end $$;

-- Pagamento que pede o olho da Administração: grava o evento uma vez só e não muda a fatura.
create function cobranca_pagamento_conferir(p_provedor text, p_pagamento_id text, p_motivo text, p_dados jsonb default '{}'::jsonb)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare d record;
begin
  if p_motivo not in ('MARCADO_RECEBIDO_NO_MEIO', 'PAGA_EM_DOBRO', 'ESTORNO_OU_CONTESTACAO_NO_MEIO',
                      'PAGAMENTO_DE_COBRANCA_ANTIGA', 'DADOS_DO_PAGAMENTO_DIFERENTES') then
    raise exception 'Motivo inválido' using errcode = 'TC422';
  end if;
  perform limpar_contexto();
  perform set_config('t3jus.rotina_pagamento', 'on', true);
  select * into d from cobranca_dono_do_codigo(p_provedor, p_pagamento_id);
  perform set_config('t3jus.rotina_pagamento', '', true);
  if d.o_escritorio is null then return 'NAO_ENCONTRADA'; end if;
  perform entrar_escritorio_servico(d.o_escritorio);
  perform cobranca_marcar(true);
  perform cobranca_para_conferir(d.o_assinatura, d.o_fatura, coalesce(p_dados, '{}'::jsonb)
    || jsonb_build_object('motivo', p_motivo, 'provedor', p_provedor, 'pagamentoId', p_pagamento_id));
  perform cobranca_marcar(false);
  perform limpar_contexto();
  return p_motivo;
end $$;

-- Pagamento recebido lá com a referência do T3jus, mas cujo código não está em nenhuma fatura ou
-- parcela (a gravação da emissão se perdeu): a Administração confere pela referência. Responde
-- PAGAMENTO_SEM_COBRANCA ou NAO_ENCONTRADA (referência que não é de nenhuma fatura ou parcela).
create function cobranca_pagamento_sem_cobranca(p_provedor text, p_pagamento_id text, p_item text, p_item_id uuid,
                                                p_dados jsonb default '{}'::jsonb) returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_e uuid;
  v_assinatura uuid;
  v_fatura uuid;
begin
  perform limpar_contexto();
  perform set_config('t3jus.rotina_pagamento', 'on', true);
  if p_item = 'FATURA' then
    select escritorio_id, assinatura_id, id into v_e, v_assinatura, v_fatura from faturas where id = p_item_id;
  elsif p_item = 'PARCELA' then
    select p.escritorio_id, c.assinatura_id, p.fatura_id into v_e, v_assinatura, v_fatura
      from assinatura_carne_parcelas p join assinatura_carnes c on c.id = p.carne_id where p.id = p_item_id;
  end if;
  perform set_config('t3jus.rotina_pagamento', '', true);
  if v_e is null then return 'NAO_ENCONTRADA'; end if;
  perform entrar_escritorio_servico(v_e);
  perform cobranca_marcar(true);
  perform cobranca_para_conferir(v_assinatura, v_fatura, coalesce(p_dados, '{}'::jsonb) || jsonb_build_object(
    'motivo', 'PAGAMENTO_SEM_COBRANCA', 'provedor', p_provedor, 'pagamentoId', p_pagamento_id, 'item', p_item, 'itemId', p_item_id));
  perform cobranca_marcar(false);
  perform limpar_contexto();
  return 'PAGAMENTO_SEM_COBRANCA';
end $$;

-- A baixa automática ganha o pago em dobro (a fatura já tinha baixa manual e a cobrança lá também
-- foi paga) e o pagamento por um código antigo (Pix trocado pela 2ª via): nada muda na fatura e a
-- Administração confere.
alter function cobranca_baixa_automatica(text, text, date, integer, text) rename to cobranca_baixa_automatica_0693;
revoke all on function cobranca_baixa_automatica_0693(text, text, date, integer, text) from public;

create function cobranca_baixa_automatica(p_provedor text, p_pagamento_id text, p_pago_em date,
                                          p_valor_centavos integer, p_forma text) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  d record;
  v_situacao text;
  v_baixa text;
  v_dados jsonb := jsonb_build_object('pagoEm', p_pago_em, 'valorCentavos', p_valor_centavos, 'forma', p_forma);
begin
  perform limpar_contexto();
  perform set_config('t3jus.rotina_pagamento', 'on', true);
  select * into d from cobranca_dono_do_codigo(p_provedor, p_pagamento_id);
  select situacao, baixa into v_situacao, v_baixa from faturas where id = d.o_fatura;
  perform set_config('t3jus.rotina_pagamento', '', true);
  perform limpar_contexto();
  if d.o_escritorio is not null and v_situacao = 'PAGA' and (v_baixa = 'MANUAL' or d.o_antigo) then
    perform cobranca_pagamento_conferir(p_provedor, p_pagamento_id, 'PAGA_EM_DOBRO', v_dados);
    return jsonb_build_object('resultado', 'PAGA_EM_DOBRO', 'faturaId', d.o_fatura);
  end if;
  if d.o_escritorio is not null and d.o_antigo then
    perform cobranca_pagamento_conferir(p_provedor, p_pagamento_id, 'PAGAMENTO_DE_COBRANCA_ANTIGA', v_dados);
    return jsonb_build_object('resultado', 'PAGAMENTO_DE_COBRANCA_ANTIGA', 'faturaId', d.o_fatura);
  end if;
  return cobranca_baixa_automatica_0693(p_provedor, p_pagamento_id, p_pago_em, p_valor_centavos, p_forma);
end $$;

-- A rotina dos códigos é chamada quando há o que emitir (na janela), Pix vencido para a 2ª via ou
-- cobrança de fatura cancelada ou paga à mão para cancelar lá.
create or replace function cobranca_codigos_chamar() returns boolean
language plpgsql
set search_path = public
as $$
declare
  v_url text := nullif(btrim((select valor #>> '{}' from configuracoes where chave = 'cobranca_codigos_url')), '');
  v_ate date := hoje_brasilia() + configuracao_int('cobranca_janela_dias');
begin
  if meio_pagamento_ligado() is null or v_url is null or not exists (select 1 from pg_extension where extname = 'pg_net') then
    return false;
  end if;
  perform set_config('t3jus.rotina_pagamento', 'on', true);
  if not exists (select 1 from faturas where situacao = 'A_VENCER' and carne_parcela_id is null and total_centavos > 0
                   and ((pagamento_id is null and vencimento <= v_ate) or (pagamento_id is not null and pix_copia_cola is null and linha_boleto is null)
                        or pagamento_expira_em < app_now()))
     and not exists (select 1 from assinatura_carne_parcelas p join assinatura_carnes c on c.id = p.carne_id
                      where p.situacao = 'A_VENCER' and c.substituido_em is null and p.valor_centavos > 0
                        and ((p.pagamento_id is null and p.vencimento <= v_ate) or (p.pagamento_id is not null and p.pix_copia_cola is null and p.linha_boleto is null)
                             or p.pagamento_expira_em < app_now()))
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
