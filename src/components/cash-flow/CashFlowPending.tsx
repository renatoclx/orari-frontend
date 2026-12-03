import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { CashFlowResponse, PendingTotal } from "@/types/cash-flow";
import { formatPrice } from "@/utils/format";

const count = (total: PendingTotal, one: string, many: string) =>
  `${total.count} ${total.count === 1 ? one : many}`;

/**
 * Pendências fora da linha do tempo: o que venceu sem pagamento e as cobranças
 * sem vencimento. Cada uma leva à tela que resolve, já filtrada.
 */
export function CashFlowPending({
  pending,
}: {
  pending: CashFlowResponse["pending"];
}) {
  const items = [
    {
      label: "A receber em atraso",
      total: pending.overdueReceivable,
      text: count(pending.overdueReceivable, "cobrança", "cobranças"),
      href: "/financeiro?status=atrasados&periodo=todos",
    },
    {
      label: "A receber sem vencimento",
      total: pending.undatedReceivable,
      text: count(pending.undatedReceivable, "cobrança", "cobranças"),
      href: "/financeiro?status=pendentes&periodo=todos",
    },
    {
      label: "A pagar em atraso",
      total: pending.overduePayable,
      text: count(pending.overduePayable, "conta", "contas"),
      href: "/financeiro/contas-a-pagar?status=atrasadas",
    },
  ].filter((item) => item.total.count > 0);

  return (
    <section
      aria-labelledby="cash-flow-pending-title"
      className="rounded-card border border-border bg-card p-4"
    >
      <h2 id="cash-flow-pending-title" className="font-semibold">
        Pendências
      </h2>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nada em atraso nem sem vencimento.
        </p>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            Ficam fora das colunas abaixo até serem pagas ou ganharem um
            vencimento.
          </p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-3">
            {items.map((item) => (
              <li key={item.label}>
                <Link
                  href={item.href}
                  className="flex items-center justify-between gap-3 rounded-control border border-border px-3 py-2 transition-colors hover:bg-muted"
                >
                  <span className="min-w-0">
                    <span className="block text-sm text-muted-foreground">
                      {item.label}
                    </span>
                    <span className="block font-semibold tabular-nums">
                      {formatPrice(item.total.amount)}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {item.text}
                    </span>
                  </span>
                  <ChevronRight
                    className="size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
