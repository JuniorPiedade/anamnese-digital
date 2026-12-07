BEGIN;
CREATE OR REPLACE FUNCTION public.delete_test_anamnesis(p_owner uuid,p_studio uuid,p_submission uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,pg_temp AS $delete_test$
DECLARE c_id uuid;
BEGIN
 PERFORM 1 FROM public.establishments WHERE id=p_studio AND owner_id=p_owner FOR UPDATE;
 IF NOT FOUND THEN RETURN false; END IF;
 SELECT client_id INTO c_id FROM public.submissions WHERE id=p_submission AND establishment_id=p_studio AND consent_records->'test'='true'::jsonb FOR UPDATE;
 IF NOT FOUND THEN RETURN false; END IF;
 DELETE FROM public.test_signatures WHERE submission_id=p_submission AND establishment_id=p_studio;
 DELETE FROM public.submission_reviews WHERE submission_id=p_submission AND establishment_id=p_studio;
 DELETE FROM public.trichological_assessments WHERE submission_id=p_submission AND establishment_id=p_studio;
 DELETE FROM public.procedure_records WHERE submission_id=p_submission AND establishment_id=p_studio;
 DELETE FROM public.submissions WHERE id=p_submission AND establishment_id=p_studio AND consent_records->'test'='true'::jsonb;
 IF NOT FOUND THEN RAISE EXCEPTION 'Test deletion failed'; END IF;
 DELETE FROM public.clients c WHERE c.id=c_id AND c.establishment_id=p_studio AND c.first_name='Teste' AND c.last_name='Ficticio' AND c.phone='00000000000' AND NOT EXISTS(SELECT 1 FROM public.submissions s WHERE s.client_id=c.id);
 INSERT INTO public.audit_logs(establishment_id,user_id,action,entity_type,entity_id) VALUES(p_studio,p_owner,'test_submission_deleted','submission',p_submission);
 RETURN true;
END;
$delete_test$;
REVOKE ALL ON FUNCTION public.delete_test_anamnesis(uuid,uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.delete_test_anamnesis(uuid,uuid,uuid) TO service_role;
COMMIT;
