import { periodLabel, periodWhen } from "@/components/cash-flow/cash-flow-format";
import type { CashFlowResponse } from "@/types/cash-flow";
import { formatPrice } from "@/utils/format";

/**
 * No celular, só os totais por período (a planilha é do computador). Na visão
 * diária, só os dias com movimento, mais o de hoje.
 */
export function CashFlowMobileList({ data }: { data: CashFlowResponse }) {
  const periods = data.periods.filter(
    (period) =>
      data.view === "month" ||
      Number(period.inflow) !== 0 ||
      Number(period.outflow) !== 0 ||
      period.period === data.today,
  );
  return (
    <section
      aria-label="Totais por período"
      className="rounded-card border border-border bg-card md:hidden"
    >
      {periods.length === 0 ? (
        <p className="p-4 text-sm text-muted-foreground">
          Nenhuma entrada ou saída no período.
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {periods.map((period) => {
            const when = periodWhen(data.view, period.period, data.today);
            return (
              <li key={period.period} className="space-y-1 p-4 text-sm">
                <p className="font-medium">
                  {periodLabel(data.view, period.period)}
                  {when !== "past" && (
                    <span className="ml-2 text-xs font-normal text-muted-foreground">
                      {when === "future"
                        ? "Previsto"
                        : data.view === "day"
                          ? "Hoje"
                          : "Este mês"}
                    </span>
                  )}
                </p>
                <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 tabular-nums">
                  <dt className="text-muted-foreground">Entradas</dt>
                  <dd className="text-right">{formatPrice(period.inflow)}</dd>
                  <dt className="text-muted-foreground">Saídas</dt>
                  <dd className="text-right">{formatPrice(period.outflow)}</dd>
                  <dt className="text-muted-foreground">Resultado</dt>
                  <dd className="text-right">{formatPrice(period.net)}</dd>
                  {period.closingBalance !== null && (
                    <>
                      <dt className="text-muted-foreground">Saldo final</dt>
                      <dd className="text-right font-medium">
                        {formatPrice(period.closingBalance)}
                      </dd>
                    </>
                  )}
                </dl>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
