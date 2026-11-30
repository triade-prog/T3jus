-- 1211 · Fecha a porta do aceite sem versão (F2.14; SC-04, PT-20). Aplicada DEPOIS de publicar as
-- Edge Functions api-portal e api-console da F2.14, que chamam a aceitar_convite de 4 argumentos
-- (1210). Até lá, a de 3 argumentos (0110) continua para a função publicada antes não quebrar.
drop function aceitar_convite(uuid, text, text);

call fechar_acesso();
