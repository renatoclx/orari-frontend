import type { UncoveredAppointment } from "@/types/club";
import { formatDateOnly } from "@/utils/format";
import { toDateString, toTimeString } from "@/utils/time";

type UncoveredListProps = {
  appointments: UncoveredAppointment[];
  timeZone: string;
};

/** Horários marcados que saem do clube, antes de confirmar a troca ou o cancelamento. */
export function UncoveredList({ appointments, timeZone }: UncoveredListProps) {
  if (appointments.length === 0) return null;
  return (
    <section className="space-y-2">
      <h3 className="font-semibold">Horários que saem do clube</h3>
      <p className="text-muted-foreground">
        Continuam na agenda, agora cobrados.
      </p>
      {/* tabIndex: a lista longa rola pelo teclado. */}
      <ul
        tabIndex={0}
        aria-label="Horários que saem do clube"
        className="max-h-40 divide-y divide-border overflow-auto rounded-control border border-border"
      >
        {appointments.map((appointment) => (
          <li
            key={appointment.id}
            className="flex justify-between gap-3 px-3 py-2"
          >
            <span>{appointment.serviceName}</span>
            <span className="shrink-0 tabular-nums">
              {formatDateOnly(
                toDateString(new Date(appointment.startAt), timeZone),
              )}{" "}
              às {toTimeString(appointment.startAt, timeZone)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
