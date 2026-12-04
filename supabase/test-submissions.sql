BEGIN;
-- Restricted, authenticated test flow. No anonymous submission permission.
CREATE TABLE IF NOT EXISTS public.test_signatures (
 submission_id uuid PRIMARY KEY,
 establishment_id uuid NOT NULL,
 png_data text NOT NULL CHECK (length(png_data) <= 400000 AND png_data LIKE 'data:image/png;base64,%'),
 FOREIGN KEY (establishment_id,submission_id) REFERENCES public.submissions(establishment_id,id) ON DELETE CASCADE
);
ALTER TABLE public.test_signatures ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.test_signatures FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.test_signatures TO authenticated;
GRANT ALL ON public.test_signatures TO service_role;
DROP POLICY IF EXISTS owner_read ON public.test_signatures;
CREATE POLICY owner_read ON public.test_signatures FOR SELECT TO authenticated USING (EXISTS(SELECT 1 FROM public.establishments e WHERE e.id=establishment_id AND e.owner_id=auth.uid()));

CREATE OR REPLACE FUNCTION public.save_test_anamnesis(p_owner uuid,p_slug text,p_token uuid,p_identity jsonb,p_answers jsonb,p_questions jsonb,p_terms jsonb,p_consents jsonb,p_png text)
RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE
 e_id uuid; p_id uuid; v_id uuid; c_id uuid; s_id uuid; existing_questions jsonb; existing_terms jsonb; next_version integer;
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
 SELECT id,questions,terms INTO v_id,existing_questions,existing_terms FROM public.form_versions WHERE procedure_id=p_id AND published=true ORDER BY version DESC LIMIT 1;
 IF v_id IS NULL THEN
  SELECT COALESCE(MAX(version),0)+1 INTO next_version FROM public.form_versions WHERE procedure_id=p_id;
  INSERT INTO public.form_versions(establishment_id,procedure_id,version,questions,terms,published) VALUES(e_id,p_id,next_version,p_questions,p_terms,true) RETURNING id INTO v_id;
 ELSIF existing_questions IS DISTINCT FROM p_questions OR existing_terms IS DISTINCT FROM p_terms THEN
  RAISE EXCEPTION 'Published version does not match test form';
 END IF;
 INSERT INTO public.clients(establishment_id,first_name,last_name,birth_date,phone) VALUES(e_id,'Teste',p_identity->>'last',(p_identity->>'birth')::date,'00000000000') RETURNING id INTO c_id;
 INSERT INTO public.submissions(establishment_id,client_id,procedure_id,form_version_id,submission_token,answers,questions_snapshot,terms_snapshot,consent_records,signed_at) VALUES(e_id,c_id,p_id,v_id,p_token,p_answers,p_questions,p_terms,p_consents,now()) RETURNING id INTO s_id;
 INSERT INTO public.test_signatures(submission_id,establishment_id,png_data) VALUES(s_id,e_id,p_png);
 INSERT INTO public.submission_reviews(establishment_id,submission_id,status) VALUES(e_id,s_id,'new');
 INSERT INTO public.audit_logs(establishment_id,user_id,action,entity_type,entity_id) VALUES(e_id,p_owner,'test_submission_created','submission',s_id);
 RETURN s_id;
END;
$$;
REVOKE ALL ON FUNCTION public.save_test_anamnesis(uuid,text,uuid,jsonb,jsonb,jsonb,jsonb,jsonb,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.save_test_anamnesis(uuid,text,uuid,jsonb,jsonb,jsonb,jsonb,jsonb,text) TO service_role;
COMMIT;
