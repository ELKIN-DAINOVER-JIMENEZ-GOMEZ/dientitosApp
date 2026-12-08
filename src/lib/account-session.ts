import { supabase } from "@/integrations/supabase/client";
import type { Usuario, Rol, Cita, Procedimiento } from "./dientitos";

export async function loadAccounts(): Promise<{ usuarios: Usuario[]; usuario: Usuario | null }> {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return { usuarios: [], usuario: null };
  const [{ data: profiles, error: pe }, { data: roles, error: re }] = await Promise.all([
    supabase.from("profiles").select("*"), supabase.from("user_roles").select("user_id,role"),
  ]);
  if (pe || re) throw new Error("Contacte al administrador.");
  const usuarios: Usuario[] = (profiles ?? []).map(p => ({ id: p.id, nombre: p.nombre, documento: p.documento, correo: p.correo, celular: p.celular, password: "", rol: (roles?.find(r => r.user_id === p.id)?.role ?? (p.dias ? "medico" : "paciente")) as Rol, activo: p.activo, notifCorreo: p.notif_correo, notifSms: p.notif_sms, ...(p.dias ? { dias: p.dias } : {}), ...(p.horario ? { horario: p.horario } : {}), ...(p.especialidad ? { especialidad: p.especialidad } : {}), ...(p.procedimientos ? { procedimientoIds: p.procedimientos.split(",").filter(Boolean) } : {}) }));
  return { usuarios, usuario: usuarios.find(u => u.id === user.id && u.activo) ?? null };
}
export async function loadCitasYProcedimientos(): Promise<{ citas: Cita[]; procedimientos: Procedimiento[] }> {
  const [{ data: procs, error: pe }, { data: citas, error: ce }] = await Promise.all([
    supabase.from("procedimientos").select("*").order("nombre"),
    supabase.from("citas").select("*"),
  ]);
  if (pe || ce) throw new Error("Contacte al administrador.");
  return {
    procedimientos: (procs ?? []).map(p => ({ id: p.id, nombre: p.nombre, duracion: p.duracion, costo: p.costo })),
    citas: (citas ?? []).map(c => ({ id: c.id, pacienteId: c.paciente_id, medicoId: c.medico_id, procedimientoId: c.procedimiento_id, fecha: c.fecha, hora: c.hora })),
  };
}
