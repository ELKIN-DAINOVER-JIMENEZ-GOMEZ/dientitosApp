import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PageTitle, Panel } from "@/components/dientitos/Shell";
import { useCancelarCita } from "@/components/dientitos/ProximasCitas";
import { esFutura, fechaLarga, normalize, ordenarCitas } from "@/lib/dientitos";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/admin/citas")({
  head: () => ({
    meta: [
      { title: "Todas las citas — Consultorio Dientitos" },
      { name: "description", content: "Listado completo de citas del consultorio." },
      { property: "og:title", content: "Todas las citas — Consultorio Dientitos" },
      { property: "og:description", content: "Listado completo de citas del consultorio." },
    ],
  }),
  component: TodasCitas,
});

function TodasCitas() {
  const { db } = useStore();
  const [q, setQ] = useState("");
  const { pedir, dialog } = useCancelarCita();
  const nombre = (id: string) => db.usuarios.find((u) => u.id === id)?.nombre ?? "—";
  const proc = (id: string) => db.procedimientos.find((p) => p.id === id)?.nombre ?? "—";

  const filas = [...db.citas].sort(ordenarCitas).filter((c) => {
    if (!q.trim()) return true;
    return normalize(`${fechaLarga(c.fecha)} ${c.hora} ${nombre(c.pacienteId)} ${proc(c.procedimientoId)} ${nombre(c.medicoId)}`).includes(normalize(q));
  });

  return (
    <>
      <PageTitle>Todas las citas</PageTitle>
      <Panel className="overflow-x-auto">
        <input
          className="field-input mb-4 max-w-sm"
          placeholder="Buscar por paciente, médico o procedimiento…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="text-xs font-bold text-ink">
            <tr>
              <th className="py-2 pr-3">Fecha</th>
              <th className="py-2 pr-3">Hora</th>
              <th className="py-2 pr-3">Paciente</th>
              <th className="py-2 pr-3">Procedimiento</th>
              <th className="py-2 pr-3">Médico</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {filas.length === 0 && (
              <tr><td colSpan={6} className="py-6 text-muted-foreground">No hay citas.</td></tr>
            )}
            {filas.map((c) => (
              <tr key={c.id} className="border-t border-border/70">
                <td className="py-2.5 pr-3 first-letter:uppercase">{fechaLarga(c.fecha)}</td>
                <td className="py-2.5 pr-3">{c.hora}</td>
                <td className="py-2.5 pr-3">{nombre(c.pacienteId)}</td>
                <td className="py-2.5 pr-3">{proc(c.procedimientoId)}</td>
                <td className="py-2.5 pr-3">{nombre(c.medicoId)}</td>
                <td className="py-2.5 text-right">
                  {esFutura(c) ? (
                    <Button size="sm" variant="danger" className="h-7 px-2 text-xs" onClick={() => pedir(c.id)}>Cancelar</Button>
                  ) : (
                    <span className="text-xs text-muted-foreground">Realizada</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
      {dialog}
    </>
  );
}
