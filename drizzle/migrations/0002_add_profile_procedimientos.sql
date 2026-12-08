ALTER TABLE public.profiles ADD COLUMN procedimientos text;
COMMENT ON COLUMN public.profiles.procedimientos IS 'IDs de procedimientos asignados al médico, separados por coma.';