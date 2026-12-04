BEGIN;
CREATE OR REPLACE FUNCTION public.save_test_anamnesis(p_owner uuid,p_slug text,p_token uuid,p_identity jsonb,p_answers jsonb,p_questions jsonb,p_terms jsonb,p_consents jsonb,p_png text)
RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $version$
DECLARE
 e_id uuid; p_id uuid; v_id uuid; c_id uuid; s_id uuid; existing_questions jsonb; existing_terms jsonb; next_version integer; detected_alerts jsonb;
BEGIN
 IF p_identity->>'first' IS DISTINCT FROM 'Teste' OR p_identity->>'phone' IS DISTINCT FROM '00000000000' OR p_consents->>'test' IS DISTINCT FROM 'true' OR p_consents->>'accepted' IS DISTINCT FROM 'true' THEN
  RAISE EXCEPTION 'Only fictional test submissions are accepted';
 END IF;
 SELECT id INTO e_id FROM public.establishments WHERE owner_id=p_owner ORDER BY created_at,id LIMIT 1;
 IF e_id IS NULL THEN RAISE EXCEPTION 'Unauthorized studio'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(p_token::text,0));
 SELECT id INTO s_id FROM public.submissions WHERE submission_token=p_token AND establishment_id=e_id;
 IF s_id IS NOT NULL THEN RETURN s_id; END IF;
 SELECT id INTO p_id FROM public.procedures WHERE establishment_id=e_id AND slug=p_slug AND active=true FOR UPDATE;
 IF p_id IS NULL THEN RAISE EXCEPTION 'Procedure unavailable'; END IF;
 SELECT id,questions,terms INTO v_id,existing_questions,existing_terms FROM public.form_versions WHERE establishment_id=e_id AND procedure_id=p_id AND published=true ORDER BY version DESC LIMIT 1;
 IF NOT (p_consents ? 'expected_form_version') OR (p_consents->>'expected_form_version') IS DISTINCT FROM v_id::text THEN
  RAISE EXCEPTION 'Published version changed';
 END IF;
 IF v_id IS NULL THEN
  SELECT COALESCE(MAX(version),0)+1 INTO next_version FROM public.form_versions WHERE procedure_id=p_id;
  INSERT INTO public.form_versions(establishment_id,procedure_id,version,questions,terms,published) VALUES(e_id,p_id,next_version,p_questions,p_terms,true) RETURNING id INTO v_id;
 ELSIF existing_questions IS DISTINCT FROM p_questions OR existing_terms IS DISTINCT FROM p_terms THEN
  RAISE EXCEPTION 'Published version does not match test form';
 END IF;
 INSERT INTO public.clients(establishment_id,first_name,last_name,birth_date,phone) VALUES(e_id,'Teste',p_identity->>'last',(p_identity->>'birth')::date,'00000000000') RETURNING id INTO c_id;
 INSERT INTO public.submissions(establishment_id,client_id,procedure_id,form_version_id,submission_token,answers,questions_snapshot,terms_snapshot,consent_records,signed_at) VALUES(e_id,c_id,p_id,v_id,p_token,p_answers,p_questions,p_terms,p_consents,now()) RETURNING id INTO s_id;
 INSERT INTO public.test_signatures(submission_id,establishment_id,png_data) VALUES(s_id,e_id,p_png);
 SELECT COALESCE(jsonb_agg(rule || jsonb_build_object('label',q->>'label') ORDER BY CASE rule->>'severity' WHEN 'critical' THEN 1 WHEN 'moderate' THEN 2 ELSE 3 END),'[]'::jsonb) INTO detected_alerts
 FROM public.form_versions fv
 CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(fv.alert_rules)='array' THEN fv.alert_rules ELSE '[]'::jsonb END) rule
 CROSS JOIN LATERAL jsonb_array_elements(fv.questions) q
 WHERE fv.id=v_id AND fv.establishment_id=e_id AND q->>'id'=rule->>'questionId' AND COALESCE(q->>'type','')<>'text' AND p_answers->>(rule->>'questionId')=rule->>'answer' AND rule->>'answer' IN ('Sim','Não') AND rule->>'severity' IN ('critical','moderate','info');
 INSERT INTO public.submission_reviews(establishment_id,submission_id,status,alerts) VALUES(e_id,s_id,'new',detected_alerts);
 INSERT INTO public.audit_logs(establishment_id,user_id,action,entity_type,entity_id) VALUES(e_id,p_owner,'test_submission_created','submission',s_id);
 RETURN s_id;
END;
$version$;
REVOKE ALL ON FUNCTION public.save_test_anamnesis(uuid,text,uuid,jsonb,jsonb,jsonb,jsonb,jsonb,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.save_test_anamnesis(uuid,text,uuid,jsonb,jsonb,jsonb,jsonb,jsonb,text) TO service_role;

CREATE OR REPLACE FUNCTION public.save_form_version(p_owner uuid,p_studio uuid,p_procedure uuid,p_questions jsonb,p_terms jsonb,p_rules jsonb,p_publish boolean)
RETURNS integer LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $version$
DECLARE next_version integer;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.establishments WHERE id=p_studio AND owner_id=p_owner) THEN RAISE EXCEPTION 'Unauthorized studio'; END IF;
 PERFORM 1 FROM public.procedures WHERE id=p_procedure AND establishment_id=p_studio AND active=true FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Procedure unavailable'; END IF;
 IF jsonb_typeof(p_questions) IS DISTINCT FROM 'array' OR jsonb_array_length(p_questions) NOT BETWEEN 1 AND 80 OR jsonb_typeof(p_rules) IS DISTINCT FROM 'array' OR jsonb_array_length(p_rules)>160 OR COALESCE(length(p_terms->>'text'),0) NOT BETWEEN 1 AND 12000 OR p_publish IS NULL THEN RAISE EXCEPTION 'Invalid form'; END IF;
 SELECT COALESCE(MAX(version),0)+1 INTO next_version FROM public.form_versions WHERE establishment_id=p_studio AND procedure_id=p_procedure;
 INSERT INTO public.form_versions(establishment_id,procedure_id,version,questions,terms,alert_rules,published) VALUES(p_studio,p_procedure,next_version,p_questions,p_terms,p_rules,p_publish);
 RETURN next_version;
END;
$version$;
REVOKE ALL ON FUNCTION public.save_form_version(uuid,uuid,uuid,jsonb,jsonb,jsonb,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.save_form_version(uuid,uuid,uuid,jsonb,jsonb,jsonb,boolean) TO service_role;

COMMIT;
