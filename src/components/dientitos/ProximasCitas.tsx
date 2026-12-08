import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
} from "@/components/ui/alert-dialog";
import { useStore } from "@/lib/store";
import { fechaLarga, puedeCancelar, type Cita } from "@/lib/dientitos";

export const MSG_24H = "Solo puedes cancelar con más de 24 horas de anticipación.";

export function useCancelarCita() {
  const { cancelarCita } = useStore();
  const [pendiente, setPendiente] = useState<string | null>(null);
  const dialog = (
    <AlertDialog open={!!pendiente} onOpenChange={(o) => !o && setPendiente(null)}>
      <AlertDialogContent className="max-w-md border-none bg-modal text-modal-foreground">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-xl">¿Quieres cancelar la cita?</AlertDialogTitle>
          <AlertDialogDescription className="text-modal-foreground/70">
            Esta acción no se puede deshacer. Se notificará al paciente y al médico.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel className="border-none bg-destructive text-destructive-foreground hover:bg-destructive/90 hover:text-destructive-foreground">
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction
            className="bg-role-strong text-primary-foreground hover:brightness-95"
            onClick={() => {
              if (pendiente) cancelarCita(pendiente).catch((err: Error) => toast.error(err.message));
              setPendiente(null);
              toast("Cita cancelada");
            }}
          >
            Aceptar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
  return { pedir: setPendiente, dialog };
}

export function ProximasCitas({
  citas,
  modo,
}: {
  citas: Cita[];
  modo: "paciente" | "medico";
}) {
  const { db } = useStore();
  const { pedir, dialog } = useCancelarCita();

  return (
    <div className="flex h-full flex-col rounded-sm bg-panel p-4 shadow-sm">
      <h3 className="mb-3 font-nav text-base font-bold text-ink">Próximas citas</h3>
      <ul className="flex-1 space-y-3">
        {citas.length === 0 && <li className="text-sm text-muted-foreground">No tienes citas próximas.</li>}
        {citas.slice(0, 4).map((c) => {
          const proc = db.procedimientos.find((p) => p.id === c.procedimientoId);
          const pac = db.usuarios.find((u) => u.id === c.pacienteId);
          const med = db.usuarios.find((u) => u.id === c.medicoId);
          const cancelable = puedeCancelar(c);
          return (
            <li key={c.id} className="flex items-start justify-between gap-3 border-b border-border/60 pb-2 last:border-none">
              <div className="min-w-0 text-xs">
                <p className="font-bold text-foreground">{proc?.nombre}</p>
                <p className="first-letter:uppercase text-muted-foreground">{fechaLarga(c.fecha)} · {c.hora}</p>
                <p className="text-muted-foreground">
                  {modo === "medico" ? `Paciente: ${pac?.nombre}` : `Médico: ${med?.nombre}`}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button asChild size="sm" variant="soft" className="h-6 px-2 text-[11px]">
                  {modo === "paciente" ? (
                    <Link to="/paciente/agendar" search={{ citaId: c.id }}>Modificar</Link>
                  ) : (
                    <Link to="/medico/programar" search={{ citaId: c.id }}>Modificar</Link>
                  )}
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  className="h-6 px-2 text-[11px]"
                  disabled={!cancelable}
                  title={cancelable ? undefined : MSG_24H}
                  onClick={() => (cancelable ? pedir(c.id) : toast.error(MSG_24H))}
                >
                  Cancelar
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      <Button asChild variant="role" size="sm" className="mt-3 self-start">
        {modo === "paciente" ? (
          <Link to="/paciente/agendar" search={{}}>Agendar cita</Link>
        ) : (
          <Link to="/medico/programar" search={{}}>Programar cita</Link>
        )}
      </Button>
      {dialog}
    </div>
  );
}
