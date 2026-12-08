import { createFileRoute } from "@tanstack/react-router";
import { NotificacionesView } from "@/components/dientitos/NotificacionesView";

export const Route = createFileRoute("/paciente/notificaciones")({
  head: () => ({
    meta: [
      { title: "Notificaciones — Consultorio Dientitos" },
      { name: "description", content: "Tus recordatorios de citas por correo y SMS." },
      { property: "og:title", content: "Notificaciones — Consultorio Dientitos" },
      { property: "og:description", content: "Tus recordatorios de citas por correo y SMS." },
    ],
  }),
  component: NotificacionesView,
});
