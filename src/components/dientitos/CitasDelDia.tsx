import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { fechaLarga, ordenarCitas, type Cita } from "@/lib/dientitos";
import { useStore } from "@/lib/store";

/** CA-06.3: lista las citas del día seleccionado en el calendario. */
export function CitasDelDia({ fecha, citas, modo }: { fecha: string | null; citas: Cita[]; modo: "paciente" | "medico" }) {
  const { db } = useStore();
  if (!fecha) return null;
  const delDia = citas.filter((c) => c.fecha === fecha).sort(ordenarCitas);
  return (
    <div className="rounded-sm bg-panel p-4 shadow-sm">
      <h3 className="mb-3 font-nav text-base font-bold first-letter:uppercase text-ink">Citas del {fechaLarga(fecha)}</h3>
      {delDia.length === 0 && <p className="text-sm text-muted-foreground">No hay citas este día.</p>}
      <ul className="space-y-2">
        {delDia.map((c) => {
          const proc = db.procedimientos.find((p) => p.id === c.procedimientoId);
          const otro = db.usuarios.find((u) => u.id === (modo === "medico" ? c.pacienteId : c.medicoId));
          return (
            <li key={c.id} className="rounded-sm bg-role-soft px-3 py-2 text-xs">
              <p className="font-bold text-foreground">{proc?.nombre} · {c.hora}</p>
              <p className="text-muted-foreground">{modo === "medico" ? `Paciente: ${otro?.nombre}` : `Médico: ${otro?.nombre}`}</p>
            </li>
          );
        })}
      </ul>
      {modo === "paciente" && (
        <Button asChild variant="role" size="sm" className="mt-3">
          <Link to="/paciente/agendar" search={{ fecha }}>Agendar este día</Link>
        </Button>
      )}
    </div>
  );
}
