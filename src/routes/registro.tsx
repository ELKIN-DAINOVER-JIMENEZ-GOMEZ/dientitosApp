import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PublicHeader, SiteFooter } from "@/components/dientitos/Shell";
import { AccountForm } from "@/components/dientitos/AccountForm";
import { Hero } from "@/components/dientitos/Hero";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/registro")({
  head: () => ({
    meta: [
      { title: "Crea tu cuenta — Consultorio Dientitos" },
      { name: "description", content: "Regístrate como paciente en Consultorio Dientitos y agenda tus citas en línea." },
      { property: "og:title", content: "Crea tu cuenta — Consultorio Dientitos" },
      { property: "og:description", content: "Regístrate como paciente en Consultorio Dientitos y agenda tus citas en línea." },
    ],
  }),
  component: Registro,
});

function Registro() {
  const { registrar } = useStore();
  const navigate = useNavigate();

  return (
    <div className="theme-paciente flex min-h-screen flex-col bg-background">
      <PublicHeader
        action={
          <Button asChild variant="role" size="sm" className="px-4">
            <Link to="/login/paciente">Iniciar sesión</Link>
          </Button>
        }
      />
      <main className="grid w-full flex-1 md:grid-cols-[minmax(300px,1fr)_2.3fr]">
        <div className="flex flex-col justify-center gap-4 bg-background px-6 py-8">
          <h1 className="text-center text-lg font-semibold text-foreground">Crea tu cuenta</h1>
          <AccountForm onSubmit={registrar} onSuccess={r => { toast.success("Registro exitoso", { description: r.ok && r.confirmar ? "Confirma tu correo antes de iniciar sesión." : "Ahora inicia sesión como paciente." }); navigate({ to: "/login/paciente" }); }} />
        </div>
        <Hero />
      </main>
      <SiteFooter />
    </div>
  );
}
