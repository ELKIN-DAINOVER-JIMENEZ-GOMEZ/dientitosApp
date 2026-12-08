import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { CitasDelDia } from "@/components/dientitos/CitasDelDia";
import { MonthCalendar } from "@/components/dientitos/MonthCalendar";
import { ProximasCitas } from "@/components/dientitos/ProximasCitas";
import { PageTitle, StatCard } from "@/components/dientitos/Shell";
import { esFutura, fechaCorta, ordenarCitas } from "@/lib/dientitos";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/medico/")({
  head: () => ({
    meta: [
      { title: "Mi agenda — Consultorio Dientitos" },
      { name: "description", content: "Agenda del médico: citas programadas, calendario y próximas citas." },
      { property: "og:title", content: "Mi agenda — Consultorio Dientitos" },
      { property: "og:description", content: "Agenda del médico: citas programadas, calendario y próximas citas." },
    ],
  }),
  component: Agenda,
});

function Agenda() {
  const { db, usuario } = useStore();
  const [diaSel, setDiaSel] = useState<string | null>(null);
  const mias = db.citas.filter((c) => c.medicoId === usuario!.id && esFutura(c)).sort(ordenarCitas);
  const recordatorios = db.notificaciones.filter((n) => n.userId === usuario!.id && !n.leida).length;

  return (
    <>
      <PageTitle>Mi agenda, {usuario!.nombre}</PageTitle>
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard value={mias.length} label="Citas programadas" />
        <StatCard value={mias[0] ? fechaCorta(mias[0].fecha) : "-"} label="Próxima cita" />
        <StatCard value={recordatorios} label="Recordatorios activos" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-4">
          <MonthCalendar marcadas={new Set(mias.map((c) => c.fecha))} onSelect={(fecha) => setDiaSel(fecha)} />
          <CitasDelDia fecha={diaSel} citas={mias} modo="medico" />
        </div>
        <ProximasCitas citas={mias} modo="medico" />
      </div>
    </>
  );
}
