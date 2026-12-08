import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/components/dientitos/LoginPage";

export const Route = createFileRoute("/login/medico")({
  head: () => ({
    meta: [
      { title: "Ingreso médicos — Consultorio Dientitos" },
      { name: "description", content: "Inicia sesión como médico para gestionar tu agenda y pacientes." },
      { property: "og:title", content: "Ingreso médicos — Consultorio Dientitos" },
      { property: "og:description", content: "Inicia sesión como médico para gestionar tu agenda y pacientes." },
    ],
  }),
  component: () => <LoginPage rol="medico" />,
});
