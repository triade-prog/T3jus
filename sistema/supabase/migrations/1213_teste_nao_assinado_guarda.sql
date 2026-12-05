-- 1213 · O teste grátis sem assinatura sempre com a guarda curta, decidida no servidor (F1.57 e
-- F1.51; CO-09, PT-11). Plano em project-files t3jus/teste-ligar/plano.md (seção 3) com a revisão
-- (teste-ligar/revisao.md, mudança 4) e o desenho D50, aprovado pela Carol em 04/12/2026. Parte da
-- 1161 (assinatura_confirmar) e da 1164 (console_encerrar_contrato, a envolvida).
--
-- 1. Encerrar escritório com teste e sem assinatura tem sempre a guarda curta (Termos v1, 5.4: "Se o
--    uso terminar sem assinatura ... 12 meses"). Até a 1164, sem a marca vinda do Console, a guarda
--    era de 5 anos mesmo para quem estava em teste e nunca assinou. Agora a marca vem da situação do
--    teste, venha ou não do Console: PREVISTO, EM_TESTE e REPETIDO (a desistência durante o teste) e
--    ACABOU. Ficam com 5 anos: sem linha em testes_gratis, SEM_TESTE, DISPENSADO (pilotos e
--    fundadores) e ASSINADO. O histórico contrato.teste_nao_assinado ganha "automatico" (a marca não
--    veio do Console) e "situacao_teste".
-- 2. O Console manda testeNaoAssinado: true e a situação não é elegível (a assinatura foi confirmada
--    ou o teste foi dispensado com a janela aberta): TESTE_NAO_ACABOU, e nada é encerrado. Ausente
--    ou falso com a situação elegível: a marca entra sozinha. A rota manda falso quando a tela não
--    manda nada (api-console, F1.37), então a api-console não muda.
-- 3. Confirmar a assinatura com o encerramento marcado como teste não assinado (contrato MARCADO e a
--    marca gravada) é recusado com ENCERRAMENTO_TESTE_MARCADO: desmarque o encerramento antes. Assim
--    o escritório nunca fica ASSINADO com a guarda curta. A recusa fica na porta comum
--    (assinatura_confirmar), que o Portal também vai usar (F1.38).
-- 4. Concorrência: encerrar trava a linha do teste antes de ler a situação, e a confirmação já
--    trava o teste antes de ler a marca. Quem chega depois espera e lê o que o outro gravou.
--
-- As duas funções são refeitas inteiras (create or replace), a partir da 1164 e da 1161; nenhuma
-- migration depois delas as muda. Para desfazer, recole os corpos guardados em
-- project-files t3jus/teste-ligar/contagem-antes-1213.sql.

-- ---------------------------------------------------------------------------------------
-- 1 e 2. Encerrar: a guarda curta pela situação do teste

create or replace function console_encerrar_contrato(p_pessoa uuid, p_escritorio uuid, p_versao integer, p_dados jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v jsonb;
  v_marca jsonb := case when jsonb_typeof(p_dados) = 'object' then p_dados -> 'testeNaoAssinado' end;
  v_sit text;
begin
  -- A de antes confere a permissão, os campos e a versão, e encerra (ou marca o fim).
  v := console_encerrar_contrato_sem_teste(p_pessoa, p_escritorio, p_versao, p_dados);
  if v_marca is not null and jsonb_typeof(v_marca) not in ('boolean', 'null') then
    perform recusar_campos('Confira o encerramento', 'testeNaoAssinado');
  end if;

  -- A linha do teste travada antes de ler a situação: a confirmação da assinatura, a dispensa e a
  -- prorrogação travam a mesma linha (1160, 1161).
  perform 1 from testes_gratis where escritorio_id = p_escritorio for update;
  v_sit := teste_situacao(p_escritorio);

  -- O erro desfaz o encerramento inteiro: a função roda numa transação só.
  if v_sit is null or v_sit not in ('PREVISTO', 'EM_TESTE', 'REPETIDO', 'ACABOU') then
    if v_marca = 'true'::jsonb then
      perform recusar_motivo('A situação do teste mudou enquanto a janela estava aberta', 'TESTE_NAO_ACABOU');
    end if;
    return v;
  end if;

  perform set_config('t3jus.mudando_contrato', 'on', true);
  update escritorios set fim_teste_nao_assinado = true where id = p_escritorio;
  perform set_config('t3jus.mudando_contrato', '', true);
  perform registrar_historico_interno('contrato.teste_nao_assinado', 'escritorio', p_escritorio::text,
    jsonb_build_object('fim_em', v -> 'encerramento' ->> 'fimEm', 'guarda_ate', guarda_do_escritorio(p_escritorio),
                       'situacao_teste', v_sit, 'automatico', v_marca is distinct from 'true'::jsonb));
  return jsonb_build_object('versao', v -> 'versao', 'encerramento', encerramento_console(p_escritorio));
end $$;

-- ---------------------------------------------------------------------------------------
-- 3. Confirmar a assinatura com o encerramento marcado como teste não assinado: recusa

-- A porta comum (Console agora, Portal no F1.38). Roda dentro da função da API, com o escritório
-- e a pessoa do contexto. Devolve a assinatura confirmada. Igual à da 1161, com a recusa
-- ENCERRAMENTO_TESTE_MARCADO depois de travar o teste.
create or replace function assinatura_confirmar(p_escritorio uuid, p_versao integer, p_canal text, p_dados jsonb) returns assinaturas
language plpgsql
set search_path = public
as $$
declare
  t testes_gratis;
  a assinaturas;
  v_sit text;
  v_como text := p_dados ->> 'como';
  v_detalhe text := btrim(coalesce(p_dados ->> 'detalhe', ''));
  v_campos text[] := '{}';
  v_antes text := current_setting('t3jus.cobrando', true);
  v_lendo text := current_setting('t3jus.lendo_acesso', true);
  v_marcado boolean;
begin
  if p_canal is null or p_canal not in ('CONSOLE', 'PORTAL') then
    raise exception 'Canal da confirmação desconhecido' using errcode = 'TC422';
  end if;
  if coalesce(v_como, '') not in ('PORTAL', 'EMAIL', 'WHATSAPP', 'REUNIAO_OU_LIGACAO', 'OUTRO') then
    v_campos := v_campos || 'como'::text;
  end if;
  if length(v_detalhe) not between 1 and 300 then v_campos := v_campos || 'detalhe'::text; end if;
  if cardinality(v_campos) > 0 then
    raise exception 'Confira a confirmação da assinatura' using errcode = 'TC422',
      detail = jsonb_build_object('campos', to_jsonb(v_campos))::text;
  end if;
  if contrato_situacao(p_escritorio) not in ('ABERTO', 'MARCADO') then
    perform recusar_motivo('O contrato deste escritório foi encerrado', 'CONTRATO_ENCERRADO');
  end if;

  -- A ordem das travas: o teste, depois a assinatura (a mesma de prorrogar e dispensar, que só
  -- travam o teste).
  select * into t from testes_gratis where escritorio_id = p_escritorio for update;
  if t.id is null or not t.com_teste then
    perform recusar_motivo('Este escritório segue a regra antiga: a cobrança começa ao passar para Ativo', 'SEM_TESTE_GRATIS');
  end if;
  -- F1.57: lida depois de travar o teste, para ver o encerramento que chegou antes.
  perform set_config('t3jus.lendo_acesso', 'on', true);
  select fim_teste_nao_assinado into v_marcado from escritorios where id = p_escritorio;
  perform set_config('t3jus.lendo_acesso', coalesce(v_lendo, ''), true);
  if v_marcado then
    perform recusar_motivo('Desmarque o encerramento antes de confirmar a assinatura', 'ENCERRAMENTO_TESTE_MARCADO');
  end if;
  select * into a from assinaturas where escritorio_id = p_escritorio for update;
  v_sit := teste_situacao_de(t);
  if v_sit = 'ASSINADO' or a.assinada_em is not null then
    perform recusar_motivo('A assinatura deste escritório já foi confirmada', 'JA_ASSINADO');
  end if;
  if v_sit = 'PREVISTO' then
    perform recusar_motivo('O teste ainda não começou: nenhum sócio entrou no Portal', 'TESTE_SEM_PRIMEIRO_ACESSO');
  end if;
  if v_sit = 'REPETIDO' then
    perform recusar_motivo('O teste repetido espera a decisão da Administração: libere ou dispense o teste antes', 'TESTE_REPETIDO');
  end if;
  if a.id is null then
    perform recusar_motivo('A assinatura ainda não foi preparada', 'ASSINATURA_NAO_PREPARADA');
  end if;
  if p_versao is null or a.versao <> p_versao then perform conflito_cobranca('assinaturas', a.id); end if;

  perform cobranca_marcar(true);
  update assinaturas
     set assinada_em = app_now(), assinada_por = contexto_pessoa(), assinada_canal = p_canal,
         assinada_como = v_como, assinada_detalhe = v_detalhe
   where id = a.id returning * into a;
  perform cobranca_evento(a.id, null, 'assinatura.confirmada', jsonb_build_object(
    'canal', p_canal, 'como', v_como, 'situacaoTeste', v_sit,
    'cobrancaComecaEm', teste_inicio_cobranca(t, a.assinada_em)));
  perform registrar_historico_interno('assinatura.confirmada', 'assinaturas', a.id::text, jsonb_build_object(
    'canal', p_canal, 'como', v_como, 'detalhe', v_detalhe, 'situacao_teste', v_sit,
    'cobranca_comeca_em', teste_inicio_cobranca(t, a.assinada_em)));
  -- Dispensado, ou com o teste já acabado: a cobrança começa hoje. No teste, fica para a rotina.
  perform cobranca_comecar(p_escritorio);
  perform set_config('t3jus.cobrando', coalesce(v_antes, ''), true);
  select * into a from assinaturas where id = a.id;
  return a;
end $$;

call fechar_acesso();
