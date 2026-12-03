"use client";

import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
} from "recharts";
import { periodLabel } from "@/components/cash-flow/cash-flow-format";
import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart";
import type { CashFlowResponse, CashFlowView } from "@/types/cash-flow";
import { formatPrice } from "@/utils/format";

// Entradas e saídas com o índigo e o laranja da paleta categórica (vizinhos na
// ordem fixa, validados); vermelho e verde lado a lado confundem quem tem
// daltonismo. O saldo é uma linha na cor do texto.
const config = {
  inflow: { label: "Entradas", color: "var(--chart-cat-1)" },
  outflow: { label: "Saídas", color: "var(--chart-cat-2)" },
  balance: { label: "Saldo final", color: "var(--foreground)" },
} satisfies ChartConfig;

type Row = {
  period: string;
  inflow: number;
  outflow: number;
  balance: number | null;
  forecast: boolean;
};

// Eixo em reais, curto ("R$ 1,2 mil").
const axisMoney = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 1,
});

function TooltipBody({
  active,
  payload,
  view,
}: {
  active?: boolean;
  payload?: { payload: Row }[];
  view: CashFlowView;
}) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  const lines: { key: keyof typeof config; value: number }[] = [
    { key: "inflow", value: row.inflow },
    { key: "outflow", value: row.outflow },
  ];
  if (row.balance !== null) lines.push({ key: "balance", value: row.balance });
  return (
    <div className="grid min-w-44 gap-1.5 rounded-overlay border border-border bg-popover px-3 py-2 text-xs shadow-lg">
      <p className="font-medium">
        {periodLabel(view, row.period)}
        {row.forecast && (
          <span className="ml-1 font-normal text-muted-foreground">
            (previsto)
          </span>
        )}
      </p>
      {lines.map(({ key, value }) => (
        <p key={key} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span
              className="size-2.5 rounded-[2px]"
              style={{ background: config[key].color }}
              aria-hidden="true"
            />
            {config[key].label}
          </span>
          <span className="font-medium tabular-nums">{formatPrice(value)}</span>
        </p>
      ))}
    </div>
  );
}

/** Entradas e saídas por período (o previsto mais claro) e a linha do saldo. */
export function CashFlowChart({ data }: { data: CashFlowResponse }) {
  const rows: Row[] = data.periods.map((period) => ({
    period: period.period,
    inflow: Number(period.inflow),
    outflow: Number(period.outflow),
    balance:
      period.closingBalance === null ? null : Number(period.closingBalance),
    forecast: period.forecast,
  }));
  const withBalance = rows.some((row) => row.balance !== null);
  const empty = rows.every((row) => row.inflow === 0 && row.outflow === 0);
  const keys = withBalance
    ? (["inflow", "outflow", "balance"] as const)
    : (["inflow", "outflow"] as const);

  return (
    <section
      aria-labelledby="cash-flow-chart-title"
      className="flex min-w-0 flex-col gap-3 rounded-card border border-border bg-card p-4"
    >
      <div>
        <h2 id="cash-flow-chart-title" className="font-semibold">
          Entradas e saídas
        </h2>
        <p className="text-sm text-muted-foreground">
          Por {data.view === "day" ? "dia" : "mês"}; o previsto aparece mais
          claro. Passe o mouse nas barras para ver os valores.
        </p>
      </div>
      {empty && !withBalance ? (
        <p className="flex flex-1 items-center justify-center py-6 text-sm text-muted-foreground">
          Nenhuma entrada ou saída no período.
        </p>
      ) : (
        <ChartContainer
          config={config}
          className="aspect-auto h-52 w-full sm:h-64"
          // Leitor de tela: a planilha abaixo traz os mesmos valores.
          aria-label="Gráfico de entradas, saídas e saldo por período"
          role="img"
        >
          <ComposedChart data={rows} margin={{ left: 4, right: 4, top: 8 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="period"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={12}
              tickFormatter={(period: string) =>
                periodLabel(data.view, period)
              }
            />
            <YAxis
              width={64}
              tickLine={false}
              axisLine={false}
              tickFormatter={(value: number) => axisMoney.format(value)}
            />
            <ChartTooltip
              cursor={{ fill: "var(--muted)" }}
              content={<TooltipBody view={data.view} />}
            />
            {(["inflow", "outflow"] as const).map((key) => (
              <Bar
                key={key}
                dataKey={key}
                fill={`var(--color-${key})`}
                maxBarSize={24}
                radius={[4, 4, 0, 0]}
              >
                {rows.map((row) => (
                  <Cell
                    key={row.period}
                    fillOpacity={row.forecast ? 0.4 : 1}
                  />
                ))}
              </Bar>
            ))}
            {withBalance && (
              <Line
                dataKey="balance"
                type="monotone"
                stroke="var(--color-balance)"
                strokeWidth={2}
                dot={false}
                connectNulls={false}
              />
            )}
          </ComposedChart>
        </ChartContainer>
      )}
      <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {keys.map((key) => (
          <li key={key} className="flex items-center gap-1.5 whitespace-nowrap">
            <span
              className={
                key === "balance" ? "h-0.5 w-3" : "size-2.5 rounded-[2px]"
              }
              style={{ background: config[key].color }}
              aria-hidden="true"
            />
            {config[key].label}
          </li>
        ))}
      </ul>
    </section>
  );
}
