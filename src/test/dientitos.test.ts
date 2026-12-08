import { describe, expect, it } from "vitest";
import { buscarUsuarioLogin, crearSeed, horasDisponibles, puedeCancelar, validarCita } from "@/lib/dientitos";

const hoy = new Date(2026, 10, 7, 10, 0); // 7 Nov 2026

describe("reglas de citas", () => {
  it("rechaza fechas anteriores a hoy", () => {
    const db = crearSeed(hoy);
    const err = validarCita(db, { pacienteId: "u-laura", medicoId: "u-rios", procedimientoId: "p-limpieza", fecha: "2026-11-06", hora: "09:00" }, hoy);
    expect(err).toBe("La fecha no puede ser anterior a hoy.");
  });

  it("no permite dos citas del mismo médico a la misma hora", () => {
    const db = crearSeed(hoy);
    const ocupada = db.citas[0]!;
    const err = validarCita(db, { pacienteId: "u-ana", medicoId: ocupada.medicoId, procedimientoId: "p-limpieza", fecha: ocupada.fecha, hora: ocupada.hora }, hoy);
    expect(err).toBe("El médico ya tiene una cita en ese horario. Elige otra hora.");
  });

  it("permite modificar una cita manteniendo su propio horario", () => {
    const db = crearSeed(hoy);
    const c = db.citas[0]!;
    expect(validarCita(db, { ...c }, hoy)).toBeNull();
  });

  it("genera horas cada 30 minutos dentro del horario del médico", () => {
    expect(horasDisponibles("8:00-10:00")).toEqual(["08:00", "08:30", "09:00", "09:30"]);
  });

  it("el inicio de sesión ignora tildes y mayúsculas y respeta el rol", () => {
    const db = crearSeed(hoy);
    expect(buscarUsuarioLogin(db, "medico", "dra. rios")?.id).toBe("u-rios");
    expect(buscarUsuarioLogin(db, "paciente", "dra. rios")).toBeUndefined();
  });

  it("indica todos los campos obligatorios que faltan", () => {
    const db = crearSeed(hoy);
    const err = validarCita(db, { pacienteId: "", medicoId: "", procedimientoId: "", fecha: "", hora: "" }, hoy);
    expect(err).toBe("Faltan campos obligatorios: paciente, procedimiento, médico, fecha, hora.");
  });

  it("solo permite cancelar con más de 24 horas de anticipación", () => {
    // Cita en 25 horas: se puede cancelar.
    expect(puedeCancelar({ fecha: "2026-11-08", hora: "11:00" }, hoy)).toBe(true);
    // Cita en 23 horas: no se puede cancelar.
    expect(puedeCancelar({ fecha: "2026-11-08", hora: "09:00" }, hoy)).toBe(false);
    // Cita el mismo día: no se puede cancelar.
    expect(puedeCancelar({ fecha: "2026-11-07", hora: "18:00" }, hoy)).toBe(false);
  });
});
