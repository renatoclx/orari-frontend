import Link from "next/link";
import {
  CalendarCheck,
  CalendarDays,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  cashFlowHref,
  shiftMonth,
} from "@/components/cash-flow/cash-flow-filters";
import { monthLong, monthShort } from "@/components/cash-flow/cash-flow-format";
import { Button } from "@/components/ui/button";
import type { CashFlowView } from "@/types/cash-flow";

const VIEWS = [
  { value: "day", label: "Diário", icon: CalendarDays },
  { value: "month", label: "Mensal", icon: CalendarRange },
] as const;

/**
 * Diário (os dias do mês) ou Mensal (12 meses até o mês), e as setas que andam
 * um mês. Tudo por links: a visão e o mês ficam na URL.
 */
export function CashFlowToolbar({
  view,
  month,
  currentMonth,
}: {
  view: CashFlowView;
  month: string;
  /** Mês de hoje, "aaaa-mm": o botão "Mês atual" volta para ele. */
  currentMonth: string;
}) {
  const title =
    view === "day"
      ? monthLong(month)
      : `${monthShort(shiftMonth(month, -11))} a ${monthShort(month)}`;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div
        role="group"
        aria-label="Visão do fluxo de caixa"
        className="flex shrink-0 gap-0.5 rounded-control border border-border bg-card p-0.5"
      >
        {VIEWS.map(({ value, label, icon: Icon }) => (
          <Button
            key={value}
            variant={view === value ? "secondary" : "ghost"}
            size="sm"
            asChild
          >
            <Link
              href={cashFlowHref(value, month)}
              aria-current={view === value ? "page" : undefined}
            >
              <Icon aria-hidden="true" />
              {label}
            </Link>
          </Button>
        ))}
      </div>

      <div className="flex items-center gap-1">
        <Button variant="outline" size="icon" asChild>
          <Link
            href={cashFlowHref(view, shiftMonth(month, -1))}
            aria-label="Mês anterior"
          >
            <ChevronLeft aria-hidden="true" />
          </Link>
        </Button>
        <Button variant="outline" size="icon" asChild>
          <Link
            href={cashFlowHref(view, shiftMonth(month, 1))}
            aria-label="Próximo mês"
          >
            <ChevronRight aria-hidden="true" />
          </Link>
        </Button>
        <p className="ml-2 font-medium first-letter:uppercase">{title}</p>
      </div>

      {month !== currentMonth && (
        <Button variant="outline" asChild>
          <Link href={cashFlowHref(view, currentMonth)}>
            <CalendarCheck aria-hidden="true" />
            Mês atual
          </Link>
        </Button>
      )}
    </div>
  );
}
