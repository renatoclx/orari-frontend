import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { termBadge, termSentLabel } from "./app-terms";
import type { AppTermItem, ClientTermList } from "@/types/app-term";

function TermRow({ term }: { term: AppTermItem }) {
  const badge = termBadge(term.status);
  return (
    <li>
      <Link
        href={`/app/menu/termos/${term.id}`}
        className="flex items-center gap-3 rounded-card border border-border bg-card p-4"
      >
        <div className="min-w-0 flex-1 space-y-1 text-sm">
          <p className="font-semibold">{term.title}</p>
          <p className="text-muted-foreground">{term.placeName}</p>
          <p className="text-muted-foreground">{termSentLabel(term.sentAt)}</p>
          <Badge variant={badge.variant}>{badge.label}</Badge>
        </div>
        <ChevronRight
          className="size-5 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
      </Link>
    </li>
  );
}

function Section({ title, items }: { title: string; items: AppTermItem[] }) {
  if (items.length === 0) return null;
  return (
    <section className="space-y-3">
      <h2 className="font-semibold">{title}</h2>
      <ul className="space-y-3">
        {items.map((term) => (
          <TermRow key={term.id} term={term} />
        ))}
      </ul>
    </section>
  );
}

/** Lista do Menu → Termos: "Para assinar" primeiro, depois "Assinados". */
export function AppTermList({ terms }: { terms: ClientTermList }) {
  if (terms.toSign.length === 0 && terms.signed.length === 0) {
    return (
      <p className="rounded-card border border-border bg-card p-4 text-sm text-muted-foreground">
        Nenhum documento por aqui.
      </p>
    );
  }
  return (
    <>
      <Section title="Para assinar" items={terms.toSign} />
      <Section title="Assinados" items={terms.signed} />
    </>
  );
}
