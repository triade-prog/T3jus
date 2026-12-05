-- 1212 · O aceite dos Termos de uso e da Política de privacidade no "Quero assinar" (F2.29; SC-04,
-- CO-09; desenho D49, DC22). O pedido do Portal passa a exigir as versões em vigor e grava o aceite
-- ASSINATURA na mesma transação: versão ausente ou velha recusa com TERMOS_DESATUALIZADOS (as versões
-- em vigor no detalhe, como no convite), e nem o pedido nem o aceite ficam gravados.
--
-- O corpo é o da 1162 com uma mudança: depois de todas as recusas de antes (recado, contrato, sem
-- teste, já assinado, fora do teste) e antes de gravar o pedido, aceite_registrar(..., 'ASSINATURA',
-- p_dados - 'recado'). O p_dados vai inteiro, menos o recado (revisão, mudança 2): a API manda as
-- versões e a frase (FRASE_ACEITE_ASSINATURA, do servidor) e, com a 1215 (F2.30), também o endereço
-- e o navegador, sem refazer esta função.
--
-- Pedido repetido: o aceite é chamado de novo. O índice único não duplica a mesma versão; se a versão
-- mudou desde o pedido, fica a linha nova. O "novo" continua false. No dia 8 (só consulta), a marca
-- t3jus.registrando_aceite da 1210 deixa gravar o aceite, como já deixava o pedido.
--
-- Publicação (P45): colar depois da 1215 e depois de publicar a api-portal que manda as versões. Antes,
-- rodar teste-ligar/contagem-antes-1212.sql (o corpo de hoje, para desfazer).

create or replace function portal_quero_assinar(p_pessoa uuid, p_escritorio uuid, p_dados jsonb) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  t testes_gratis;
  v_sit text;
  v_recado text := nullif(btrim(coalesce(p_dados ->> 'recado', '')), '');
  v_novo boolean := false;
begin
  perform entrar_escritorio(p_pessoa, p_escritorio, 'portal.teste.quero_assinar');
  if v_recado is not null and length(v_recado) > 300 then
    raise exception 'O recado vai até 300 letras' using errcode = 'TC422',
      detail = jsonb_build_object('campos', jsonb_build_array('recado'))::text;
  end if;
  if contrato_situacao(p_escritorio) not in ('ABERTO', 'MARCADO') then
    perform recusar_motivo('O contrato deste escritório foi encerrado', 'CONTRATO_ENCERRADO');
  end if;
  -- Trava a linha: dois cliques ao mesmo tempo gravam um pedido só.
  select * into t from testes_gratis where escritorio_id = p_escritorio for update;
  if t.id is null or not t.com_teste then
    perform recusar_motivo('Este escritório não tem teste grátis', 'SEM_TESTE_GRATIS');
  end if;
  v_sit := teste_situacao_de(t);
  if v_sit = 'ASSINADO' then
    perform recusar_motivo('A assinatura deste escritório já foi confirmada', 'JA_ASSINADO');
  end if;
  if v_sit not in ('EM_TESTE', 'ACABOU') then
    perform recusar_motivo('O pedido vale durante o teste grátis ou depois do fim', 'QUERO_ASSINAR_FORA_DO_TESTE');
  end if;
  -- F2.29: o aceite da versão em vigor, sempre (também na repetição). Versão errada recusa aqui,
  -- antes de gravar o pedido.
  perform aceite_registrar(p_escritorio, p_pessoa, 'ASSINATURA', coalesce(p_dados, '{}'::jsonb) - 'recado');
  if t.quer_assinar_em is null then
    -- A marca da 1160: o pedido grava também com o Portal só para consulta (dia 8), sem mudar a trava.
    perform set_config('t3jus.marcando_teste', 'on', true);
    update testes_gratis set quer_assinar_em = app_now(), quer_assinar_por = p_pessoa, quer_assinar_recado = v_recado
     where id = t.id returning * into t;
    perform set_config('t3jus.marcando_teste', '', true);
    perform set_config('t3jus.teste_historico', 'on', true);
    -- Sem returning: a sócia não lê o histórico interno (registrar_historico_interno pede o id).
    insert into historico (ocorrido_em, escritorio_id, autor_tipo, autor_id, acao, entidade, entidade_id, dados, interno)
    values (app_now(), p_escritorio, 'PESSOA', p_pessoa, 'teste.quer_assinar', 'testes_gratis', t.id::text,
            jsonb_build_object('situacao', v_sit, 'fim', t.fim, 'com_recado', v_recado is not null), true);
    perform set_config('t3jus.teste_historico', '', true);
    v_novo := true;
  end if;
  return jsonb_build_object('novo', v_novo, 'teste', teste_bloco_portal(p_pessoa, p_escritorio));
end $$;

call fechar_acesso();
