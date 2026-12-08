import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { mesNombre, toISODate } from "@/lib/dientitos";
import { cn } from "@/lib/utils";

const DOW = ["L", "M", "M", "J", "V", "S", "D"];

export function MonthCalendar({
  marcadas,
  onSelect,
}: {
  marcadas: Set<string>;
  onSelect?: (iso: string) => void;
}) {
  const hoy = new Date();
  const [cursor, setCursor] = useState(() => new Date(hoy.getFullYear(), hoy.getMonth(), 1));
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const offset = (new Date(year, month, 1).getDay() + 6) % 7; // Monday first
  const dias = new Date(year, month + 1, 0).getDate();
  const hoyIso = toISODate(hoy);

  const cells: (number | null)[] = [...Array(offset).fill(null), ...Array.from({ length: dias }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);

  return (
    <div className="rounded-sm bg-panel p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-nav text-base font-bold first-letter:uppercase text-foreground">
          {mesNombre(month)} de {year}
        </h3>
        <div className="flex gap-1">
          <button
            aria-label="Mes anterior"
            onClick={() => setCursor(new Date(year, month - 1, 1))}
            className="grid size-7 place-items-center rounded-sm hover:bg-role-soft"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            aria-label="Mes siguiente"
            onClick={() => setCursor(new Date(year, month + 1, 1))}
            className="grid size-7 place-items-center rounded-sm hover:bg-role-soft"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px]">
        {DOW.map((d, i) => (
          <div key={i} className="pb-1 font-semibold text-muted-foreground">{d}</div>
        ))}
        {cells.map((d, i) => {
          if (!d) return <div key={i} />;
          const iso = toISODate(new Date(year, month, d));
          const pasado = iso < hoyIso;
          const marcada = marcadas.has(iso);
          return (
            <button
              key={i}
              disabled={pasado || !onSelect}
              onClick={() => onSelect?.(iso)}
              title={marcada ? "Tienes cita este día" : onSelect && !pasado ? "Agendar este día" : undefined}
              className={cn(
                "relative h-10 rounded-sm bg-background text-xs transition-colors",
                pasado ? "text-muted-foreground/60" : "hover:bg-role-soft",
                iso === hoyIso && "ring-2 ring-foreground/40",
                marcada && "bg-role-strong font-bold text-primary-foreground hover:bg-role-strong",
                "disabled:cursor-default",
              )}
            >
              {d}
            </button>
          );
        })}
      </div>
    </div>
  );
}
