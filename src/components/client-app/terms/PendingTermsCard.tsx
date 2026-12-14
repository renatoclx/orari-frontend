import Link from "next/link";
import { homeTermsText } from "./app-terms";

/** Aviso do Início: há termos esperando a assinatura do cliente. */
export function PendingTermsCard({ count }: { count: number }) {
  return (
    <section className="space-y-3 rounded-card border border-primary/60 bg-card p-4">
      <p className="font-semibold">{homeTermsText(count)}</p>
      <Link
        href="/app/menu/termos"
        className="flex h-12 w-full items-center justify-center rounded-lg bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/90"
      >
        Ver termos
      </Link>
    </section>
  );
}
