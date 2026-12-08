import { createFileRoute } from "@tanstack/react-router";
import { CitaForm, validateCitaSearch } from "@/components/dientitos/CitaForm";
import { PageTitle } from "@/components/dientitos/Shell";

export const Route = createFileRoute("/paciente/agendar")({
  validateSearch: validateCitaSearch,
  head: () => ({
    meta: [
      { title: "Agendar cita — Consultorio Dientitos" },
      { name: "description", content: "Elige procedimiento, médico, fecha y hora para tu próxima cita." },
      { property: "og:title", content: "Agendar cita — Consultorio Dientitos" },
      { property: "og:description", content: "Elige procedimiento, médico, fecha y hora para tu próxima cita." },
    ],
  }),
  component: Agendar,
});

function Agendar() {
  const search = Route.useSearch();
  return (
    <>
      <PageTitle>{search.citaId ? "Modificar cita" : "Agendar cita"}</PageTitle>
      <CitaForm key={search.citaId ?? search.fecha ?? "nueva"} modo="paciente" search={search} />
    </>
  );
}
