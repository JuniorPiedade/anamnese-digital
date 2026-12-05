BEGIN;
ALTER TABLE public.establishments ADD COLUMN IF NOT EXISTS portal_slug text;
DO $migration$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='establishments_portal_slug_format' AND conrelid='public.establishments'::regclass) THEN
  ALTER TABLE public.establishments ADD CONSTRAINT establishments_portal_slug_format CHECK (portal_slug IS NULL OR (length(portal_slug) BETWEEN 3 AND 63 AND portal_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'));
 END IF;
END;
$migration$;
CREATE UNIQUE INDEX IF NOT EXISTS establishments_portal_slug_unique ON public.establishments(portal_slug) WHERE portal_slug IS NOT NULL;
UPDATE public.establishments SET portal_slug='emilly-rodrigues'
WHERE portal_slug IS NULL AND lower(trim(professional_name))='emilly rodrigues'
AND (SELECT count(*) FROM public.establishments WHERE lower(trim(professional_name))='emilly rodrigues')=1
AND NOT EXISTS (SELECT 1 FROM public.establishments WHERE portal_slug='emilly-rodrigues');
COMMIT;
