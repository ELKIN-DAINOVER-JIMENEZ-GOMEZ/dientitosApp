import { createFileRoute } from "@tanstack/react-router";
import { CitaForm, validateCitaSearch } from "@/components/dientitos/CitaForm";
import { PageTitle } from "@/components/dientitos/Shell";

export const Route = createFileRoute("/medico/programar")({
  validateSearch: validateCitaSearch,
  head: () => ({
    meta: [
      { title: "Programar cita — Consultorio Dientitos" },
      { name: "description", content: "Programa una cita para un paciente eligiendo procedimiento, fecha y hora." },
      { property: "og:title", content: "Programar cita — Consultorio Dientitos" },
      { property: "og:description", content: "Programa una cita para un paciente eligiendo procedimiento, fecha y hora." },
    ],
  }),
  component: Programar,
});

function Programar() {
  const search = Route.useSearch();
  return (
    <>
      <PageTitle>{search.citaId ? "Modificar cita" : "Programar cita"}</PageTitle>
      <CitaForm key={search.citaId ?? search.pacienteId ?? "nueva"} modo="medico" search={search} />
    </>
  );
}
