import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, PageTitle, Panel } from "@/components/dientitos/Shell";
import { useStore } from "@/lib/store";
import { formatoCOP } from "@/lib/dientitos";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/procedimientos")({
  head: () => ({
    meta: [
      { title: "Procedimientos — Consultorio Dientitos" },
      { name: "description", content: "Crea, edita y elimina los procedimientos que ofrece el consultorio." },
      { property: "og:title", content: "Procedimientos — Consultorio Dientitos" },
      { property: "og:description", content: "Crea, edita y elimina los procedimientos que ofrece el consultorio." },
    ],
  }),
  component: Procedimientos,
});

function Procedimientos() {
  const { db, guardarProcedimiento, eliminarProcedimiento } = useStore();
  const [editId, setEditId] = useState<string | null>(null);
  const [nombre, setNombre] = useState("");
  const [duracion, setDuracion] = useState("30");
  const [costo, setCosto] = useState("0");
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setEditId(null);
    setNombre("");
    setDuracion("30");
    setCosto("0");
    setError(null);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const r = await guardarProcedimiento({ id: editId ?? undefined, nombre, duracion: Number(duracion), costo: Number(costo) });
    if (!r.ok) return setError(r.error);
    toast.success(editId ? "Procedimiento actualizado" : "Procedimiento agregado");
    reset();
  };

  return (
    <>
      <PageTitle>Procedimientos</PageTitle>
      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Panel className="overflow-x-auto">
          <table className="w-full min-w-[440px] text-left text-sm">
            <thead className="text-xs font-bold text-ink">
              <tr>
                <th className="py-2 pr-3">Nombre</th>
                <th className="py-2 pr-3">Duración</th>
                <th className="py-2 pr-3">Costo</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {db.procedimientos.length === 0 && (
                <tr><td colSpan={4} className="py-6 text-muted-foreground">No hay procedimientos.</td></tr>
              )}
              {db.procedimientos.map((p) => (
                <tr key={p.id} className={cn("border-t border-border/70", editId === p.id && "bg-role-soft")}>
                  <td className="py-2.5 pr-3">{p.nombre}</td>
                  <td className="py-2.5 pr-3">{p.duracion} min</td>
                  <td className="py-2.5 pr-3">{p.costo !== undefined ? formatoCOP(p.costo) : "—"}</td>
                  <td className="py-2.5">
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="soft"
                        className="h-7 w-20 text-xs"
                        onClick={() => {
                          setEditId(p.id);
                          setNombre(p.nombre);
                          setDuracion(String(p.duracion));
                          setCosto(String(p.costo ?? 0));
                          setError(null);
                        }}
                      >
                        Editar
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        className="h-7 w-20 text-xs"
                        onClick={() => {
                          eliminarProcedimiento(p.id).then(() => {
                            if (editId === p.id) reset();
                            toast("Procedimiento eliminado");
                          }).catch((err: Error) => toast.error(err.message));
                        }}
                      >
                        Eliminar
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
        <Panel title={editId ? "Editar procedimiento" : "Procedimiento"}>
          <form onSubmit={submit} className="space-y-4">
            <Field label="Nombre">
              <input className="field-input" value={nombre} onChange={(e) => { setNombre(e.target.value); setError(null); }} />
            </Field>
            <Field label="Duración (min)">
              <input className="field-input" type="number" min={5} step={5} value={duracion} onChange={(e) => { setDuracion(e.target.value); setError(null); }} />
            </Field>
            <Field label="Costo (COP)">
              <input className="field-input" type="number" min={0} step={1000} value={costo} onChange={(e) => { setCosto(e.target.value); setError(null); }} />
            </Field>
            {error && <p className="text-sm font-medium text-destructive">{error}</p>}
            <div className="flex gap-2">
              <Button type="submit" variant="role" className="px-6">{editId ? "Editar" : "Agregar"}</Button>
              {editId && <Button type="button" variant="gray" onClick={reset}>Cancelar</Button>}
            </div>
          </form>
        </Panel>
      </div>
    </>
  );
}
