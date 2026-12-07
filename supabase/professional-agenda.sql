BEGIN;
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE TABLE IF NOT EXISTS public.professional_appointments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 establishment_id uuid NOT NULL REFERENCES public.establishments(id),
 client_name text NOT NULL CHECK(length(trim(client_name)) BETWEEN 1 AND 120),
 service_name text NOT NULL CHECK(length(trim(service_name)) BETWEEN 1 AND 120),
 starts_at timestamptz NOT NULL,
 ends_at timestamptz NOT NULL,
 status text NOT NULL DEFAULT 'scheduled' CHECK(status IN ('scheduled','confirmed','completed','cancelled','no_show')),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK(ends_at>starts_at AND ends_at-starts_at<=interval '12 hours'),
 CONSTRAINT appointment_no_overlap EXCLUDE USING gist (establishment_id WITH =,tstzrange(starts_at,ends_at,'[)') WITH &&) WHERE(status IN ('scheduled','confirmed','completed','no_show'))
);
CREATE INDEX IF NOT EXISTS professional_appointments_studio_start ON public.professional_appointments(establishment_id,starts_at);
ALTER TABLE public.professional_appointments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.professional_appointments FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE ON public.professional_appointments TO authenticated;
DROP POLICY IF EXISTS agenda_owner_read ON public.professional_appointments;
CREATE POLICY agenda_owner_read ON public.professional_appointments FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.establishments e WHERE e.id=establishment_id AND e.owner_id=auth.uid()));
DROP POLICY IF EXISTS agenda_owner_insert ON public.professional_appointments;
CREATE POLICY agenda_owner_insert ON public.professional_appointments FOR INSERT TO authenticated WITH CHECK(EXISTS(SELECT 1 FROM public.establishments e WHERE e.id=establishment_id AND e.owner_id=auth.uid()));
DROP POLICY IF EXISTS agenda_owner_update ON public.professional_appointments;
CREATE POLICY agenda_owner_update ON public.professional_appointments FOR UPDATE TO authenticated USING(EXISTS(SELECT 1 FROM public.establishments e WHERE e.id=establishment_id AND e.owner_id=auth.uid())) WITH CHECK(EXISTS(SELECT 1 FROM public.establishments e WHERE e.id=establishment_id AND e.owner_id=auth.uid()));
COMMIT;
