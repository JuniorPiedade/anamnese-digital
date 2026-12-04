BEGIN;
CREATE OR REPLACE FUNCTION public.reserve_host_otp_attempt(p_user uuid,p_session uuid)
RETURNS timestamptz LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $host$
DECLARE issued timestamptz;
BEGIN
 UPDATE public.host_email_challenges SET attempts=attempts+1
 WHERE user_id=p_user AND session_id=p_session AND code_digest='native-otp' AND expires_at>now() AND attempts<5 AND verified_until IS NULL
 RETURNING issued_at INTO issued;
 RETURN issued;
END;
$host$;
CREATE OR REPLACE FUNCTION public.complete_host_otp(p_user uuid,p_session uuid,p_issued timestamptz)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $host$
BEGIN
 UPDATE public.host_email_challenges SET verified_until=now()+interval '4 hours'
 WHERE user_id=p_user AND session_id=p_session AND issued_at=p_issued AND code_digest='native-otp' AND expires_at>now() AND attempts BETWEEN 1 AND 5 AND verified_until IS NULL;
 RETURN FOUND;
END;
$host$;
REVOKE ALL ON FUNCTION public.reserve_host_otp_attempt(uuid,uuid) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.complete_host_otp(uuid,uuid,timestamptz) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_host_otp_attempt(uuid,uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.complete_host_otp(uuid,uuid,timestamptz) TO service_role;
-- The old custom-code verifier must not accept the native OTP sentinel.
REVOKE EXECUTE ON FUNCTION public.verify_host_email(uuid,uuid,text) FROM service_role;
COMMIT;
