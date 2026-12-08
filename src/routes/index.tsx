import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ContactDialog, PublicHeader, SiteFooter } from "@/components/dientitos/Shell";
import { Hero } from "@/components/dientitos/Hero";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Consultorio Dientitos — Inicia sesión según tu rol" },
      { name: "description", content: "Entra como paciente, médico o administrador para gestionar tus citas odontológicas." },
      { property: "og:title", content: "Consultorio Dientitos — Inicia sesión según tu rol" },
      { property: "og:description", content: "Entra como paciente, médico o administrador para gestionar tus citas odontológicas." },
    ],
  }),
  component: Index,
});

const ROLES = [
  { to: "/login/admin", label: "Soy Administrador", theme: "theme-admin" },
  { to: "/login/paciente", label: "Soy Paciente", theme: "theme-paciente" },
  { to: "/login/medico", label: "Soy Médico", theme: "theme-medico" },
] as const;

function Index() {
  const [contacto, setContacto] = useState(false);
  return (
    <div className="theme-paciente flex min-h-screen flex-col bg-background">
      <PublicHeader
        action={
          <Button asChild variant="role" size="sm" className="px-4">
            <Link to="/registro">Regístrate</Link>
          </Button>
        }
      />
      <main className="grid w-full flex-1 md:grid-cols-[minmax(260px,1fr)_2.6fr]">
        <aside className="flex flex-col items-center justify-center gap-5 bg-background px-6 py-10 text-center">
          <h1 className="font-sans text-xl font-semibold leading-snug text-foreground">
            Inicia sesión según tu
            <br />
            rol
          </h1>
          <div className="flex w-full max-w-[220px] flex-col gap-4">
            {ROLES.map((r) => (
              <Link
                key={r.to}
                to={r.to}
                className={cn(
                  r.theme,
                  "rounded-sm bg-role px-4 py-2 text-sm font-medium text-foreground shadow-sm transition hover:-translate-y-0.5 hover:shadow-md",
                )}
              >
                {r.label}
              </Link>
            ))}
          </div>
          <button
            onClick={() => setContacto(true)}
            className="mt-4 border-b border-ink/40 font-nav text-sm text-ink hover:border-ink"
          >
            Contáctanos
          </button>
        </aside>
        <Hero />
      </main>
      <SiteFooter />
      <ContactDialog open={contacto} onOpenChange={setContacto} />
    </div>
  );
}
