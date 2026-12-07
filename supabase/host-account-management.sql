BEGIN;
CREATE TABLE IF NOT EXISTS public.professional_activity_minutes(
 establishment_id uuid NOT NULL REFERENCES public.establishments(id) ON DELETE CASCADE,
 user_id uuid NOT NULL,
 minute_at timestamptz NOT NULL,
 PRIMARY KEY(establishment_id,user_id,minute_at)
);
ALTER TABLE public.professional_activity_minutes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.professional_activity_minutes FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,DELETE ON public.professional_activity_minutes TO service_role;
CREATE TABLE IF NOT EXISTS public.host_pending_transfers(
 establishment_id uuid PRIMARY KEY REFERENCES public.establishments(id) ON DELETE CASCADE,
 previous_owner uuid NOT NULL,
 new_owner uuid NOT NULL UNIQUE,
 created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.host_pending_transfers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.host_pending_transfers FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,DELETE ON public.host_pending_transfers TO service_role;
CREATE OR REPLACE FUNCTION public.finish_host_professional_transfer(p_host uuid,p_session uuid,p_studio uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $transfer$
DECLARE pending public.host_pending_transfers%ROWTYPE; verified_email text;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.host_email_challenges WHERE user_id=p_host AND session_id=p_session AND code_digest='native-otp' AND verified_until>now()) THEN RAISE EXCEPTION 'Unauthorized transfer'; END IF;
 SELECT * INTO pending FROM public.host_pending_transfers WHERE establishment_id=p_studio FOR UPDATE;
 IF NOT FOUND OR pending.previous_owner IS DISTINCT FROM p_host OR pending.new_owner=p_host THEN RETURN false; END IF;
 SELECT email INTO verified_email FROM auth.users WHERE id=pending.new_owner AND email_confirmed_at IS NOT NULL;
 IF verified_email IS NULL THEN RETURN false; END IF;
 UPDATE public.establishments SET owner_id=pending.new_owner WHERE id=p_studio AND owner_id=p_host;
 IF NOT FOUND THEN RETURN false; END IF;
 INSERT INTO public.audit_logs(establishment_id,user_id,action,entity_type,entity_id) VALUES(p_studio,p_host,'professional_owner_transferred','establishment',p_studio);
 DELETE FROM public.host_pending_transfers WHERE establishment_id=p_studio;
 RETURN true;
END;
$transfer$;
ALTER FUNCTION public.finish_host_professional_transfer(uuid,uuid,uuid) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.finish_host_professional_transfer(uuid,uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.finish_host_professional_transfer(uuid,uuid,uuid) TO service_role;
COMMIT;
