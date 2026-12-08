import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { AccountForm } from "@/components/dientitos/AccountForm";
import { Field } from "@/components/dientitos/Shell";
import { z } from "zod";
import { registroSchema, passwordSchema, fieldsFromError } from "@/lib/account-rules";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageTitle, Panel } from "@/components/dientitos/Shell";
import type { Rol, Usuario } from "@/lib/dientitos";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/usuarios")({
  head: () => ({
    meta: [
      { title: "Usuarios — Consultorio Dientitos" },
      { name: "description", content: "Crea usuarios, activa o desactiva cuentas y elimina accesos." },
      { property: "og:title", content: "Usuarios — Consultorio Dientitos" },
      { property: "og:description", content: "Crea usuarios, activa o desactiva cuentas y elimina accesos." },
    ],
  }),
  component: Usuarios,
});

const ROL_LABEL: Record<Rol, string> = { paciente: "Paciente", medico: "Médico", admin: "Administrador" };

function Usuarios() {
  const { db, usuario, crearUsuario, actualizarUsuario, eliminarUsuario } = useStore();
  const [editando, setEditando] = useState<Usuario | null>(null);
  return (
    <>
      <PageTitle>Usuarios</PageTitle>
      <div className="grid gap-6 lg:grid-cols-[1.8fr_1fr]">
        <Panel className="overflow-x-auto">
          <table className="w-full min-w-[580px] text-left text-sm">
            <thead className="text-xs font-bold text-ink">
              <tr>
                <th className="py-2 pr-3">Nombre</th>
                <th className="py-2 pr-3">Rol</th>
                <th className="py-2 pr-3">Correo</th>
                <th className="py-2 pr-3">Estado</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {db.usuarios.map((u) => {
                const yo = u.id === usuario?.id;
                return (
                  <tr key={u.id} className="border-t border-border/70">
                    <td className="py-2.5 pr-3">{u.nombre}{yo && <span className="ml-1 text-xs text-muted-foreground">(tú)</span>}</td>
                    <td className="py-2.5 pr-3">{ROL_LABEL[u.rol]}</td>
                    <td className="py-2.5 pr-3">{u.correo}</td>
                    <td className="py-2.5 pr-3">
                      <button
                        disabled={yo}
                        onClick={async () => { const r = await actualizarUsuario(u.id, { activo: !u.activo }); if (!r.ok) toast.error(r.error); }}
                        title={yo ? undefined : "Cambiar estado"}
                        className={cn(
                          "rounded-full px-3 py-0.5 text-xs font-semibold transition hover:brightness-95 disabled:cursor-default",
                          u.activo ? "bg-success text-success-foreground" : "bg-warning-soft text-foreground",
                        )}
                      >
                        {u.activo ? "Activo" : "Inactivo"}
                      </button>
                    </td>
                    <td className="py-2.5 text-right whitespace-nowrap">
                      <Button size="sm" variant="soft" className="mr-2 h-7 px-3 text-xs" onClick={() => setEditando(u)}>Editar</Button>
                      <Button
                        size="sm"
                        variant="danger"
                        className="h-7 px-3 text-xs"
                        disabled={yo}
                        onClick={async () => {
                          const r = await eliminarUsuario(u.id);
                          if (r.ok) toast("Usuario eliminado"); else toast.error(r.error);
                        }}
                      >
                        Eliminar
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Panel>
        {editando ? <Panel title="Editar usuario"><EditarUsuario key={editando.id} u={editando} yo={editando.id === usuario?.id} onDone={() => setEditando(null)} /></Panel> : <Panel title="Nuevo usuario">
          <AccountForm admin onSubmit={data => crearUsuario(data as unknown as Parameters<typeof crearUsuario>[0])} onSuccess={() => toast.success("Usuario creado")} />
        </Panel>}
      </div>
    </>
  );
}

const editSchema = z.object({ nombre: registroSchema.shape.nombre, documento: registroSchema.shape.documento, correo: registroSchema.shape.correo, celular: registroSchema.shape.celular, rol: z.enum(["paciente", "medico", "admin"]) });

function EditarUsuario({ u, yo, onDone }: { u: Usuario; yo: boolean; onDone: () => void }) {
  const { actualizarUsuario } = useStore();
  const [form, setForm] = useState({ nombre: u.nombre, documento: u.documento, correo: u.correo, celular: u.celular, rol: u.rol as string, password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form, v: string) => { setForm(f => ({ ...f, [k]: v })); setErrors(e => ({ ...e, [k]: "" })); setError(""); };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = editSchema.safeParse(form);
    if (!parsed.success) return setErrors(fieldsFromError(parsed.error));
    if (form.password) {
      const pw = passwordSchema.safeParse(form.password);
      if (!pw.success) return setErrors({ password: pw.error.issues[0]?.message ?? "" });
    }
    const d = parsed.data;
    const patch: Partial<Usuario> = {};
    (Object.keys(d) as (keyof typeof d)[]).forEach(k => { if (d[k] !== u[k]) (patch as Record<string, unknown>)[k] = d[k]; });
    if (form.password) patch.password = form.password;
    if (Object.keys(patch).length === 0) return onDone();
    setBusy(true);
    const r = await actualizarUsuario(u.id, patch);
    setBusy(false);
    if (!r.ok) { setError(r.error); setErrors(r.fields ?? {}); return; }
    toast.success("Usuario actualizado");
    onDone();
  };
  const campos = [["nombre", "Nombre completo", 50], ["documento", "Documento de identidad", 10], ["correo", "Correo", 254], ["celular", "Número de celular", 10]] as const;
  return <form noValidate onSubmit={submit} className="space-y-4">
    {campos.map(([k, label, max]) => <Field key={k} label={label}>
      <input className="field-input" maxLength={max} type={k === "correo" ? "email" : "text"} value={form[k]} onChange={e => set(k, e.target.value)} aria-invalid={!!errors[k]} />
      {errors[k] && <p role="alert" className="mt-1 text-xs text-destructive">{errors[k]}</p>}
    </Field>)}
    <Field label="Rol"><select className="field-input" disabled={yo} value={form.rol} onChange={e => set("rol", e.target.value)}><option value="paciente">Paciente</option><option value="medico">Médico</option><option value="admin">Administrador</option></select></Field>
    <Field label="Nueva contraseña (opcional)">
      <input className="field-input" maxLength={20} type="password" autoComplete="new-password" placeholder="Dejar vacía para no cambiarla" value={form.password} onChange={e => set("password", e.target.value)} aria-invalid={!!errors["password"]} />
      {errors["password"] && <p role="alert" className="mt-1 text-xs text-destructive">{errors["password"]}</p>}
    </Field>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="flex gap-2">
      <Button type="submit" variant="role" disabled={busy} className="px-6">{busy ? "Guardando…" : "Guardar"}</Button>
      <Button type="button" variant="gray" onClick={onDone}>Cancelar</Button>
    </div>
  </form>;
}
