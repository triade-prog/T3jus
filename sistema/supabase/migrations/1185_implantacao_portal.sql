-- 1185 · Implantação assistida, parte 6: a leitura do Portal e a chave ligada (F1.48; CO-08).
-- Plano aprovado em docs/design/aprovadas/console-implantacao/PLANO.md (seções 5.1, 6, 7 e 8,
-- telas 8 a 11; linha do PR 7), com a revisão em REVISAO.md (correção 10: sem o uso do Portal por
-- pessoa), o desenho em NOTAS.md e portal-escritorio.html / portal-inicio.html (estados pt-*) e as
-- decisões da Carol em DC14. Depende da 1180 a 1184.
--
--  * portal_implantacao(pessoa, escritório): o escritório vem da sessão (a api-portal passa
--    c.get("escritorioId"), nunca o corpo) e entra por entrar_escritorio com escritorio.ver, que
--    toda pessoa do Portal tem (SOCIO e EQUIPE).
--      - Todos: a própria pessoa, o próprio treino (o último não desfeito, com quem deu e os
--        temas, sem quem mais participou) e o mínimo da implantação para o cartão "Seu treino"
--        (estado, prazo e quem acompanha).
--      - Só os sócios (portal.implantacao.ver): a folha Escritório › Implantação, com o prazo, quem
--        acompanha, a condição (sem valor: o valor e a isenção ficam em Plano e faturas), o resumo
--        da conclusão, o que já aconteceu e o convite e o treino de cada pessoa.
--      - O sócio não vê quem entrou no Portal nem quando (o uso por pessoa é o pendente F1.49,
--        revisão 10): de cada pessoa vai só se aceitou o convite, sem a data do aceite; do primeiro
--        acesso, só o dia em que a implantação começou e se foi a própria pessoa.
--      - Nada de valores, de ids da equipe T3jus, de motivo de desfazer ou de quem mais treinou.
--  * A chave implantacao_na_fatura passa a true (plano, linha do PR 7: "liga junto com as
--    telas"): a próxima 1ª fatura traz as linhas IMPLANTACAO e ISENCAO (1182). A Carol aplica esta
--    migration só depois de publicar o Console (F1.47), a api-portal e o Portal (F1.48).
--
-- Não recria nem envolve função que já existe.

-- ---------------------------------------------------------------------------------------
-- 1. A leitura do Portal

create function portal_implantacao(p_pessoa uuid, p_escritorio uuid) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  i implantacoes;
  v_socio boolean;
  v_sit jsonb;
  v_treino jsonb;
  v_resp jsonb;
begin
  perform entrar_escritorio(p_pessoa, p_escritorio, 'escritorio.ver');
  v_socio := pode(p_pessoa, p_escritorio, 'portal.implantacao.ver');

  -- A última implantação não cancelada (a cancelada não aparece no Portal).
  select * into i from implantacoes where escritorio_id = p_escritorio order by numero desc limit 1;
  if i.id is not null and i.estado = 'CANCELADA' then i := null; end if;

  v_resp := (select jsonb_build_object('nome', p.nome) from pessoas p where p.id = i.responsavel_id);

  -- O próprio treino: o último não desfeito no escritório, de qualquer implantação dele.
  select jsonb_build_object('dia', t.dia, 'forma', t.forma, 'duracaoMin', t.duracao_min, 'temas', to_jsonb(t.temas),
                            'dadoPor', (select p.nome from pessoas p where p.id = t.dado_por))
    into v_treino
    from implantacao_treino_pessoas tp
    join implantacao_treinos t on t.escritorio_id = tp.escritorio_id and t.id = tp.treino_id and t.desfeito_em is null
   where tp.escritorio_id = p_escritorio and tp.pessoa_id = p_pessoa
   order by t.dia desc, t.criado_em desc limit 1;

  if not v_socio then
    return jsonb_build_object(
      'hoje', hoje_brasilia(),
      'socio', false,
      'seuTreino', v_treino,
      'implantacao', case when i.id is not null then jsonb_build_object(
        'estado', i.estado, 'prazoAte', i.prazo_ate, 'concluidaEm', i.concluida_em, 'responsavel', v_resp) end);
  end if;

  v_sit := implantacao_situacao(p_escritorio);
  return jsonb_build_object(
    'hoje', hoje_brasilia(),
    'socio', true,
    'seuTreino', v_treino,
    'implantacao', case when i.id is not null then jsonb_build_object(
      'numero', i.numero, 'estado', i.estado, 'abertaEm', i.aberta_em, 'prazoAte', i.prazo_ate,
      'nome', i.nome, 'condicao', i.condicao, 'condicaoTexto', i.condicao_texto, 'responsavel', v_resp,
      'concluidaEm', i.concluida_em, 'resumo', i.resumo,
      'concluidaPor', (select p.nome from pessoas p where p.id = i.concluida_por)) end,
    'situacao', case when i.id is not null then jsonb_build_object(
      'socioEntrou', jsonb_build_object(
        'entrou', coalesce((v_sit -> 'socioEntrou' ->> 'entrou')::boolean, false),
        'dia', v_sit -> 'socioEntrou' -> 'dia',
        'voce', coalesce((v_sit -> 'socioEntrou' -> 'pessoa' ->> 'id')::uuid = p_pessoa, false)),
      'importacao', jsonb_build_object(
        'concluida', coalesce((v_sit -> 'importacao' ->> 'concluida')::boolean, false),
        'em', v_sit -> 'importacao' -> 'em', 'origem', v_sit -> 'importacao' -> 'origem'),
      'whatsapp', jsonb_build_object(
        'ligado', coalesce((v_sit -> 'whatsapp' ->> 'ligado')::boolean, false),
        'desde', v_sit -> 'whatsapp' -> 'desde'),
      'pessoas', coalesce((select jsonb_agg(jsonb_build_object(
          'id', x -> 'id', 'nome', x -> 'nome', 'funcao', x -> 'funcao', 'areas', x -> 'areas',
          'voce', (x ->> 'id')::uuid = p_pessoa,
          'convite', jsonb_build_object('aceitou', x -> 'convite' -> 'aceitou', 'convidadaEm', x -> 'convite' -> 'convidadaEm'),
          'treino', case when (x -> 'treino' ->> 'treinada')::boolean then jsonb_build_object(
              'treinada', true, 'dia', x -> 'treino' -> 'dia', 'forma', x -> 'treino' -> 'forma',
              'duracaoMin', x -> 'treino' -> 'duracaoMin')
            else jsonb_build_object('treinada', false) end) order by o)
        from jsonb_array_elements(v_sit -> 'pessoas') with ordinality e(x, o)), '[]'::jsonb),
      'treinadas', v_sit -> 'treinadas',
      'total', v_sit -> 'total',
      'diasAtePrazo', v_sit -> 'diasAtePrazo') end);
end $$;

comment on function portal_implantacao(uuid, uuid) is
  'Portal (CO-08, F1.48): a folha Implantação para os sócios, sem valores e sem quem entrou no Portal; o próprio treino para cada pessoa';

-- ---------------------------------------------------------------------------------------
-- 2. A chave: as linhas da implantação entram na 1ª fatura (1182) a partir daqui.

update configuracoes set valor = 'true'::jsonb where chave = 'implantacao_na_fatura';
update configuracoes set descricao = 'Põe as linhas da implantação assistida na 1ª fatura (CO-08). Ligada na 1185, junto com as telas do Portal'
 where chave = 'implantacao_na_fatura';

call fechar_acesso();
