import type { DayTimes } from "@/components/recurrences/RecurrenceDaysField";
import { WEEK_DAYS } from "@/components/recurrences/recurrence-schedule";
import type { RecurrenceDay } from "@/types/recurrence";
import { minutesToTime, timeToMinutes } from "@/utils/time";

/**
 * Outra turma do mesmo serviço em que o cliente também entra (ex.: segunda
 * numa turma, quinta em outra). Cada uma vira uma recorrência própria; o
 * profissional é o da turma.
 */
export type OtherClassDraft = {
  /** Chave estável da linha no formulário. */
  key: string;
  /** "" enquanto a turma não foi escolhida. */
  classGroupId: string;
  dayTimes: DayTimes;
};

export type OtherClassError = { classGroup?: string; days?: string };

/** Dias escolhidos (com horário) e o fim de cada sessão, na ordem da semana. */
export function toRecurrenceDays(
  dayTimes: DayTimes,
  duration: number,
): RecurrenceDay[] {
  return WEEK_DAYS.flatMap(({ id }) => {
    const start = dayTimes[id];
    if (!start) return [];
    return [
      {
        weekDay: id,
        startTime: start,
        endTime: minutesToTime(
          Math.min(24 * 60, timeToMinutes(start) + duration),
        ),
      },
    ];
  });
}

/** Quantos dias as outras turmas somam. */
export function otherClassDayCount(others: OtherClassDraft[]): number {
  return others.reduce(
    (total, other) => total + Object.keys(other.dayTimes).length,
    0,
  );
}

/** Cada outra turma precisa da turma e de ao menos um dia. Sem erro, vazio. */
export function otherClassErrors(
  others: OtherClassDraft[],
): Record<string, OtherClassError> {
  const errors: Record<string, OtherClassError> = {};
  for (const other of others) {
    const error: OtherClassError = {
      classGroup: other.classGroupId ? undefined : "Selecione a turma.",
      days:
        other.classGroupId && Object.keys(other.dayTimes).length === 0
          ? "Escolha ao menos um dia da turma."
          : undefined,
    };
    if (error.classGroup || error.days) errors[other.key] = error;
  }
  return errors;
}
