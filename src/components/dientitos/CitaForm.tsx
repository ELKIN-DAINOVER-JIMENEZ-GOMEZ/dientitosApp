import { useNavigate } from "@tanstack/react-router";
import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";
import { fechaLarga, formatoCOP, horasDisponibles, toISODate } from "@/lib/dientitos";
import { Field, Panel } from "./Shell";

export interface CitaSearch {
  citaId?: string | undefined;
  fecha?: string | undefined;
  pacienteId?: string | undefined;
}

export const validateCitaSearch = (s: Record<string, unknown>): CitaSearch => {
  const citaId = s["citaId"];
  const fecha = s["fecha"];
  const pacienteId = s["pacienteId"];
  return {
    citaId: typeof citaId === "string" ? citaId : undefined,
    fecha: typeof fecha === "string" && /^\d{4}-\d{2}-\d{2}$/.test(fecha) ? fecha : undefined,
    pacienteId: typeof pacienteId === "string" ? pacienteId : undefined,
  };
};

export function CitaForm({ modo, search }: { modo: "paciente" | "medico"; search: CitaSearch }) {
  const { db, usuario, guardarCita } = useStore();
  const navigate = useNavigate();
  const existente = search.citaId ? db.citas.find((c) => c.id === search.citaId) : undefined;

  const pacientes = db.usuarios.filter((u) => u.rol === "paciente" && u.activo);
  const todosMedicos = db.usuarios.filter((u) => u.rol === "medico" && u.activo);

  const [pacienteId, setPacienteId] = useState(
    existente?.pacienteId ?? (modo === "paciente" ? usuario?.id ?? "" : search.pacienteId ?? ""),
  );
  const [procedimientoId, setProcedimientoId] = useState(existente?.procedimientoId ?? "");
  const [medicoId, setMedicoId] = useState(existente?.medicoId ?? (modo === "medico" ? usuario?.id ?? "" : ""));
  const [fecha, setFecha] = useState(existente?.fecha ?? search.fecha ?? "");
  const [hora, setHora] = useState(existente?.hora ?? "");
  const [error, setError] = useState<string | null>(null);

  const medico = todosMedicos.find((m) => m.id === medicoId);
  // CA-07.1/CA-07.2: filtrado cruzado médico ↔ procedimiento según lo asignado en "Médicos y horarios".
  const medicos = useMemo(() => {
    if (!procedimientoId) return [];
    return todosMedicos.filter((m) => m.procedimientoIds?.includes(procedimientoId));
  }, [todosMedicos, procedimientoId]);
  // La lista de procedimientos es siempre la misma; solo cambia la lista de médicos.
  const procedimientosVisibles = db.procedimientos;
  const horas = useMemo(() => horasDisponibles(medico?.horario), [medico?.horario]);
  const ocupadas = useMemo(
    () =>
      new Set(
        db.citas
          .filter((c) => c.id !== existente?.id && c.medicoId === medicoId && c.fecha === fecha)
          .map((c) => c.hora),
      ),
    [db.citas, medicoId, fecha, existente?.id],
  );

  const proc = db.procedimientos.find((p) => p.id === procedimientoId);
  const pac = db.usuarios.find((u) => u.id === pacienteId);
  const volver = () => (modo === "paciente" ? navigate({ to: "/paciente" }) : navigate({ to: "/medico" }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const r = await guardarCita({ id: existente?.id, pacienteId, medicoId, procedimientoId, fecha, hora });
    if (!r.ok) return setError(r.error);
    toast.success(existente ? "Cita modificada" : "Cita agendada", {
      description: "Se envió un recordatorio por correo y SMS.",
    });
    if (modo === "paciente") navigate({ to: "/paciente/citas" });
    else navigate({ to: "/medico" });
  };

  const clear = () => setError(null);

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
      <Panel>
        <form onSubmit={submit} className="space-y-4">
          {modo === "medico" && (
            <Field label="Paciente">
              <select className="field-input" value={pacienteId} onChange={(e) => { setPacienteId(e.target.value); clear(); }}>
                <option value="">Selecciona un paciente</option>
                {pacientes.map((p) => (
                  <option key={p.id} value={p.id}>{p.nombre}</option>
                ))}
              </select>
            </Field>
          )}
          <Field label="Procedimiento">
            <select className="field-input" value={procedimientoId} onChange={(e) => {
              const v = e.target.value;
              setProcedimientoId(v);
              if (medico && !medico.procedimientoIds?.includes(v)) { setMedicoId(""); setHora(""); }
              clear();
            }}>
              <option value="">Selecciona un procedimiento</option>
              {procedimientosVisibles.map((p) => (
                <option key={p.id} value={p.id}>{p.nombre} · {p.duracion} min</option>
              ))}
            </select>
          </Field>
          <Field label="Médico">
            <select className="field-input disabled:cursor-not-allowed disabled:opacity-50" disabled={!procedimientoId || medicos.length === 0} value={medicoId} onChange={(e) => {
              const v = e.target.value;
              setMedicoId(v);
              setHora("");
              clear();
            }}>
              <option value="">{!procedimientoId ? "Primero elige un procedimiento" : medicos.length === 0 ? "Ningún médico realiza este procedimiento" : "Selecciona un médico"}</option>
              {medicos.map((m) => (
                <option key={m.id} value={m.id}>{m.nombre} — {m.especialidad}</option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Fecha">
              <input
                type="date"
                className="field-input"
                min={toISODate(new Date())}
                value={fecha}
                onChange={(e) => { setFecha(e.target.value); clear(); }}
              />
            </Field>
            <Field label="Hora">
              <select className="field-input" value={hora} onChange={(e) => { setHora(e.target.value); clear(); }}>
                <option value="">--:--</option>
                {horas.map((h) => (
                  <option key={h} value={h} disabled={ocupadas.has(h)}>
                    {h}{ocupadas.has(h) ? " (ocupada)" : ""}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          {error && <p className="text-sm font-medium text-destructive">{error}</p>}
          <div className="flex gap-3 pt-2">
            <Button type="submit" variant="role" className="px-6">
              {existente ? "Guardar cambios" : "Confirmar"}
            </Button>
            <Button type="button" variant="gray" className="px-6" onClick={volver}>
              Cancelar
            </Button>
          </div>
        </form>
      </Panel>

      <Panel title="Detalle de la cita">
        <dl className="space-y-3 rounded-sm bg-role-soft p-4 text-sm">
          {[
            ["Procedimiento", proc?.nombre ?? "Elige un procedimiento"],
            ["Médico", medico?.nombre ?? "Elige un médico"],
            ["Fecha", fecha ? fechaLarga(fecha) : "Elige una fecha"],
            ["Hora", hora || "Elige una hora"],
            ["Costo", proc?.costo !== undefined ? formatoCOP(proc.costo) : "—"],
            ...(modo === "medico" ? [["Paciente", pac?.nombre ?? "Elige un paciente"]] : []),
          ].map(([k, v]) => (
            <div key={k} className="grid grid-cols-[7.5rem_1fr] gap-2">
              <dt className="font-bold">{k}</dt>
              <dd className="first-letter:uppercase text-foreground/80">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs text-muted-foreground">
          Revisa los datos antes de confirmar. Recibirás un recordatorio por correo o SMS.
        </p>
      </Panel>
    </div>
  );
}
