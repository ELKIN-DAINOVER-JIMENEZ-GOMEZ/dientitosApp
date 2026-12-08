import { useCallback, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useStore } from "@/lib/store";
import { Field, Notice, PageTitle, Panel } from "./Shell";

export function CuentaView({ titulo = "Mi cuenta" }: { titulo?: string }) {
  const { usuario, actualizarUsuario } = useStore();
  const u = usuario!;
  const [nombre, setNombre] = useState(u.nombre);
  const [correo, setCorreo] = useState(u.correo);
  const [celular, setCelular] = useState(u.celular);
  const [pass, setPass] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [passError, setPassError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const cerrar = useCallback(() => setAviso(null), []);

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    if (!nombre.trim()) return setError("El nombre no puede estar vacío.");
    if (!/^\S+@\S+\.\S+$/.test(correo)) return setError("El correo no es válido.");
    setError(null);
    actualizarUsuario(u.id, { nombre: nombre.trim(), correo: correo.trim(), celular: celular.trim() });
    setAviso("Datos actualizados");
  };

  const cambiar = (e: FormEvent) => {
    e.preventDefault();
    if (pass.length < 4) return setPassError("La contraseña debe tener al menos 4 caracteres.");
    setPassError(null);
    actualizarUsuario(u.id, { password: pass });
    setPass("");
    setAviso("Contraseña actualizada");
  };

  return (
    <>
      <PageTitle>{titulo}</PageTitle>
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Panel title="Datos personales">
          <form onSubmit={guardar} className="space-y-4">
            <Field label="Nombre">
              <input className="field-input" value={nombre} onChange={(e) => setNombre(e.target.value)} />
            </Field>
            <Field label="Correo">
              <input className="field-input" type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} />
            </Field>
            <Field label="Celular">
              <input className="field-input" inputMode="tel" value={celular} onChange={(e) => setCelular(e.target.value)} />
            </Field>
            {error && <p className="text-sm font-medium text-destructive">{error}</p>}
            <Button type="submit" variant="role" size="sm" className="px-4">Guardar cambios</Button>
          </form>
        </Panel>
        <div className="space-y-6">
          <Panel title="Notificaciones">
            <div className="space-y-3 text-sm">
              <label className="flex items-center gap-2">
                <Checkbox checked={u.notifCorreo} onCheckedChange={(v) => actualizarUsuario(u.id, { notifCorreo: !!v })} />
                Recordatorio por correo
              </label>
              <label className="flex items-center gap-2">
                <Checkbox checked={u.notifSms} onCheckedChange={(v) => actualizarUsuario(u.id, { notifSms: !!v })} />
                Recordatorio por SMS
              </label>
            </div>
          </Panel>
          <Panel title="Seguridad">
            <form onSubmit={cambiar} className="space-y-4">
              <Field label="Nueva contraseña">
                <input className="field-input" type="password" autoComplete="new-password" value={pass} onChange={(e) => setPass(e.target.value)} />
              </Field>
              {passError && <p className="text-sm font-medium text-destructive">{passError}</p>}
              <Button type="submit" variant="role" size="sm" className="px-4">Cambiar contraseña</Button>
            </form>
          </Panel>
        </div>
      </div>
      {aviso && <Notice text={aviso} onClose={cerrar} />}
    </>
  );
}
