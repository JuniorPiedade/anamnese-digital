-- Read-only preflight for production intake. No customer rows are returned.
SELECT c.relname AS table_name,c.relrowsecurity AS rls_enabled,c.relforcerowsecurity AS force_rls
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname='public' AND c.relkind IN ('r','p')
ORDER BY c.relname;

SELECT schemaname,tablename,policyname,permissive,roles,cmd,qual,with_check
FROM pg_policies
WHERE schemaname IN ('public','storage')
ORDER BY schemaname,tablename,policyname;

SELECT table_name,grantee,privilege_type
FROM information_schema.role_table_grants
WHERE table_schema='public' AND grantee IN ('anon','authenticated','service_role','PUBLIC')
ORDER BY table_name,grantee,privilege_type;

SELECT table_name,column_name,data_type,is_nullable
FROM information_schema.columns
WHERE table_schema='public' AND table_name IN ('establishments','clients','submissions','test_signatures','submission_reviews','audit_logs','form_versions')
ORDER BY table_name,ordinal_position;

SELECT n.nspname,p.proname,pg_get_function_identity_arguments(p.oid) AS arguments,p.prosecdef AS security_definer,
has_function_privilege('anon',p.oid,'EXECUTE') AS anon_execute,
has_function_privilege('authenticated',p.oid,'EXECUTE') AS authenticated_execute
FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
WHERE n.nspname='public' ORDER BY p.proname,arguments;

SELECT s.portal_slug,s.owner_id,s.name,
count(DISTINCT p.id) FILTER(WHERE p.active) AS active_procedures,
count(DISTINCT p.id) FILTER(WHERE p.active AND EXISTS(SELECT 1 FROM public.form_versions f WHERE f.establishment_id=s.id AND f.procedure_id=p.id AND f.published)) AS published_procedures
FROM public.establishments s LEFT JOIN public.procedures p ON p.establishment_id=s.id
GROUP BY s.id,s.portal_slug,s.owner_id,s.name ORDER BY s.name;
