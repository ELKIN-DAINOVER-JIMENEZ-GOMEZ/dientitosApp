import { createFileRoute } from "@tanstack/react-router";
import { NotificacionesView } from "@/components/dientitos/NotificacionesView";

export const Route = createFileRoute("/medico/notificaciones")({
  head: () => ({
    meta: [
      { title: "Notificaciones del médico — Consultorio Dientitos" },
      { name: "description", content: "Avisos de nuevas citas, cambios y cancelaciones." },
      { property: "og:title", content: "Notificaciones del médico — Consultorio Dientitos" },
      { property: "og:description", content: "Avisos de nuevas citas, cambios y cancelaciones." },
    ],
  }),
  component: NotificacionesView,
});
