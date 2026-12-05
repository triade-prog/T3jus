-- 1223 · Calculadora da Reforma Tributária, PR 4: a leitura do Financeiro, as permissões e as
-- funções da API do Portal (F3.208; FI-26). Tabelas e chave na 1222. Plano em
-- docs/design/aprovadas/portal-reforma-tributaria/PLANO.md (seções 2.1 a 2.3 e 7), desenho D46.
--
-- Quem: só a sócia dona (DC20), com a área Financeiro, e só com a chave reforma_ligada (desligada,
-- REFORMA_DESLIGADA). O escritório é sempre o da sessão: a api-portal passa c.get("escritorioId").
-- As ações reforma.ver e reforma.editar são só do SOCIO; reforma.emitir vem com o PDF (1224).
--
-- A leitura do Financeiro (reforma_dados_financeiro) não cria tabela e não grava nada. A janela são
-- os 12 meses fechados antes do mês de hoje em Brasília (hoje_brasilia(), nunca do pedido):
--  * Receita de serviço: os recebimentos de parcela no caixa do escritório e os honorários
--    transferidos de um levantamento (a regra do "Entrou" dos Relatórios, 0410), **sem multa e
--    juros**, que vêm à parte (fora do RBT12 e da presunção; dentro do IBS/CBS e, inteiros, do
--    IRPJ/CSLL do Presumido). Fica fora o caixa de terceiros. Mês a mês, com quantos meses têm dado.
--  * Parcela de clientes PJ: o recebido de clientes PJ (clientes_escritorio.tipo) sobre o recebido.
--  * Despesas: as contas de A pagar pagas na janela, sem as de cliente (adiantadas), por categoria:
--    ALUGUEL, FORNECEDORES, TAXAS e OUTRAS entram como despesa, com cada fornecedor normalizado;
--    PESSOAL é a sugestão da folha e RETIRADAS a do pró-labore (média mensal); IMPOSTOS, CUSTAS e
--    EMPRESTIMOS ficam fora.
--  * Pessoas: sócios (vínculo SOCIO), advogados não sócios (inscrição na OAB não removida e vínculo
--    ativo do Portal, contados por pessoa: a inscrição suplementar não conta de novo) e empregados
--    (o resto da equipe do Portal). Tudo é sugestão: a sócia confirma ou ajusta (1222).
--  * Município sugerido: a cidade e a UF da sede (PA-07), normalizadas, na lista do IBGE.
--
-- As funções da API devolvem os dados, o cenário, a classificação, os parâmetros em vigor
-- (reforma_parametros_json) e o ISS do município; a api-portal monta a entrada, chama o motor
-- (packages/domain/src/reforma.ts) e devolve o resultado com a memória. O cálculo não grava nada.
-- O histórico guarda o que mudou sem valores (PT-13).

-- ---------------------------------------------------------------------------------------
-- 1. Permissões e a entrada.

insert into funcao_acoes (funcao, acao) values
  ('SOCIO', 'reforma.ver'),
  ('SOCIO', 'reforma.editar');

create function reforma_entrar(p_pessoa uuid, p_escritorio uuid, p_acao text) returns void
language plpgsql
set search_path = public
as $$
begin
  perform entrar_area(p_pessoa, p_escritorio, 'FINANCEIRO');
  perform entrar_escritorio(p_pessoa, p_escritorio, p_acao);
  perform so_socio_dono(p_pessoa, p_escritorio);
  if not reforma_ligada() then
    raise exception 'A calculadora da reforma tributária ainda está desligada' using errcode = 'TC401',
      detail = jsonb_build_object('motivo', 'REFORMA_DESLIGADA')::text;
  end if;
end $$;

-- ---------------------------------------------------------------------------------------
-- 2. A leitura do Financeiro. Recebem o escritório já conferido.

-- Os 12 meses fechados antes do mês do dia.
create function reforma_janela(p_dia date, out de date, out ate date)
language sql immutable
as $$ select (date_trunc('month', p_dia) - interval '12 months')::date, (date_trunc('month', p_dia) - interval '1 day')::date $$;

-- A receita de serviço, como o "Entrou" dos Relatórios (0410), com multa e juros à parte.
create function reforma_receitas(p_escritorio uuid, p_de date, p_ate date)
returns table (dia date, valor bigint, multa_juros bigint, pj boolean)
language sql stable
set search_path = public
as $$
  select p.recebido_em, p.valor, coalesce(p.multa_juros, 0)::bigint, coalesce(ce.tipo = 'PJ', false)
    from pagamentos_recebidos p
    join recebimentos_previstos r on r.id = p.parcela_id
    join contratos c on c.id = r.contrato_id
    left join clientes_escritorio ce on ce.id = c.cliente_id
   where p.escritorio_id = p_escritorio and p.caixa = 'ESCRITORIO' and p.recebido_em between p_de and p_ate
  union all
  select d.feito_em, d.valor, 0::bigint, coalesce(ce.tipo = 'PJ', false)
    from destinacoes d
    join levantamentos l on l.id = d.levantamento_id
    left join clientes_escritorio ce on ce.id = l.cliente_id
   where d.escritorio_id = p_escritorio and d.para = 'HONORARIOS' and d.feito_em between p_de and p_ate
$$;

-- As contas pagas na janela, sem as de cliente, com o fornecedor normalizado.
create function reforma_contas(p_escritorio uuid, p_de date, p_ate date)
returns table (categoria text, chave text, fornecedor text, valor bigint, paga_em date)
language sql stable
set search_path = public
as $$
  select c.categoria, reforma_fornecedor_chave(c.fornecedor), nullif(btrim(c.fornecedor), ''), c.valor_pago, c.paga_em
    from contas_pagar c
   where c.escritorio_id = p_escritorio and c.paga_em between p_de and p_ate and c.cliente_id is null
$$;

-- Média mensal de um total anual, meio para cima, em centavos.
create function reforma_media_mensal(p_total bigint) returns bigint
language sql immutable
as $$ select ((coalesce(p_total, 0) * 2 + 12) / 24)::bigint $$;

create function reforma_pessoas(p_escritorio uuid) returns jsonb
language sql stable
set search_path = public
as $$
  with equipe as (
    select distinct v.pessoa_id,
           bool_or(v.funcao = 'SOCIO') over (partition by v.pessoa_id) as socio
      from vinculos v join funcoes f on f.codigo = v.funcao
     where v.escritorio_id = p_escritorio and v.revogado_em is null and f.sistema = 'PORTAL'
  ), p as (
    select distinct e.pessoa_id, e.socio,
           exists (select 1 from oab_inscricao o where o.escritorio_id = p_escritorio and o.pessoa_id = e.pessoa_id and o.removido_em is null) as advogado
      from equipe e
  )
  select jsonb_build_object(
    'socios', count(*) filter (where socio),
    'advogadosNaoSocios', count(*) filter (where not socio and advogado),
    'empregados', count(*) filter (where not socio and not advogado))
    from p
$$;

-- A sede do escritório (PA-07) na lista do IBGE, pelo nome sem acento e pela UF.
create function reforma_municipio_sugerido(p_escritorio uuid) returns text
language sql stable
set search_path = public
as $$
  select m.codigo_ibge from escritorios e join municipios_ibge m
      on m.uf = e.uf and reforma_fornecedor_chave(m.nome) = reforma_fornecedor_chave(e.cidade)
   where e.id = p_escritorio
   limit 1
$$;

create function reforma_municipio_json(p_codigo text) returns jsonb
language sql stable
set search_path = public
as $$
  select jsonb_build_object('codigoIbge', m.codigo_ibge, 'uf', m.uf, 'nome', m.nome,
           'temIss', exists (select 1 from reforma_iss_municipios i
                              where i.codigo_ibge = m.codigo_ibge and i.versao_parametros = reforma_parametros_versao_atual()))
    from municipios_ibge m where m.codigo_ibge = p_codigo
$$;

create function reforma_dados_financeiro(p_escritorio uuid) returns jsonb
language sql stable
set search_path = public
as $$
  with j as (select * from reforma_janela(hoje_brasilia())),
  rec as (select r.* from j, reforma_receitas(p_escritorio, j.de, j.ate) r),
  con as (select c.* from j, reforma_contas(p_escritorio, j.de, j.ate) c),
  tot as (
    select coalesce(sum(valor), 0)::bigint receita, coalesce(sum(multa_juros), 0)::bigint juros,
           coalesce(sum(valor) filter (where pj), 0)::bigint pj, count(distinct date_trunc('month', dia))::int meses
      from rec),
  pes as (
    select coalesce(sum(valor) filter (where categoria = 'PESSOAL'), 0)::bigint folha,
           coalesce(sum(valor) filter (where categoria = 'RETIRADAS'), 0)::bigint pro_labore
      from con)
  select jsonb_build_object(
    'periodo', jsonb_build_object('de', j.de, 'ate', j.ate),
    'receitaServico', tot.receita,
    'multaJuros', tot.juros,
    'mesesComDado', tot.meses,
    'meses', (select jsonb_agg(jsonb_build_object('mes', to_char(m, 'YYYY-MM'),
                'receita', coalesce((select sum(valor) from rec where date_trunc('month', rec.dia) = m), 0),
                'multaJuros', coalesce((select sum(multa_juros) from rec where date_trunc('month', rec.dia) = m), 0)) order by m)
                from generate_series(j.de::timestamp, j.ate::timestamp, interval '1 month') m),
    'receitaPj', tot.pj,
    'parcelaPj', case when tot.receita > 0 then round(tot.pj::numeric / tot.receita, 8)::numeric(12, 8)::text end,
    'despesas', (select jsonb_agg(jsonb_build_object(
                   'categoria', k.categoria,
                   'valor', coalesce((select sum(valor) from con where con.categoria = k.categoria), 0),
                   'contas', (select count(*) from con where con.categoria = k.categoria),
                   'fornecedores', coalesce((
                     select jsonb_agg(jsonb_build_object('chave', f.chave, 'nome', f.nome, 'valor', f.valor) order by f.valor desc, f.chave)
                       from (select con.chave, sum(con.valor) valor,
                                    (array_agg(con.fornecedor order by con.paga_em desc, con.fornecedor))[1] nome
                               from con where con.categoria = k.categoria and con.chave is not null
                              group by con.chave) f), '[]'::jsonb),
                   'semFornecedor', coalesce((select sum(valor) from con where con.categoria = k.categoria and con.chave is null), 0))
                   order by k.ordem)
                   from (values (1, 'ALUGUEL'), (2, 'FORNECEDORES'), (3, 'TAXAS'), (4, 'OUTRAS')) k (ordem, categoria)),
    'folhaAnual', pes.folha,
    'folhaMensal', reforma_media_mensal(pes.folha),
    'proLaboreAnual', pes.pro_labore,
    'proLaboreMensal', reforma_media_mensal(pes.pro_labore),
    'pessoas', reforma_pessoas(p_escritorio),
    'municipioSugerido', reforma_municipio_json(reforma_municipio_sugerido(p_escritorio)))
    from j, tot, pes
$$;

-- ---------------------------------------------------------------------------------------
-- 3. O cenário e a classificação em JSON (sem a distribuição de lucros, que não existe).

create function reforma_cenario_json(c reforma_cenarios) returns jsonb
language sql stable
set search_path = public
as $$
  select case when c.id is null then null else jsonb_build_object(
    'versao', c.versao,
    'regimeAtual', c.regime_atual,
    'simples2027S1', c.simples_2027_s1,
    'municipioIbge', c.municipio_ibge,
    'iss', case when c.iss_modalidade is null then null else jsonb_build_object(
             'modalidade', c.iss_modalidade, 'anualProfissional', c.iss_anual_profissional, 'aliquota', c.iss_aliquota::text) end,
    'socios', c.socios,
    'advogadosNaoSocios', c.advogados_nao_socios,
    'empregados', c.empregados,
    'folhaMensal', c.folha_mensal,
    'proLaboreMensal', c.pro_labore_mensal,
    'parcelaPj', c.parcela_pj::text,
    'rbt12', c.rbt12,
    'receitaExtraordinaria', c.receita_extraordinaria,
    'acrescimoPresuncao', c.acrescimo_presuncao,
    'confirmados', to_jsonb(c.confirmados),
    'art127', jsonb_build_object('condicoes', to_jsonb(c.art127_condicoes),
                                 'declaradoPor', pessoa_ref(c.art127_declarado_por), 'declaradoEm', c.art127_declarado_em),
    'aviso', case when c.aviso_aceito_em is null then null
                  else jsonb_build_object('aceitoPor', pessoa_ref(c.aviso_aceito_por), 'aceitoEm', c.aviso_aceito_em) end,
    'atualizadoPor', pessoa_ref(c.atualizado_por),
    'atualizadoEm', c.atualizado_em) end
$$;

create function reforma_classificacao_json(r reforma_classificacoes) returns jsonb
language sql stable
set search_path = public
as $$
  select jsonb_build_object('nivel', r.nivel, 'chave', r.chave, 'tipo', r.tipo, 'reducao', r.reducao,
                            'creditavel', r.creditavel::text, 'pisCofins2026', r.pis_cofins_2026, 'versao', r.versao)
$$;

-- ---------------------------------------------------------------------------------------
-- 4. Funções da API (security definer).

-- Se a aba aparece (DC20): a chave e se a pessoa é a sócia dona. Não recusa com a chave desligada,
-- para a moldura saber; só pede o Financeiro.
create function portal_reforma_situacao(p_pessoa uuid, p_escritorio uuid) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  perform entrar_area(p_pessoa, p_escritorio, 'FINANCEIRO');
  perform entrar_escritorio(p_pessoa, p_escritorio, 'financeiro.ver');
  return jsonb_build_object('ligada', reforma_ligada(),
                            'podeVer', e_socio_dono(p_pessoa, p_escritorio) and pode(p_pessoa, p_escritorio, 'reforma.ver'));
end $$;

-- Tudo o que a tela e o motor precisam: os números do Financeiro, o que o escritório informou, a
-- classificação, os parâmetros em vigor e o ISS do município (o escolhido, ou o sugerido).
create function portal_reforma(p_pessoa uuid, p_escritorio uuid) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  c reforma_cenarios;
  v_fin jsonb;
  v_mun text;
begin
  perform reforma_entrar(p_pessoa, p_escritorio, 'reforma.ver');
  v_fin := reforma_dados_financeiro(p_escritorio);
  select * into c from reforma_cenarios where escritorio_id = p_escritorio;
  v_mun := coalesce(c.municipio_ibge, v_fin -> 'municipioSugerido' ->> 'codigoIbge');
  return jsonb_build_object(
    'hoje', hoje_brasilia(),
    'financeiro', v_fin,
    'cenario', reforma_cenario_json(c),
    'classificacoes', coalesce((select jsonb_agg(reforma_classificacao_json(r) order by r.nivel, r.chave)
                                  from reforma_classificacoes r where r.escritorio_id = p_escritorio), '[]'::jsonb),
    'municipio', reforma_municipio_json(v_mun),
    'parametros', reforma_parametros_json(null),
    'iss', reforma_iss_json(v_mun, null));
end $$;

-- A lista dos municípios para a escolha (por UF), com a marca de ISS carregado.
create function portal_reforma_municipios(p_pessoa uuid, p_escritorio uuid, p_uf text) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare v_uf text := upper(nullif(btrim(coalesce(p_uf, '')), ''));
begin
  perform reforma_entrar(p_pessoa, p_escritorio, 'reforma.ver');
  if v_uf is not null and not uf_brasil(v_uf) then perform recusar_campos('UF inválida', 'uf'); end if;
  return reforma_municipios_json(v_uf);
end $$;

-- Leitura de um campo do corpo: nulo (ou ausente) vira nulo; outro tipo marca o campo.
create function reforma_inteiro(p jsonb, k text, p_min bigint, p_max bigint, inout campos text[], out valor bigint)
language plpgsql immutable
as $$
begin
  valor := null;
  if p -> k is null or jsonb_typeof(p -> k) = 'null' then return; end if;
  valor := json_inteiro(p, k);
  if valor is null or valor < p_min or valor > p_max then
    campos := campos || k;
    valor := null;
  end if;
end $$;

-- Taxa como texto decimal de 0 a 1 com até 8 casas ("0.65"), sem ponto flutuante.
create function reforma_fracao(p jsonb, k text, p_max numeric, inout campos text[], out valor numeric)
language plpgsql immutable
as $$
begin
  valor := null;
  if p -> k is null or jsonb_typeof(p -> k) = 'null' then return; end if;
  if jsonb_typeof(p -> k) <> 'string' or (p ->> k) !~ '^[0-9](\.[0-9]{1,8})?$' or (p ->> k)::numeric > p_max then
    campos := campos || k;
    return;
  end if;
  valor := (p ->> k)::numeric(12, 8);
end $$;

-- Salva o que o escritório informa. O corpo é o cenário inteiro (os campos voltam juntos), com a
-- versão lida (0 quando ainda não existe). Quem declarou o art. 127 e quando saem da sessão, nunca
-- do corpo: só mudam quando as condições mudam, e voltam a nulo com todas desmarcadas.
create function portal_reforma_cenario_salvar(p_pessoa uuid, p_escritorio uuid, p_dados jsonb) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  c reforma_cenarios;
  v_campos text[] := '{}';
  v_versao bigint := json_inteiro(p_dados, 'versao');
  v_regime text := p_dados ->> 'regimeAtual';
  v_s1 text := p_dados ->> 'simples2027S1';
  v_mun text := nullif(btrim(coalesce(p_dados ->> 'municipioIbge', '')), '');
  v_iss jsonb := case when jsonb_typeof(p_dados -> 'iss') = 'object' then p_dados -> 'iss' end;
  v_iss_mod text;
  v_iss_anual bigint;
  v_iss_aliq numeric;
  v_socios bigint; v_adv bigint; v_emp bigint;
  v_folha bigint; v_pro bigint; v_rbt12 bigint; v_extra bigint;
  v_pj numeric;
  v_acrescimo boolean := true;
  v_confirmados text[] := '{}';
  v_art127 boolean[] := array[false, false, false, false, false];
  v_declarado_por uuid;
  v_declarado_em timestamptz;
  v_mudou127 boolean;
begin
  perform reforma_entrar(p_pessoa, p_escritorio, 'reforma.editar');
  perform portal_exigir_escrita(p_pessoa, p_escritorio);

  if v_versao is null or v_versao < 0 then v_campos := v_campos || 'versao'::text; end if;
  if v_regime is not null and v_regime not in ('SIMPLES_UNIFICADO', 'SIMPLES_HIBRIDO', 'PRESUMIDO', 'REAL') then
    v_campos := v_campos || 'regimeAtual'::text;
  end if;
  if v_s1 is not null and (v_s1 not in ('UNIFICADO', 'HIBRIDO') or coalesce(v_regime, '') not in ('SIMPLES_UNIFICADO', 'SIMPLES_HIBRIDO')) then
    v_campos := v_campos || 'simples2027S1'::text;
  end if;
  if v_mun is not null and not exists (select 1 from municipios_ibge where codigo_ibge = v_mun) then
    v_campos := v_campos || 'municipioIbge'::text;
  end if;
  if p_dados -> 'iss' is not null and jsonb_typeof(p_dados -> 'iss') not in ('object', 'null') then
    v_campos := v_campos || 'iss'::text;
  elsif v_iss is not null then
    v_iss_mod := v_iss ->> 'modalidade';
    if v_iss_mod = 'FIXO' then
      select x.campos, x.valor into v_campos, v_iss_anual from reforma_inteiro(v_iss, 'anualProfissional', 1, 100000000, v_campos) x;
      if v_iss_anual is null and not ('anualProfissional' = any (v_campos)) then v_campos := v_campos || 'anualProfissional'::text; end if;
      if v_iss ? 'aliquota' and jsonb_typeof(v_iss -> 'aliquota') <> 'null' then v_campos := v_campos || 'aliquota'::text; end if;
    elsif v_iss_mod = 'PERCENTUAL' then
      select x.campos, x.valor into v_campos, v_iss_aliq from reforma_fracao(v_iss, 'aliquota', 0.05, v_campos) x;
      if (v_iss_aliq is null or v_iss_aliq = 0) and not ('aliquota' = any (v_campos)) then v_campos := v_campos || 'aliquota'::text; end if;
      if v_iss ? 'anualProfissional' and jsonb_typeof(v_iss -> 'anualProfissional') <> 'null' then v_campos := v_campos || 'anualProfissional'::text; end if;
    else
      v_campos := v_campos || 'modalidade'::text;
    end if;
  end if;
  select x.campos, x.valor into v_campos, v_socios from reforma_inteiro(p_dados, 'socios', 0, 999, v_campos) x;
  select x.campos, x.valor into v_campos, v_adv from reforma_inteiro(p_dados, 'advogadosNaoSocios', 0, 999, v_campos) x;
  select x.campos, x.valor into v_campos, v_emp from reforma_inteiro(p_dados, 'empregados', 0, 9999, v_campos) x;
  select x.campos, x.valor into v_campos, v_folha from reforma_inteiro(p_dados, 'folhaMensal', 0, 10000000000, v_campos) x;
  select x.campos, x.valor into v_campos, v_pro from reforma_inteiro(p_dados, 'proLaboreMensal', 0, 10000000000, v_campos) x;
  select x.campos, x.valor into v_campos, v_rbt12 from reforma_inteiro(p_dados, 'rbt12', 0, 100000000000, v_campos) x;
  select x.campos, x.valor into v_campos, v_extra from reforma_inteiro(p_dados, 'receitaExtraordinaria', 0, 100000000000, v_campos) x;
  select x.campos, x.valor into v_campos, v_pj from reforma_fracao(p_dados, 'parcelaPj', 1, v_campos) x;
  if p_dados ? 'acrescimoPresuncao' and jsonb_typeof(p_dados -> 'acrescimoPresuncao') <> 'null' then
    if jsonb_typeof(p_dados -> 'acrescimoPresuncao') <> 'boolean' then v_campos := v_campos || 'acrescimoPresuncao'::text;
    else v_acrescimo := (p_dados ->> 'acrescimoPresuncao')::boolean; end if;
  end if;
  if p_dados ? 'confirmados' and jsonb_typeof(p_dados -> 'confirmados') <> 'null' then
    if jsonb_typeof(p_dados -> 'confirmados') <> 'array'
       or exists (select 1 from jsonb_array_elements(p_dados -> 'confirmados') e
                   where jsonb_typeof(e) <> 'string'
                      or e #>> '{}' not in ('RECEITA', 'RBT12', 'DESPESAS', 'FOLHA', 'PRO_LABORE', 'PESSOAS', 'PARCELA_PJ')) then
      v_campos := v_campos || 'confirmados'::text;
    else
      select coalesce(array_agg(distinct e), '{}') into v_confirmados from jsonb_array_elements_text(p_dados -> 'confirmados') e;
    end if;
  end if;
  if p_dados ? 'art127' and jsonb_typeof(p_dados -> 'art127') <> 'null' then
    if jsonb_typeof(p_dados -> 'art127') <> 'array' or jsonb_array_length(p_dados -> 'art127') <> 5
       or exists (select 1 from jsonb_array_elements(p_dados -> 'art127') e where jsonb_typeof(e) <> 'boolean') then
      v_campos := v_campos || 'art127'::text;
    else
      select array_agg(e::boolean order by n) into v_art127 from jsonb_array_elements_text(p_dados -> 'art127') with ordinality x (e, n);
    end if;
  end if;
  if cardinality(v_campos) > 0 then
    raise exception 'Confira os dados da calculadora' using errcode = 'TC422',
      detail = jsonb_build_object('campos', to_jsonb(v_campos))::text;
  end if;

  -- O número que a sócia informou também está conferido.
  select coalesce(array_agg(distinct x order by x), '{}') into v_confirmados
    from unnest(v_confirmados
                || case when v_folha is not null then array['FOLHA'] else '{}' end
                || case when v_pro is not null then array['PRO_LABORE'] else '{}' end
                || case when coalesce(v_socios, v_adv, v_emp) is not null then array['PESSOAS'] else '{}' end
                || case when v_pj is not null then array['PARCELA_PJ'] else '{}' end
                || case when v_rbt12 is not null then array['RBT12'] else '{}' end) x;

  select * into c from reforma_cenarios where escritorio_id = p_escritorio for update;
  if c.id is null and v_versao <> 0 then
    raise exception 'Outra pessoa alterou este registro' using errcode = 'TC409', detail = '{"versao": null}';
  end if;
  if c.id is not null and c.versao <> v_versao then perform conflito_versao('reforma_cenarios', c.id); end if;

  v_mudou127 := v_art127 is distinct from coalesce(c.art127_condicoes, array[false, false, false, false, false]);
  if not v_mudou127 then
    v_declarado_por := c.art127_declarado_por;
    v_declarado_em := c.art127_declarado_em;
  elsif true = any (v_art127) then
    v_declarado_por := p_pessoa;
    v_declarado_em := app_now();
  end if;

  if c.id is null then
    insert into reforma_cenarios (escritorio_id, regime_atual, simples_2027_s1, municipio_ibge, iss_modalidade, iss_anual_profissional, iss_aliquota,
                                  socios, advogados_nao_socios, empregados, folha_mensal, pro_labore_mensal, parcela_pj, rbt12,
                                  receita_extraordinaria, acrescimo_presuncao, confirmados, art127_condicoes, art127_declarado_por,
                                  art127_declarado_em, atualizado_por)
    values (p_escritorio, v_regime, v_s1, v_mun, v_iss_mod, v_iss_anual, v_iss_aliq, v_socios, v_adv, v_emp, v_folha, v_pro, v_pj, v_rbt12,
            coalesce(v_extra, 0), v_acrescimo, v_confirmados, v_art127, v_declarado_por, v_declarado_em, p_pessoa)
    returning * into c;
  else
    update reforma_cenarios
       set regime_atual = v_regime, simples_2027_s1 = v_s1, municipio_ibge = v_mun, iss_modalidade = v_iss_mod,
           iss_anual_profissional = v_iss_anual, iss_aliquota = v_iss_aliq, socios = v_socios, advogados_nao_socios = v_adv,
           empregados = v_emp, folha_mensal = v_folha, pro_labore_mensal = v_pro, parcela_pj = v_pj, rbt12 = v_rbt12,
           receita_extraordinaria = coalesce(v_extra, 0), acrescimo_presuncao = v_acrescimo, confirmados = v_confirmados,
           art127_condicoes = v_art127, art127_declarado_por = v_declarado_por, art127_declarado_em = v_declarado_em,
           atualizado_por = p_pessoa, atualizado_em = app_now()
     where id = c.id
    returning * into c;
  end if;
  -- Sem valores no histórico (PT-13): só que mudou e se a declaração do art. 127 mudou.
  perform registrar_historico('reforma.cenario_salvo', 'reforma_cenarios', c.id::text,
    jsonb_build_object('versao', c.versao, 'art127Mudou', v_mudou127, 'reducao127', not (false = any (v_art127))));
  return reforma_cenario_json(c);
end $$;

-- O aviso do primeiro uso (estimativa, sem lucros distribuídos, premissas, conferir com o contador),
-- aceito pela sócia dona sem mexer nos Termos de uso (plano, 6.1 e 7). Repetir não muda nada.
create function portal_reforma_aviso_aceitar(p_pessoa uuid, p_escritorio uuid) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare c reforma_cenarios;
begin
  perform reforma_entrar(p_pessoa, p_escritorio, 'reforma.editar');
  perform portal_exigir_escrita(p_pessoa, p_escritorio);
  select * into c from reforma_cenarios where escritorio_id = p_escritorio for update;
  if c.id is null then
    insert into reforma_cenarios (escritorio_id, aviso_aceito_por, aviso_aceito_em, atualizado_por)
    values (p_escritorio, p_pessoa, app_now(), p_pessoa) returning * into c;
  elsif c.aviso_aceito_em is null then
    update reforma_cenarios set aviso_aceito_por = p_pessoa, aviso_aceito_em = app_now() where id = c.id returning * into c;
  else
    return reforma_cenario_json(c);
  end if;
  perform registrar_historico('reforma.aviso_aceito', 'reforma_cenarios', c.id::text, '{}'::jsonb);
  return reforma_cenario_json(c);
end $$;

-- Classifica uma categoria (substitui o padrão) ou detalha um fornecedor (substitui a categoria
-- naquele fornecedor). {nivel, chave, tipo, reducao, creditavel, pisCofins2026, versao}; versão 0 cria.
create function portal_reforma_classificacao_salvar(p_pessoa uuid, p_escritorio uuid, p_dados jsonb) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  r reforma_classificacoes;
  v_campos text[] := '{}';
  v_nivel text := p_dados ->> 'nivel';
  v_chave text := p_dados ->> 'chave';
  v_tipo text := p_dados ->> 'tipo';
  v_reducao bigint := json_inteiro(p_dados, 'reducao');
  v_cred numeric;
  v_versao bigint := json_inteiro(p_dados, 'versao');
begin
  perform reforma_entrar(p_pessoa, p_escritorio, 'reforma.editar');
  perform portal_exigir_escrita(p_pessoa, p_escritorio);
  if v_nivel is null or v_nivel not in ('CATEGORIA', 'FORNECEDOR') then v_campos := v_campos || 'nivel'::text; end if;
  if v_nivel = 'FORNECEDOR' then v_chave := reforma_fornecedor_chave(v_chave); end if;
  if v_chave is null or length(v_chave) > 120
     or (v_nivel = 'CATEGORIA' and v_chave not in ('ALUGUEL', 'FORNECEDORES', 'TAXAS', 'OUTRAS')) then
    v_campos := v_campos || 'chave'::text;
  end if;
  if v_tipo is null or v_tipo not in ('REGULAR', 'SIMPLES', 'NAO_CONTRIBUINTE', 'SEM_CLASSIFICACAO') then v_campos := v_campos || 'tipo'::text; end if;
  if v_reducao is null or v_reducao not in (0, 30, 60, 70) then v_campos := v_campos || 'reducao'::text; end if;
  select x.campos, x.valor into v_campos, v_cred from reforma_fracao(p_dados, 'creditavel', 1, v_campos) x;
  if v_cred is null and not ('creditavel' = any (v_campos)) then v_campos := v_campos || 'creditavel'::text; end if;
  if jsonb_typeof(p_dados -> 'pisCofins2026') is distinct from 'boolean' then v_campos := v_campos || 'pisCofins2026'::text; end if;
  if v_versao is null or v_versao < 0 then v_campos := v_campos || 'versao'::text; end if;
  if cardinality(v_campos) > 0 then
    raise exception 'Confira a classificação' using errcode = 'TC422', detail = jsonb_build_object('campos', to_jsonb(v_campos))::text;
  end if;

  select * into r from reforma_classificacoes where escritorio_id = p_escritorio and nivel = v_nivel and chave = v_chave for update;
  if r.id is null and v_versao <> 0 then
    raise exception 'Outra pessoa alterou este registro' using errcode = 'TC409', detail = '{"versao": null}';
  end if;
  if r.id is not null and r.versao <> v_versao then perform conflito_versao('reforma_classificacoes', r.id); end if;
  if r.id is null then
    insert into reforma_classificacoes (escritorio_id, nivel, chave, tipo, reducao, creditavel, pis_cofins_2026, atualizado_por)
    values (p_escritorio, v_nivel, v_chave, v_tipo, v_reducao, v_cred, (p_dados ->> 'pisCofins2026')::boolean, p_pessoa)
    returning * into r;
  else
    update reforma_classificacoes
       set tipo = v_tipo, reducao = v_reducao, creditavel = v_cred, pis_cofins_2026 = (p_dados ->> 'pisCofins2026')::boolean,
           atualizado_por = p_pessoa, atualizado_em = app_now()
     where id = r.id returning * into r;
  end if;
  perform registrar_historico('reforma.classificacao_salva', 'reforma_classificacoes', r.id::text,
    jsonb_build_object('nivel', r.nivel, 'tipo', r.tipo));
  return reforma_classificacao_json(r);
end $$;

-- Volta ao padrão: a categoria volta ao padrão sugerido e o fornecedor volta à categoria dele.
create function portal_reforma_classificacao_remover(p_pessoa uuid, p_escritorio uuid, p_dados jsonb) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  r reforma_classificacoes;
  v_nivel text := p_dados ->> 'nivel';
  v_chave text := case when p_dados ->> 'nivel' = 'FORNECEDOR' then reforma_fornecedor_chave(p_dados ->> 'chave') else p_dados ->> 'chave' end;
  v_versao bigint := json_inteiro(p_dados, 'versao');
begin
  perform reforma_entrar(p_pessoa, p_escritorio, 'reforma.editar');
  perform portal_exigir_escrita(p_pessoa, p_escritorio);
  if v_versao is null then perform recusar_campos('Confira a versão', 'versao'); end if;
  select * into r from reforma_classificacoes where escritorio_id = p_escritorio and nivel = v_nivel and chave = v_chave for update;
  if r.id is null then raise exception 'Classificação não encontrada' using errcode = 'TC404'; end if;
  if r.versao <> v_versao then perform conflito_versao('reforma_classificacoes', r.id); end if;
  delete from reforma_classificacoes where id = r.id;
  perform registrar_historico('reforma.classificacao_removida', 'reforma_classificacoes', r.id::text, jsonb_build_object('nivel', r.nivel));
  return jsonb_build_object('nivel', r.nivel, 'chave', r.chave);
end $$;

call fechar_acesso();
