// Textos do fluxo de caixa: rótulos dos períodos e valores.
import type { CashFlowView } from "@/types/cash-flow";

const MONTHS = [
  "jan", "fev", "mar", "abr", "mai", "jun",
  "jul", "ago", "set", "out", "nov", "dez",
];
const MONTHS_LONG = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

/** Cabeçalho da coluna: "01/12" (dia) ou "dez/26" (mês). */
export function periodLabel(view: CashFlowView, period: string): string {
  const [year, month, day] = period.split("-");
  return view === "day"
    ? `${day}/${month}`
    : `${MONTHS[Number(month) - 1]}/${year.slice(2)}`;
}

/** "dezembro de 2026". */
export function monthLong(month: string): string {
  const [year, m] = month.split("-");
  return `${MONTHS_LONG[Number(m) - 1]} de ${year}`;
}

/** "jan/26". */
export function monthShort(month: string): string {
  return periodLabel("month", month);
}

const number = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Valor da planilha, sem "R$" (o título da tabela diz que é em reais). */
export function sheetMoney(value: string): string {
  return number.format(Number(value));
}

/** O período já terminou, é o atual ou é futuro (em relação a hoje). */
export function periodWhen(
  view: CashFlowView,
  period: string,
  today: string,
): "past" | "current" | "future" {
  const current = view === "day" ? today : today.slice(0, 7);
  if (period === current) return "current";
  return period < current ? "past" : "future";
}
