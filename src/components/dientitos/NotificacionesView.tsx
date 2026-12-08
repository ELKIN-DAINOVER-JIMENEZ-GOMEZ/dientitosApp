import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { PageTitle, Panel } from "./Shell";

export function NotificacionesView() {
  const { db, usuario, marcarLeidas, vaciarNotificaciones } = useStore();
  const mias = db.notificaciones.filter((n) => n.userId === usuario!.id);

  return (
    <>
      <PageTitle>Notificaciones</PageTitle>
      <Panel className="mx-auto max-w-3xl">
        <div className="mb-6 flex flex-wrap gap-4">
          <Button variant="soft" className="px-8" disabled={!mias.some((n) => !n.leida)} onClick={() => marcarLeidas(usuario!.id)}>
            Marcar como leídas
          </Button>
          <Button variant="gray" className="px-8" disabled={mias.length === 0} onClick={() => vaciarNotificaciones(usuario!.id)}>
            Vaciar
          </Button>
        </div>
        {mias.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">No tienes notificaciones.</p>
        ) : (
          <ul className="space-y-5">
            {mias.map((n) => (
              <li key={n.id} className="flex gap-3">
                {!n.leida && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-role-strong" aria-label="Sin leer" />}
                <div>
                  <p className={cn("text-sm", n.leida ? "text-muted-foreground" : "font-bold text-foreground")}>{n.texto}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">{n.hora}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
