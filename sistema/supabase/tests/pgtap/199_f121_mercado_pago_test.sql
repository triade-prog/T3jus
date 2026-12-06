-- O Pix pelo Mercado Pago (F1.21, CO-06, migration 1190): a fila só emite dentro da janela, o
-- valor abaixo do mínimo vai conferir uma vez só, a falha de emissão espera a assinatura mudar, o
-- Pix vencido vira 2ª via com referência nova, e o pagamento por um código antigo, em dobro,
-- estornado ou sem cobrança vai para a Administração conferir.
begin;
select plan(33);

create temp table ids as select
  teste.equipe('Carol', 'ADMINISTRACAO') as adm,
  teste.equipe('Marta Quintela', 'FINANCEIRO') as fin,
  teste.pessoa('Renata Cedro') as socia;
create temp table c as select console_criar_escritorio(adm, 'Cedro & Lima Advocacia', 'Recife', 'PE') as cedro from ids;
insert into vinculos (pessoa_id, escritorio_id, funcao, criado_por)
  select fin, cedro, 'FINANCEIRO', adm from ids, c union all select socia, cedro, 'SOCIO', adm from ids, c;
create temp table pl as select
  (console_plano_salvar(adm, null, null, '{"nome":"Escritório","precoCentavos":49000,"pessoasIncluidas":8}') ->> 'id')::uuid as escritorio from ids;
create function pg_temp.dados(p_email text) returns jsonb language sql as $$
  select jsonb_build_object('planoId', (select escritorio from pl), 'diaVencimento', 10, 'forma', 'BOLETO',
    'emailCobranca', p_email, 'cnpjNota', '12345678000195') $$;
create function pg_temp.versao() returns int language sql as $$ select versao from assinaturas where escritorio_id = (select cedro from c) $$;
-- Sem endereço de cobrança: o Pix não precisa dele.
select console_assinatura_salvar(fin, cedro, null, pg_temp.dados('financeiro@cedrolima.adv.br')) from ids, c;
update pessoas set senha_criada_em = now() where id = (select socia from ids);
select console_mudar_estagio(adm, cedro, (select versao from clientes where escritorio_id = cedro), 'ATIVO', 'Implantação concluída') from ids, c;
create function pg_temp.f1() returns faturas language sql as $$
  select * from faturas where escritorio_id = (select cedro from c) and situacao <> 'CANCELADA' order by competencia limit 1 $$;
create function pg_temp.conferir(p_motivo text) returns int language sql as $$
  select count(*)::int from fatura_eventos where escritorio_id = (select cedro from c) and acao = 'pagamento.para_conferir' and dados ->> 'motivo' = p_motivo $$;
create function pg_temp.fila() returns jsonb language sql as $$ select rotina_cobranca_codigos_pendentes(10) $$;
create function pg_temp.emitir(p_id text) returns void language sql as $$
  select rotina_cobranca_codigos_gravar('EMITIR_FATURA', (pg_temp.f1()).id, 'mercadopago',
    jsonb_build_object('pagamentoId', p_id, 'pixCopiaCola', '00020126' || p_id, 'expiraEm', app_now() + interval '20 days')) $$;
select isnt((pg_temp.f1()).id, null, 'a primeira fatura saiu');
select ok((pg_temp.f1()).vencimento > hoje_brasilia(), 'e vence no mês que vem');
update configuracoes set valor = '"mercadopago"' where chave = 'meio_pagamento';

-- Janela: o Pix vale no máximo 30 dias lá, então só sai o que vence dentro da janela.
update configuracoes set valor = '0' where chave = 'cobranca_janela_dias';
select is(pg_temp.fila(), '[]'::jsonb, 'F1.21: fora da janela, a fatura ainda não vai para o Mercado Pago');
update configuracoes set valor = '60' where chave = 'cobranca_janela_dias';
select is(pg_temp.fila() -> 0 ->> 'acao', 'EMITIR_FATURA', 'dentro da janela, vai, mesmo sem endereço de cobrança');
select is((pg_temp.fila() -> 0 ->> 'reemissao')::int, 0, 'com a reemissão zero na referência');

-- Valor abaixo do mínimo: não vai e fica para conferir, uma vez só.
update configuracoes set valor = '60000' where chave = 'cobranca_valor_minimo_centavos';
select is(pg_temp.fila(), '[]'::jsonb, 'abaixo do mínimo, nada vai');
select is(pg_temp.conferir('VALOR_ABAIXO_DO_MINIMO'), 1, 'e fica um evento para conferir');
select is(pg_temp.fila(), '[]'::jsonb, 'a rodada seguinte também não tenta');
select is(pg_temp.conferir('VALOR_ABAIXO_DO_MINIMO'), 1, 'nem repete o evento');
update configuracoes set valor = '100' where chave = 'cobranca_valor_minimo_centavos';
select is(pg_temp.fila(), '[]'::jsonb, 'com o mínimo de volta, espera a assinatura mudar');
select console_assinatura_salvar(fin, cedro, pg_temp.versao(), pg_temp.dados('cobranca@cedrolima.adv.br')) from ids, c;
select is((pg_temp.fila() -> 0 ->> 'reemissao')::int, 1, 'a assinatura mudou: vai, com referência nova');

-- Emitida: os códigos e a validade ficam na fatura, e a fila esvazia.
select pg_temp.emitir('mp-1');
select is(((pg_temp.f1()).pix_copia_cola, (pg_temp.f1()).pagamento_expira_em is not null), ('00020126mp-1'::text, true), 'o Pix e a validade ficam na fatura');
select is(pg_temp.fila(), '[]'::jsonb, 'e nada mais a fazer');
-- F1.60 (1191): a validade do Pix sai no documento da fatura e no Portal.
select ok((cobranca_documento_json(pg_temp.f1()) -> 'codigos' ->> 'expiraEm') is not null, 'o PDF da fatura sabe até quando o Pix vale');
select ok((select (portal_plano_faturas(socia, cedro) -> 'faturas' -> 0 -> 'pagamento' ->> 'expiraEm') is not null from ids, c), 'e o Portal também');

-- O Pix venceu sem pagamento: a fila pede para conferir lá e soltar o código (2ª via).
update faturas set pagamento_expira_em = app_now() - interval '1 minute' where id = (pg_temp.f1()).id;
select is((pg_temp.fila() -> 0 ->> 'acao', pg_temp.fila() -> 0 ->> 'pagamentoId'), ('REEMITIR_FATURA'::text, 'mp-1'::text), 'F1.21: Pix vencido entra na fila da 2ª via');
select rotina_cobranca_codigos_gravar('REEMITIR_FATURA', (pg_temp.f1()).id, 'mercadopago', '{"pagamentoId":"mp-outro"}');
select is((pg_temp.f1()).pagamento_id, 'mp-1', 'código que não é o atual não solta nada');
select rotina_cobranca_codigos_gravar('REEMITIR_FATURA', (pg_temp.f1()).id, 'mercadopago', '{"pagamentoId":"mp-1"}');
select is(((pg_temp.f1()).pagamento_id, (pg_temp.f1()).pix_copia_cola, (pg_temp.f1()).pagamento_ids_antigos, (pg_temp.f1()).pagamento_reemissao),
  (null::text, null::text, '{mp-1}'::text[], 2), 'o código sai, fica nos antigos e a reemissão soma');
select is((pg_temp.fila() -> 0 ->> 'acao', (pg_temp.fila() -> 0 ->> 'reemissao')::int), ('EMITIR_FATURA'::text, 2), 'e a 2ª via sai com a referência nova');
select pg_temp.emitir('mp-2');

-- Pagamento pelo Pix antigo com a fatura em aberto: não dá baixa sozinho, vai conferir.
select is(cobranca_baixa_automatica('mercadopago', 'mp-1', hoje_brasilia(), (pg_temp.f1()).total_centavos, 'PIX') ->> 'resultado',
  'PAGAMENTO_DE_COBRANCA_ANTIGA', 'pago pelo Pix antigo vai conferir');
select is(((pg_temp.f1()).situacao, pg_temp.conferir('PAGAMENTO_DE_COBRANCA_ANTIGA')), ('A_VENCER'::text, 1), 'e a fatura não muda');

-- Falha de emissão avisada: o código sai e a fatura espera a assinatura mudar.
select is(rotina_cobranca_aviso_emissao('mercadopago', 'mp-2', '{"falha":true}'), 'FALHA', 'o aviso de falha é gravado');
select is((pg_temp.f1()).pagamento_id, null, 'o código que falhou é apagado');
select is((pg_temp.conferir('FALHA_EMISSAO'), pg_temp.fila()), (1, '[]'::jsonb), 'a Administração confere e a fatura não é emitida de novo à toa');
select console_assinatura_salvar(fin, cedro, pg_temp.versao(), pg_temp.dados('financeiro@cedrolima.adv.br')) from ids, c;
select is((pg_temp.fila() -> 0 ->> 'reemissao')::int, 3, 'depois que a assinatura muda, tenta de novo com outra referência');
select pg_temp.emitir('mp-3');

-- O Pix morreu lá (cancelado fora do T3jus): o aviso solta o código para a 2ª via.
select is(rotina_cobranca_aviso_emissao('mercadopago', 'mp-3', '{"morta":true}'), 'MORTA', 'o aviso do Pix morto é gravado');
select is((pg_temp.f1()).pagamento_ids_antigos, '{mp-1,mp-2,mp-3}'::text[], 'e o código vai para os antigos');
select pg_temp.emitir('mp-4');

-- Pago pelo Pix atual: baixa automática. Depois, pago também pelo antigo: em dobro, para conferir.
select is(cobranca_baixa_automatica('mercadopago', 'mp-4', hoje_brasilia(), (pg_temp.f1()).total_centavos, 'PIX') ->> 'resultado', 'PAGA', 'pago pelo Pix atual dá baixa');
select is(cobranca_baixa_automatica('mercadopago', 'mp-3', hoje_brasilia(), (pg_temp.f1()).total_centavos, 'PIX') ->> 'resultado', 'PAGA_EM_DOBRO',
  'pago também pelo antigo é pago em dobro');

-- Estorno e pagamento sem cobrança: só conferir.
select is(cobranca_pagamento_conferir('mercadopago', 'mp-4', 'ESTORNO_OU_CONTESTACAO_NO_MEIO', '{"estado":"refunded"}'),
  'ESTORNO_OU_CONTESTACAO_NO_MEIO', 'estorno lá vai conferir');
select is(((pg_temp.f1()).situacao, pg_temp.conferir('ESTORNO_OU_CONTESTACAO_NO_MEIO')), ('PAGA'::text, 1), 'e a fatura continua paga até a Administração decidir');
select is(cobranca_pagamento_sem_cobranca('mercadopago', 'mp-9', 'FATURA', (pg_temp.f1()).id), 'PAGAMENTO_SEM_COBRANCA',
  'pago lá com a referência da fatura e sem código aqui vai conferir');
select is(cobranca_pagamento_sem_cobranca('mercadopago', 'mp-9', 'FATURA', gen_random_uuid()), 'NAO_ENCONTRADA', 'referência de ninguém não grava nada');

select * from finish();
rollback;
