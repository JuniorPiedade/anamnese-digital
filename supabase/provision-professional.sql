BEGIN;
CREATE OR REPLACE FUNCTION public.provision_professional(p_host uuid,p_session uuid,p_owner uuid,p_name text,p_professional text,p_email text,p_slug text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $provision$
DECLARE studio uuid;
BEGIN
 IF p_host IS NULL OR p_session IS NULL OR p_owner=p_host OR NOT EXISTS(SELECT 1 FROM public.host_email_challenges WHERE user_id=p_host AND session_id=p_session AND code_digest='native-otp' AND verified_until>now()) THEN RAISE EXCEPTION 'Unauthorized provisioning'; END IF;
 IF p_owner IS NULL OR NOT EXISTS(SELECT 1 FROM auth.users WHERE id=p_owner AND lower(email)=lower(p_email)) THEN RAISE EXCEPTION 'Invalid account'; END IF;
 IF coalesce(length(trim(p_name)),0) NOT BETWEEN 2 AND 120 OR coalesce(length(trim(p_professional)),0) NOT BETWEEN 2 AND 120 OR coalesce(length(p_slug),0) NOT BETWEEN 3 AND 63 OR p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' THEN RAISE EXCEPTION 'Invalid establishment'; END IF;
 INSERT INTO public.establishments(owner_id,name,professional_name,email,portal_slug) VALUES(p_owner,trim(p_name),trim(p_professional),p_email,p_slug) RETURNING id INTO studio;
 INSERT INTO public.theme_settings(establishment_id) VALUES(studio);
 INSERT INTO public.procedures(establishment_id,name,slug,description,active) VALUES
 (studio,'Lash Design','lash-design','Extensão e embelezamento de cílios.',true),
 (studio,'Brow Lamination','brow-lamination','Alinhamento e modelagem das sobrancelhas.',true);
 INSERT INTO public.audit_logs(establishment_id,user_id,action,entity_type,entity_id) VALUES(studio,p_host,'professional_created','establishment',studio);
 RETURN studio;
END;
$provision$;
ALTER FUNCTION public.provision_professional(uuid,uuid,uuid,text,text,text,text) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.provision_professional(uuid,uuid,uuid,text,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.provision_professional(uuid,uuid,uuid,text,text,text,text) TO service_role;
COMMIT;
