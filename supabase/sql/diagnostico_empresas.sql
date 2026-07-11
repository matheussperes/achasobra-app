-- ============================================================================
-- AchaSobra — Diagnóstico pré-migração de Empresas (Fase 1, Passo 1.1)
--
-- 100% SOMENTE LEITURA: apenas SELECTs em catálogos do Postgres.
-- Não cria, não altera e não apaga NADA.
--
-- COMO RODAR: Supabase Dashboard → SQL Editor → colar cada seção → Run →
-- copiar a saída (idealmente como JSON/CSV) e colar de volta na conversa.
-- Rodar seção por seção deixa a saída mais fácil de ler.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- A. Schema real de profiles e anuncios (colunas, tipos, nullability, defaults)
-- ----------------------------------------------------------------------------
SELECT table_name, ordinal_position, column_name, data_type,
       is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN ('profiles', 'anuncios')
ORDER BY table_name, ordinal_position;

-- FKs das duas tabelas (confirma o alvo real de anuncios.user_id)
SELECT tc.table_name, kcu.column_name,
       ccu.table_schema AS ref_schema, ccu.table_name AS ref_table,
       ccu.column_name AS ref_column, rc.delete_rule
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage ccu
  ON tc.constraint_name = ccu.constraint_name
JOIN information_schema.referential_constraints rc
  ON tc.constraint_name = rc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_schema = 'public'
  AND tc.table_name IN ('profiles', 'anuncios');

-- ----------------------------------------------------------------------------
-- B. TODAS as policies RLS de profiles e anuncios
--    (nomes exatos são necessários para os DROP POLICY da reescrita)
-- ----------------------------------------------------------------------------
SELECT schemaname, tablename, policyname, cmd, roles,
       qual  AS using_expression,
       with_check AS with_check_expression
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('profiles', 'anuncios')
ORDER BY tablename, cmd, policyname;

-- RLS está habilitada nas duas?
SELECT relname, relrowsecurity, relforcerowsecurity
FROM pg_class
WHERE relnamespace = 'public'::regnamespace
  AND relname IN ('profiles', 'anuncios');

-- ----------------------------------------------------------------------------
-- C. Triggers e functions — em especial o on_auth_user_created e sua function
-- ----------------------------------------------------------------------------
-- C1. Todos os triggers em auth.users, public.profiles e public.anuncios
SELECT t.tgname AS trigger_name,
       n.nspname || '.' || c.relname AS tabela,
       p.proname AS function_name,
       pg_get_triggerdef(t.oid) AS definicao
FROM pg_trigger t
JOIN pg_class c ON c.oid = t.tgrelid
JOIN pg_namespace n ON n.oid = c.relnamespace
JOIN pg_proc p ON p.oid = t.tgfoid
WHERE NOT t.tgisinternal
  AND (
    (n.nspname = 'auth'   AND c.relname = 'users')
    OR (n.nspname = 'public' AND c.relname IN ('profiles', 'anuncios',
                                               'contatos_whatsapp'))
  );

-- C2. CÓDIGO-FONTE COMPLETO da function do trigger de signup.
--     (o nome deve aparecer no resultado do C1 — ajuste se for outro)
SELECT p.proname,
       p.prosecdef AS security_definer,
       pg_get_functiondef(p.oid) AS codigo_fonte
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE p.proname ILIKE '%user%' OR p.proname ILIKE '%profile%'
   OR p.proname ILIKE '%signup%' OR p.proname ILIKE '%new_user%'
ORDER BY n.nspname, p.proname;

-- ----------------------------------------------------------------------------
-- D. Contagens (dimensiona o backfill)
-- ----------------------------------------------------------------------------
SELECT
  (SELECT count(*) FROM public.profiles)                              AS profiles_total,
  (SELECT count(*) FROM public.profiles
    WHERE empresa IS NOT NULL AND btrim(empresa) <> '')               AS profiles_com_empresa_preenchida,
  (SELECT count(*) FROM public.profiles
    WHERE nome IS NULL OR cidade IS NULL)                             AS profiles_incompletos,
  (SELECT count(*) FROM public.anuncios)                              AS anuncios_total,
  (SELECT count(*) FROM public.anuncios WHERE status = 'disponivel')  AS anuncios_disponiveis,
  (SELECT count(DISTINCT user_id) FROM public.anuncios)               AS anunciantes_distintos,
  -- anúncio órfão (user_id sem profile) quebraria o backfill — tem algum?
  (SELECT count(*) FROM public.anuncios a
    WHERE NOT EXISTS (SELECT 1 FROM public.profiles p
                       WHERE p.id = a.user_id))                       AS anuncios_orfaos;

-- ----------------------------------------------------------------------------
-- E. Sanidade: já existe algo chamado empresas/empresa_membros?
--    (se retornar linhas, PARE e reporte — a migração assumiria nome livre)
-- ----------------------------------------------------------------------------
SELECT table_schema, table_name
FROM information_schema.tables
WHERE table_name IN ('empresas', 'empresa_membros');

SELECT p.proname
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN ('eh_membro', 'eh_dono');
