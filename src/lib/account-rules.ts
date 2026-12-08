import { z } from "zod";

export const DIAS_TRABAJO = ["Lun-Vie", "Lun-Sáb", "Mar-Sáb", "Lun-Mié-Vie", "Mar-Jue"] as const;
export const HORARIOS_TRABAJO = ["8:00-16:00", "9:00-17:00", "10:00-18:00", "8:00-12:00", "13:00-17:00"] as const;
export const nombreSchema = z.string().trim().min(11, "El nombre debe tener mínimo 11 caracteres.").max(50, "El nombre debe tener máximo 50 caracteres.").regex(/^[\p{L} ]+$/u, "El nombre solo acepta letras y espacios.");
export const documentoSchema = z.string().regex(/^\d{7,10}$/, "El documento debe contener entre 7 y 10 números.");
export const celularSchema = z.string().regex(/^\d{7,10}$/, "El celular debe contener entre 7 y 10 números.");
export const correoSchema = z.string().trim().max(254).regex(/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/, "Ingresa un correo con formato xxx@xxx.xxx.").transform(v => v.toLowerCase());
export const PASSWORD_REQUISITOS = "La contraseña no cumple los requisitos: debe tener entre 6 y 20 caracteres y solo puede contener letras, números y los caracteres . - _ ! # $ % & @.";
export const passwordSchema = z.string().min(6, PASSWORD_REQUISITOS).max(20, PASSWORD_REQUISITOS).regex(/^[\p{L}\d.\-_!#$%&@]+$/u, PASSWORD_REQUISITOS);
export const registroSchema = z.object({ nombre: nombreSchema, documento: documentoSchema, correo: correoSchema, celular: celularSchema, password: passwordSchema });
export const cuentaSchema = registroSchema.extend({ rol: z.enum(["paciente", "medico", "admin"]), dias: z.string().optional(), horario: z.string().optional() }).superRefine((v, ctx) => {
  if (v.rol !== "medico") return;
  if (!DIAS_TRABAJO.some(d => d === v.dias)) ctx.addIssue({ code: "custom", path: ["dias"], message: "Selecciona los días de trabajo." });
  if (!HORARIOS_TRABAJO.some(h => h === v.horario)) ctx.addIssue({ code: "custom", path: ["horario"], message: "Selecciona el horario de trabajo." });
});
export const loginSchema = z.object({ identificador: z.string().trim().refine(v => documentoSchema.safeParse(v).success || correoSchema.safeParse(v).success, "Ingresa un documento de 7 a 10 números o un correo válido."), password: z.string().min(1, "Ingresa tu contraseña.").max(128), rol: z.enum(["paciente", "medico", "admin"]) });
export type RegistroData = z.infer<typeof registroSchema>;
export type CuentaData = z.infer<typeof cuentaSchema>;
export type AccountResult = { ok: true; confirmar?: boolean } | { ok: false; error: string; fields?: Record<string, string> };
export const fieldsFromError = (e: z.ZodError) => Object.fromEntries(e.issues.map(i => [String(i.path[0]), i.message]));
export const errorInesperado = (admin = false) => admin ? "No se pudo completar la operación. Contacta al desarrollador: 300-300-3030." : "No se pudo completar la operación; contacte al administrador.";