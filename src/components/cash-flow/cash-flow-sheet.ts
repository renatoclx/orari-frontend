// Linhas da planilha do fluxo de caixa a partir da resposta da API.
import type {
  CashFlowResponse,
  CashFlowSplit,
  InflowOrigin,
} from "@/types/cash-flow";

export type SheetRow = {
  key: string;
  label: string;
  /** section: título do bloco; line: uma origem ou categoria; os demais, totais. */
  kind: "section" | "line" | "total" | "result" | "balance";
  /** Um valor por período, na ordem dos períodos (null: vazio, "--"). */
  values: (string | null)[];
};

const ORIGINS: { key: InflowOrigin; label: string }[] = [
  { key: "appointments", label: "Atendimentos" },
  { key: "packages", label: "Pacotes" },
  { key: "products", label: "Produtos" },
];

// Pago + previsto, em centavos para não acumular erro de ponto flutuante.
const cents = (value: string) => Math.round(Number(value) * 100);
// Total e resultado zerados ficam vazios ("--"), como as linhas; o saldo não:
// R$ 0,00 de saldo é informação, diferente de "sem saldo".
const nonZero = (value: string) => (cents(value) === 0 ? null : value);
const cellOf = (split: CashFlowSplit | undefined): string | null => {
  if (!split) return null;
  const total = cents(split.realized) + cents(split.forecast);
  return total === 0 ? null : (total / 100).toFixed(2);
};

/**
 * Entradas por origem, saídas por categoria, totais, resultado e saldos. Uma
 * origem sem valor no intervalo inteiro não vira linha (as categorias já vêm
 * só as do intervalo).
 */
export function buildSheet(data: CashFlowResponse): SheetRow[] {
  const { periods } = data;
  const column = (pick: (index: number) => string | null) =>
    periods.map((_, index) => pick(index));

  const inflowLines = ORIGINS.map(({ key, label }) => ({
    key: `in-${key}`,
    label,
    kind: "line" as const,
    values: column((i) => cellOf(periods[i].inflows[key])),
  })).filter((row) => row.values.some((value) => value !== null));

  const outflowLines = data.categories.map((category) => ({
    key: `out-${category.id}`,
    label: category.name,
    kind: "line" as const,
    values: column((i) => cellOf(periods[i].outflows[category.id])),
  }));

  return [
    { key: "inflows", label: "Entradas", kind: "section", values: [] },
    ...inflowLines,
    {
      key: "inflow-total",
      label: "Total de entradas",
      kind: "total",
      values: column((i) => nonZero(periods[i].inflow)),
    },
    { key: "outflows", label: "Saídas", kind: "section", values: [] },
    ...outflowLines,
    {
      key: "outflow-total",
      label: "Total de saídas",
      kind: "total",
      values: column((i) => nonZero(periods[i].outflow)),
    },
    {
      key: "net",
      label: "Resultado",
      kind: "result",
      values: column((i) => nonZero(periods[i].net)),
    },
    {
      key: "opening",
      label: "Saldo inicial",
      kind: "balance",
      values: column((i) => periods[i].openingBalance),
    },
    {
      key: "closing",
      label: "Saldo final",
      kind: "balance",
      values: column((i) => periods[i].closingBalance),
    },
  ];
}
