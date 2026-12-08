import { createFileRoute } from "@tanstack/react-router";
import { CuentaView } from "@/components/dientitos/CuentaView";

export const Route = createFileRoute("/medico/cuenta")({
  head: () => ({
    meta: [
      { title: "Cuenta del médico — Consultorio Dientitos" },
      { name: "description", content: "Actualiza tus datos, recordatorios y contraseña." },
      { property: "og:title", content: "Cuenta del médico — Consultorio Dientitos" },
      { property: "og:description", content: "Actualiza tus datos, recordatorios y contraseña." },
    ],
  }),
  component: () => <CuentaView titulo="Cuenta" />,
});
