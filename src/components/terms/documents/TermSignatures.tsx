import { Check, Clock } from "lucide-react";
import { formatTermDateTime } from "@/components/terms/documents/term-status";
import type { TermDetail, TermSignerRole } from "@/types/term-document";

const ROLES: { role: TermSignerRole; label: string }[] = [
  { role: "PROFESSIONAL", label: "Profissional" },
  { role: "CLIENT", label: "Cliente" },
];

/** Bloco "Assinaturas": cada parte aparece pendente ou com data, hora e como assinou. */
export function TermSignatures({
  signatures,
  timeZone,
}: {
  signatures: TermDetail["signatures"];
  timeZone: string;
}) {
  return (
    <section aria-labelledby="term-signatures" className="space-y-3">
      <h2 id="term-signatures" className="text-lg font-semibold">
        Assinaturas
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {ROLES.map(({ role, label }) => {
          const signature = signatures.find((item) => item.role === role);
          return (
            <li
              key={role}
              className="flex items-start gap-3 rounded-card border border-border p-4"
            >
              {signature ? (
                <Check
                  className="mt-0.5 size-5 shrink-0 text-success"
                  aria-hidden="true"
                />
              ) : (
                <Clock
                  className="mt-0.5 size-5 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              )}
              <div className="text-sm">
                <p className="font-medium">{label}</p>
                {signature ? (
                  <p className="text-muted-foreground tabular-nums">
                    {formatTermDateTime(signature.signedAt, timeZone)} ·{" "}
                    {signature.method === "PANEL"
                      ? "Na plataforma"
                      : signature.method === "APP"
                        ? "Pelo app"
                        : `Presencial${signature.panelUserName ? `, com ${signature.panelUserName}` : ""}`}
                  </p>
                ) : (
                  <p className="text-muted-foreground">Pendente</p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
