// Período da Visão geral do Clube (na URL), comum ao servidor e ao navegador.
// A leitura e a URL são as do relatório de pacotes; aqui ficam os atalhos.
import { monthOf } from "@/components/client-portfolio/portfolio-filters";
import { shortDate } from "@/components/club/club-text";
import { formatDateOnly } from "@/utils/format";
import { shiftDateString } from "@/utils/time";

export const CLUB_OVERVIEW_PATH = "/clube";

export type DayRange = { from: string; to: string };

/** Semana de segunda a domingo, como a do saldo do clube. */
export function weekOf(today: string): DayRange {
  const sinceMonday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
  const from = shiftDateString(today, -sinceMonday);
  return { from, to: shiftDateString(from, 6) };
}

/** Atalhos do filtro, a partir de hoje ("aaaa-mm-dd"). */
export function periodPresets(today: string) {
  return [
    { id: "today", label: "Hoje", from: today, to: today },
    { id: "week", label: "Esta semana", ...weekOf(today) },
    { id: "month", label: "Este mês", ...monthOf(today) },
  ];
}

/** Atalho em uso, ou nada num período escolhido à mão. Sem datas, é o mês. */
export function activePreset(filters: DayRange, today: string) {
  const presets = periodPresets(today);
  if (!filters.from) return presets.find((item) => item.id === "month");
  return presets.find(
    (item) => item.from === filters.from && item.to === filters.to,
  );
}

/** Título dos números do período: "Esta semana, de 21/12 a 27/12". */
export function periodTitle(filters: DayRange, today: string): string {
  const preset = activePreset(filters, today);
  const { from, to } = preset ?? filters;
  if (preset?.id === "today") return `Hoje, ${shortDate(today)}`;
  if (preset)
    return `${preset.label}, de ${shortDate(from)} a ${shortDate(to)}`;
  return from === to
    ? formatDateOnly(from)
    : `De ${formatDateOnly(from)} a ${formatDateOnly(to)}`;
}
