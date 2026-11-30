-- 1210 · Registro da versão aceita dos Termos de uso e da Política de privacidade no convite
-- (F2.14, frente 1; SC-04, PT-11, PT-20). Plano em project-files t3jus/f2-14-aceite/plano.md, com a
-- revisão (revisao.md, mudanças 1 a 8). Depende do PR #258 (as páginas /termos/v1 e /privacidade/v1).
--
--  * configuracoes: a versão em vigor, a vigência e o código (sha-256) do arquivo de cada documento,
--    apps/site/src/documentos/<documento>/v<versao>.md, byte a byte. Muda só por migration, e o
--    scripts/test-db.sh confere que bate com o arquivo do site (versão mais nova, vigência e código).
--  * aceites_documentos: uma linha por documento por aceite (o convite grava duas). Quem, por qual
--    escritório, em que papel, qual versão, o código do texto, a frase marcada, quando e em que
--    momento. Só inserção; sai com o escritório no fim da guarda; fora dos 6 meses dos registros de
--    entrada. Sem endereço de rede e sem navegador: entram com a próxima versão da Política (F2.30).
--  * aceitar_convite(pessoa, nome, sistema, dados): no Portal, confere as versões e grava o aceite no
--    escritório do convite (o mesmo que a tela mostrou, nunca um que venha do navegador). A de 3
--    argumentos fica até a 1211, aplicada depois das funções.
--  * contrato_aceita_escrita: a marca t3jus.registrando_aceite, para o aceite gravar também com o
--    Portal só para consulta (30 dias do fim do contrato, dia 8 do teste, pendência de cobrança).
--    Quem recriar essa função depois mantém a marca.
--  * O "Quero assinar" fica de fora (F2.29).

-- ---------------------------------------------------------------------------------------
-- 1. A versão em vigor

insert into configuracoes (chave, valor, descricao) values
  ('termos_versao', '1', 'Versão em vigor dos Termos de uso (a mais nova publicada no site); o convite mostra e confere esta'),
  ('termos_vigencia', '"2026-12-01"', 'Data em que a versão em vigor dos Termos de uso passa a valer'),
  ('termos_sha256', '"2581897a45f69885776dbe840463b4cdfae3c160a2794f4610bbc4e25e449c37"',
   'sha-256 do arquivo apps/site/src/documentos/termos/v<versao>.md, guardado em cada aceite'),
  ('privacidade_versao', '1', 'Versão em vigor da Política de privacidade (a mais nova publicada no site)'),
  ('privacidade_vigencia', '"2026-12-01"', 'Data em que a versão em vigor da Política de privacidade passa a valer'),
  ('privacidade_sha256', '"f3b067ce07a78aee752349cba1fcfb57c29308625b9a8f5467e6ef09b00e9305"',
   'sha-256 do arquivo apps/site/src/documentos/privacidade/v<versao>.md, guardado em cada aceite');

-- As versões em vigor, para a tela montar os links e para a conferência. Dado público.
create function documentos_vigentes() returns jsonb
language sql stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'termos', jsonb_build_object('versao', configuracao('termos_versao'), 'vigencia', configuracao('termos_vigencia'),
                                 'sha256', configuracao('termos_sha256')),
    'privacidade', jsonb_build_object('versao', configuracao('privacidade_versao'), 'vigencia', configuracao('privacidade_vigencia'),
                                      'sha256', configuracao('privacidade_sha256')))
$$;

-- ---------------------------------------------------------------------------------------
-- 2. A tabela

create table aceites_documentos (
  id            uuid primary key default gen_random_uuid(),
  escritorio_id uuid not null references escritorios (id) on delete restrict,
  pessoa_id     uuid not null references pessoas (id) on delete restrict,
  -- SOCIO_RESPONSAVEL é o socio_dono_do_escritorio (0780) na hora; USUARIO é quem não é sócio (Termos 3.3).
  papel         text not null check (papel in ('SOCIO_RESPONSAVEL', 'SOCIO', 'USUARIO')),
  -- Na Política, a linha registra a ciência (a pessoa declarou ter lido), não um consentimento.
  documento     text not null check (documento in ('TERMOS', 'PRIVACIDADE')),
  -- A versão do documento (o nome não é versao, que ligaria o controle de edição, PT-19: a linha não muda).
  versao_documento integer not null check (versao_documento >= 1),
  -- Copiado de configuracoes pelo banco na hora do aceite, nunca recebido.
  sha256        text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  contexto      text not null check (contexto in ('CONVITE', 'ASSINATURA', 'VERSAO_NOVA')),
  frase         text not null check (length(btrim(frase)) between 10 and 300),
  aceito_em     timestamptz not null default app_now()
);
call proteger_tabela_escritorio('aceites_documentos');
create trigger aceites_somente_insercao before update or delete on aceites_documentos
  for each row execute function somente_insercao();
-- Clique duplo e repetição não geram linha nova.
create unique index aceites_documentos_unico on aceites_documentos (escritorio_id, pessoa_id, documento, versao_documento, sha256, contexto);
-- A última versão aceita no escritório (F2.18).
create index aceites_documentos_versao on aceites_documentos (escritorio_id, documento, versao_documento desc);

insert into inventario_dados (tabela, dado_pessoal, o_que, para_que, base_legal, controlador, prazo, no_fim, situacao, exportar) values
 ('aceites_documentos', true,
  'O aceite dos Termos de uso e a ciência da Política de privacidade: quem, papel, versão, código do texto, frase, quando e momento',
  'Provar o que o escritório aceitou, quando e por quem (SC-04)',
  'Exercício regular de direitos (LGPD, art. 7º, VI)', 'T3jus',
  'Enquanto o escritório for cliente do T3jus e 5 anos depois do fim do contrato',
  'Apagada no fim da guarda, com o escritório. Não segue o prazo de 6 meses dos registros de entrada', 'APROVADO', false);

-- ---------------------------------------------------------------------------------------
-- 3. A marca na trava de escrita, trocada no texto de hoje (como a 1164)

do $$
declare
  v_def text := pg_get_functiondef('contrato_aceita_escrita()'::regprocedure);
  v_de text := $q$or current_setting('t3jus.marcando_teste', true) = 'on' then$q$;
  v_para text := $q$or current_setting('t3jus.marcando_teste', true) = 'on'
     or current_setting('t3jus.registrando_aceite', true) = 'on' then$q$;
  v_n integer := (length(v_def) - length(replace(v_def, v_de, ''))) / length(v_de);
begin
  if v_n <> 1 then raise exception 'O trecho aparece % vezes em contrato_aceita_escrita (esperado 1)', v_n; end if;
  execute replace(v_def, v_de, v_para);
end $$;

-- ---------------------------------------------------------------------------------------
-- 4. O escritório do convite

-- O vínculo ativo do Portal mais novo da pessoa, só entre escritórios com o Portal aberto (o mesmo
-- filtro de escritorio_da_sessao, 0210). Chame depois de definir_pessoa.
create function escritorio_do_convite(p_pessoa uuid) returns uuid
language sql
set search_path = public
as $$
  select v.escritorio_id
    from vinculos v join funcoes f on f.codigo = v.funcao and f.sistema = 'PORTAL'
   where v.pessoa_id = p_pessoa and v.revogado_em is null
     and contrato_situacao(v.escritorio_id) <> 'FECHADO'
   order by v.criado_em desc
   limit 1
$$;

-- A tela do convite mostra o escritório em que o aceite fica registrado (0100, só a escolha trocada).
create or replace function dados_convite(p_pessoa uuid, p_sistema text) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_nome text;
  v_escritorio uuid;
  v_por uuid;
  v_quem text;
begin
  perform definir_pessoa(p_pessoa);
  select nome into v_nome from pessoas where id = p_pessoa;
  if p_sistema = 'CONSOLE' then
    return jsonb_build_object('nome', v_nome);
  end if;
  v_escritorio := escritorio_do_convite(p_pessoa);
  if v_escritorio is null then
    return jsonb_build_object('nome', v_nome);
  end if;
  select v.criado_por into v_por
    from vinculos v join funcoes f on f.codigo = v.funcao and f.sistema = 'PORTAL'
   where v.pessoa_id = p_pessoa and v.escritorio_id = v_escritorio and v.revogado_em is null
   order by v.criado_em desc
   limit 1;
  -- Dentro do escritório do convite: quem convidou aparece se for do mesmo escritório;
  -- convite da equipe T3jus aparece como da equipe, sem o nome.
  begin
    perform entrar_escritorio(p_pessoa, v_escritorio, 'escritorio.ver');
    select nome into v_quem from pessoas where id = v_por;
  exception when sqlstate 'TC401' then
    v_quem := null;
  end;
  return jsonb_build_object(
    'nome', v_nome,
    'escritorio', (select nome from escritorios where id = v_escritorio),
    'quem', v_quem,
    'papel', case when v_quem is null then 'EQUIPE' else 'ESCRITORIO' end);
end $$;

-- ---------------------------------------------------------------------------------------
-- 5. O aceite

-- Grava o aceite dos dois documentos no escritório do contexto. Sem security definer: a API não a
-- chama direto; quem chama já entrou no escritório (convite; no F2.29, a assinatura; no F2.18, a
-- versão nova). p_dados, montado só pelo servidor: versaoTermos, versaoPrivacidade e frase. A versão
-- que a tela mostrou tem de ser a em vigor; o código do texto vem de configuracoes.
create function aceite_registrar(p_escritorio uuid, p_pessoa uuid, p_contexto text, p_dados jsonb) returns boolean
language plpgsql
set search_path = public
as $$
declare
  v_vig jsonb := documentos_vigentes();
  v_frase text := btrim(coalesce(p_dados ->> 'frase', ''));
  v_papel text;
  v_antes text := current_setting('t3jus.registrando_aceite', true);
  v_n integer;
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

  v_papel := case
    when socio_dono_do_escritorio(p_escritorio) = p_pessoa then 'SOCIO_RESPONSAVEL'
    when exists (select 1 from vinculos v where v.pessoa_id = p_pessoa and v.escritorio_id = p_escritorio
                    and v.funcao = 'SOCIO' and v.revogado_em is null) then 'SOCIO'
    else 'USUARIO' end;

  perform set_config('t3jus.registrando_aceite', 'on', true);
  insert into aceites_documentos (escritorio_id, pessoa_id, papel, documento, versao_documento, sha256, contexto, frase)
  select p_escritorio, p_pessoa, v_papel, d.documento, (v_vig -> d.chave ->> 'versao')::integer, v_vig -> d.chave ->> 'sha256', p_contexto, v_frase
    from (values ('TERMOS', 'termos'), ('PRIVACIDADE', 'privacidade')) d (documento, chave)
  on conflict do nothing;
  get diagnostics v_n = row_count;
  perform set_config('t3jus.registrando_aceite', coalesce(v_antes, ''), true);
  return v_n > 0;
end $$;

-- Convite aceito (PT-20): o nome confirmado, a senha criada e, no Portal, o aceite dos Termos e da
-- Política na versão em vigor, no escritório do convite. Tudo numa transação: versão recusada não
-- grava nome, senha_criada_em, evento nem aceite. Sem escritório elegível (nenhum vínculo do Portal
-- aberto), segue como antes, sem aceite (a pessoa termina em ENTRAR). No Console, sem aceite (F2.26).
create function aceitar_convite(p_pessoa uuid, p_nome text, p_sistema text, p_dados jsonb) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_escritorio uuid;
  v_evento jsonb;
begin
  if length(btrim(coalesce(p_nome, ''))) not between 1 and 120 then
    raise exception 'Nome inválido' using errcode = 'TC422';
  end if;
  perform definir_pessoa(p_pessoa);
  v_evento := jsonb_build_object('sistema', lower(p_sistema), 'termos_aceitos', true);
  if p_sistema = 'PORTAL' then
    v_escritorio := escritorio_do_convite(p_pessoa);
    if v_escritorio is not null then
      perform entrar_escritorio(p_pessoa, v_escritorio, 'escritorio.ver');
      perform aceite_registrar(v_escritorio, p_pessoa, 'CONVITE', coalesce(p_dados, '{}'::jsonb));
      v_evento := v_evento || jsonb_build_object('termos_versao', configuracao('termos_versao'),
                                                 'privacidade_versao', configuracao('privacidade_versao'));
      perform limpar_contexto();
      perform definir_pessoa(p_pessoa);
    end if;
  end if;
  update pessoas set nome = btrim(p_nome), senha_criada_em = coalesce(senha_criada_em, app_now()) where id = p_pessoa;
  perform registrar_acesso(p_pessoa, 'acesso.convite_aceito', v_evento);
end $$;

call fechar_acesso();
