import { buildSheet } from "@/components/cash-flow/cash-flow-sheet";
import {
  periodLabel,
  periodWhen,
  sheetMoney,
} from "@/components/cash-flow/cash-flow-format";
import { EmptyValue } from "@/components/shared/EmptyValue";
import type { CashFlowResponse } from "@/types/cash-flow";
import { cn } from "cn";

/**
 * A planilha do fluxo de caixa (computador): origens e categorias nas linhas,
 * períodos nas colunas. Rola na horizontal dentro do card, com a coluna dos
 * nomes fixa; o previsto fica em cinza.
 */
export function CashFlowSheet({ data }: { data: CashFlowResponse }) {
  const rows = buildSheet(data);
  const when = data.periods.map((period) =>
    periodWhen(data.view, period.period, data.today),
  );
  const columns = data.periods.length + 1;

  return (
    <section
      aria-labelledby="cash-flow-sheet-title"
      className="flex min-w-0 flex-col rounded-card border border-border bg-card max-md:hidden"
    >
      <div className="border-b border-border p-4">
        <h2 id="cash-flow-sheet-title" className="font-semibold">
          Planilha
        </h2>
        <p className="text-sm text-muted-foreground">
          Valores em reais. Colunas em cinza são previstas: o que ainda vai
          vencer.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              <th
                scope="col"
                className="sticky left-0 z-10 min-w-44 border-b border-border bg-card px-4 py-2 text-left font-medium text-muted-foreground"
              >
                <span className="sr-only">Linha</span>
              </th>
              {data.periods.map((period, index) => (
                <th
                  key={period.period}
                  scope="col"
                  className={cn(
                    "border-b border-border px-3 py-2 text-right font-medium whitespace-nowrap tabular-nums",
                    when[index] === "future" && "text-muted-foreground",
                    when[index] === "current" && "bg-muted",
                  )}
                >
                  {periodLabel(data.view, period.period)}
                  {when[index] === "current" && (
                    <span className="block text-xs font-normal text-muted-foreground">
                      {data.view === "day" ? "hoje" : "este mês"}
                    </span>
                  )}
                  {when[index] === "future" && (
                    <span className="block text-xs font-normal">Previsto</span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) =>
              row.kind === "section" ? (
                <tr key={row.key}>
                  <th
                    scope="colgroup"
                    colSpan={columns}
                    className="border-b border-border bg-card px-4 pt-4 pb-1 text-left text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                  >
                    <span className="sticky left-4">{row.label}</span>
                  </th>
                </tr>
              ) : (
                <tr
                  key={row.key}
                  className={cn(row.kind !== "line" && "font-semibold")}
                >
                  <th
                    scope="row"
                    className={cn(
                      "sticky left-0 z-10 border-b border-border bg-card px-4 py-2 text-left font-normal whitespace-nowrap",
                      row.kind === "line" && "pl-6",
                      row.kind !== "line" && "font-semibold",
                    )}
                  >
                    {row.label}
                  </th>
                  {row.values.map((value, index) => (
                    <td
                      key={data.periods[index].period}
                      className={cn(
                        "border-b border-border px-3 py-2 text-right whitespace-nowrap tabular-nums",
                        when[index] === "future" && "text-muted-foreground",
                        when[index] === "current" && "bg-muted",
                        value !== null &&
                          Number(value) < 0 &&
                          row.kind !== "line" &&
                          "text-destructive dark:text-red-400",
                      )}
                    >
                      <EmptyValue>
                        {value !== null && Number(value) !== 0
                          ? sheetMoney(value)
                          : null}
                      </EmptyValue>
                    </td>
                  ))}
                </tr>
              ),
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
