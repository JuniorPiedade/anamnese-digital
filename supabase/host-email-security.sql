BEGIN;
CREATE TABLE IF NOT EXISTS public.host_email_challenges (
 user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 session_id uuid NOT NULL,
 code_digest text NOT NULL,
 issued_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL,
 attempts integer NOT NULL DEFAULT 0,
 verified_until timestamptz
);
ALTER TABLE public.host_email_challenges ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.host_email_challenges FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.host_email_challenges TO service_role;
CREATE OR REPLACE FUNCTION public.issue_host_email(p_user uuid,p_session uuid,p_digest text)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $host$
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended('host-email:'||p_user::text,0));
 IF EXISTS(SELECT 1 FROM public.host_email_challenges WHERE user_id=p_user AND issued_at>now()-interval '60 seconds') THEN RETURN false; END IF;
 INSERT INTO public.host_email_challenges(user_id,session_id,code_digest,issued_at,expires_at,attempts,verified_until)
 VALUES(p_user,p_session,p_digest,now(),now()+interval '5 minutes',0,NULL)
 ON CONFLICT(user_id) DO UPDATE SET session_id=EXCLUDED.session_id,code_digest=EXCLUDED.code_digest,issued_at=EXCLUDED.issued_at,expires_at=EXCLUDED.expires_at,attempts=0,verified_until=NULL;
 RETURN true;
END;
$host$;
CREATE OR REPLACE FUNCTION public.verify_host_email(p_user uuid,p_session uuid,p_digest text)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $host$
DECLARE matched boolean;
BEGIN
 UPDATE public.host_email_challenges SET attempts=attempts+1,
 verified_until=CASE WHEN code_digest=p_digest THEN now()+interval '4 hours' ELSE NULL END
 WHERE user_id=p_user AND session_id=p_session AND expires_at>now() AND attempts<5 AND verified_until IS NULL
 RETURNING code_digest=p_digest INTO matched;
 RETURN COALESCE(matched,false);
END;
$host$;
REVOKE ALL ON FUNCTION public.issue_host_email(uuid,uuid,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.verify_host_email(uuid,uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.issue_host_email(uuid,uuid,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.verify_host_email(uuid,uuid,text) TO service_role;
COMMIT;
