import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageTitle, Panel } from "@/components/dientitos/Shell";
import { useCancelarCita, MSG_24H } from "@/components/dientitos/ProximasCitas";
import { esFutura, fechaLarga, normalize, ordenarCitas, puedeCancelar } from "@/lib/dientitos";
import { toast } from "sonner";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/paciente/citas")({
  head: () => ({
    meta: [
      { title: "Mis citas — Consultorio Dientitos" },
      { name: "description", content: "Busca, modifica o cancela tus citas odontológicas." },
      { property: "og:title", content: "Mis citas — Consultorio Dientitos" },
      { property: "og:description", content: "Busca, modifica o cancela tus citas odontológicas." },
    ],
  }),
  component: MisCitas,
});

function MisCitas() {
  const { db, usuario } = useStore();
  const [q, setQ] = useState("");
  const { pedir, dialog } = useCancelarCita();

  const filas = db.citas
    .filter((c) => c.pacienteId === usuario!.id)
    .sort(ordenarCitas)
    .map((c) => ({
      c,
      proc: db.procedimientos.find((p) => p.id === c.procedimientoId)?.nombre ?? "—",
      med: db.usuarios.find((u) => u.id === c.medicoId)?.nombre ?? "—",
      futura: esFutura(c),
    }))
    .filter((f) => {
      if (!q.trim()) return true;
      const t = normalize(`${fechaLarga(f.c.fecha)} ${f.c.hora} ${f.proc} ${f.med}`);
      return t.includes(normalize(q));
    });

  return (
    <>
      <PageTitle>Mis citas</PageTitle>
      <Panel className="mx-auto max-w-4xl">
        <label className="block">
          <span className="mb-1 block text-xs font-bold">Buscar</span>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              className="field-input pl-9"
              placeholder="Procedimiento, médico o fecha…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
        </label>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="font-nav text-[15px] font-bold">
              <tr>
                <th className="py-2 pr-3">Fecha</th>
                <th className="py-2 pr-3">Hora</th>
                <th className="py-2 pr-3">Procedimiento</th>
                <th className="py-2 pr-3">Médico</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {filas.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 font-bold">
                    {q ? "No hay citas que coincidan." : "No hay citas aún."}
                  </td>
                </tr>
              )}
              {filas.map(({ c, proc, med, futura }) => (
                <tr key={c.id} className={cn("border-t border-border/70", !futura && "text-muted-foreground")}>
                  <td className="py-2.5 pr-3 first-letter:uppercase">{fechaLarga(c.fecha)}</td>
                  <td className="py-2.5 pr-3">{c.hora}</td>
                  <td className="py-2.5 pr-3">{proc}</td>
                  <td className="py-2.5 pr-3">{med}</td>
                  <td className="py-2.5 text-right">
                    {futura ? (
                      <div className="flex justify-end gap-1">
                        <Button asChild size="sm" variant="soft" className="h-7 px-2 text-xs">
                          <Link to="/paciente/agendar" search={{ citaId: c.id }}>Modificar</Link>
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          className="h-7 px-2 text-xs"
                          disabled={!puedeCancelar(c)}
                          title={puedeCancelar(c) ? undefined : MSG_24H}
                          onClick={() => (puedeCancelar(c) ? pedir(c.id) : toast.error(MSG_24H))}
                        >
                          Cancelar
                        </Button>
                      </div>
                    ) : (
                      <span className="text-xs">Realizada</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex justify-end">
          <Button asChild variant="role">
            <Link to="/paciente/agendar" search={{}}>Agendar cita</Link>
          </Button>
        </div>
      </Panel>
      {dialog}
    </>
  );
}
