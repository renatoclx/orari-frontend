"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Download, FileX2, Loader2, PenLine, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { revokeAppTermAction } from "@/app/app/term-actions";
import { MenuSubpageHeader } from "@/components/client-app/MenuSubpageHeader";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { TermContent } from "@/components/terms/TermContent";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { AppTermSignFlow } from "./AppTermSignFlow";
import { termActions, termBadge, termRevokedLabel } from "./app-terms";
import type { SignatureResult } from "@/components/terms/signature/SignaturePad";
import type { ClientTermDetail } from "@/types/app-term";

// Mesma espera do painel (TermDetailActions): confere a cada 5 s e desiste
// depois de 5 min, para não consultar a API para sempre.
const POLL_INTERVAL_MS = 5000;
const POLL_MAX_MS = 5 * 60 * 1000;

/**
 * Detalhe do termo no app: texto completo, itens de marcar (desmarcados até o
 * cliente escolher) e as ações da situação (assinar, baixar, revogar). O
 * termo cancelado só mostra o aviso.
 */
export function AppTermDetail({
  term,
  savedSignature,
}: {
  term: ClientTermDetail;
  /** Assinatura guardada da conta, oferecida como "Usar a mesma assinatura". */
  savedSignature: SignatureResult | null;
}) {
  const [signing, setSigning] = useState(false);
  const [checked, setChecked] = useState<string[]>([]);
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  const [pending, startTransition] = useTransition();
  const actions = termActions(term);
  const badge = termBadge(term.status);
  const router = useRouter();

  // O PDF é gerado em segundo plano depois da última assinatura: enquanto não
  // fica pronto, a tela se atualiza sozinha (sem precisar recarregar).
  useEffect(() => {
    if (!actions.generating) return;
    const timer = setInterval(() => router.refresh(), POLL_INTERVAL_MS);
    const cap = setTimeout(() => clearInterval(timer), POLL_MAX_MS);
    return () => {
      clearInterval(timer);
      clearTimeout(cap);
    };
  }, [actions.generating, router]);

  if (term.cancelled) {
    return (
      <>
        <MenuSubpageHeader
          title="Documento"
          backHref="/app/menu/termos"
          backLabel="Documentos"
        />
        <p className="rounded-card border border-border bg-card p-4 text-sm text-muted-foreground">
          Este documento foi cancelado pela empresa.
        </p>
      </>
    );
  }

  if (signing) {
    return (
      <AppTermSignFlow
        term={term}
        savedSignature={savedSignature}
        checkedItems={checked}
        onBack={() => setSigning(false)}
        onDone={() => setSigning(false)}
      />
    );
  }

  function revoke() {
    startTransition(async () => {
      const result = await revokeAppTermAction(term.id);
      if (result.ok) {
        toast.success("Documento revogado.");
        setConfirmRevoke(false);
      } else toast.error(result.message);
    });
  }

  // Depois de assinado, mostra o que o cliente marcou (sem poder mudar).
  const readOnly = !actions.sign;
  const marked = term.clientChecked ?? [];

  return (
    <>
      <MenuSubpageHeader
        title={term.title}
        description={term.subtitle ?? term.placeName}
        backHref="/app/menu/termos"
        backLabel="Documentos"
      />
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={badge.variant}>{badge.label}</Badge>
        {term.status === "REVOKED" && term.revokedAt && (
          <span className="text-sm text-muted-foreground">
            {termRevokedLabel(term.revokedAt)}
          </span>
        )}
      </div>

      <article className="rounded-card border border-border bg-card p-4">
        <TermContent doc={term.body} />
      </article>

      {term.checkItems.length > 0 && (
        <ul className="space-y-3">
          {term.checkItems.map((item) => (
            <li key={item.key} className="flex items-start gap-3">
              <Checkbox
                id={`check-${item.key}`}
                disabled={readOnly}
                checked={
                  readOnly
                    ? marked.includes(item.key)
                    : checked.includes(item.key)
                }
                onCheckedChange={(value) =>
                  setChecked((current) =>
                    value
                      ? [...current, item.key]
                      : current.filter((key) => key !== item.key),
                  )
                }
              />
              <Label htmlFor={`check-${item.key}`}>{item.label}</Label>
            </li>
          ))}
        </ul>
      )}

      <div className="space-y-3">
        {actions.sign && (
          <Button className="h-12 w-full" onClick={() => setSigning(true)}>
            <PenLine aria-hidden="true" />
            Assinar
          </Button>
        )}
        {actions.download && (
          <a
            href={`/app/menu/termos/${term.id}/pdf`}
            className={cn(buttonVariants(), "h-12 w-full")}
          >
            <Download aria-hidden="true" />
            Baixar documento
          </a>
        )}
        {actions.revocationReceipt && (
          <a
            href={`/app/menu/termos/${term.id}/revocation`}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "h-12 w-full",
            )}
          >
            <FileX2 aria-hidden="true" />
            Baixar comprovante de revogação
          </a>
        )}
        {actions.generating && (
          <Button className="h-12 w-full" disabled>
            <Loader2 className="animate-spin" aria-hidden="true" />
            Gerando documento…
          </Button>
        )}
        {actions.revoke && (
          <Button
            variant="outline"
            className="h-12 w-full"
            onClick={() => setConfirmRevoke(true)}
          >
            <Undo2 aria-hidden="true" />
            Revogar
          </Button>
        )}
      </div>

      <ConfirmDialog
        open={confirmRevoke}
        onOpenChange={setConfirmRevoke}
        title="Revogar este documento?"
        description="A empresa verá que você revogou e o documento deixa de valer."
        confirmLabel="Revogar"
        pendingLabel="Revogando…"
        pending={pending}
        destructive
        icon={Undo2}
        onConfirm={revoke}
      />
    </>
  );
}
