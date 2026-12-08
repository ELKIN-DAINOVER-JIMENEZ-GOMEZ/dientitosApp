import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, PageTitle, Panel } from "@/components/dientitos/Shell";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/medicos")({
  head: () => ({
    meta: [
      { title: "Médicos y horarios — Consultorio Dientitos" },
      { name: "description", content: "Asigna especialidad, días de trabajo y horario a los médicos del consultorio." },
      { property: "og:title", content: "Médicos y horarios — Consultorio Dientitos" },
      { property: "og:description", content: "Asigna especialidad, días de trabajo y horario a los médicos del consultorio." },
    ],
  }),
  component: Medicos,
});

function Medicos() {
  const { db, actualizarUsuario } = useStore();
  const medicos = db.usuarios.filter((u) => u.rol === "medico");
  const [medicoId, setMedicoId] = useState("");
  const [form, setForm] = useState({ especialidad: "", dias: "", horario: "" });
  const [procIds, setProcIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const elegir = (id: string) => {
    setMedicoId(id);
    const m = medicos.find((x) => x.id === id);
    setForm({ especialidad: m?.especialidad ?? "", dias: m?.dias ?? "", horario: m?.horario ?? "" });
    setProcIds(m?.procedimientoIds ?? []);
    setError(null);
  };
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => { setForm((f) => ({ ...f, [k]: e.target.value })); setError(null); };
  const toggleProc = (id: string) => { setProcIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id])); setError(null); };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!medicoId) return setError("Selecciona un médico.");
    const v = { especialidad: form.especialidad.trim(), dias: form.dias.trim(), horario: form.horario.trim() };
    if (!v.especialidad || !v.dias || !v.horario) return setError("Escribe la especialidad, los días y el horario.");
    setBusy(true);
    const r = await actualizarUsuario(medicoId, { ...v, procedimientoIds: procIds });
    setBusy(false);
    if (!r.ok) return setError(r.error);
    toast.success("Médico actualizado");
  };

  return (
    <>
      <PageTitle>Médicos y horarios</PageTitle>
      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Panel className="overflow-x-auto">
          <table className="w-full min-w-[540px] text-left text-sm">
            <thead className="text-xs font-bold text-ink">
              <tr>
                <th className="py-2 pr-3">Nombre</th>
                <th className="py-2 pr-3">Especialidad</th>
                <th className="py-2 pr-3">Días</th>
                <th className="py-2 pr-3">Horario</th>
              </tr>
            </thead>
            <tbody>
              {medicos.length === 0 && <tr><td colSpan={4} className="py-6 text-muted-foreground">No hay médicos. Créalos en la pestaña Usuarios.</td></tr>}
              {medicos.map((m) => (
                <tr key={m.id} onClick={() => elegir(m.id)} className={cn("cursor-pointer border-t border-border/70", medicoId === m.id && "bg-role-soft")}>
                  <td className="py-2.5 pr-3">{m.nombre}</td>
                  <td className="py-2.5 pr-3">{m.especialidad ?? "—"}</td>
                  <td className="py-2.5 pr-3">{m.dias ?? "—"}</td>
                  <td className="py-2.5 pr-3">{m.horario ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
        <Panel title="Asignar a médico">
          <form noValidate onSubmit={submit} className="space-y-4">
            <Field label="Médico">
              <select className="field-input" value={medicoId} onChange={(e) => elegir(e.target.value)}>
                <option value="">Selecciona un médico</option>
                {medicos.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}
              </select>
            </Field>
            <Field label="Especialidad"><input className="field-input" maxLength={60} placeholder="Ortodoncia" value={form.especialidad} onChange={set("especialidad")} disabled={!medicoId} /></Field>
            <Field label="Días de trabajo"><input className="field-input" maxLength={60} placeholder="Lunes a viernes" value={form.dias} onChange={set("dias")} disabled={!medicoId} /></Field>
            <Field label="Horario"><input className="field-input" maxLength={60} placeholder="8:00 a 16:00" value={form.horario} onChange={set("horario")} disabled={!medicoId} /></Field>
            <Field label="Procedimientos que atiende">
              <div className="space-y-1.5 rounded-sm border border-border/70 p-3">
                {db.procedimientos.length === 0 && <p className="text-xs text-muted-foreground">No hay procedimientos. Créalos en la pestaña Procedimientos.</p>}
                {db.procedimientos.map((p) => (
                  <label key={p.id} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" className="size-4 accent-current" checked={procIds.includes(p.id)} onChange={() => toggleProc(p.id)} disabled={!medicoId} />
                    {p.nombre}
                  </label>
                ))}
              </div>
            </Field>
            {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
            <Button type="submit" variant="role" disabled={busy || !medicoId} className="px-6">{busy ? "Guardando…" : "Guardar"}</Button>
          </form>
        </Panel>
      </div>
    </>
  );
}
