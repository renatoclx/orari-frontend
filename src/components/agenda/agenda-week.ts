import { shiftDateString, toDateString } from "@/utils/time";

const MONTHS = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

const SHORT_WEEK_DAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

/** Segunda a domingo da semana que contém a data ("aaaa-mm-dd"). */
export function weekDays(date: string): string[] {
  // getUTCDay: 0 é domingo; a semana da agenda começa na segunda.
  const sinceMonday = (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
  const monday = shiftDateString(date, -sinceMonday);
  return Array.from({ length: 7 }, (_, index) =>
    shiftDateString(monday, index),
  );
}

const parts = (date: string) => {
  const [year, month, day] = date.split("-").map(Number);
  return { year, month: MONTHS[month - 1], day };
};

/**
 * A semana por extenso, sem repetir o que é igual: "7 a 13 de dezembro de
 * 2026", "30 de novembro a 6 de dezembro de 2026" ou, na virada do ano,
 * "28 de dezembro de 2026 a 3 de janeiro de 2027".
 */
export function weekLabel(days: string[]): string {
  const first = parts(days[0]);
  const last = parts(days[days.length - 1]);
  const end = `${last.day} de ${last.month} de ${last.year}`;
  if (first.year !== last.year) {
    return `${first.day} de ${first.month} de ${first.year} a ${end}`;
  }
  if (first.month !== last.month) {
    return `${first.day} de ${first.month} a ${end}`;
  }
  return `${first.day} a ${end}`;
}

/** Cabeçalho da coluna do dia: "Seg" e "07/12". */
export function weekDayHeader(date: string): { weekDay: string; day: string } {
  const [, month, day] = date.split("-");
  return {
    weekDay: SHORT_WEEK_DAYS[new Date(`${date}T00:00:00Z`).getUTCDay()],
    day: `${day}/${month}`,
  };
}

/**
 * Separa os itens pelo dia em que começam, no fuso da empresa. Todos os dias
 * pedidos aparecem no resultado, mesmo vazios; item de outro dia fica de fora.
 */
export function groupByDay<T>(
  items: T[],
  days: string[],
  startOf: (item: T) => string,
  timeZone: string,
): Map<string, T[]> {
  const groups = new Map(days.map((day) => [day, [] as T[]]));
  for (const item of items) {
    groups.get(toDateString(new Date(startOf(item)), timeZone))?.push(item);
  }
  return groups;
}
