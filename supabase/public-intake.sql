BEGIN;
ALTER TABLE public.establishments ADD COLUMN IF NOT EXISTS public_intake_enabled boolean NOT NULL DEFAULT false;
-- Restrict professional updates to profile fields; never grant intake controls.
REVOKE UPDATE ON public.establishments FROM PUBLIC,anon,authenticated;
GRANT UPDATE(name,professional_name,description,instagram,whatsapp,email,logo_url,avatar_url) ON public.establishments TO authenticated;
REVOKE UPDATE(public_intake_enabled) ON public.establishments FROM PUBLIC,anon,authenticated;
GRANT UPDATE(public_intake_enabled) ON public.establishments TO service_role;
DO $guard$
BEGIN
 IF has_column_privilege('authenticated','public.establishments','public_intake_enabled','UPDATE') OR has_column_privilege('anon','public.establishments','public_intake_enabled','UPDATE') THEN
 RAISE EXCEPTION 'Intake flag remains writable by a public role';
 END IF;
END;
$guard$;
CREATE OR REPLACE FUNCTION public.save_public_anamnesis(p_establishment uuid,p_slug text,p_token uuid,p_identity jsonb,p_answers jsonb,p_questions jsonb,p_terms jsonb,p_consents jsonb,p_png text)
RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $version$
DECLARE
 e_id uuid; p_id uuid; v_id uuid; c_id uuid; s_id uuid; existing_questions jsonb; existing_terms jsonb; next_version integer; detected_alerts jsonb;
BEGIN
 IF p_consents->>'test' IS DISTINCT FROM 'false' OR p_consents->>'accepted' IS DISTINCT FROM 'true' OR coalesce(length(trim(p_identity->>'first')),0) NOT BETWEEN 1 AND 100 OR coalesce(length(trim(p_identity->>'last')),0) NOT BETWEEN 1 AND 100 OR coalesce(length(p_identity->>'phone'),0) NOT BETWEEN 10 AND 13 OR (p_identity->>'phone') !~ '^[0-9]+$' OR p_identity->>'birth' IS NULL OR (p_identity->>'birth')::date > (CURRENT_DATE - interval '18 years')::date OR (p_identity->>'birth')::date < (CURRENT_DATE - interval '120 years')::date THEN
 RAISE EXCEPTION 'Invalid identity or consent';
 END IF;
 SELECT id INTO e_id FROM public.establishments WHERE id=p_establishment AND public_intake_enabled=true FOR UPDATE;
 IF e_id IS NULL THEN RAISE EXCEPTION 'Unauthorized studio'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(p_token::text,0));
 IF p_token IS NULL THEN RAISE EXCEPTION 'Missing submission token'; END IF;
 IF (SELECT count(*) FROM public.submissions WHERE establishment_id=e_id AND created_at>now()-interval '10 minutes' AND consent_records->'test'='false'::jsonb)>=20 THEN
  RAISE EXCEPTION 'Public rate limit exceeded';
 END IF;
 IF p_consents#>>'{privacy,accepted}' IS DISTINCT FROM 'true' OR p_consents#>>'{privacy,simulation}' IS DISTINCT FROM 'false' OR COALESCE(length(p_consents#>>'{privacy,version}'),0)=0 THEN
  RAISE EXCEPTION 'Privacy consent required';
 END IF;
 SELECT id INTO p_id FROM public.procedures WHERE establishment_id=e_id AND slug=p_slug AND active=true FOR UPDATE;
 IF p_id IS NULL THEN RAISE EXCEPTION 'Procedure unavailable'; END IF;
 SELECT id,questions,terms INTO v_id,existing_questions,existing_terms FROM public.form_versions WHERE establishment_id=e_id AND procedure_id=p_id AND published=true ORDER BY version DESC LIMIT 1;
 IF NOT (p_consents ? 'expected_form_version') OR (p_consents->>'expected_form_version') IS DISTINCT FROM v_id::text THEN
  RAISE EXCEPTION 'Published version changed';
 END IF;
 IF v_id IS NULL THEN RAISE EXCEPTION 'Published version required';
 ELSIF existing_questions IS DISTINCT FROM p_questions OR existing_terms IS DISTINCT FROM p_terms THEN
  RAISE EXCEPTION 'Published version does not match form';
 END IF;
 SELECT id INTO s_id FROM public.submissions WHERE submission_token=p_token AND establishment_id=e_id AND procedure_id=p_id AND form_version_id=v_id AND consent_records->'test'='false'::jsonb;
 IF s_id IS NOT NULL THEN RETURN s_id; END IF;
 IF EXISTS(SELECT 1 FROM public.submissions WHERE submission_token=p_token) THEN RAISE EXCEPTION 'Submission token conflict'; END IF;
 INSERT INTO public.clients(establishment_id,first_name,last_name,birth_date,phone) VALUES(e_id,trim(p_identity->>'first'),trim(p_identity->>'last'),(p_identity->>'birth')::date,p_identity->>'phone') RETURNING id INTO c_id;
 INSERT INTO public.submissions(establishment_id,client_id,procedure_id,form_version_id,submission_token,answers,questions_snapshot,terms_snapshot,consent_records,signed_at) VALUES(e_id,c_id,p_id,v_id,p_token,p_answers || jsonb_build_object('_intake_details',jsonb_strip_nulls(jsonb_build_object('email',p_identity->'email','instagram',p_identity->'instagram','address',p_identity->'address','document',p_identity->'document','healthDetail',p_identity->'healthDetail'))),p_questions,p_terms,p_consents,now()) RETURNING id INTO s_id;
 INSERT INTO public.test_signatures(submission_id,establishment_id,png_data) VALUES(s_id,e_id,p_png);
 SELECT COALESCE(jsonb_agg(rule || jsonb_build_object('label',q->>'label') ORDER BY CASE rule->>'severity' WHEN 'critical' THEN 1 WHEN 'moderate' THEN 2 ELSE 3 END),'[]'::jsonb) INTO detected_alerts
 FROM public.form_versions fv
 CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(fv.alert_rules)='array' THEN fv.alert_rules ELSE '[]'::jsonb END) rule
 CROSS JOIN LATERAL jsonb_array_elements(fv.questions) q
 WHERE fv.id=v_id AND fv.establishment_id=e_id AND q->>'id'=rule->>'questionId' AND COALESCE(q->>'type','')<>'text' AND p_answers->>(rule->>'questionId')=rule->>'answer' AND rule->>'answer' IN ('Sim','Não') AND rule->>'severity' IN ('critical','moderate','info');
 INSERT INTO public.submission_reviews(establishment_id,submission_id,status,alerts) VALUES(e_id,s_id,'new',detected_alerts);
 INSERT INTO public.audit_logs(establishment_id,user_id,action,entity_type,entity_id) VALUES(e_id,NULL,'submission_created','submission',s_id);
 RETURN s_id;
END;
$version$;
REVOKE ALL ON FUNCTION public.save_public_anamnesis(uuid,text,uuid,jsonb,jsonb,jsonb,jsonb,jsonb,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.save_public_anamnesis(uuid,text,uuid,jsonb,jsonb,jsonb,jsonb,jsonb,text) TO service_role;

CREATE OR REPLACE FUNCTION public.set_public_intake(p_host uuid,p_session uuid,p_studio uuid,p_enabled boolean)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $intake$
DECLARE studio_owner uuid;
BEGIN
 IF p_enabled IS NULL OR NOT EXISTS(SELECT 1 FROM public.host_email_challenges WHERE user_id=p_host AND session_id=p_session AND code_digest='native-otp' AND verified_until>now()) THEN RAISE EXCEPTION 'Unauthorized intake control'; END IF;
 SELECT owner_id INTO studio_owner FROM public.establishments WHERE id=p_studio FOR UPDATE;
 IF NOT FOUND THEN RETURN false; END IF;
 IF p_enabled AND (studio_owner=p_host OR NOT EXISTS(SELECT 1 FROM auth.users WHERE id=studio_owner AND email_confirmed_at IS NOT NULL) OR (SELECT count(DISTINCT p.slug) FROM public.procedures p WHERE p.establishment_id=p_studio AND p.active AND p.slug IN ('brow-lamination','lash-design') AND EXISTS(SELECT 1 FROM public.form_versions f WHERE f.establishment_id=p_studio AND f.procedure_id=p.id AND f.published))<>2) THEN RETURN false; END IF;
 UPDATE public.establishments SET public_intake_enabled=p_enabled WHERE id=p_studio;
 INSERT INTO public.audit_logs(establishment_id,user_id,action,entity_type,entity_id) VALUES(p_studio,p_host,CASE WHEN p_enabled THEN 'public_intake_enabled' ELSE 'public_intake_disabled' END,'establishment',p_studio);
 RETURN true;
END;
$intake$;
ALTER FUNCTION public.set_public_intake(uuid,uuid,uuid,boolean) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.set_public_intake(uuid,uuid,uuid,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.set_public_intake(uuid,uuid,uuid,boolean) TO service_role;

CREATE TABLE IF NOT EXISTS public.public_intake_attempts (
 bucket text PRIMARY KEY,
 window_start timestamptz NOT NULL,
 attempts integer NOT NULL CHECK(attempts>0)
);
ALTER TABLE public.public_intake_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.public_intake_attempts FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.public_intake_attempts TO service_role;
CREATE OR REPLACE FUNCTION public.reserve_public_intake_attempt(p_bucket text)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,pg_temp AS $rate$
DECLARE n integer; t timestamptz:=now();
BEGIN
 IF p_bucket IS NULL OR p_bucket !~ '^[0-9a-f]{64}$'
 THEN RETURN false; END IF;
 DELETE FROM public.public_intake_attempts WHERE window_start<t-interval '1 day';
 INSERT INTO public.public_intake_attempts(bucket,window_start,attempts) VALUES(p_bucket,t,1)
 ON CONFLICT(bucket) DO UPDATE SET window_start=CASE WHEN public_intake_attempts.window_start<=t-interval '10 minutes' THEN t ELSE public_intake_attempts.window_start END,
 attempts=CASE WHEN public_intake_attempts.window_start<=t-interval '10 minutes' THEN 1 ELSE LEAST(public_intake_attempts.attempts+1,1000000) END
 RETURNING attempts INTO n;
 RETURN n<=10;
END;
$rate$;
REVOKE ALL ON FUNCTION public.reserve_public_intake_attempt(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_public_intake_attempt(text) TO service_role;

COMMIT;
