import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { watchAppointments } from "./appointment-sync";
import { loadAccounts, loadCitasYProcedimientos } from "./account-session";
import { createAccount, deleteAccount, modifyAccount, registerPatient, signInAccount } from "./accounts.functions";
import { errorInesperado, type AccountResult } from "./account-rules";
import {
  crearSeed,
  fechaRecordatorio,
  uid,
  validarCita,
  type Cita,
  type DB,
  type Procedimiento,
  type Rol,
  type Usuario,
  type ValidacionCita,
} from "./dientitos";

const KEY = "dientitos-db-v1";
const SESSION_KEY = "dientitos-session-v1";

type Result = { ok: true } | { ok: false; error: string };

interface StoreValue {
  db: DB;
  hydrated: boolean;
  usuario: Usuario | null;
  login: (rol: Rol, nombre: string, password: string) => Promise<AccountResult>;
  logout: () => Promise<void>;
  registrar: (data: Pick<Usuario, "nombre" | "documento" | "celular" | "correo" | "password">) => Promise<AccountResult>;
  guardarCita: (c: ValidacionCita) => Promise<Result>;
  cancelarCita: (id: string) => Promise<void>;
  actualizarUsuario: (id: string, patch: Partial<Usuario>) => Promise<AccountResult>;
  crearUsuario: (u: Omit<Usuario, "id">) => Promise<AccountResult>;
  eliminarUsuario: (id: string) => Promise<AccountResult>;
  guardarProcedimiento: (p: Omit<Procedimiento, "id"> & { id?: string | undefined }) => Promise<Result>;
  eliminarProcedimiento: (id: string) => Promise<void>;
  marcarLeidas: (userId: string) => void;
  vaciarNotificaciones: (userId: string) => void;
  reiniciar: () => void;
}

const Ctx = createContext<StoreValue | null>(null);

const horaActual = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DB>(() => ({ ...crearSeed(), usuarios: [], citas: [], notificaciones: [] }));
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const loginFn = useServerFn(signInAccount);
  const registerFn = useServerFn(registerPatient);
  const createFn = useServerFn(createAccount);
  const modifyFn = useServerFn(modifyAccount);
  const deleteFn = useServerFn(deleteAccount);
  const queryClient = useQueryClient();
  const router = useRouter();
  const dbRef = useRef(db);
  dbRef.current = db;
  const refreshVersion = useRef(0);
  const currentUserId = useRef<string | null>(null);
  currentUserId.current = usuario?.id ?? null;

  const refresh = useCallback(async () => {
    const version = ++refreshVersion.current;
    const loaded = await loadAccounts();
    const datos = loaded.usuario ? await loadCitasYProcedimientos() : { citas: [], procedimientos: [] };
    if (version !== refreshVersion.current) return;
    currentUserId.current = loaded.usuario?.id ?? null;
    setDb(d => ({ ...d, usuarios: loaded.usuarios, ...datos }));
    setUsuario(loaded.usuario);
    setHydrated(true);
  }, []);
  useEffect(() => {
    // Remove obsolete prototype credentials; only appointment prototype data remains local.
    localStorage.removeItem(KEY);
    localStorage.removeItem(SESSION_KEY);
    void refresh().catch(() => setHydrated(true));
    const { data: { subscription } } = supabase.auth.onAuthStateChange(event => {
      if (!["SIGNED_IN", "SIGNED_OUT", "USER_UPDATED"].includes(event)) return;
      if (event === "SIGNED_OUT") {
        refreshVersion.current += 1;
        currentUserId.current = null;
        setUsuario(null);
        setDb(d => ({ ...d, usuarios: [], citas: [], notificaciones: [] }));
        void router.invalidate();
      } else {
        setTimeout(() => { void refresh().then(() => { void router.invalidate(); void queryClient.invalidateQueries(); }); }, 0);
      }
    });
    return () => subscription.unsubscribe();
  }, [refresh, router, queryClient]);

  useEffect(() => {
    if (!usuario) return;
    const userId = usuario.id;
    let active = true;
    const stop = watchAppointments(async () => {
      const datos = await loadCitasYProcedimientos();
      if (active && currentUserId.current === userId) setDb(d => ({ ...d, ...datos }));
    }, () => { /* Preserve the last successful data when temporarily offline. */ });
    return () => { active = false; stop(); };
  }, [usuario?.id]);

  useEffect(() => {
    if (!hydrated) return;
    if (!usuario) return;
    localStorage.setItem(`dientitos-appointments-${usuario.id}`, JSON.stringify({ notificaciones: db.notificaciones }));
  }, [db, hydrated, usuario]);

  useEffect(() => {
    if (!usuario) return;
    try {
      const raw = localStorage.getItem(`dientitos-appointments-${usuario.id}`);
      if (raw) { const saved = JSON.parse(raw); if (Array.isArray(saved.notificaciones)) setDb(d => ({ ...d, notificaciones: saved.notificaciones })); }
    } catch { /* Ignore obsolete prototype data. */ }
  }, [usuario?.id]);

  const login = useCallback<StoreValue["login"]>(async (rol, nombre, password) => {
    try {
      const result = await loginFn({ data: { rol, identificador: nombre, password } });
      if (!result.ok) return result;
      const { error } = await supabase.auth.setSession(result.session);
      if (error) return { ok: false, error: errorInesperado(rol === "admin") };
      await refresh();
      return { ok: true };
    } catch { return { ok: false, error: errorInesperado(rol === "admin") }; }
  }, [loginFn, refresh]);
  const logout = useCallback(async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    setUsuario(null);
  }, [queryClient]);
  const registrar = useCallback<StoreValue["registrar"]>(async data => {
    try { return await registerFn({ data }); } catch { return { ok: false, error: errorInesperado() }; }
  }, [registerFn]);

  const recargarDatos = useCallback(async () => {
    const userId = currentUserId.current;
    const datos = await loadCitasYProcedimientos();
    if (currentUserId.current === userId) setDb(d => ({ ...d, ...datos }));
  }, []);

  const guardarCita = useCallback<StoreValue["guardarCita"]>(async (c) => {
    const current = dbRef.current;
    if (!currentUserId.current) return { ok: false, error: errorInesperado() };
    const error = validarCita(current, c);
    if (error) return { ok: false, error };
    try {
      const { data: ocupadas, error: oe } = await supabase.rpc("horas_ocupadas", { _medico: c.medicoId, _fecha: c.fecha, ...(c.id ? { _excluir: c.id } : {}) });
      if (oe) throw oe;
      if ((ocupadas as string[] | null)?.includes(c.hora)) return { ok: false, error: "El médico ya tiene una cita en ese horario. Elige otra hora." };
      const row = { paciente_id: c.pacienteId, medico_id: c.medicoId, procedimiento_id: c.procedimientoId, fecha: c.fecha, hora: c.hora };
      const { error: we } = c.id
        ? await supabase.from("citas").update(row).eq("id", c.id)
        : await supabase.from("citas").insert(row);
      if (we) {
        if (we.code === "23505") return { ok: false, error: "El médico ya tiene una cita en ese horario. Elige otra hora." };
        throw we;
      }
      await recargarDatos();
    } catch { return { ok: false, error: errorInesperado(usuario?.rol === "admin") }; }
    const proc = current.procedimientos.find((p) => p.id === c.procedimientoId);
    const pac = current.usuarios.find((u) => u.id === c.pacienteId);
    const esEdicion = !!c.id;
    const cuando = `${fechaRecordatorio(c.fecha)} a las ${c.hora}`;
    const hora = horaActual();
    setDb((d) => ({
      ...d,
      notificaciones: [
        { id: uid(), userId: c.pacienteId, texto: `${esEdicion ? "Cita modificada" : "Recordatorio"}: cita de ${proc?.nombre ?? "consulta"} el ${cuando} (correo y SMS).`, hora, leida: false },
        { id: uid(), userId: c.medicoId, texto: `${esEdicion ? "Cita modificada" : "Nueva cita"}: ${proc?.nombre ?? "consulta"} con ${pac?.nombre ?? "paciente"} el ${cuando}.`, hora, leida: false },
        ...d.notificaciones,
      ],
    }));
    return { ok: true };
  }, [recargarDatos, usuario]);

  const cancelarCita = useCallback(async (id: string) => {
    const c = dbRef.current.citas.find((x) => x.id === id);
    if (!c) return;
    const { error } = await supabase.from("citas").delete().eq("id", id);
    if (error) throw new Error(errorInesperado());
    const proc = dbRef.current.procedimientos.find((p) => p.id === c.procedimientoId);
    const texto = `Cita cancelada: ${proc?.nombre ?? "consulta"} del ${fechaRecordatorio(c.fecha)} a las ${c.hora}.`;
    const hora = horaActual();
    setDb((d) => ({
      ...d,
      citas: d.citas.filter((x) => x.id !== id),
      notificaciones: [
        { id: uid(), userId: c.pacienteId, texto, hora, leida: false },
        { id: uid(), userId: c.medicoId, texto, hora, leida: false },
        ...d.notificaciones,
      ],
    }));
  }, []);

  const actualizarUsuario = useCallback<StoreValue["actualizarUsuario"]>(async (id, patch) => {
    try {
      const { nombre, documento, correo, celular, rol, activo, notifCorreo, notifSms, especialidad, dias, horario, password, procedimientoIds } = patch;
      const result = await modifyFn({ data: { id, patch: { nombre, documento, correo, celular, rol, activo, notifCorreo, notifSms, especialidad, dias, horario, password, procedimientos: procedimientoIds } } });
      if (result.ok) await refresh();
      return result;
    } catch { return { ok: false, error: errorInesperado(usuario?.rol === "admin") }; }
  }, [modifyFn, refresh, usuario]);
  const crearUsuario = useCallback<StoreValue["crearUsuario"]>(async u => {
    try { const result = await createFn({ data: u }); if (result.ok) await refresh(); return result; }
    catch { return { ok: false, error: errorInesperado(true) }; }
  }, [createFn, refresh]);
  const eliminarUsuario = useCallback<StoreValue["eliminarUsuario"]>(async id => {
    try { const result = await deleteFn({ data: { id } }); if (result.ok) await refresh(); return result; }
    catch { return { ok: false, error: errorInesperado(true) }; }
  }, [deleteFn, refresh]);

  const guardarProcedimiento = useCallback<StoreValue["guardarProcedimiento"]>(async (p) => {
    if (!p.nombre.trim()) return { ok: false, error: "Escribe el nombre del procedimiento." };
    if (!p.duracion || p.duracion <= 0) return { ok: false, error: "La duración debe ser mayor a 0." };
    if (p.costo === undefined || p.costo < 0) return { ok: false, error: "El costo no puede ser negativo." };
    const row = { nombre: p.nombre.trim(), duracion: p.duracion, costo: p.costo };
    const { error } = p.id
      ? await supabase.from("procedimientos").update(row).eq("id", p.id)
      : await supabase.from("procedimientos").insert({ id: `p-${uid()}`, ...row });
    if (error) return { ok: false, error: errorInesperado(true) };
    await recargarDatos();
    return { ok: true };
  }, [recargarDatos]);

  const eliminarProcedimiento = useCallback(async (id: string) => {
    const { error } = await supabase.from("procedimientos").delete().eq("id", id);
    if (error) throw new Error(errorInesperado(true));
    await recargarDatos();
  }, [recargarDatos]);

  const marcarLeidas = useCallback((userId: string) => {
    setDb((d) => ({
      ...d,
      notificaciones: d.notificaciones.map((n) => (n.userId === userId ? { ...n, leida: true } : n)),
    }));
  }, []);

  const vaciarNotificaciones = useCallback((userId: string) => {
    setDb((d) => ({ ...d, notificaciones: d.notificaciones.filter((n) => n.userId !== userId) }));
  }, []);

  const reiniciar = useCallback(() => {
    setDb(d => ({ ...d, notificaciones: [] }));
  }, []);

  const value: StoreValue = {
    db,
    hydrated,
    usuario,
    login,
    logout,
    registrar,
    guardarCita,
    cancelarCita,
    actualizarUsuario,
    crearUsuario,
    eliminarUsuario,
    guardarProcedimiento,
    eliminarProcedimiento,
    marcarLeidas,
    vaciarNotificaciones,
    reiniciar,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore must be used inside StoreProvider");
  return v;
}
