import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/components/dientitos/LoginPage";

export const Route = createFileRoute("/login/paciente")({
  head: () => ({
    meta: [
      { title: "Ingreso pacientes — Consultorio Dientitos" },
      { name: "description", content: "Inicia sesión como paciente para ver y agendar tus citas." },
      { property: "og:title", content: "Ingreso pacientes — Consultorio Dientitos" },
      { property: "og:description", content: "Inicia sesión como paciente para ver y agendar tus citas." },
    ],
  }),
  component: () => <LoginPage rol="paciente" />,
});
