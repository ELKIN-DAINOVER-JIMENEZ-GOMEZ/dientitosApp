import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "./Shell";
import { cuentaSchema, fieldsFromError, errorInesperado, DIAS_TRABAJO, HORARIOS_TRABAJO, type CuentaData, type AccountResult } from "@/lib/account-rules";
import type { Rol } from "@/lib/dientitos";

export function AccountForm({ admin = false, initialRole = "paciente", onSubmit, onSuccess }: { admin?: boolean; initialRole?: Rol; onSubmit: (data: CuentaData) => Promise<AccountResult>; onSuccess: (result: AccountResult) => void }) {
  const [form, setForm] = useState({ nombre: "", documento: "", correo: "", celular: "", password: "", rol: initialRole, dias: "", horario: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form, value: string) => { setForm(f => ({ ...f, [k]: value })); setErrors(e => ({ ...e, [k]: "" })); setError(""); };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const parsed = cuentaSchema.safeParse(form);
    if (!parsed.success) { setErrors(fieldsFromError(parsed.error)); return; }
    setBusy(true);
    try {
      const result = await onSubmit(parsed.data);
      if (!result.ok) { setError(result.error); setErrors(result.fields ?? {}); return; }
      setForm({ nombre: "", documento: "", correo: "", celular: "", password: "", rol: initialRole, dias: "", horario: "" });
      setErrors({}); onSuccess(result);
    } catch { setError(errorInesperado(admin)); } finally { setBusy(false); }
  };
  const fields = [{ key: "nombre", label: "Nombre completo", type: "text", max: 50, auto: "name" }, { key: "documento", label: "Documento de identidad", type: "text", max: 10, auto: "off" }, { key: "correo", label: "Correo", type: "email", max: 254, auto: "email" }, { key: "celular", label: "Número de celular", type: "text", max: 10, auto: "tel" }, { key: "password", label: "Contraseña", type: "password", max: 20, auto: "new-password" }] as const;
  return <form noValidate onSubmit={submit} className="space-y-4">
    {fields.map(f => <Field key={f.key} label={f.label}>
      <input required className="field-input" name={f.key} type={f.type} maxLength={f.max} inputMode={f.key === "documento" || f.key === "celular" ? "numeric" : undefined} autoComplete={f.auto} value={form[f.key]} onChange={e => set(f.key, e.target.value)} aria-invalid={!!errors[f.key]} aria-describedby={errors[f.key] ? `error-${f.key}` : undefined} />
      {errors[f.key] && <p id={`error-${f.key}`} role="alert" className="mt-1 text-xs text-destructive">{errors[f.key]}</p>}
    </Field>)}
    {admin && <Field label="Rol"><select className="field-input" value={form.rol} onChange={e => set("rol", e.target.value)}><option value="paciente">Paciente</option><option value="medico">Médico</option><option value="admin">Administrador</option></select></Field>}
    {form.rol === "medico" && <>
      <Field label="Días de trabajo"><select required className="field-input" value={form.dias} onChange={e => set("dias", e.target.value)}><option value="">Selecciona los días</option>{DIAS_TRABAJO.map(d => <option key={d}>{d}</option>)}</select>{errors["dias"] && <p role="alert" className="mt-1 text-xs text-destructive">{errors["dias"]}</p>}</Field>
      <Field label="Horario"><select required className="field-input" value={form.horario} onChange={e => set("horario", e.target.value)}><option value="">Selecciona el horario</option>{HORARIOS_TRABAJO.map(h => <option key={h}>{h}</option>)}</select>{errors["horario"] && <p role="alert" className="mt-1 text-xs text-destructive">{errors["horario"]}</p>}</Field>
    </>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <Button type="submit" variant="role" disabled={busy} className="px-8">{busy ? "Guardando…" : admin ? "Crear" : "Crear cuenta"}</Button>
  </form>;
}