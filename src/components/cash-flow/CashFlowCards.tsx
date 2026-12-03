import { ArrowDownLeft, ArrowUpRight, Scale, Wallet } from "lucide-react";
import {
  SummaryCardContent as Card,
  summaryCardClass as cardClass,
} from "@/components/shared/SummaryCard";
import type { CashFlowResponse } from "@/types/cash-flow";
import { formatPrice } from "@/utils/format";

// Quanto do total é previsto (pendente com vencimento no período).
function forecastOf(data: CashFlowResponse, side: "in" | "out"): number {
  return data.periods.reduce((sum, period) => {
    const splits =
      side === "in"
        ? Object.values(period.inflows)
        : Object.values(period.outflows);
    return sum + splits.reduce((s, split) => s + Number(split.forecast), 0);
  }, 0);
}

const detail = (forecast: number, done: string) =>
  forecast > 0 ? `${formatPrice(forecast)} previsto` : done;

/** Entradas, saídas, resultado e saldo do intervalo (screens/fluxo-de-caixa.md). */
export function CashFlowCards({ data }: { data: CashFlowResponse }) {
  const { totals } = data;
  const net = Number(totals.net);
  const closing = totals.closingBalance;
  const last = data.periods.at(-1);
  // O saldo do fim é previsto quando o intervalo termina depois de hoje.
  const endsAhead = last
    ? last.period > (data.view === "day" ? data.today : data.today.slice(0, 7))
    : false;
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div className={cardClass}>
        <Card
          icon={ArrowDownLeft}
          label="Entradas"
          value={formatPrice(totals.inflow)}
          detail={detail(forecastOf(data, "in"), "Recebido no período")}
          tone="positive"
        />
      </div>
      <div className={cardClass}>
        <Card
          icon={ArrowUpRight}
          label="Saídas"
          value={formatPrice(totals.outflow)}
          detail={detail(forecastOf(data, "out"), "Pago no período")}
          tone="negative"
        />
      </div>
      <div className={cardClass}>
        <Card
          icon={Scale}
          label="Resultado"
          value={`${net > 0 ? "+" : ""}${formatPrice(net)}`}
          detail="Entradas menos saídas"
          tone={net < 0 ? "negative" : net > 0 ? "positive" : "neutral"}
        />
      </div>
      <div className={cardClass}>
        <Card
          icon={Wallet}
          label="Saldo final"
          value={closing === null ? "--" : formatPrice(closing)}
          detail={
            closing === null
              ? "Informe o saldo inicial"
              : endsAhead
                ? "Previsto no fim do período"
                : "No fim do período"
          }
          tone={closing !== null && Number(closing) < 0 ? "negative" : "neutral"}
        />
      </div>
    </div>
  );
}
