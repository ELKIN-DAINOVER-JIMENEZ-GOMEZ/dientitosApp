CREATE TABLE public.procedimientos (id text PRIMARY KEY, nombre text NOT NULL, duracion integer NOT NULL, costo integer NOT NULL DEFAULT 0);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.procedimientos TO authenticated;
GRANT ALL ON public.procedimientos TO service_role;
ALTER TABLE public.procedimientos ENABLE ROW LEVEL SECURITY;
CREATE POLICY proc_read ON public.procedimientos FOR SELECT TO authenticated USING (true);
CREATE POLICY proc_admin_ins ON public.procedimientos FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(),'admin'));
CREATE POLICY proc_admin_upd ON public.procedimientos FOR UPDATE TO authenticated USING (has_role(auth.uid(),'admin'));
CREATE POLICY proc_admin_del ON public.procedimientos FOR DELETE TO authenticated USING (has_role(auth.uid(),'admin'));
INSERT INTO public.procedimientos VALUES
('p-limpieza','Limpieza dental',30,80000),('p-valoracion','Valoración general',30,50000),('p-ortodoncia','Ortodoncia',45,250000),('p-blanqueamiento','Blanqueamiento',60,350000),('p-extraccion','Extracción',40,180000);

CREATE TABLE public.citas (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), paciente_id uuid NOT NULL, medico_id uuid NOT NULL, procedimiento_id text NOT NULL REFERENCES public.procedimientos(id) ON DELETE CASCADE, fecha text NOT NULL, hora text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (medico_id, fecha, hora));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.citas TO authenticated;
GRANT ALL ON public.citas TO service_role;
ALTER TABLE public.citas ENABLE ROW LEVEL SECURITY;
CREATE POLICY citas_read ON public.citas FOR SELECT TO authenticated USING (paciente_id = auth.uid() OR medico_id = auth.uid() OR has_role(auth.uid(),'admin'));
CREATE POLICY citas_ins ON public.citas FOR INSERT TO authenticated WITH CHECK ((paciente_id = auth.uid() AND has_role(auth.uid(),'paciente')) OR (medico_id = auth.uid() AND has_role(auth.uid(),'medico')) OR has_role(auth.uid(),'admin'));
CREATE POLICY citas_upd ON public.citas FOR UPDATE TO authenticated USING (paciente_id = auth.uid() OR medico_id = auth.uid() OR has_role(auth.uid(),'admin')) WITH CHECK ((paciente_id = auth.uid() AND has_role(auth.uid(),'paciente')) OR (medico_id = auth.uid() AND has_role(auth.uid(),'medico')) OR has_role(auth.uid(),'admin'));
CREATE POLICY citas_del ON public.citas FOR DELETE TO authenticated USING (paciente_id = auth.uid() OR medico_id = auth.uid() OR has_role(auth.uid(),'admin'));

CREATE OR REPLACE FUNCTION public.horas_ocupadas(_medico uuid, _fecha text, _excluir uuid DEFAULT NULL)
RETURNS SETOF text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT hora FROM public.citas WHERE medico_id = _medico AND fecha = _fecha AND (_excluir IS NULL OR id <> _excluir)
$$;
REVOKE EXECUTE ON FUNCTION public.horas_ocupadas(uuid,text,uuid) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.horas_ocupadas(uuid,text,uuid) TO authenticated;