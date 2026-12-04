-- 1221 · Calculadora da Reforma Tributária, PR 2: a carga inicial dos parâmetros (versão 1) e os
-- municípios (F3.207; CO-13 em parte, FI-26). Tabelas e carregador na 1220.
--
-- A fonte de cada linha é a norma, com o link do Planalto (revisão do plano, I4); a calculadora da
-- OAB/RS serve só de referência de teste. Conferido na web em 04/12/2026 (Brasília):
--  * LC 214/2025: IBS de 0,1% em 2027 e 2028 (art. 344, 0,05% estadual e 0,05% municipal) e a CBS
--    de 2027 e 2028 igual à referência menos 0,1 ponto (art. 347). A referência de 2027 (11,3468%,
--    TCU, 28/10/2026) ainda espera a resolução do Senado (prazo 15/12/2026): por isso a CBS fica
--    PREMISSA (11,20% em 2027-2028 e 11,30% depois), como no cenário de referência. O IBS de 2029
--    a 2033 (10, 20, 30, 40 e 100% da referência de 18,70%, estimativa do CGIBS) também é PREMISSA.
--  * ISS mantido em 100% até 2028, 90/80/70/60% de 2029 a 2032 e 0% em 2033 (EC 132/2023, ADCT,
--    art. 128). Redução do art. 127 da LC 214/2025: fator de 0,70.
--  * LC 123/2006, Anexo IV: as 6 faixas com a partilha (4ª faixa: 14%, R$ 39.780, PIS 4,10% +
--    Cofins 18,90% = 23,00%); sublimite de R$ 3,6 mi e teto de R$ 4,8 mi.
--  * LC 224/2025, alterada pela LC 239/2026: acréscimo da presunção de 10% (IRPJ em 2026; CSLL de
--    01/04/2026 a 28/02/2027) e de 20% (IRPJ desde 01/01/2027; CSLL desde 01/03/2027), só acima de
--    R$ 5 mi por ano. As liminares e o STF ficam na observação.
--  * IRPJ 15% + adicional de 10% acima de R$ 240 mil; CSLL 9%; presunção de 32%; PIS/Cofins de 3,65%
--    e 9,25% até 2026; CPP 20% e FGTS 8%. RAT de 1% e patronal de 26,8% são PREMISSA (dependem do
--    FAP e do FPAS do escritório). O crédito do fornecedor do Simples (4%) é PREMISSA da ferramenta.
--  * Porto Alegre (IBGE 4314902): ISS fixo de 35 UFM por mês por profissional, UFM de 2026 de
--    R$ 6,0411 (LC municipal 7/1973, art. 20). De 2027 em diante, PREMISSA com a mesma UFM até a
--    prefeitura publicar a nova. Nenhum outro município tem ISS carregado.
--
-- Para carregar outros municípios ou uma versão nova (alíquota mudou): uma migration nova chama
-- reforma_carregar_parametros com o mesmo formato, a "versao" seguinte e o retrato completo dos
-- parâmetros (a versão é um retrato; as emissões guardadas apontam para a delas). Municípios sem
-- ISS entram só em "municipios". Colar esta migration de novo não duplica nada.
--
-- O teste tests/reforma_carga.test.ts lê este JSON, roda o motor e reproduz o cenário de
-- referência de 2027; o pgTAP 202 confere a carga no banco.

select reforma_carregar_parametros($carga$
{
  "versao": 1,
  "publicadaEm": "2026-12-04",
  "motivo": "Carga inicial da calculadora da Reforma Tributária (F3.207): LC 214/2025 com a transição, art. 127, LC 123/2006 Anexo IV, LC 224/2025 com a LC 239/2026, IRPJ/CSLL, PIS/Cofins de 2026 e o ISS de Porto Alegre; CBS e IBS de 2027 em diante como premissa",
  "migration": "1221_reforma_parametros_carga.sql",
  "municipios": [
    {
      "codigoIbge": "4314902",
      "uf": "RS",
      "nome": "Porto Alegre"
    }
  ],
  "parametros": [
    {"chave": "cbs", "valor": "0.112", "valeDe": "2027-01-01", "valeAte": "2028-12-31", "situacao": "PREMISSA", "norma": "LC 214/2025", "artigo": "arts. 14 e 347", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm", "observacao": "Referência de 2027 calculada pelo TCU (11,3468%, arredondada a 11,3%) e ainda sem a resolução do Senado (prazo 15/12/2026). Em 2027 e 2028 a CBS é a referência menos 0,1 ponto (art. 347). Muda com a resolução (E8)"},
    {"chave": "cbs", "valor": "0.113", "valeDe": "2029-01-01", "situacao": "PREMISSA", "norma": "LC 214/2025", "artigo": "art. 14", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm", "observacao": "Referência de 2027 do TCU repetida de 2029 em diante. A Resolução CGIBS nº 14/2026 estima a CBS depois da transição em 9,21%; há PEC para mudar a alíquota (E8)"},
    {"chave": "ibs", "valor": "0.001", "valeDe": "2027-01-01", "valeAte": "2028-12-31", "situacao": "LEI", "norma": "LC 214/2025", "artigo": "art. 344", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm", "observacao": "0,05% estadual e 0,05% municipal"},
    {"chave": "ibs", "valor": "0.0187", "valeDe": "2029-01-01", "valeAte": "2029-12-31", "situacao": "PREMISSA", "norma": "LC 214/2025", "artigo": "Título VIII (transição); EC 132/2023", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm", "observacao": "10% da referência de 18,70% (estimativa do CGIBS); a alíquota de cada ano depende das resoluções do Senado"},
    {"chave": "ibs", "valor": "0.0374", "valeDe": "2030-01-01", "valeAte": "2030-12-31", "situacao": "PREMISSA", "norma": "LC 214/2025", "artigo": "Título VIII (transição); EC 132/2023", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm", "observacao": "20% da referência de 18,70% (estimativa do CGIBS); a alíquota de cada ano depende das resoluções do Senado"},
    {"chave": "ibs", "valor": "0.0561", "valeDe": "2031-01-01", "valeAte": "2031-12-31", "situacao": "PREMISSA", "norma": "LC 214/2025", "artigo": "Título VIII (transição); EC 132/2023", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm", "observacao": "30% da referência de 18,70% (estimativa do CGIBS); a alíquota de cada ano depende das resoluções do Senado"},
    {"chave": "ibs", "valor": "0.0748", "valeDe": "2032-01-01", "valeAte": "2032-12-31", "situacao": "PREMISSA", "norma": "LC 214/2025", "artigo": "Título VIII (transição); EC 132/2023", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm", "observacao": "40% da referência de 18,70% (estimativa do CGIBS); a alíquota de cada ano depende das resoluções do Senado"},
    {"chave": "ibs", "valor": "0.187", "valeDe": "2033-01-01", "situacao": "PREMISSA", "norma": "LC 214/2025", "artigo": "Título VIII (transição); EC 132/2023", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm", "observacao": "IBS de referência de 18,70%, estimativa da Resolução CGIBS nº 14/2026; sem resolução do Senado"},
    {"chave": "ibscbs_referencia_plena", "valor": "0.30", "valeDe": "2027-01-01", "situacao": "PREMISSA", "norma": "Premissa da ferramenta (sem norma)", "observacao": "CBS 11,3% + IBS 18,7%, as mesmas premissas acima; serve para o crédito do fornecedor do Simples. O CGIBS estima 27,91% somados"},
    {"chave": "reducao_127_fator", "valor": "0.70", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 214/2025", "artigo": "art. 127", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm", "observacao": "Redução de 30% para a sociedade de profissão regulamentada que cumpre as cinco condições do § 1º, II, declaradas pela sócia dona. Não vale no DAS"},
    {"chave": "iss_mantido", "valor": "1", "valeDe": "2026-01-01", "valeAte": "2028-12-31", "situacao": "LEI", "norma": "EC 132/2023", "artigo": "ADCT, art. 128", "link": "https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc132.htm", "observacao": "ISS inteiro até 2028"},
    {"chave": "iss_mantido", "valor": "0.9", "valeDe": "2029-01-01", "valeAte": "2029-12-31", "situacao": "LEI", "norma": "EC 132/2023", "artigo": "ADCT, art. 128", "link": "https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc132.htm", "observacao": "ISS em 9/10, 8/10, 7/10 e 6/10 de 2029 a 2032 e extinto em 2033"},
    {"chave": "iss_mantido", "valor": "0.8", "valeDe": "2030-01-01", "valeAte": "2030-12-31", "situacao": "LEI", "norma": "EC 132/2023", "artigo": "ADCT, art. 128", "link": "https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc132.htm", "observacao": "ISS em 9/10, 8/10, 7/10 e 6/10 de 2029 a 2032 e extinto em 2033"},
    {"chave": "iss_mantido", "valor": "0.7", "valeDe": "2031-01-01", "valeAte": "2031-12-31", "situacao": "LEI", "norma": "EC 132/2023", "artigo": "ADCT, art. 128", "link": "https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc132.htm", "observacao": "ISS em 9/10, 8/10, 7/10 e 6/10 de 2029 a 2032 e extinto em 2033"},
    {"chave": "iss_mantido", "valor": "0.6", "valeDe": "2032-01-01", "valeAte": "2032-12-31", "situacao": "LEI", "norma": "EC 132/2023", "artigo": "ADCT, art. 128", "link": "https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc132.htm", "observacao": "ISS em 9/10, 8/10, 7/10 e 6/10 de 2029 a 2032 e extinto em 2033"},
    {"chave": "iss_mantido", "valor": "0", "valeDe": "2033-01-01", "situacao": "LEI", "norma": "EC 132/2023", "artigo": "ADCT, art. 128", "link": "https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc132.htm", "observacao": "ISS em 9/10, 8/10, 7/10 e 6/10 de 2029 a 2032 e extinto em 2033"},
    {"chave": "fornecedor_simples_credito", "valor": "0.04", "valeDe": "2027-01-01", "situacao": "PREMISSA", "norma": "Premissa da ferramenta (sem norma)", "observacao": "Crédito do IBS/CBS pago no DAS pelo fornecedor do Simples, na alíquota plena; ajustado pela alíquota do ano. Sem norma: estimativa da ferramenta"},
    {"chave": "simples_sublimite", "valor": "360000000", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "arts. 13-A, 19 e 20", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm", "observacao": "R$ 3.600.000,00"},
    {"chave": "simples_teto", "valor": "480000000", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "art. 3º, II", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm", "observacao": "R$ 4.800.000,00"},
    {"chave": "simples_iss_teto_efetivo", "valor": "0.05", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV, nota da 5ª faixa", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm", "observacao": "O ISS efetivo no DAS não passa de 5%; o excesso vai para os outros tributos"},
    {"chave": "simples_a4_f1_limite", "valor": "18000000", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f1_nominal", "valor": "0.045", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f1_deduzir", "valor": "0", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f1_irpj", "valor": "0.188", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f1_csll", "valor": "0.152", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f1_cofins", "valor": "0.1767", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f1_pis", "valor": "0.0383", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f1_iss", "valor": "0.445", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f2_limite", "valor": "36000000", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f2_nominal", "valor": "0.09", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f2_deduzir", "valor": "810000", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f2_irpj", "valor": "0.198", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f2_csll", "valor": "0.152", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f2_cofins", "valor": "0.2055", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f2_pis", "valor": "0.0445", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f2_iss", "valor": "0.40", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f3_limite", "valor": "72000000", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f3_nominal", "valor": "0.102", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f3_deduzir", "valor": "1242000", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f3_irpj", "valor": "0.208", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f3_csll", "valor": "0.152", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f3_cofins", "valor": "0.1973", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f3_pis", "valor": "0.0427", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f3_iss", "valor": "0.40", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f4_limite", "valor": "180000000", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f4_nominal", "valor": "0.14", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f4_deduzir", "valor": "3978000", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f4_irpj", "valor": "0.178", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f4_csll", "valor": "0.192", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f4_cofins", "valor": "0.189", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm", "observacao": "PIS 4,10% + Cofins 18,90% = 23,00% da efetiva na 4ª faixa"},
    {"chave": "simples_a4_f4_pis", "valor": "0.041", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm", "observacao": "PIS 4,10% + Cofins 18,90% = 23,00% da efetiva na 4ª faixa"},
    {"chave": "simples_a4_f4_iss", "valor": "0.40", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f5_limite", "valor": "360000000", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f5_nominal", "valor": "0.22", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f5_deduzir", "valor": "18378000", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f5_irpj", "valor": "0.188", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f5_csll", "valor": "0.192", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f5_cofins", "valor": "0.1808", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f5_pis", "valor": "0.0392", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f5_iss", "valor": "0.40", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f6_limite", "valor": "480000000", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f6_nominal", "valor": "0.33", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f6_deduzir", "valor": "82800000", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f6_irpj", "valor": "0.535", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f6_csll", "valor": "0.215", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f6_cofins", "valor": "0.2055", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f6_pis", "valor": "0.0445", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "simples_a4_f6_iss", "valor": "0", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 123/2006", "artigo": "Anexo IV (redação da LC 155/2016)", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"},
    {"chave": "cpp", "valor": "0.20", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "Lei 8.212/1991", "artigo": "art. 22, I; LC 123/2006, art. 18, § 5º-C", "link": "https://www.planalto.gov.br/ccivil_03/leis/l8212cons.htm", "observacao": "No Anexo IV a CPP é paga fora do DAS"},
    {"chave": "rat", "valor": "0.01", "valeDe": "2026-01-01", "situacao": "PREMISSA", "norma": "Lei 8.212/1991", "artigo": "art. 22, II", "link": "https://www.planalto.gov.br/ccivil_03/leis/l8212cons.htm", "observacao": "1% pelo grau de risco da advocacia; o RAT ajustado depende do CNAE e do FAP do escritório"},
    {"chave": "patronal_folha", "valor": "0.268", "valeDe": "2026-01-01", "situacao": "PREMISSA", "norma": "Lei 8.212/1991", "artigo": "art. 22, I e II", "link": "https://www.planalto.gov.br/ccivil_03/leis/l8212cons.htm", "observacao": "20% + RAT 1% + terceiros 5,8% (FPAS 515); confira o FPAS e o FAP do escritório"},
    {"chave": "fgts", "valor": "0.08", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "Lei 8.036/1990", "artigo": "art. 15", "link": "https://www.planalto.gov.br/ccivil_03/leis/l8036consol.htm"},
    {"chave": "presuncao_servicos", "valor": "0.32", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "Lei 9.249/1995", "artigo": "art. 15, § 1º, III, a, e art. 20", "link": "https://www.planalto.gov.br/ccivil_03/leis/l9249.htm"},
    {"chave": "presuncao_acrescimo_irpj", "valor": "0.10", "valeDe": "2026-01-01", "valeAte": "2026-12-31", "situacao": "LEI", "norma": "LC 224/2025, alterada pela LC 239/2026", "artigo": "art. 4º, § 4º, VII", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp224.htm", "observacao": "10% da LC 224/2025. Só sobre a receita acima de R$ 5 milhões no ano. Há liminares contra o acréscimo e discussão no STF; o cenário judicial fica para depois"},
    {"chave": "presuncao_acrescimo_irpj", "valor": "0.20", "valeDe": "2027-01-01", "situacao": "LEI", "norma": "LC 224/2025, alterada pela LC 239/2026", "artigo": "art. 4º, § 4º, VII", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp224.htm", "observacao": "20% da LC 239/2026, a partir de 01/01/2027. Só sobre a receita acima de R$ 5 milhões no ano. Há liminares contra o acréscimo e discussão no STF; o cenário judicial fica para depois"},
    {"chave": "presuncao_acrescimo_csll", "valor": "0", "valeDe": "2026-01-01", "valeAte": "2026-03-31", "situacao": "LEI", "norma": "LC 224/2025, alterada pela LC 239/2026", "artigo": "art. 4º, § 4º, VII", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp224.htm", "observacao": "Noventena: na CSLL o acréscimo só começou em abril de 2026"},
    {"chave": "presuncao_acrescimo_csll", "valor": "0.10", "valeDe": "2026-04-01", "valeAte": "2027-02-28", "situacao": "LEI", "norma": "LC 224/2025, alterada pela LC 239/2026", "artigo": "art. 4º, § 4º, VII", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp224.htm", "observacao": "10% da LC 224/2025. Só sobre a receita acima de R$ 5 milhões no ano. Há liminares contra o acréscimo e discussão no STF; o cenário judicial fica para depois"},
    {"chave": "presuncao_acrescimo_csll", "valor": "0.20", "valeDe": "2027-03-01", "situacao": "LEI", "norma": "LC 224/2025, alterada pela LC 239/2026", "artigo": "art. 4º, § 4º, VII", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp224.htm", "observacao": "20% da LC 239/2026, depois da noventena (01/03/2027). Só sobre a receita acima de R$ 5 milhões no ano. Há liminares contra o acréscimo e discussão no STF; o cenário judicial fica para depois"},
    {"chave": "presuncao_acrescimo_limite", "valor": "500000000", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "LC 224/2025, alterada pela LC 239/2026", "artigo": "art. 4º, § 4º, VII", "link": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp224.htm", "observacao": "R$ 5.000.000,00 por ano"},
    {"chave": "irpj", "valor": "0.15", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "Lei 9.249/1995", "artigo": "art. 3º", "link": "https://www.planalto.gov.br/ccivil_03/leis/l9249.htm"},
    {"chave": "irpj_adicional", "valor": "0.10", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "Lei 9.249/1995", "artigo": "art. 3º, § 1º", "link": "https://www.planalto.gov.br/ccivil_03/leis/l9249.htm"},
    {"chave": "irpj_adicional_limite", "valor": "24000000", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "Lei 9.249/1995", "artigo": "art. 3º, § 1º", "link": "https://www.planalto.gov.br/ccivil_03/leis/l9249.htm", "observacao": "R$ 20.000,00 por mês, R$ 240.000,00 no ano"},
    {"chave": "csll", "valor": "0.09", "valeDe": "2026-01-01", "situacao": "LEI", "norma": "Lei 7.689/1988", "artigo": "art. 3º, III", "link": "https://www.planalto.gov.br/ccivil_03/leis/l7689.htm"},
    {"chave": "pis_cofins_cumulativo", "valor": "0.0365", "valeDe": "2026-01-01", "valeAte": "2026-12-31", "situacao": "LEI", "norma": "Leis 9.715/1998, 9.718/1998, 10.637/2002 e 10.833/2003", "artigo": "PIS 0,65% e Cofins 3%", "link": "https://www.planalto.gov.br/ccivil_03/leis/2003/l10.833.htm", "observacao": "Até 2026; a CBS substitui o PIS e a Cofins a partir de 2027 (LC 214/2025)"},
    {"chave": "pis_cofins_nao_cumulativo", "valor": "0.0925", "valeDe": "2026-01-01", "valeAte": "2026-12-31", "situacao": "LEI", "norma": "Leis 9.715/1998, 9.718/1998, 10.637/2002 e 10.833/2003", "artigo": "PIS 1,65% e Cofins 7,6%", "link": "https://www.planalto.gov.br/ccivil_03/leis/2003/l10.833.htm", "observacao": "Até 2026; a CBS substitui o PIS e a Cofins a partir de 2027 (LC 214/2025)"}
  ],
  "iss": [
    {"codigoIbge": "4314902", "modalidade": "FIXO", "ufmReais": "6.0411", "ufmPorMes": 35, "aliquota": "0.05", "aliquotaSimplesForaDas": "0.05", "norma": "LC municipal 7/1973 de Porto Alegre", "artigo": "art. 20, §§ 2º e 3º, e Tabela I", "valeDe": "2026-01-01", "valeAte": "2026-12-31", "situacao": "LEI", "observacao": "35 UFM por mês por profissional habilitado (sócio, empregado ou não), com a UFM de 2026 de R$ 6,0411. A alíquota de 5% (só no Simples acima do sublimite) é premissa a conferir na lei"},
    {"codigoIbge": "4314902", "modalidade": "FIXO", "ufmReais": "6.0411", "ufmPorMes": 35, "aliquota": "0.05", "aliquotaSimplesForaDas": "0.05", "norma": "LC municipal 7/1973 de Porto Alegre", "artigo": "art. 20, §§ 2º e 3º, e Tabela I", "valeDe": "2027-01-01", "situacao": "PREMISSA", "observacao": "A UFM de 2027 em diante ainda não foi publicada: repete a de 2026 (R$ 6,0411) até a prefeitura publicar"}
  ]
}
$carga$::jsonb);

call fechar_acesso();
