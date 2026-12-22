import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { termSentLabel } from "@/components/client-app/terms/app-terms";
import type { AppTermItem } from "@/types/app-term";

/**
 * Termos esperando a assinatura do profissional (só os pendentes: o app dele
 * não guarda histórico nem baixa PDF). Cartão no mesmo desenho dos clientes.
 */
export function ProTermList({ items }: { items: AppTermItem[] }) {
  if (items.length === 0) {
    return (
      <p className="rounded-card border border-border bg-card p-4 text-sm text-muted-foreground">
        Nenhum documento para assinar.
      </p>
    );
  }
  return (
    <ul className="space-y-3">
      {items.map((term) => (
        <li key={term.id}>
          <Link
            href={`/app/termos/${term.id}`}
            className="flex items-center gap-3 rounded-card border border-border bg-card p-4"
          >
            <span className="min-w-0 flex-1 space-y-1 text-sm">
              <span className="block font-semibold">{term.title}</span>
              <span className="block text-muted-foreground">
                {term.clientName}
              </span>
              <span className="block text-muted-foreground">
                {termSentLabel(term.sentAt)}
              </span>
            </span>
            <ChevronRight
              className="size-5 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}
