import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useStore } from "@/lib/store";
import type { Rol } from "@/lib/dientitos";
import { cn } from "@/lib/utils";
import mascota from "@/assets/diente-mascota.png";

export function BrandLogo({ to = "/" }: { to?: string }) {
  return (
    <Link
      to={to}
      className="font-brand text-lg font-bold leading-[1.05] text-ink transition-opacity hover:opacity-80 sm:text-xl"
    >
      Consultorio
      <br />
      dientitos
    </Link>
  );
}

export function ContactDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="page-title text-2xl">Contáctanos</DialogTitle>
          <DialogDescription>Estamos para ayudarte con tu salud dental.</DialogDescription>
        </DialogHeader>
        <ul className="space-y-3 text-sm">
          <li className="flex items-center gap-3"><Phone className="size-4 text-role-strong" /> +57 300 123 4567</li>
          <li className="flex items-center gap-3"><Mail className="size-4 text-role-strong" /> contacto@dientitos.co</li>
          <li className="flex items-center gap-3"><MapPin className="size-4 text-role-strong" /> Calle 10 # 20-30, Bogotá</li>
        </ul>
      </DialogContent>
    </Dialog>
  );
}

export function SiteFooter() {
  const [open, setOpen] = useState(false);
  return (
    <footer className="border-t-2 border-role-strong/60 bg-footer">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs text-foreground/80 sm:px-6">
        <span>Consultorio dientitos</span>
        <span className="hidden sm:inline">Tu salud dental, nuestra prioridad.</span>
        <button onClick={() => setOpen(true)} className="hover:text-foreground hover:underline">
          Contáctanos
        </button>
      </div>
      <ContactDialog open={open} onOpenChange={setOpen} />
    </footer>
  );
}

export function PublicHeader({ action }: { action?: ReactNode }) {
  return (
    <header className="bg-role-gradient">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <BrandLogo />
        {action}
      </div>
    </header>
  );
}

export function Mascots() {
  return (
    <>
      <img
        src={mascota}
        alt=""
        aria-hidden
        width={816}
        height={816}
        loading="lazy"
        className="pointer-events-none absolute bottom-4 left-4 hidden w-20 animate-float xl:block"
      />
      <img
        src={mascota}
        alt=""
        aria-hidden
        width={816}
        height={816}
        loading="lazy"
        className="pointer-events-none absolute bottom-4 right-4 hidden w-20 animate-float [animation-delay:1.5s] xl:block"
      />
    </>
  );
}

export interface NavItem {
  to: string;
  label: string;
  exact?: boolean;
}

export const NAV: Record<Rol, NavItem[]> = {
  paciente: [
    { to: "/paciente", label: "Inicio", exact: true },
    { to: "/paciente/citas", label: "Mis citas" },
    { to: "/paciente/agendar", label: "Agendar cita" },
    { to: "/paciente/notificaciones", label: "Notificaciones" },
    { to: "/paciente/cuenta", label: "Cuenta" },
  ],
  medico: [
    { to: "/medico", label: "Agenda", exact: true },
    { to: "/medico/pacientes", label: "Pacientes" },
    { to: "/medico/programar", label: "Programar cita" },
    { to: "/medico/notificaciones", label: "Notificaciones" },
    { to: "/medico/cuenta", label: "Cuenta" },
  ],
  admin: [
    { to: "/admin", label: "Resumen", exact: true },
    { to: "/admin/citas", label: "Citas" },
    { to: "/admin/procedimientos", label: "Procedimientos" },
    { to: "/admin/medicos", label: "Médicos y horarios" },
    { to: "/admin/usuarios", label: "Usuarios" },
  ],
};

export function RoleLayout({ rol, children }: { rol: Rol; children: ReactNode }) {
  const { hydrated, usuario, db, logout } = useStore();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const autorizado = !!usuario && usuario.rol === rol;

  useEffect(() => {
    if (hydrated && !autorizado) navigate({ to: `/login/${rol}` as "/login/paciente", replace: true });
  }, [hydrated, autorizado, navigate, rol]);

  const sinLeer = usuario ? db.notificaciones.filter((n) => n.userId === usuario.id && !n.leida).length : 0;
  const items = NAV[rol];

  return (
    <div className={cn(`theme-${rol}`, "flex min-h-screen flex-col bg-role-surface")}>
      <header className="sticky top-0 z-30 bg-role-gradient shadow-sm">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-2.5 sm:px-6">
          <BrandLogo to={items[0]?.to ?? "/"} />
          <nav className="-mx-1 flex flex-1 items-center gap-1 overflow-x-auto px-1 font-nav text-[15px] text-foreground">
            {items.map((it) => {
              const active = it.exact ? pathname === it.to || pathname === `${it.to}/` : pathname.startsWith(it.to);
              return (
                <Link
                  key={it.to}
                  to={it.to}
                  className={cn(
                    "relative shrink-0 whitespace-nowrap rounded-sm px-3 py-1 transition-colors",
                    active ? "bg-background shadow-sm" : "hover:bg-background/50",
                  )}
                >
                  {it.label}
                  {it.label === "Notificaciones" && sinLeer > 0 && (
                    <span className="absolute -right-1 -top-1 grid size-4 place-items-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground">
                      {sinLeer}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
          <Button
            variant="pill"
            size="sm"
            className="shrink-0 px-5"
            onClick={() => {
              logout();
              navigate({ to: "/" });
            }}
          >
            Salir
          </Button>
        </div>
      </header>
      <main className="relative flex-1">
        {autorizado ? (
          <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</div>
        ) : (
          <div className="grid min-h-[50vh] place-items-center text-sm text-muted-foreground">Cargando…</div>
        )}
        {rol === "paciente" && <Mascots />}
      </main>
      <SiteFooter />
    </div>
  );
}

export function PageTitle({ children, className }: { children: ReactNode; className?: string }) {
  return <h1 className={cn("page-title mb-6", className)}>{children}</h1>;
}

export function Panel({ children, className, title }: { children: ReactNode; className?: string; title?: string }) {
  return (
    <section className={cn("rounded-sm bg-panel p-5 shadow-sm", className)}>
      {title && <h2 className="mb-4 text-[15px] font-bold text-ink">{title}</h2>}
      {children}
    </section>
  );
}

export function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1 block text-xs font-bold text-foreground">{label}</span>
      {children}
    </label>
  );
}

export function StatCard({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div className="rounded-sm bg-panel px-4 py-3 shadow-sm">
      <div className="font-display text-3xl text-role-strong">{value}</div>
      <div className="mt-1 text-xs font-semibold text-foreground">{label}</div>
    </div>
  );
}

export function Notice({ text, onClose }: { text: string; onClose: () => void }) {
  useEffect(() => {
    const t = setTimeout(onClose, 5000);
    return () => clearTimeout(t);
  }, [text, onClose]);
  return (
    <div
      role="status"
      className="fixed bottom-16 left-1/2 z-40 flex w-[min(92vw,26rem)] -translate-x-1/2 items-center justify-between gap-4 rounded-md bg-notice px-5 py-3 text-sm text-notice-foreground shadow-lg animate-in fade-in slide-in-from-bottom-4"
    >
      <span>{text}</span>
      <button onClick={onClose} className="text-right text-sm font-semibold leading-tight hover:underline">
        Quitar anuncio
      </button>
    </div>
  );
}
