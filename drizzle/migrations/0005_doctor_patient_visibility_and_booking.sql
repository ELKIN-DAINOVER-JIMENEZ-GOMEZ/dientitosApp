ALTER POLICY profile_access ON public.profiles TO authenticated USING (
  id = auth.uid()
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
  OR (public.has_role(auth.uid(), 'medico'::public.app_role) AND public.has_role(profiles.id, 'paciente'::public.app_role))
  OR public.has_role(profiles.id, 'medico'::public.app_role)
);
ALTER POLICY citas_ins ON public.citas TO authenticated WITH CHECK (
  (paciente_id = auth.uid() AND public.has_role(auth.uid(), 'paciente'::public.app_role))
  OR (
    public.has_role(auth.uid(), 'medico'::public.app_role)
    AND public.has_role(paciente_id, 'paciente'::public.app_role)
    AND public.has_role(medico_id, 'medico'::public.app_role)
    AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = paciente_id AND p.activo)
    AND EXISTS (SELECT 1 FROM public.profiles m WHERE m.id = medico_id AND m.activo AND procedimiento_id = ANY(string_to_array(m.procedimientos, ',')))
  )
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
);
ALTER POLICY citas_upd ON public.citas TO authenticated WITH CHECK (
  (paciente_id = auth.uid() AND public.has_role(auth.uid(), 'paciente'::public.app_role))
  OR (
    public.has_role(auth.uid(), 'medico'::public.app_role)
    AND public.has_role(paciente_id, 'paciente'::public.app_role)
    AND public.has_role(medico_id, 'medico'::public.app_role)
    AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = paciente_id AND p.activo)
    AND EXISTS (SELECT 1 FROM public.profiles m WHERE m.id = medico_id AND m.activo AND procedimiento_id = ANY(string_to_array(m.procedimientos, ',')))
  )
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
);