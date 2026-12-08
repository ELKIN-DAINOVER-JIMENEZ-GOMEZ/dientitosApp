import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { PageTitle, Panel } from "@/components/dientitos/Shell";
import { esFutura, fechaLarga, ordenarCitas } from "@/lib/dientitos";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/medico/pacientes")({
  head: () => ({
    meta: [
      { title: "Mis pacientes — Consultorio Dientitos" },
      { name: "description", content: "Pacientes del médico con sus citas y opción de programar nuevas." },
      { property: "og:title", content: "Mis pacientes — Consultorio Dientitos" },
      { property: "og:description", content: "Pacientes del médico con sus citas y opción de programar nuevas." },
    ],
  }),
  component: Pacientes,
});

function Pacientes() {
  const { db, usuario } = useStore();
  const pacientes = db.usuarios.filter((u) => u.rol === "paciente" && u.activo);

  return (
    <>
      <PageTitle>Mis pacientes</PageTitle>
      <Panel className="mx-auto max-w-4xl overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="font-nav text-[15px] font-bold">
            <tr>
              <th className="py-2 pr-3">Paciente</th>
              <th className="py-2 pr-3">Citas</th>
              <th className="py-2 pr-3">Próxima cita</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {pacientes.map((p) => {
              const citas = db.citas.filter((c) => c.pacienteId === p.id && c.medicoId === usuario!.id);
              const prox = citas.filter((c) => esFutura(c)).sort(ordenarCitas)[0];
              return (
                <tr key={p.id} className="border-t border-border/70">
                  <td className="py-2.5 pr-3">{p.nombre}</td>
                  <td className="py-2.5 pr-3">{citas.length}</td>
                  <td className="py-2.5 pr-3 first-letter:uppercase">{prox ? `${fechaLarga(prox.fecha)} · ${prox.hora}` : "—"}</td>
                  <td className="py-2.5 text-right">
                    <Button asChild size="sm" variant="soft">
                      <Link to="/medico/programar" search={{ pacienteId: p.id }}>Programar cita</Link>
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Panel>
    </>
  );
}
