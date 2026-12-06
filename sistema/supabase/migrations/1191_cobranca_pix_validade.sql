-- A validade do Pix nos documentos e no Portal (F1.60, CO-06): o desenho aprovado em 06/12/2026
-- (docs/design/aprovadas/cobranca-mercado-pago) diz até quando o Pix vale, e o Pix da 2ª via vale
-- 7 dias depois de emitido, não até o vencimento. A 1190 guarda essa data em pagamento_expira_em;
-- aqui ela passa a sair em 'expiraEm', ao lado dos códigos, sem mudar mais nada:
--
--  * cobranca_documento_json (envolve a da 1182): codigos.expiraEm da fatura;
--  * cobranca_carne_documento_json (envolve a da 1170): codigos.expiraEm de cada parcela (o da
--    parcela, ou o da fatura do mês, como os códigos), e 'meioLigado': com o meio ligado, a parcela
--    ainda sem Pix diz quando ele chega (o carnê virou calendário); desligado, segue "os códigos
--    ainda não saem";
--  * portal_plano_faturas (envolve a da 1182): pagamento.expiraEm de cada fatura.
--
-- Sem a data (o meio desligado, ou códigos de antes da 1190), sai null (jsonb_set com NULL do SQL
-- apagaria o documento inteiro) e o texto usa o vencimento.
-- Aplicar fora de ordem: conferir antes que nenhuma migration pendente recria essas três funções.

alter function cobranca_documento_json(faturas) rename to cobranca_documento_json_sem_validade;

create function cobranca_documento_json(f faturas) returns jsonb
language plpgsql
stable
set search_path = public
as $$
declare r jsonb := cobranca_documento_json_sem_validade(f);
begin
  if jsonb_typeof(r -> 'codigos') = 'object' then
    r := jsonb_set(r, '{codigos,expiraEm}', coalesce(to_jsonb(f.pagamento_expira_em), 'null'::jsonb));
  end if;
  return r;
end $$;

alter function cobranca_carne_documento_json(assinatura_carnes) rename to cobranca_carne_documento_json_sem_validade;

create function cobranca_carne_documento_json(c assinatura_carnes) returns jsonb
language plpgsql
stable
set search_path = public
as $$
declare r jsonb := cobranca_carne_documento_json_sem_validade(c);
begin
  return jsonb_set(r || jsonb_build_object('meioLigado', meio_pagamento_ligado() is not null), '{itens}', coalesce((
    select jsonb_agg(case when jsonb_typeof(i -> 'codigos') = 'object'
                          then jsonb_set(i, '{codigos,expiraEm}', coalesce(to_jsonb(coalesce(p.pagamento_expira_em, f.pagamento_expira_em)), 'null'::jsonb))
                          else i end order by o)
      from jsonb_array_elements(r -> 'itens') with ordinality as e(i, o)
      left join assinatura_carne_parcelas p on p.carne_id = c.id and p.numero = (i ->> 'numero')::int
      left join faturas f on f.id = p.fatura_id), '[]'::jsonb));
end $$;

alter function portal_plano_faturas(uuid, uuid) rename to portal_plano_faturas_sem_validade;

create function portal_plano_faturas(p_pessoa uuid, p_escritorio uuid) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare r jsonb := portal_plano_faturas_sem_validade(p_pessoa, p_escritorio);
begin
  if jsonb_typeof(r -> 'faturas') <> 'array' then
    return r;
  end if;
  return jsonb_set(r, '{faturas}', coalesce((
    select jsonb_agg(case when jsonb_typeof(x -> 'pagamento') = 'object'
                          then jsonb_set(x, '{pagamento,expiraEm}', coalesce(to_jsonb(f.pagamento_expira_em), 'null'::jsonb))
                          else x end order by o)
      from jsonb_array_elements(r -> 'faturas') with ordinality as e(x, o)
      left join faturas f on f.escritorio_id = p_escritorio and f.id = (x ->> 'id')::uuid), '[]'::jsonb));
end $$;

call fechar_acesso();
