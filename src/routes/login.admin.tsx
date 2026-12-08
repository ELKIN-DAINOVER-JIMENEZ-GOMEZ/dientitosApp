import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/components/dientitos/LoginPage";

export const Route = createFileRoute("/login/admin")({
  head: () => ({
    meta: [
      { title: "Ingreso administradores — Consultorio Dientitos" },
      { name: "description", content: "Inicia sesión como administrador para gestionar citas, médicos y usuarios." },
      { property: "og:title", content: "Ingreso administradores — Consultorio Dientitos" },
      { property: "og:description", content: "Inicia sesión como administrador para gestionar citas, médicos y usuarios." },
    ],
  }),
  component: () => <LoginPage rol="admin" />,
});
