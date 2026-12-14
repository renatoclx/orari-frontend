"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import {
  Ban,
  Download,
  Signature,
  TabletSmartphone,
  Undo2,
} from "lucide-react";
import { toast } from "sonner";
import { signAsProfessionalAction } from "@/app/(admin)/term-actions";
import { InPersonSignDialog } from "@/components/terms/documents/InPersonSignDialog";
import {
  TermReasonDialog,
  type TermReasonKind,
} from "@/components/terms/documents/TermReasonDialog";
import { downloadTermPdf } from "@/components/terms/documents/term-pdf";
import {
  canCancelTerm,
  canRevokeTerm,
} from "@/components/terms/documents/term-status";
import { Button } from "@/components/ui/button";
import type { TermDetail } from "@/types/term-document";

type TermDetailActionsProps = {
  term: TermDetail;
  /** O usuário tem "Edita": pode assinar. */
  canSign: boolean;
  /** O usuário tem "Exclui/Inativa": pode cancelar e registrar revogação. */
  canRemove: boolean;
};

/** Botões do detalhe do termo; cada um só aparece quando faz sentido e é permitido. */
export function TermDetailActions({
  term,
  canSign,
  canRemove,
}: TermDetailActionsProps) {
  const router = useRouter();
  const [reason, setReason] = useState<TermReasonKind | null>(null);
  const [signingHere, setSigningHere] = useState(false);
  const [pending, startTransition] = useTransition();

  const generating = term.status === "SIGNED" && !term.pdfReady;
  // Enquanto o PDF é gerado, confere de tempos em tempos até ficar pronto.
  useEffect(() => {
    if (!generating) return;
    const timer = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(timer);
  }, [generating, router]);

  function signAsProfessional() {
    startTransition(async () => {
      const result = await signAsProfessionalAction(term.id);
      if (result.ok) {
        toast.success("Termo assinado.");
        router.refresh();
      } else {
        toast.error("Não foi possível assinar o termo.", {
          description: result.message,
        });
      }
    });
  }

  const clientPending =
    term.status === "AWAITING_BOTH" || term.status === "AWAITING_CLIENT";

  return (
    <div className="flex flex-wrap gap-2 max-sm:flex-col">
      {canSign && term.canSignAsProfessional && (
        <Button disabled={pending} onClick={signAsProfessional}>
          <Signature aria-hidden="true" />
          {pending ? "Assinando…" : "Assinar"}
        </Button>
      )}
      {canSign && clientPending && (
        <Button variant="outline" onClick={() => setSigningHere(true)}>
          <TabletSmartphone aria-hidden="true" />
          Assinar neste aparelho
        </Button>
      )}
      {term.pdfReady && (
        <Button variant="outline" onClick={() => downloadTermPdf(term.id)}>
          <Download aria-hidden="true" />
          Baixar PDF
        </Button>
      )}
      {generating && (
        <Button variant="outline" disabled>
          <Download aria-hidden="true" />
          Gerando documento…
        </Button>
      )}
      {canRemove && canCancelTerm(term.status) && (
        <Button variant="outline" onClick={() => setReason("cancel")}>
          <Ban aria-hidden="true" />
          Cancelar termo
        </Button>
      )}
      {canRemove && canRevokeTerm(term.status) && (
        <Button variant="outline" onClick={() => setReason("revoke")}>
          <Undo2 aria-hidden="true" />
          Registrar revogação
        </Button>
      )}

      <TermReasonDialog
        term={reason ? term : null}
        kind={reason ?? "cancel"}
        onClose={() => {
          setReason(null);
          router.refresh();
        }}
      />
      <InPersonSignDialog
        term={term}
        open={signingHere}
        onOpenChange={setSigningHere}
      />
    </div>
  );
}
