import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { cuentaSchema, registroSchema, loginSchema, passwordSchema, fieldsFromError, errorInesperado, PASSWORD_REQUISITOS, type AccountResult } from "./account-rules";

function publicClient(url: string, key: string) {
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: (input, init) => {
    const h = new Headers(init?.headers);
    if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
    h.set("apikey", key);
    return fetch(input, { ...init, headers: h });
  } } });
}

function mensajeRegistroDesdeSupabase(code?: string, message?: string) {
  if (code === "user_already_exists" || code === "email_exists") return "Ya existe una cuenta con ese correo.";
  if (code === "signup_disabled") return "El registro está deshabilitado en Supabase. Activa Email sign-ups en Authentication > Sign In / Providers.";
  if (code === "email_address_invalid") return "El correo ingresado no es válido.";
  if (code === "email_not_confirmed") return "Debes confirmar tu correo antes de iniciar sesión.";
  if (code === "over_email_send_rate_limit") return "Se alcanzó el límite de envío de correos. Intenta de nuevo en unos minutos.";
  if (code === "request_timeout") return "La solicitud tardó demasiado. Intenta nuevamente.";
  if (process.env["NODE_ENV"] !== "production" && message) return `No se pudo completar el registro: ${message}`;
  return errorInesperado();
}

export const registerPatient = createServerFn({ method: "POST" }).validator((v: unknown) => v).handler(async ({ data }): Promise<AccountResult> => {
  const parsed = registroSchema.safeParse(data);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Revisa los datos.", fields: fieldsFromError(parsed.error) };
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const key = `signup:${getRequestHeader("cf-connecting-ip") ?? "local"}`;
    const { data: allowed, error: rateError } = await supabaseAdmin.rpc("allow_login_attempt", { k: key });
    if (rateError) return { ok: false, error: errorInesperado() };
    if (!allowed) return { ok: false, error: "Demasiados intentos. Intenta de nuevo en 15 minutos." };
    const { data: existing, error: lookupError } = await supabaseAdmin.from("profiles").select("id").eq("documento", parsed.data.documento).maybeSingle();
    if (lookupError) return { ok: false, error: errorInesperado() };
    if (existing) return { ok: false, error: "Esta cédula ya se encuentra registrada.", fields: { documento: "Esta cédula ya se encuentra registrada." } };
    const url = process.env["SUPABASE_URL"];
    const apiKey = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !apiKey) return { ok: false, error: errorInesperado() };
    const client = publicClient(url, apiKey);
    const { nombre, documento, celular, correo, password } = parsed.data;
    const origin = getRequestHeader("origin");
    const { data: signup, error } = await client.auth.signUp({ email: correo, password, options: { data: { nombre, documento, celular }, ...(origin ? { emailRedirectTo: origin } : {}) } });
    if (error?.code === "weak_password") return { ok: false, error: `${PASSWORD_REQUISITOS} Evita contraseñas comunes o fáciles de adivinar.`, fields: { password: `${PASSWORD_REQUISITOS} Evita contraseñas comunes o fáciles de adivinar.` } };
    if (error) return { ok: false, error: mensajeRegistroDesdeSupabase(error.code, error.message), ...(error.code === "user_already_exists" || error.code === "email_exists" ? { fields: { correo: "Ya existe una cuenta con ese correo." } } : {}) };
    if (signup.user?.identities?.length === 0) return { ok: false, error: "Ya existe una cuenta con ese correo." };
    return { ok: true, confirmar: !signup.session };
  } catch { return { ok: false, error: errorInesperado() }; }
});

export const signInAccount = createServerFn({ method: "POST" }).validator((v: unknown) => v).handler(async ({ data }) => {
  const parsed = loginSchema.safeParse(data);
  if (!parsed.success) return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Revisa los datos." };
  const wrong = { ok: false as const, error: "Credenciales incorrectas. Revisa tus datos e intenta de nuevo." };
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { identificador, password, rol } = parsed.data;
    const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${getRequestHeader("cf-connecting-ip") ?? "local"}:${identificador.toLowerCase()}`));
    const k = Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, "0")).join("");
    const { data: allowed, error: rateError } = await supabaseAdmin.rpc("allow_login_attempt", { k });
    if (rateError) return { ok: false as const, error: errorInesperado(rol === "admin") };
    if (!allowed) return { ok: false as const, error: "Demasiados intentos. Intenta de nuevo en 15 minutos." };
    // Resolve documents privately: no anonymous email lookup endpoint.
    const { data: profile, error: lookupError } = await supabaseAdmin.from("profiles").select("id,correo,activo").eq(identificador.includes("@") ? "correo" : "documento", identificador.toLowerCase()).maybeSingle();
    if (lookupError) return { ok: false as const, error: errorInesperado(rol === "admin") };
    const url = process.env["SUPABASE_URL"], apiKey = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !apiKey) return { ok: false as const, error: errorInesperado(rol === "admin") };
    const client = publicClient(url, apiKey);
    const { data: auth, error } = await client.auth.signInWithPassword({ email: profile?.correo ?? "unknown@dientitos.invalid", password });
    if (error || !auth.session || !profile?.activo) return wrong;
    const { data: role, error: roleError } = await supabaseAdmin.from("user_roles").select("role").eq("user_id", auth.user.id).single();
    if (roleError) return { ok: false as const, error: errorInesperado(rol === "admin") };
    if (role.role !== rol) return wrong;
    return { ok: true as const, session: { access_token: auth.session.access_token, refresh_token: auth.session.refresh_token } };
  } catch { return { ok: false as const, error: errorInesperado(parsed.data.rol === "admin") }; }
});

export const createAccount = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).validator((v: unknown) => v).handler(async ({ data, context }): Promise<AccountResult> => {
  const { data: permitted } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (!permitted) return { ok: false, error: "Solo un administrador puede crear cuentas." };
  const parsed = cuentaSchema.safeParse(data);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Revisa los datos.", fields: fieldsFromError(parsed.error) };
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const v = parsed.data;
    const { data: exists, error: lookupError } = await context.supabase.from("profiles").select("id").eq("documento", v.documento).maybeSingle();
    if (lookupError) return { ok: false, error: errorInesperado(true) };
    if (exists) return { ok: false, error: "Esta cédula ya se encuentra registrada.", fields: { documento: "Esta cédula ya se encuentra registrada." } };
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({ email: v.correo, password: v.password, email_confirm: true, user_metadata: { nombre: v.nombre, documento: v.documento, celular: v.celular, ...(v.rol === "medico" ? { dias: v.dias, horario: v.horario } : {}) } });
    if (error?.code === "weak_password") return { ok: false, error: `${PASSWORD_REQUISITOS} Evita contraseñas comunes o fáciles de adivinar.`, fields: { password: `${PASSWORD_REQUISITOS} Evita contraseñas comunes o fáciles de adivinar.` } };
    if (error || !created.user) return { ok: false, error: error?.code === "email_exists" ? "Ya existe una cuenta con ese correo." : errorInesperado(true) };
    const { error: roleError } = await supabaseAdmin.from("user_roles").update({ role: v.rol }).eq("user_id", created.user.id);
    if (roleError) { await supabaseAdmin.auth.admin.deleteUser(created.user.id); return { ok: false, error: errorInesperado(true) }; }
    return { ok: true };
  } catch { return { ok: false, error: errorInesperado(true) }; }
});

const texto = (max: number) => z.string().trim().min(1, "Este campo es requerido.").max(max);
export const modifyAccount = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).validator(z.object({ id: z.string().uuid(), patch: z.object({ nombre: registroSchema.shape.nombre.optional(), documento: registroSchema.shape.documento.optional(), correo: registroSchema.shape.correo.optional(), celular: registroSchema.shape.celular.optional(), rol: z.enum(["paciente", "medico", "admin"]).optional(), activo: z.boolean().optional(), notifCorreo: z.boolean().optional(), notifSms: z.boolean().optional(), especialidad: texto(60).optional(), dias: texto(60).optional(), horario: texto(60).optional(), password: passwordSchema.optional(), procedimientos: z.array(z.string().max(40)).max(50).optional() }).strict() })).handler(async ({ data, context }): Promise<AccountResult> => {
  const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  const p = data.patch;
  const adminOnly = [p.activo, p.dias, p.horario, p.especialidad, p.documento, p.correo, p.rol, p.password, p.procedimientos].some(v => v !== undefined);
  if (!isAdmin && (data.id !== context.userId || adminOnly)) return { ok: false, error: "No tienes permiso para realizar esta operación." };
  if (data.id === context.userId && (p.rol !== undefined && p.rol !== "admin" || p.activo === false)) return { ok: false, error: "No puedes cambiar tu propio rol ni desactivar tu cuenta." };
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (p.documento) {
      const { data: dup, error: de } = await supabaseAdmin.from("profiles").select("id").eq("documento", p.documento).neq("id", data.id).maybeSingle();
      if (de) return { ok: false, error: errorInesperado(!!isAdmin) };
      if (dup) return { ok: false, error: "Esta cédula ya se encuentra registrada.", fields: { documento: "Esta cédula ya se encuentra registrada." } };
    }
    if (p.correo) {
      const { error: ee } = await supabaseAdmin.auth.admin.updateUserById(data.id, { email: p.correo, email_confirm: true });
      if (ee) return { ok: false, error: ee.code === "email_exists" ? "Ya existe una cuenta con ese correo." : errorInesperado(!!isAdmin), ...(ee.code === "email_exists" ? { fields: { correo: "Ya existe una cuenta con ese correo." } } : {}) };
    }
    if (p.rol) {
      const { error: re } = await supabaseAdmin.from("user_roles").update({ role: p.rol }).eq("user_id", data.id);
      if (re) return { ok: false, error: errorInesperado(!!isAdmin) };
    }
    if (p.password) {
      const { error: pe } = await supabaseAdmin.auth.admin.updateUserById(data.id, { password: p.password });
      if (pe?.code === "weak_password") return { ok: false, error: `${PASSWORD_REQUISITOS} Evita contraseñas comunes o fáciles de adivinar.`, fields: { password: `${PASSWORD_REQUISITOS} Evita contraseñas comunes o fáciles de adivinar.` } };
      if (pe) return { ok: false, error: errorInesperado(!!isAdmin) };
    }
    const update: Record<string, unknown> = {};
    for (const k of ["nombre", "documento", "correo", "celular", "activo", "especialidad", "dias", "horario"] as const) if (p[k] !== undefined) update[k] = p[k];
    if (p.procedimientos !== undefined) update["procedimientos"] = p.procedimientos.join(",");
    if (p.notifCorreo !== undefined) update["notif_correo"] = p.notifCorreo;
    if (p.notifSms !== undefined) update["notif_sms"] = p.notifSms;
    if (Object.keys(update).length === 0) return { ok: true };
    const { error } = await supabaseAdmin.from("profiles").update(update as never).eq("id", data.id);
    return error ? { ok: false, error: errorInesperado(!!isAdmin) } : { ok: true };
  } catch { return { ok: false, error: errorInesperado(!!isAdmin) }; }
});
export const deleteAccount = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).validator(z.object({ id: z.string().uuid() })).handler(async ({ data, context }): Promise<AccountResult> => {
  const { data: permitted } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (!permitted || data.id === context.userId) return { ok: false, error: "No tienes permiso para eliminar esta cuenta." };
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.auth.admin.deleteUser(data.id);
  return error ? { ok: false, error: errorInesperado(true) } : { ok: true };
});