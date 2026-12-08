import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";
import type { Rol } from "@/lib/dientitos";
import { PublicHeader, SiteFooter } from "./Shell";
import { cn } from "@/lib/utils";
import { loginSchema } from "@/lib/account-rules";

const TITULO: Record<Rol, string> = {
  paciente: "Paciente",
  medico: "Médico",
  admin: "Administrador",
};

export function LoginPage({ rol }: { rol: Rol }) {
  const { login, usuario, hydrated } = useStore();
  const navigate = useNavigate();
  const [nombre, setNombre] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (hydrated && usuario?.rol === rol) navigate({ to: `/${rol}` as "/paciente", replace: true });
  }, [hydrated, usuario, rol, navigate]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const parsed = loginSchema.safeParse({ identificador: nombre, password, rol });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Revisa los datos.");
    setBusy(true);
    const r = await login(rol, nombre, password);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    navigate({ to: `/${rol}` as "/paciente", replace: true });
  };

  return (
    <div className={cn(`theme-${rol}`, "flex min-h-screen flex-col bg-background")}>
      <PublicHeader
        action={
          <Button asChild variant="pill" size="sm" className="px-5">
            <Link to="/">Salir</Link>
          </Button>
        }
      />
      <main className="grid flex-1 place-items-center px-4 py-12">
        <form
          noValidate
          onSubmit={submit}
          className="w-full max-w-sm rounded-sm bg-role-soft px-8 py-8 text-center shadow-sm"
        >
          <h1 className="hero-title text-3xl text-foreground">Inicia sesión</h1>
          <p className="mt-1 text-xs font-semibold uppercase tracking-widest text-foreground/60">{TITULO[rol]}</p>
          <div className="mt-8 space-y-8">
            <input
              className="line-input"
              placeholder="Documento de identidad o correo"
              aria-label="Documento de identidad o correo"
              required
              maxLength={254}
              autoComplete="username"
              value={nombre}
              onChange={(e) => {
                setNombre(e.target.value);
                setError(null);
              }}
            />
            <input
              className="line-input"
              type="password"
              placeholder="Contraseña"
              aria-label="Contraseña"
              required
              maxLength={128}
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError(null);
              }}
            />
          </div>
          {error && <p role="alert" className="mt-4 text-sm font-medium text-destructive">{error}</p>}
          <Button type="submit" variant="role" disabled={busy} className="mt-8 h-10 px-8 text-base">
            {busy ? "Ingresando…" : "Ingresar"}
          </Button>
          {rol === "paciente" && (
            <p className="mt-2 text-xs text-foreground/70">
              ¿No tienes cuenta?{" "}
              <Link to="/registro" className="font-semibold underline">
                Regístrate
              </Link>
            </p>
          )}
        </form>
      </main>
      <SiteFooter />
    </div>
  );
}
