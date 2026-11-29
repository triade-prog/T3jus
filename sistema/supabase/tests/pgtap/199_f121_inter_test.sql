-- O Inter de verdade (F1.21, CO-06, migration 0697): o que o Inter não aceita não vai e fica para
-- conferir uma vez só; a falha de emissão só volta quando a assinatura muda; o aviso de emissão
-- grava os códigos; a fatura paga à mão tem a cobrança cancelada lá, e paga em dobro vai conferir.
begin;
select plan(22);

create temp table ids as select
  teste.equipe('Carol', 'ADMINISTRACAO') as adm,
  teste.equipe('Marta Quintela', 'FINANCEIRO') as fin,
  teste.pessoa('Renata Cedro') as socia;
create temp table c as select console_criar_escritorio(adm, 'Cedro & Lima Advocacia', 'Recife', 'PE') as cedro from ids;
insert into vinculos (pessoa_id, escritorio_id, funcao, criado_por)
  select fin, cedro, 'FINANCEIRO', adm from ids, c union all select socia, cedro, 'SOCIO', adm from ids, c;
create temp table pl as select
  (console_plano_salvar(adm, null, null, '{"nome":"Escritório","precoCentavos":49000,"pessoasIncluidas":8}') ->> 'id')::uuid as escritorio from ids;
create function pg_temp.dados(p_end jsonb) returns jsonb language sql as $$
  select jsonb_build_object('planoId', (select escritorio from pl), 'diaVencimento', 10, 'forma', 'BOLETO',
    'emailCobranca', 'financeiro@cedrolima.adv.br', 'cnpjNota', '12345678000195') || case when p_end is null then '{}'::jsonb else jsonb_build_object('endereco', p_end) end $$;
create function pg_temp.versao() returns int language sql as $$ select versao from assinaturas where escritorio_id = (select cedro from c) $$;
select console_assinatura_salvar(fin, cedro, null, pg_temp.dados(null)) from ids, c;
update pessoas set senha_criada_em = now() where id = (select socia from ids);
select console_mudar_estagio(adm, cedro, (select versao from clientes where escritorio_id = cedro), 'ATIVO', 'Implantação concluída') from ids, c;
create function pg_temp.f1() returns faturas language sql as $$
  select * from faturas where escritorio_id = (select cedro from c) and situacao <> 'CANCELADA' order by competencia limit 1 $$;
create function pg_temp.conferir(p_motivo text) returns int language sql as $$
  select count(*)::int from fatura_eventos where escritorio_id = (select cedro from c) and acao = 'pagamento.para_conferir' and dados ->> 'motivo' = p_motivo $$;
select isnt((pg_temp.f1()).id, null, 'a primeira fatura saiu');
update configuracoes set valor = '"inter"' where chave = 'meio_pagamento';

-- O prazo do Inter: vence hoje só até as 19h de Brasília; ontem nunca.
select is(cobranca_vencimento_aceito(hoje_brasilia() - 1), false, 'F1.21: vencimento no passado não vai para o Inter');
select is(cobranca_vencimento_aceito(hoje_brasilia() + 1), true, 'vencimento futuro vai');

-- Sem o endereço, o boleto registrado não sai: a fila fica vazia e a Administração confere, uma vez só.
select is(rotina_cobranca_codigos_pendentes(10), '[]'::jsonb, 'sem endereço de cobrança, nada vai para o Inter');
select is(pg_temp.conferir('PAGADOR_SEM_ENDERECO'), 1, 'e fica um evento para conferir');
select is(rotina_cobranca_codigos_pendentes(10), '[]'::jsonb, 'a rodada seguinte também não tenta');
select is(pg_temp.conferir('PAGADOR_SEM_ENDERECO'), 1, 'nem repete o evento');

-- Com o endereço (a assinatura muda), a fatura entra na fila.
select console_assinatura_salvar(fin, cedro, pg_temp.versao(),
  pg_temp.dados('{"cep":"50050-000","logradouro":"Rua da Aurora","numero":"300","bairro":"Boa Vista","cidade":"Recife","uf":"PE"}')) from ids, c;
select is((select rotina_cobranca_codigos_pendentes(10) -> 0 ->> 'acao'), 'EMITIR_FATURA', 'com o endereço, a fatura vai para o Inter');

-- Emitida lá e o Inter avisa que a emissão falhou: o código some e a fatura espera a assinatura mudar.
select rotina_cobranca_codigos_gravar('EMITIR_FATURA', (pg_temp.f1()).id, 'inter', '{"pagamentoId":"cob-1"}');
select is(rotina_cobranca_aviso_emissao('inter', 'cob-1', '{"falha":true}'), 'FALHA', 'o aviso de falha de emissão é gravado');
select is((pg_temp.f1()).pagamento_id, null, 'o código que falhou é apagado');
select is(pg_temp.conferir('FALHA_EMISSAO'), 1, 'a Administração confere a falha');
select is(rotina_cobranca_codigos_pendentes(10), '[]'::jsonb, 'e a fatura não é emitida de novo à toa');
select console_assinatura_salvar(fin, cedro, pg_temp.versao(), pg_temp.dados(null) || '{"emailCobranca":"cobranca@cedrolima.adv.br"}') from ids, c;
select is((select rotina_cobranca_codigos_pendentes(10) -> 0 ->> 'acao'), 'EMITIR_FATURA', 'depois que a assinatura muda, tenta de novo');

-- O aviso de emissão traz os códigos (relidos lá): grava uma vez.
select rotina_cobranca_codigos_gravar('EMITIR_FATURA', (pg_temp.f1()).id, 'inter', '{"pagamentoId":"cob-2"}');
select is(rotina_cobranca_aviso_emissao('inter', 'cob-2', '{"pixCopiaCola":"000201abc","linhaBoleto":"07790001"}'), 'GRAVADA',
  'o aviso de emissão grava os códigos');
select is((pg_temp.f1()).pix_copia_cola, '000201abc', 'o Pix fica na fatura');
select is(rotina_cobranca_aviso_emissao('inter', 'cob-2', '{"pixCopiaCola":"outro"}'), 'JA_TINHA', 'o aviso repetido não troca os códigos');

-- Baixa manual no T3jus: a cobrança lá precisa ser cancelada.
select console_fatura_pagamento_manual(fin, cedro, (pg_temp.f1()).id, (pg_temp.f1()).versao,
  jsonb_build_object('forma', 'TRANSFERENCIA', 'pagoEm', hoje_brasilia(), 'valorCentavos', (pg_temp.f1()).total_centavos, 'motivo', 'Pagou por TED')) from ids, c;
select is((pg_temp.f1()).baixa, 'MANUAL', 'a fatura recebeu baixa manual');
select is((select rotina_cobranca_codigos_pendentes(10) -> 0 ->> 'acao'), 'CANCELAR_FATURA', 'e a cobrança dela no Inter vai ser cancelada');

-- Se o escritório pagou também lá: pago em dobro, para conferir, uma vez só; a fatura não muda.
select is(cobranca_baixa_automatica('inter', 'cob-2', hoje_brasilia(), (pg_temp.f1()).total_centavos, 'PIX') ->> 'resultado', 'PAGA_EM_DOBRO',
  'pago lá depois da baixa manual vira pago em dobro');
select is(cobranca_baixa_automatica('inter', 'cob-2', hoje_brasilia(), (pg_temp.f1()).total_centavos, 'PIX') ->> 'resultado', 'PAGA_EM_DOBRO',
  'o aviso repetido responde o mesmo');
select is(pg_temp.conferir('PAGA_EM_DOBRO'), 1, 'e o evento para conferir é um só');

-- Cancelada lá, sai da fila.
select rotina_cobranca_codigos_gravar('CANCELAR_FATURA', (pg_temp.f1()).id, 'inter', '{}');
select is(rotina_cobranca_codigos_pendentes(10) -> 0 ->> 'acao', null, 'cancelada lá, a fatura sai da fila');

select * from finish();
rollback;
