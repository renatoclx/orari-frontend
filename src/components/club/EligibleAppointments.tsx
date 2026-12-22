"use client";

import type { EligibleAppointmentsResult } from "@/app/(admin)/club-actions";
import { shortDayLabel } from "@/components/recurrences/recurrence-schedule";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { toDateString, toTimeString } from "@/utils/time";

type EligibleAppointmentsProps = {
  loading: boolean;
  /** Nulo enquanto falta escolher o cliente ou o clube. */
  result: EligibleAppointmentsResult | null;
  chosen: string[];
  onChange: (ids: string[]) => void;
  timeZone: string;
};

/** Horários já marcados do cliente que podem passar para o clube. */
export function EligibleAppointments({
  loading,
  result,
  chosen,
  onChange,
  timeZone,
}: EligibleAppointmentsProps) {
  if (loading) {
    return (
      <div className="space-y-2" aria-busy="true">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-14 w-full" />
      </div>
    );
  }
  if (!result) return null;
  if (!result.ok) {
    return (
      <p role="alert" className="text-sm text-destructive">
        Os horários já marcados não carregaram. {result.message}
      </p>
    );
  }
  if (result.items.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Nenhum horário já marcado entra neste clube.
      </p>
    );
  }
  return (
    <div className="space-y-2">
      <div>
        <h2 className="font-semibold">Horários já marcados</h2>
        <p className="text-sm text-muted-foreground">
          Os selecionados entram no clube e não serão cobrados.
        </p>
      </div>
      <ul className="divide-y divide-border rounded-control border border-border">
        {result.items.map((item) => (
          <li key={item.id}>
            {/* A linha inteira é a área de toque. */}
            <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 text-sm">
              <Checkbox
                checked={chosen.includes(item.id)}
                onCheckedChange={(checked) =>
                  onChange(
                    checked === true
                      ? [...chosen, item.id]
                      : chosen.filter((id) => id !== item.id),
                  )
                }
              />
              <span className="min-w-0">
                <span className="block font-medium tabular-nums">
                  {shortDayLabel(
                    toDateString(new Date(item.startAt), timeZone),
                  )}{" "}
                  às {toTimeString(item.startAt, timeZone)}
                </span>
                <span className="block text-muted-foreground">
                  {item.service.name} com {item.professional.name}
                </span>
              </span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}
