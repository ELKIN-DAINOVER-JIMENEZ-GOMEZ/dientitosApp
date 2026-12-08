// Pure data model + rules for the Dientitos appointment prototype (no React here, easy to test).

export type Rol = "paciente" | "medico" | "admin";

export interface Usuario {
  id: string;
  nombre: string;
  documento: string;
  celular: string;
  correo: string;
  password: string;
  rol: Rol;
  activo: boolean;
  notifCorreo: boolean;
  notifSms: boolean;
  especialidad?: string;
  dias?: string;
  horario?: string;
  procedimientoIds?: string[];
}

export interface Procedimiento {
  id: string;
  nombre: string;
  duracion: number;
  costo?: number | undefined;
}

export interface Cita {
  id: string;
  pacienteId: string;
  medicoId: string;
  procedimientoId: string;
  fecha: string; // YYYY-MM-DD
  hora: string; // HH:MM
}

export interface Notificacion {
  id: string;
  userId: string;
  texto: string;
  hora: string;
  leida: boolean;
}

export interface DB {
  usuarios: Usuario[];
  procedimientos: Procedimiento[];
  citas: Cita[];
  notificaciones: Notificacion[];
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const toISODate = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

export const parseISODate = (s: string) => {
  const [y = 1970, m = 1, d = 1] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};

const addDays = (d: Date, n: number) => {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
};

export const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

export const mesNombre = (m: number) => MESES[m] ?? "";

export const fechaLarga = (iso: string) => {
  const d = parseISODate(iso);
  return `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`;
};

export const fechaCorta = (iso: string) => {
  const d = parseISODate(iso);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
};

export const fechaRecordatorio = (iso: string) => {
  const d = parseISODate(iso);
  return `${d.getDate()} de ${MESES[d.getMonth()]}`;
};

/** Builds 30-minute slots from a schedule like "8:00-16:00". Falls back to 08:00–17:00. */
export function horasDisponibles(horario?: string): string[] {
  let inicio = 8 * 60;
  let fin = 17 * 60;
  const m = horario?.match(/(\d{1,2})[:.](\d{2})\s*[-–a]+\s*(\d{1,2})[:.](\d{2})/);
  if (m) {
    const a = Number(m[1]) * 60 + Number(m[2]);
    const b = Number(m[3]) * 60 + Number(m[4]);
    if (b > a) {
      inicio = a;
      fin = b;
    }
  }
  const out: string[] = [];
  for (let t = inicio; t < fin; t += 30) {
    out.push(`${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`);
  }
  return out;
}

export const esFutura = (c: Pick<Cita, "fecha" | "hora">, ahora = new Date()) => {
  const [h = 0, mi = 0] = c.hora.split(":").map(Number);
  const d = parseISODate(c.fecha);
  d.setHours(h, mi, 0, 0);
  return d.getTime() >= ahora.getTime();
};

export const ordenarCitas = (a: Cita, b: Cita) =>
  (a.fecha + a.hora).localeCompare(b.fecha + b.hora);

export interface ValidacionCita {
  pacienteId: string;
  medicoId: string;
  procedimientoId: string;
  fecha: string;
  hora: string;
  id?: string | undefined;
}

/** CA-07.5/CA-08.5: una cita solo se puede cancelar con más de 24 horas de anticipación. */
export const HORAS_MIN_CANCELACION = 24;
export function puedeCancelar(c: Pick<Cita, "fecha" | "hora">, ahora = new Date()): boolean {
  const [h = 0, mi = 0] = c.hora.split(":").map(Number);
  const d = parseISODate(c.fecha);
  d.setHours(h, mi, 0, 0);
  return d.getTime() - ahora.getTime() > HORAS_MIN_CANCELACION * 60 * 60 * 1000;
}

export const formatoCOP = (n: number) => `$${n.toLocaleString("es-CO")}`;

/** Returns an error message, or null when the appointment can be saved. */
export function validarCita(db: DB, c: ValidacionCita, hoy = new Date()): string | null {
  const faltantes: string[] = [];
  if (!c.pacienteId) faltantes.push("paciente");
  if (!c.procedimientoId) faltantes.push("procedimiento");
  if (!c.medicoId) faltantes.push("médico");
  if (!c.fecha) faltantes.push("fecha");
  if (!c.hora) faltantes.push("hora");
  if (faltantes.length) return `Faltan campos obligatorios: ${faltantes.join(", ")}.`;
  if (c.fecha < toISODate(hoy)) return "La fecha no puede ser anterior a hoy.";
  const ocupada = db.citas.some(
    (x) => x.id !== c.id && x.medicoId === c.medicoId && x.fecha === c.fecha && x.hora === c.hora,
  );
  if (ocupada) return "El médico ya tiene una cita en ese horario. Elige otra hora.";
  const choquePaciente = db.citas.some(
    (x) => x.id !== c.id && x.pacienteId === c.pacienteId && x.fecha === c.fecha && x.hora === c.hora,
  );
  if (choquePaciente) return "El paciente ya tiene una cita a esa hora.";
  return null;
}

export function buscarUsuarioLogin(db: DB, rol: Rol, nombre: string): Usuario | undefined {
  const n = normalize(nombre);
  return db.usuarios.find(
    (u) => u.rol === rol && (normalize(u.nombre) === n || normalize(u.correo) === n),
  );
}

export function crearSeed(hoy = new Date()): DB {
  const usuarios: Usuario[] = [
    { id: "u-admin", nombre: "Admin", documento: "1000", celular: "3000000000", correo: "admin@dientitos.co", password: "1234", rol: "admin", activo: true, notifCorreo: true, notifSms: false },
    { id: "u-rios", nombre: "Dra. Ríos", documento: "2001", celular: "3001112233", correo: "rios@dientitos.co", password: "1234", rol: "medico", activo: true, notifCorreo: true, notifSms: true, especialidad: "Odontología", dias: "Lun-Vie", horario: "8:00-16:00" },
    { id: "u-salazar", nombre: "Dra. Salazar", documento: "2002", celular: "3004445566", correo: "salazar@dientitos.co", password: "1234", rol: "medico", activo: true, notifCorreo: true, notifSms: false, especialidad: "Ortodoncia", dias: "Lun-Vie", horario: "9:00-17:00" },
    { id: "u-mora", nombre: "Dr. Mora", documento: "2003", celular: "3007778899", correo: "mora@dientitos.co", password: "1234", rol: "medico", activo: true, notifCorreo: true, notifSms: false, especialidad: "Endodoncia", dias: "Mar-Sáb", horario: "10:00-18:00" },
    { id: "u-laura", nombre: "Laura Gómez", documento: "1010", celular: "3101234567", correo: "laura@correo.com", password: "1234", rol: "paciente", activo: true, notifCorreo: true, notifSms: true },
    { id: "u-carlos", nombre: "Carlos Pérez", documento: "1011", celular: "3109876543", correo: "carlos@correo.com", password: "1234", rol: "paciente", activo: true, notifCorreo: true, notifSms: false },
    { id: "u-ana", nombre: "Ana Torres", documento: "1012", celular: "3115550000", correo: "ana@correo.com", password: "1234", rol: "paciente", activo: true, notifCorreo: true, notifSms: true },
    { id: "u-juan", nombre: "Juan Martínez", documento: "1013", celular: "3116660000", correo: "juan@correo.com", password: "1234", rol: "paciente", activo: false, notifCorreo: true, notifSms: false },
  ];
  const procedimientos: Procedimiento[] = [
    { id: "p-limpieza", nombre: "Limpieza dental", duracion: 30, costo: 80000 },
    { id: "p-valoracion", nombre: "Valoración general", duracion: 30, costo: 50000 },
    { id: "p-ortodoncia", nombre: "Ortodoncia", duracion: 45, costo: 250000 },
    { id: "p-blanqueamiento", nombre: "Blanqueamiento", duracion: 60, costo: 350000 },
    { id: "p-extraccion", nombre: "Extracción", duracion: 40, costo: 180000 },
  ];
  const d = (n: number) => toISODate(addDays(hoy, n));
  const citas: Cita[] = [
    { id: "c1", pacienteId: "u-laura", medicoId: "u-rios", procedimientoId: "p-limpieza", fecha: d(3), hora: "09:00" },
    { id: "c2", pacienteId: "u-carlos", medicoId: "u-rios", procedimientoId: "p-valoracion", fecha: d(5), hora: "10:00" },
    { id: "c3", pacienteId: "u-ana", medicoId: "u-rios", procedimientoId: "p-limpieza", fecha: d(8), hora: "09:30" },
  ];
  const notificaciones: Notificacion[] = [
    { id: "n1", userId: "u-laura", texto: `Recordatorio: cita de Limpieza dental el ${fechaRecordatorio(d(3))} a las 09:00 (correo y SMS).`, hora: "08:00", leida: false },
    { id: "n2", userId: "u-rios", texto: `Nueva cita: Limpieza dental con Laura Gómez el ${fechaRecordatorio(d(3))} a las 09:00.`, hora: "08:00", leida: false },
  ];
  return { usuarios, procedimientos, citas, notificaciones };
}
