-- Run in SQL Editor as postgres. All synthetic writes are rolled back.
BEGIN;
DO $check$
DECLARE
 e uuid; p record; v record; s uuid; replay uuid; tok uuid; n integer:=0;
 q jsonb; a jsonb; sig text; initial_count bigint;
BEGIN
 SELECT id INTO e FROM public.establishments WHERE portal_slug='emilly-rodrigues' AND public_intake_enabled=false FOR UPDATE;
 IF e IS NULL THEN RAISE EXCEPTION 'Expected disabled Emilly portal'; END IF;
 IF EXISTS(SELECT 1 FROM public.establishments WHERE id=e AND owner_id='798a2524-ce50-43d6-9ad3-eeadbd426254'::uuid) THEN RAISE EXCEPTION 'Independent account required'; END IF;
 IF has_column_privilege('authenticated','public.establishments','public_intake_enabled','UPDATE') OR has_column_privilege('anon','public.establishments','public_intake_enabled','UPDATE') THEN RAISE EXCEPTION 'Unsafe activation permissions'; END IF;
 IF has_function_privilege('anon','public.save_public_anamnesis(uuid,text,uuid,jsonb,jsonb,jsonb,jsonb,jsonb,text)','EXECUTE') OR has_function_privilege('authenticated','public.save_public_anamnesis(uuid,text,uuid,jsonb,jsonb,jsonb,jsonb,jsonb,text)','EXECUTE') THEN RAISE EXCEPTION 'Unsafe RPC permissions'; END IF;
 SELECT count(*) INTO initial_count FROM public.submissions WHERE establishment_id=e;
 -- Reuse an existing fictional signature if present; otherwise use synthetic PNG fixture.
 sig:='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aR1sAAAAASUVORK5CYII=';
 BEGIN
 UPDATE public.establishments SET public_intake_enabled=true WHERE id=e;
 FOR p IN SELECT id,slug FROM public.procedures WHERE establishment_id=e AND active AND slug IN ('brow-lamination','lash-design') LOOP
 SELECT id,questions,terms INTO v FROM public.form_versions WHERE establishment_id=e AND procedure_id=p.id AND published ORDER BY version DESC LIMIT 1;
 IF NOT FOUND THEN RAISE EXCEPTION 'Missing published form: %',p.slug; END IF;
 IF jsonb_typeof(v.questions) IS DISTINCT FROM 'array' OR jsonb_array_length(v.questions)=0 THEN RAISE EXCEPTION 'Invalid questions: %',p.slug; END IF;
 IF (SELECT count(*) FROM jsonb_array_elements(v.questions))<>(SELECT count(DISTINCT x->>'id') FROM jsonb_array_elements(v.questions) x) THEN RAISE EXCEPTION 'Duplicate or missing question IDs: %',p.slug; END IF;
 a:='{}'::jsonb;
 FOR q IN SELECT value FROM jsonb_array_elements(v.questions) LOOP
 a:=a||jsonb_build_object(q->>'id',CASE WHEN q->>'type'='text' THEN 'Teste' ELSE 'Não' END);
 END LOOP;
 tok:=gen_random_uuid();
 s:=public.save_public_anamnesis(e,p.slug,tok,'{"first":"Teste","last":"Ficticio","birth":"1990-01-01","phone":"00000000000"}'::jsonb,a,v.questions,v.terms,jsonb_build_object('test',false,'accepted',true,'expected_form_version',v.id,'privacy',jsonb_build_object('accepted',true,'simulation',false,'version','diagnostic-only')),sig);
 replay:=public.save_public_anamnesis(e,p.slug,tok,'{"first":"Teste","last":"Ficticio","birth":"1990-01-01","phone":"00000000000"}'::jsonb,a,v.questions,v.terms,jsonb_build_object('test',false,'accepted',true,'expected_form_version',v.id,'privacy',jsonb_build_object('accepted',true,'simulation',false,'version','diagnostic-only')),sig);
 IF s IS NULL OR replay IS DISTINCT FROM s OR NOT EXISTS(SELECT 1 FROM public.submissions WHERE id=s AND establishment_id=e AND answers @> a AND form_version_id=v.id) OR NOT EXISTS(SELECT 1 FROM public.test_signatures WHERE submission_id=s AND establishment_id=e AND png_data=sig) OR NOT EXISTS(SELECT 1 FROM public.submission_reviews WHERE submission_id=s AND establishment_id=e) THEN RAISE EXCEPTION 'Persistence or replay failed: %',p.slug; END IF;
 n:=n+1;
 END LOOP;
 IF n<>2 OR (SELECT count(*) FROM public.submissions WHERE establishment_id=e)<>initial_count+2 THEN RAISE EXCEPTION 'Unexpected diagnostic record count'; END IF;
 RAISE SQLSTATE 'Z0001' USING MESSAGE='Rollback diagnostic writes';
 EXCEPTION WHEN SQLSTATE 'Z0001' THEN NULL;
 END;
 IF (SELECT public_intake_enabled FROM public.establishments WHERE id=e) OR (SELECT count(*) FROM public.submissions WHERE establishment_id=e)<>initial_count THEN RAISE EXCEPTION 'Diagnostic rollback failed'; END IF;
END;
$check$;
ROLLBACK;
SELECT 'OK: both published procedures, persistence, replay and rollback' AS diagnostic;
