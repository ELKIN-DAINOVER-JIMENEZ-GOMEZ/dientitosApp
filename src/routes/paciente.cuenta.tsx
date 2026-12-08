import { createFileRoute } from "@tanstack/react-router";
import { CuentaView } from "@/components/dientitos/CuentaView";

export const Route = createFileRoute("/paciente/cuenta")({
  head: () => ({
    meta: [
      { title: "Mi cuenta — Consultorio Dientitos" },
      { name: "description", content: "Actualiza tus datos personales, recordatorios y contraseña." },
      { property: "og:title", content: "Mi cuenta — Consultorio Dientitos" },
      { property: "og:description", content: "Actualiza tus datos personales, recordatorios y contraseña." },
    ],
  }),
  component: () => <CuentaView titulo="Mi cuenta" />,
});
