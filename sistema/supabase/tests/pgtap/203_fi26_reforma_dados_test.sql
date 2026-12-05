-- Calculadora da Reforma Tributária, os dados no servidor (F3.208; FI-26; migrations 1222 e 1223):
-- a chave reforma_ligada, só a sócia dona (DC20), a leitura do Financeiro (receita sem multa e juros,
-- RBT12 igual ao "Entrou" dos Relatórios menos multa e juros, despesas por categoria e fornecedor sem
-- impostos, custas de cliente e o que está fora da janela, folha e pró-labore, parcela PJ, advogados
-- por pessoa), o cenário com versão e a declaração do art. 127 vinda da sessão, a classificação, o
-- histórico sem valores, o inventário (DC21) e o isolamento entre escritórios (PT-01).
begin;
select plan(67);

select ajustar_relogio(('2025-11-10 12:00-03'::timestamptz - now()));

create temp table ids as select
  teste.pessoa('Marina Ribeiro') as socia,
  teste.pessoa('Diego Almeida') as diego,
  teste.pessoa('Paula Nunes') as paula,
  teste.pessoa('Intrusa') as intrusa,
  teste.equipe('Carol', 'ADMINISTRACAO') as carol,
  teste.escritorio('Ribeiro & Matos') as rm,
  teste.escritorio('Outro Escritório') as outro;
select teste.vincular(socia, rm, 'SOCIO'), teste.vincular(intrusa, outro, 'SOCIO'), teste.vincular(carol, rm, 'ADMINISTRACAO') from ids;
select portal_convidar(socia, rm, diego, 'Diego Almeida', array['FINANCEIRO'], '{"uf": "RS", "numero": "51290", "tipo": "PRINCIPAL"}'),
       portal_convidar(socia, rm, paula, 'Paula Nunes', array['CONTRATOS']) from ids;
-- A sócia tem duas inscrições e Diego também: cada um conta uma vez.
select portal_oab_incluir(socia, rm, socia, '{"uf": "RS", "numero": "40211", "tipo": "PRINCIPAL"}'),
       portal_oab_incluir(socia, rm, socia, '{"uf": "SC", "numero": "60112", "tipo": "SUPLEMENTAR"}'),
       portal_oab_incluir(socia, rm, diego, '{"uf": "SP", "numero": "287104", "tipo": "SUPLEMENTAR"}') from ids;
update escritorios set cidade = 'porto  alegre', uf = 'RS' where id = (select rm from ids);

-- Farmácia (PJ): 14 parcelas de R$ 1.000,00 de nov/2025 a dez/2026. Hélio (PF): 3 de R$ 1.000,00 desde jan/2026.
create temp table cli as select
  (portal_cliente_cadastrar(socia, rm, jsonb_build_object('tipo', 'PJ', 'nome', 'Farmácia Bom Jesus Ltda', 'origem', 'INDICACAO_CLIENTE',
     'contatos', jsonb_build_array(jsonb_build_object('nome', 'Jorge', 'telefone', '+5551996027738', 'principal', true)))) ->> 'id')::uuid far,
  (portal_cliente_cadastrar(socia, rm, jsonb_build_object('tipo', 'PF', 'nome', 'Hélio Batista Corrêa', 'origem', 'GOOGLE',
     'contatos', jsonb_build_array(jsonb_build_object('nome', 'Hélio Batista Corrêa', 'telefone', '+5551996027736', 'principal', true)))) ->> 'id')::uuid hel
  from ids;
create temp table ct as select
  (portal_contrato_criar(socia, rm, jsonb_build_object('clienteId', cli.far, 'objeto', 'Assessoria',
     'responsavelId', ids.socia, 'advogados', jsonb_build_array(ids.socia),
     'condicoes', jsonb_build_array(jsonb_build_object('tipo', 'PARCELADO', 'total', 1400000, 'parcelas', 14, 'primeiro', '2025-11-25')))) ->> 'id')::uuid far,
  (portal_contrato_criar(socia, rm, jsonb_build_object('clienteId', cli.hel, 'objeto', 'Ação revisional',
     'responsavelId', ids.socia, 'advogados', jsonb_build_array(ids.socia),
     'condicoes', jsonb_build_array(jsonb_build_object('tipo', 'PARCELADO', 'total', 300000, 'parcelas', 3, 'primeiro', '2026-01-10')))) ->> 'id')::uuid hel
  from ids, cli;
select portal_contrato_assinatura(socia, rm, ct.far, 1, '2025-11-10'), portal_contrato_assinatura(socia, rm, ct.hel, 1, '2025-11-10') from ids, ct;

select ajustar_relogio(('2026-12-05 12:00-03'::timestamptz - now()));
-- Todas as parcelas da Farmácia pagas no vencimento (a de nov/2025 e a de dez/2026 ficam fora da
-- janela); a de março veio com R$ 15,00 de multa e juros. Hélio pagou a 1ª.
select portal_financeiro_receber_registrar(socia, rm, r.id,
         jsonb_build_object('valor', 100000, 'recebidoEm', least(r.vencimento, '2026-12-03'::date), 'forma', 'PIX')
         || case when r.vencimento = '2026-03-25' then '{"multaJuros": 1500}'::jsonb else '{}'::jsonb end)
  from ids, ct, recebimentos_previstos r where r.contrato_id = ct.far;
select portal_financeiro_receber_registrar(socia, rm, r.id, jsonb_build_object('valor', 100000, 'recebidoEm', '2026-01-12', 'forma', 'PIX'))
  from ids, ct, recebimentos_previstos r where r.contrato_id = ct.hel and r.vencimento = '2026-01-10';

-- Contas: aluguel em duas grafias do mesmo fornecedor, contabilidade, outras sem fornecedor, folha,
-- pró-labore, imposto (fora), custas de cliente (fora) e um aluguel antes da janela (fora).
create function pg_temp.conta(p_cat text, p_desc text, p_forn text, p_valor bigint, p_dia date, p_extra jsonb default '{}') returns void
language sql as $$
  select portal_financeiro_conta_paga(i.socia, i.rm,
           (portal_financeiro_conta_lancar(i.socia, i.rm, jsonb_build_object('descricao', p_desc, 'categoria', p_cat, 'fornecedor', p_forn,
              'valor', p_valor, 'vencimento', p_dia) || p_extra) ->> 'id')::uuid,
           jsonb_build_object('pagaEm', p_dia, 'valor', p_valor))
    from ids i
$$;
select pg_temp.conta('ALUGUEL', 'Aluguel da sala', 'Imobiliária Guaíba', 300000, '2026-03-05');
select pg_temp.conta('ALUGUEL', 'Aluguel da sala', 'IMOBILIARIA   guaiba', 300000, '2026-04-05');
select pg_temp.conta('ALUGUEL', 'Aluguel antigo', 'Imobiliária Guaíba', 999900, '2025-11-20');
select pg_temp.conta('FORNECEDORES', 'Contabilidade', 'Contábil Ágil', 50000, '2026-05-10');
select pg_temp.conta('OUTRAS', 'Café e água', null, 20000, '2026-06-01');
select pg_temp.conta('PESSOAL', 'Folha de março', null, 1200000, '2026-02-05');
select pg_temp.conta('RETIRADAS', 'Pró-labore', null, 600000, '2026-02-06');
select pg_temp.conta('IMPOSTOS', 'DAS', null, 80000, '2026-02-20');
select pg_temp.conta('CUSTAS', 'Custas iniciais', null, 48500, '2026-03-03',
         jsonb_build_object('adiantada', true, 'clienteId', (select hel from cli), 'reembolsoComo', 'A_PARTE'));

-- ---------------------------------------------------------------------------------------
-- A chave e quem entra.
select is(teste.erro($$ select portal_reforma(socia, rm) from ids $$),
  '{"codigo": "TC401", "detalhe": {"motivo": "REFORMA_DESLIGADA"}}'::jsonb, 'FI-26: com reforma_ligada desligada, a calculadora recusa');
select is((select configuracao('reforma_ligada')), 'false'::jsonb, 'FI-26: a chave nasce desligada (F3.214 liga depois do contador)');
select is((select portal_reforma_situacao(socia, rm) from ids), '{"ligada": false, "podeVer": true}'::jsonb,
  'FI-26: a moldura sabe que a aba não aparece (DC20)');
select is((select portal_reforma_situacao(diego, rm) from ids), '{"ligada": false, "podeVer": false}'::jsonb,
  'FI-26: para quem não é a sócia dona, a aba nunca aparece');
select is(teste.erro($$ select portal_reforma_cenario_salvar(socia, rm, '{"versao": 0}') from ids $$) -> 'detalhe' ->> 'motivo',
  'REFORMA_DESLIGADA', 'FI-26: desligada, também não grava');

update configuracoes set valor = 'true' where chave = 'reforma_ligada';

select is(teste.erro($$ select portal_reforma(diego, rm) from ids $$) ->> 'codigo', 'TC401',
  'FI-26: com o Financeiro, mas sem ser sócia (sem reforma.ver), não abre (DC20)');
select is(teste.erro($$ select portal_reforma(paula, rm) from ids $$) -> 'detalhe' ->> 'motivo', 'AREA_NAO_LIBERADA',
  'FI-26: sem a área Financeiro, não abre');
select is(teste.erro($$ select portal_reforma(carol, rm) from ids $$) ->> 'codigo', 'TC401',
  'FI-26: a equipe T3jus não abre a calculadora pelo Portal');
select is(teste.erro($$ select portal_reforma(intrusa, rm) from ids $$) ->> 'codigo', 'TC401',
  'PT-01: a sócia de outro escritório não lê os dados deste');
select is(teste.erro($$ select portal_reforma(socia, outro) from ids $$) ->> 'codigo', 'TC401',
  'PT-01: a sócia não lê o escritório em que não tem vínculo');
select is(teste.erro($$ select portal_reforma_cenario_salvar(diego, rm, '{"versao": 0}') from ids $$) ->> 'codigo', 'TC401',
  'FI-26: só a sócia dona grava o cenário');
-- Mesmo que a equipe ganhasse a ação, a sócia dona continua obrigatória (so_socio_dono).
insert into funcao_acoes (funcao, acao) values ('EQUIPE', 'reforma.ver');
select is(teste.erro($$ select portal_reforma(diego, rm) from ids $$) -> 'detalhe' ->> 'motivo', 'SO_SOCIO_DONO',
  'DC20: com a ação dada à equipe por engano, ainda só a sócia dona abre');
delete from funcao_acoes where funcao = 'EQUIPE' and acao = 'reforma.ver';
select is(teste.erro($$ select portal_reforma_cenario_salvar(intrusa, rm, '{"versao": 0}') from ids $$) ->> 'codigo', 'TC401',
  'PT-01: outro escritório não grava neste');

-- ---------------------------------------------------------------------------------------
-- A leitura do Financeiro.
create temp table r as select portal_reforma(socia, rm) j from ids;
create function pg_temp.f(p text) returns jsonb language sql as $$ select j -> 'financeiro' #> string_to_array(p, '.') from r $$;
create function pg_temp.desp(p_cat text) returns jsonb language sql as $$
  select d from r, jsonb_array_elements(j -> 'financeiro' -> 'despesas') d where d ->> 'categoria' = p_cat $$;

select is(pg_temp.f('periodo'), '{"de": "2025-12-01", "ate": "2026-11-30"}'::jsonb,
  'FI-26: a janela são os 12 meses fechados antes do mês de hoje (Brasília), nunca do pedido');
select is(pg_temp.f('receitaServico'), '1300000'::jsonb, 'FI-26: receita de serviço = 12 parcelas da Farmácia + 1 do Hélio, sem multa e juros');
select is(pg_temp.f('multaJuros'), '1500'::jsonb, 'FI-26: multa e juros vêm à parte (fora do RBT12 e da presunção)');
select is(pg_temp.f('mesesComDado'), '12'::jsonb, 'FI-26: 12 meses com dado');
select is((select (pg_temp.f('receitaServico'))::bigint),
  (select sum(valor)::bigint - 1500 from relatorio_entradas((select rm from ids), '2025-12-01', '2026-11-30')),
  'FI-26: o RBT12 bate com o "Entrou" dos Relatórios no mesmo período menos multa e juros');
select is(pg_temp.f('parcelaPj'), '"0.92307692"'::jsonb, 'FI-26: a parcela de clientes PJ é o recebido de PJ sobre o recebido, com 8 casas');
select is((select jsonb_array_length(pg_temp.f('meses')) || ' ' || (pg_temp.f('meses') -> 0)::text),
  '12 {"mes": "2025-12", "receita": 100000, "multaJuros": 0}', 'FI-26: a receita mês a mês, os 12 meses');
select is((select (pg_temp.f('meses') -> 3)::text), '{"mes": "2026-03", "receita": 100000, "multaJuros": 1500}',
  'FI-26: a multa e os juros aparecem no mês em que entraram');
select is(pg_temp.desp('ALUGUEL'),
  '{"categoria": "ALUGUEL", "valor": 600000, "contas": 2, "fornecedores": [{"chave": "imobiliaria guaiba", "nome": "IMOBILIARIA   guaiba", "valor": 600000}], "semFornecedor": 0}'::jsonb,
  'FI-26: o aluguel da janela, com o fornecedor normalizado (duas grafias são um só) e sem o pago antes da janela');
select is(pg_temp.desp('FORNECEDORES') -> 'fornecedores' -> 0 ->> 'chave', 'contabil agil', 'FI-26: fornecedor sem acento e minúsculo');
select is(pg_temp.desp('OUTRAS') ->> 'semFornecedor', '20000', 'FI-26: a conta sem fornecedor fica na categoria');
select is(pg_temp.desp('TAXAS'), '{"categoria": "TAXAS", "valor": 0, "contas": 0, "fornecedores": [], "semFornecedor": 0}'::jsonb,
  'FI-26: as quatro categorias vêm sempre, mesmo sem conta');
select is((select sum((d ->> 'valor')::bigint)::bigint from r, jsonb_array_elements(j -> 'financeiro' -> 'despesas') d), 670000::bigint,
  'FI-26: impostos, custas de cliente e o que foi pago fora da janela ficam fora das despesas');
select is((select array[pg_temp.f('folhaMensal'), pg_temp.f('proLaboreMensal')]), array['100000'::jsonb, '50000'::jsonb],
  'FI-26: folha (PESSOAL) e pró-labore (RETIRADAS) sugeridos pela média mensal');
select is(pg_temp.f('pessoas'), '{"socios": 1, "empregados": 1, "advogadosNaoSocios": 1}'::jsonb,
  'FI-26: advogados contados por pessoa (inscrição suplementar não conta de novo), sem a equipe T3jus');
select is(pg_temp.f('municipioSugerido'), '{"uf": "RS", "nome": "Porto Alegre", "temIss": true, "codigoIbge": "4314902"}'::jsonb,
  'FI-26: o município sugerido sai da sede (PA-07), sem acento nem espaço a mais');
select is((select array[j -> 'parametros' ->> 'versaoId', jsonb_array_length(j -> 'iss')::text, j -> 'municipio' ->> 'codigoIbge'] from r),
  array['1', '2', '4314902'], 'FI-26: vêm os parâmetros em vigor e o ISS do município');
select is((select array[j -> 'cenario', j -> 'classificacoes'] from r), array['null'::jsonb, '[]'::jsonb],
  'FI-26: antes de a sócia informar, não há cenário nem classificação');
select ok((select not (j::text like '%' || (select outro from ids)::text || '%') from r), 'PT-01: nada do outro escritório na leitura');

-- ---------------------------------------------------------------------------------------
-- O cenário.
create temp table c1 as select portal_reforma_cenario_salvar(socia, rm, jsonb_build_object(
  'versao', 0, 'regimeAtual', 'SIMPLES_UNIFICADO', 'simples2027S1', 'UNIFICADO', 'municipioIbge', '4314902',
  'folhaMensal', 2100000, 'parcelaPj', '0.65', 'confirmados', jsonb_build_array('RECEITA', 'RECEITA', 'DESPESAS'),
  'art127', jsonb_build_array(true, true, true, true, true),
  'declaradoPor', intrusa, 'escritorioId', outro)) j from ids;
select is((select array[j ->> 'versao', j -> 'art127' -> 'declaradoPor' ->> 'id', j ->> 'parcelaPj', j ->> 'regimeAtual'] from c1),
  (select array['1', socia::text, '0.65000000', 'SIMPLES_UNIFICADO'] from ids),
  'FI-26: o cenário nasce na versão 1; quem declarou o art. 127 vem da sessão, nunca do corpo');
select is((select j -> 'confirmados' from c1), '["DESPESAS", "FOLHA", "PARCELA_PJ", "RECEITA"]'::jsonb,
  'FI-26: o número informado também fica conferido, sem repetir');
select is((select count(*)::int from reforma_cenarios c, ids where c.escritorio_id = ids.rm), 1, 'PT-01: o cenário fica no escritório da sessão');
select is((select count(*)::int from reforma_cenarios c, ids where c.escritorio_id = ids.outro), 0, 'PT-01: o escritório do corpo é ignorado');

select ajustar_relogio(('2026-12-05 15:00-03'::timestamptz - now()));
create temp table c2 as select portal_reforma_cenario_salvar(socia, rm, jsonb_build_object(
  'versao', 1, 'regimeAtual', 'SIMPLES_UNIFICADO', 'municipioIbge', '4314902', 'folhaMensal', 2200000,
  'art127', jsonb_build_array(true, true, true, true, true))) j from ids;
select is((select (c2.j -> 'art127' ->> 'declaradoEm') = (c1.j -> 'art127' ->> 'declaradoEm') from c1, c2), true,
  'FI-26: com as mesmas condições, a declaração continua a de antes');
select is(teste.erro($$ select portal_reforma_cenario_salvar(socia, rm, '{"versao": 1}') from ids $$) -> 'detalhe' ->> 'versao', '2',
  'PT-19: versão velha dá conflito com a versão nova');
select is(teste.erro($$ select portal_reforma_cenario_salvar(socia, rm, '{"versao": 0}') from ids $$) ->> 'codigo', 'TC409',
  'PT-19: criar de novo quando já existe também dá conflito');
select is(teste.erro($$ select portal_reforma_cenario_salvar(socia, rm, '{"versao": 2, "regimeAtual": "MEI", "municipioIbge": "9999999",
    "socios": -1, "folhaMensal": 1.5, "parcelaPj": "1.2", "rbt12": "muito", "art127": [true, true], "confirmados": ["LUCROS"],
    "acrescimoPresuncao": "sim"}') from ids $$) -> 'detalhe' -> 'campos',
  '["regimeAtual", "municipioIbge", "socios", "folhaMensal", "rbt12", "parcelaPj", "acrescimoPresuncao", "confirmados", "art127"]'::jsonb,
  'FI-26: os campos errados voltam juntos');
select is(teste.erro($$ select portal_reforma_cenario_salvar(socia, rm, '{"versao": 2, "regimeAtual": "PRESUMIDO", "simples2027S1": "HIBRIDO"}') from ids $$)
    -> 'detalhe' -> 'campos', '["simples2027S1"]'::jsonb, 'FI-26: a escolha do semestre de 2027 é só de quem está no Simples');
select is(teste.erro($$ select portal_reforma_cenario_salvar(socia, rm, '{"versao": 2, "iss": {"modalidade": "PERCENTUAL", "aliquota": "0.08"}}') from ids $$)
    -> 'detalhe' -> 'campos', '["aliquota"]'::jsonb, 'FI-26: ISS percentual acima de 5% é recusado');

create temp table c3 as select portal_reforma_cenario_salvar(socia, rm, jsonb_build_object(
  'versao', 2, 'regimeAtual', 'PRESUMIDO', 'iss', jsonb_build_object('modalidade', 'FIXO', 'anualProfissional', 253700),
  'socios', 2, 'rbt12', 144000000, 'receitaExtraordinaria', 500000, 'acrescimoPresuncao', false,
  'art127', jsonb_build_array(true, false, true, true, true))) j from ids;
select is((select array[j -> 'iss', j -> 'confirmados', j -> 'art127' -> 'declaradoPor' -> 'id', j -> 'acrescimoPresuncao'] from c3),
  (select array['{"aliquota": null, "modalidade": "FIXO", "anualProfissional": 253700}'::jsonb, '["PESSOAS", "RBT12"]'::jsonb,
                to_jsonb(socia), 'false'::jsonb] from ids),
  'FI-26: ISS informado, pessoas e RBT12 informados ficam conferidos; mudar as condições declara de novo');
select isnt((select j -> 'art127' ->> 'declaradoEm' from c3), (select j -> 'art127' ->> 'declaradoEm' from c1),
  'FI-26: a declaração nova tem a hora nova');
select is((select portal_reforma_cenario_salvar(socia, rm, '{"versao": 3, "art127": [false, false, false, false, false]}') -> 'art127' -> 'declaradoPor' from ids),
  'null'::jsonb, 'FI-26: com as cinco desmarcadas, não há declaração');
select is((select array_agg(distinct k order by k) from historico h, jsonb_object_keys(h.dados) k where h.acao = 'reforma.cenario_salvo'),
  array['art127Mudou', 'reducao127', 'versao'], 'PT-13: o histórico do cenário vai sem valores');
select is((select count(*)::int from historico h, ids where h.acao = 'reforma.cenario_salvo' and h.escritorio_id = ids.rm and h.autor_id = ids.socia), 4,
  'PT-03: cada salvamento fica no histórico do escritório, com a autora');
select is((select array_agg(attname::text) from pg_attribute where attrelid = 'reforma_cenarios'::regclass and attnum > 0 and not attisdropped
            and (attname ~ 'distribu|lucro|dividend')), null, 'DC21: a distribuição de lucros não é guardada');

-- O aviso do primeiro uso.
select is((select portal_reforma_aviso_aceitar(socia, rm) -> 'aviso' -> 'aceitoPor' ->> 'id' from ids), (select socia::text from ids),
  'FI-26: o aviso do primeiro uso fica aceito pela sócia');
select is((select count(*)::int from (select portal_reforma_aviso_aceitar(socia, rm) from ids) x, historico h where h.acao = 'reforma.aviso_aceito'), 1,
  'FI-26: aceitar de novo não muda nada');

-- ---------------------------------------------------------------------------------------
-- A classificação.
select is((select portal_reforma_classificacao_salvar(socia, rm, '{"nivel": "FORNECEDOR", "chave": "Contábil   Ágil", "tipo": "SIMPLES",
    "reducao": 0, "creditavel": "1", "pisCofins2026": false, "versao": 0}') from ids),
  '{"nivel": "FORNECEDOR", "chave": "contabil agil", "tipo": "SIMPLES", "reducao": 0, "creditavel": "1.00000000", "pisCofins2026": false, "versao": 1}'::jsonb,
  'FI-26: o fornecedor detalhado fica com a chave normalizada');
select lives_ok($$ select portal_reforma_classificacao_salvar(socia, rm, '{"nivel": "CATEGORIA", "chave": "ALUGUEL", "tipo": "REGULAR",
    "reducao": 70, "creditavel": "1", "pisCofins2026": true, "versao": 0}') from ids $$, 'FI-26: a categoria troca o padrão');
select is(teste.erro($$ select portal_reforma_classificacao_salvar(socia, rm, '{"nivel": "CATEGORIA", "chave": "IMPOSTOS", "tipo": "REGULAR",
    "reducao": 50, "creditavel": "2", "versao": 0}') from ids $$) -> 'detalhe' -> 'campos',
  '["chave", "reducao", "creditavel", "pisCofins2026"]'::jsonb, 'FI-26: só as quatro categorias, reduções de 0/30/60/70 e creditável até 1');
select is(teste.erro($$ select portal_reforma_classificacao_salvar(socia, rm, '{"nivel": "CATEGORIA", "chave": "ALUGUEL", "tipo": "REGULAR",
    "reducao": 70, "creditavel": "1", "pisCofins2026": true, "versao": 0}') from ids $$) ->> 'codigo', 'TC409',
  'PT-19: a classificação também tem versão');
select is((select jsonb_array_length(portal_reforma(socia, rm) -> 'classificacoes') from ids), 2, 'FI-26: a leitura traz a classificação');
select is((select portal_reforma_classificacao_remover(socia, rm, '{"nivel": "FORNECEDOR", "chave": "contabil agil", "versao": 1}') from ids),
  '{"nivel": "FORNECEDOR", "chave": "contabil agil"}'::jsonb, 'FI-26: o fornecedor volta à categoria');
select is(teste.erro($$ select portal_reforma_classificacao_remover(socia, rm, '{"nivel": "FORNECEDOR", "chave": "contabil agil", "versao": 1}') from ids $$) ->> 'codigo',
  'TC404', 'FI-26: remover o que não existe dá não encontrado');
select is((select array_agg(distinct k order by k) from historico h, jsonb_object_keys(h.dados) k where h.acao like 'reforma.classificacao_%'),
  array['nivel', 'tipo'], 'PT-13: o histórico da classificação vai sem o fornecedor nem valores');

-- ---------------------------------------------------------------------------------------
-- Isolamento, permissões e inventário.
select is((select array[j -> 'cenario', j -> 'classificacoes'] from (select portal_reforma(intrusa, outro) j from ids) x),
  array['null'::jsonb, '[]'::jsonb], 'PT-01: o outro escritório não vê o cenário nem a classificação deste');
select is(teste.erro($$ select portal_reforma_classificacao_remover(intrusa, outro, '{"nivel": "CATEGORIA", "chave": "ALUGUEL", "versao": 1}') from ids $$) ->> 'codigo',
  'TC404', 'PT-01: o outro escritório não apaga a classificação deste');
select limpar_contexto();
select entrar_escritorio(intrusa, outro, 'reforma.ver') from ids;
create temp table vistos (escritorio_id uuid);
grant insert on vistos to dominio;
set local role dominio;
insert into vistos select escritorio_id from reforma_cenarios union all select escritorio_id from reforma_classificacoes;
reset role;
select is((select count(*)::int from vistos), 0, 'PT-01: com o outro escritório no contexto, as tabelas não mostram nada deste');
select limpar_contexto();
select is((select count(*)::int from pg_policy where polname = 'isolamento_escritorio'
            and polrelid in ('reforma_cenarios'::regclass, 'reforma_classificacoes'::regclass)), 2,
  'PT-01: as duas tabelas passam por proteger_tabela_escritorio');
select ok(not has_table_privilege('service_role', 'reforma_cenarios', 'select') and not has_table_privilege('service_role', 'reforma_classificacoes', 'select'),
  'o servidor não lê as tabelas direto');
select ok(has_function_privilege('service_role', 'portal_reforma(uuid, uuid)', 'execute')
      and not has_function_privilege('service_role', 'reforma_dados_financeiro(uuid)', 'execute'),
  'o servidor só chama as funções da API, que entram no escritório antes');
select is((select array_agg(funcao || ' ' || acao order by acao) from funcao_acoes where acao like 'reforma.%'),
  array['SOCIO reforma.editar', 'SOCIO reforma.ver'], 'FI-26: as ações da calculadora são só do sócio');
select is((select array_agg(tabela || ' ' || dado_pessoal || ' ' || exportar || ' ' || (base_legal like 'Legítimo interesse%') order by tabela)
             from inventario_dados where tabela in ('reforma_cenarios', 'reforma_classificacoes')),
  array['reforma_cenarios true true true', 'reforma_classificacoes true true true'],
  'DC21: no inventário, por legítimo interesse (simulação tributária), e exportadas ao escritório');
select is((select jsonb_agg(m ->> 'codigoIbge') from ids, jsonb_array_elements(portal_reforma_municipios(socia, rm, 'rs')) m), '["4314902"]'::jsonb,
  'FI-26: a lista de municípios por UF, para a escolha');

select * from finish();
rollback;
