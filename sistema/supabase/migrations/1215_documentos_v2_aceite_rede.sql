-- 1215 · Termos de uso e Política de privacidade na versão 2, e o endereço de rede e o navegador no
-- registro do aceite (F2.30, com o F2.4; SC-04, CO-09, PT-11). Plano em project-files
-- t3jus/teste-ligar/plano.md (seções 5 e 6), com a revisão (revisao.md, mudanças 2, 5 e 7). Textos
-- aprovados pela Carol em 04/12/2026, 23h27 (horário da Bahia); publicados antes da revisão do
-- advogado, que vira uma versão 3 se pedir mudanças.
--
--  * aceites_documentos ganha ip (inet) e navegador (até 300, sem caracteres de controle). As linhas
--    de antes ficam nulas: eram da versão 1 da Política, que não dizia isso.
--  * aceite_registrar, mesma assinatura, grava p_dados ->> 'ip' (inválido vira nulo) e
--    p_dados ->> 'navegador' (sem caracteres de controle, cortado em 300). As duas que a chamam não
--    mudam: aceitar_convite repassa o p_dados (1210) e portal_quero_assinar repassa p_dados - 'recado'
--    (1212). O servidor monta os dois campos com o que o repasse dos apps gravou (x-cliente-ip e
--    x-cliente-navegador); nunca vêm do corpo.
--  * O inventário diz "endereço de rede e navegador" e a base legal da Política v2 (seção 4).
--  * configuracoes passa às versões 2: o convite e o "Quero assinar" mostram e conferem a v2 a partir
--    desta migration. A coleta do endereço começa junto com a Política que a anuncia.
--
-- A vigência (2026-12-15) é a do cabeçalho vigencia: dos v2.md, e o sha-256 é o dos arquivos, byte a
-- byte (scripts/conferir-documentos.mjs, chamado pelo test-db.sh, confere). Se a publicação mudar de
-- dia, ou se um ponto a confirmar da Política for preenchido, o v2.md muda e esta migration muda junto
-- (vigência e sha-256), antes de colar.
--
-- Publicação (P45, revisão "Ordem de publicação revisada"): 1) teste-ligar/contagem-antes-1215.sql;
-- 2) merge (o site publica /termos/v2 e /privacidade/v2); 3) abrir as duas páginas e conferir o
-- sha-256; 4) colar esta; 5) publicar a api-portal; 6) colar a 1212. Nunca antes do merge: o convite
-- apontaria para uma página que dá 404.
--
-- Desfazer: voltar as seis chaves de configuracoes aos valores da 1210, aceite_registrar ao corpo da
-- 1210, o inventário ao texto da 1210 e drop column ip, navegador (só com os aceites de teste).

-- ---------------------------------------------------------------------------------------
-- 1. As colunas

alter table aceites_documentos
  add column ip inet,
  add column navegador text check (navegador is null or (length(navegador) between 1 and 300 and navegador !~ '[[:cntrl:]]'));

-- ---------------------------------------------------------------------------------------
-- 2. O aceite com o endereço e o navegador (o corpo da 1210 e as duas colunas)

create or replace function aceite_registrar(p_escritorio uuid, p_pessoa uuid, p_contexto text, p_dados jsonb) returns boolean
language plpgsql
set search_path = public
as $$
declare
  v_vig jsonb := documentos_vigentes();
  v_frase text := btrim(coalesce(p_dados ->> 'frase', ''));
  v_papel text;
  v_antes text := current_setting('t3jus.registrando_aceite', true);
  v_n integer;
  v_ip inet;
  v_navegador text := nullif(btrim(left(regexp_replace(coalesce(p_dados ->> 'navegador', ''), '[[:cntrl:]]', '', 'g'), 300)), '');
begin
  if p_escritorio is null or contexto_escritorio() is distinct from p_escritorio or contexto_pessoa() is distinct from p_pessoa then
    raise exception 'Sem permissão para registrar o aceite' using errcode = 'TC401';
  end if;
  if (p_dados -> 'versaoTermos') is distinct from (v_vig -> 'termos' -> 'versao')
     or (p_dados -> 'versaoPrivacidade') is distinct from (v_vig -> 'privacidade' -> 'versao') then
    raise exception 'Os Termos de uso ou a Política de privacidade mudaram' using errcode = 'TC422',
      detail = jsonb_build_object('motivo', 'TERMOS_DESATUALIZADOS', 'termos', v_vig -> 'termos', 'privacidade', v_vig -> 'privacidade')::text;
  end if;
  if length(v_frase) not between 10 and 300 then
    raise exception 'Frase do aceite inválida' using errcode = 'TC422', detail = jsonb_build_object('campos', jsonb_build_array('frase'))::text;
  end if;
  -- O endereço vem do repasse; um valor que não é endereço não impede o aceite, só fica nulo.
  begin
    v_ip := nullif(btrim(coalesce(p_dados ->> 'ip', '')), '')::inet;
  exception when invalid_text_representation then
    v_ip := null;
  end;

  v_papel := case
    when socio_dono_do_escritorio(p_escritorio) = p_pessoa then 'SOCIO_RESPONSAVEL'
    when exists (select 1 from vinculos v where v.pessoa_id = p_pessoa and v.escritorio_id = p_escritorio
                    and v.funcao = 'SOCIO' and v.revogado_em is null) then 'SOCIO'
    else 'USUARIO' end;

  perform set_config('t3jus.registrando_aceite', 'on', true);
  insert into aceites_documentos (escritorio_id, pessoa_id, papel, documento, versao_documento, sha256, contexto, frase, ip, navegador)
  select p_escritorio, p_pessoa, v_papel, d.documento, (v_vig -> d.chave ->> 'versao')::integer, v_vig -> d.chave ->> 'sha256', p_contexto, v_frase,
         v_ip, v_navegador
    from (values ('TERMOS', 'termos'), ('PRIVACIDADE', 'privacidade')) d (documento, chave)
  on conflict do nothing;
  get diagnostics v_n = row_count;
  perform set_config('t3jus.registrando_aceite', coalesce(v_antes, ''), true);
  return v_n > 0;
end $$;

-- ---------------------------------------------------------------------------------------
-- 3. O inventário (o prazo não muda: o gatilho da 1164 mantém o do teste não assinado)

update inventario_dados
   set o_que = 'O aceite dos Termos de uso e a ciência da Política de privacidade: quem, papel, versão, código do texto, frase, quando, momento, endereço de rede e navegador',
       base_legal = 'Exercício regular de direitos (LGPD, art. 7º, VI) e execução do contrato (art. 7º, V)'
 where tabela = 'aceites_documentos';

-- ---------------------------------------------------------------------------------------
-- 4. A versão 2 em vigor

update configuracoes set valor = '2' where chave = 'termos_versao';
update configuracoes set valor = '"2026-12-15"' where chave = 'termos_vigencia';
update configuracoes set valor = '"6900b601c0cede4be717d0ab49ab2d6a543e808f359a40505d1801fdb5afafd8"' where chave = 'termos_sha256';
update configuracoes set valor = '2' where chave = 'privacidade_versao';
update configuracoes set valor = '"2026-12-15"' where chave = 'privacidade_vigencia';
update configuracoes set valor = '"f15ba8866f766710045059cee01116b51a0de38520dd1a07b7f7ad921fbcef7e"' where chave = 'privacidade_sha256';

call fechar_acesso();
