import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { TermDetailActions } from "@/components/terms/documents/TermDetailActions";
import { TermSignatures } from "@/components/terms/documents/TermSignatures";
import { TermStatusBadge } from "@/components/terms/documents/TermStatusBadge";
import { formatTermDateTime } from "@/components/terms/documents/term-status";
import { TermContent } from "@/components/terms/TermContent";
import { isUuid } from "@/lib/uuid";
import { requireFeature } from "@/lib/require-feature";
import { ApiError } from "@/services/api";
import { getTerm } from "@/services/term.service";
import { canAccess } from "@/utils/access";
import { formatDateOnly } from "@/utils/format";

// "text:produto" → "Produto"; data "2026-12-01" → "01/12/2026".
function fieldLabel(mergeKey: string): string {
  const name = mergeKey.includes(":")
    ? mergeKey.slice(mergeKey.indexOf(":") + 1)
    : mergeKey;
  return name.charAt(0).toUpperCase() + name.slice(1);
}
const fieldValue = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) ? formatDateOnly(value) : value;

/**
 * Detalhe do termo enviado (só ADMIN, com "Visualiza"): o texto congelado no
 * envio, os itens, os campos preenchidos, as assinaturas e as ações.
 */
export async function TermDetailPage({ id }: { id: string }) {
  const user = await requireFeature("terms");
  if (user.type !== "ADMIN" || !isUuid(id)) notFound();

  const term = await getTerm(id).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  });
  const timeZone = user.company.timezone;
  const fields = Object.entries(term.fieldValues).filter(([, value]) => value);
  const reason = term.cancelReason ?? term.revokeReason;
  const reasonAt = term.cancelledAt ?? term.revokedAt;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="space-y-1">
        <Link
          href="/termos"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
          Termos enviados
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold">{term.title}</h1>
          <TermStatusBadge status={term.status} />
        </div>
        {term.subtitle && (
          <p className="text-sm text-muted-foreground">{term.subtitle}</p>
        )}
      </div>

      <div className="min-h-0 flex-1 space-y-6 overflow-auto rounded-card border border-border bg-card p-6">
        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-muted-foreground">Cliente</dt>
            <dd className="font-medium">{term.client.name}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Profissional</dt>
            <dd className="font-medium">{term.professional.name}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Enviado em</dt>
            <dd className="font-medium tabular-nums">
              {formatTermDateTime(term.sentAt, timeZone)}
            </dd>
          </div>
        </dl>

        {reason && reasonAt && (
          <p className="rounded-card border border-destructive/30 bg-destructive/5 p-3 text-sm">
            {term.status === "REVOKED" ? "Revogado" : "Cancelado"} em{" "}
            <span className="tabular-nums">
              {formatTermDateTime(reasonAt, timeZone)}
            </span>
            . Motivo: {reason}
          </p>
        )}

        <TermDetailActions
          term={term}
          canSign={canAccess(user.access, "terms", "edit")}
          canRemove={canAccess(user.access, "terms", "remove")}
        />

        <TermContent doc={term.body} />

        {term.checkItems.length > 0 && (
          <section aria-labelledby="term-items" className="space-y-2">
            <h2 id="term-items" className="text-lg font-semibold">
              Itens
            </h2>
            <ul className="space-y-1 text-sm">
              {term.checkItems.map((item) => (
                <li key={item.key} className="flex gap-2">
                  {/* ☑/☐ só depois que o cliente assinou; antes, o item é só uma lista. */}
                  {term.clientChecked && (
                    <span aria-hidden="true">
                      {term.clientChecked.includes(item.key) ? "☑" : "☐"}
                    </span>
                  )}
                  <span>
                    {item.label}
                    {term.clientChecked && (
                      <span className="sr-only">
                        {term.clientChecked.includes(item.key)
                          ? " (marcado)"
                          : " (não marcado)"}
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {fields.length > 0 && (
          <section aria-labelledby="term-fields" className="space-y-2">
            <h2 id="term-fields" className="text-lg font-semibold">
              Campos preenchidos
            </h2>
            <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
              {fields.map(([key, value]) => (
                <div key={key} className="contents">
                  <dt className="text-muted-foreground">{fieldLabel(key)}</dt>
                  <dd>{fieldValue(value)}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        <TermSignatures signatures={term.signatures} timeZone={timeZone} />
      </div>
    </div>
  );
}
