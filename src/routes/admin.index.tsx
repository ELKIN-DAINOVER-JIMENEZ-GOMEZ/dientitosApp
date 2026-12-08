import { createFileRoute, Link } from "@tanstack/react-router";
import { PageTitle } from "@/components/dientitos/Shell";
import { esFutura } from "@/lib/dientitos";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [
      { title: "Panel admin — Consultorio Dientitos" },
      { name: "description", content: "Resumen de citas, médicos, pacientes y procedimientos del consultorio." },
      { property: "og:title", content: "Panel admin — Consultorio Dientitos" },
      { property: "og:description", content: "Resumen de citas, médicos, pacientes y procedimientos del consultorio." },
    ],
  }),
  component: Resumen,
});

function Resumen() {
  const { db } = useStore();
  const stats = [
    { value: db.citas.filter((c) => esFutura(c)).length, label: "Citas programadas", to: "/admin/citas" },
    { value: db.usuarios.filter((u) => u.rol === "medico" && u.activo).length, label: "Médicos activos", to: "/admin/medicos" },
    { value: db.usuarios.filter((u) => u.rol === "paciente").length, label: "Pacientes registrados", to: "/admin/usuarios" },
    { value: db.procedimientos.length, label: "Procedimientos ofrecidos", to: "/admin/procedimientos" },
  ] as const;

  return (
    <>
      <PageTitle>Panel admin</PageTitle>
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Link
            key={s.label}
            to={s.to}
            className="rounded-sm bg-panel px-5 py-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="font-display text-4xl text-foreground">{s.value}</div>
            <div className="mt-2 font-nav text-sm font-bold">{s.label}</div>
          </Link>
        ))}
      </div>
    </>
  );
}
