"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import {
  Ban,
  Download,
  FileX2,
  RefreshCw,
  Signature,
  TabletSmartphone,
  Undo2,
} from "lucide-react";
import { toast } from "sonner";
import {
  retryTermPdfAction,
  signAsProfessionalAction,
} from "@/app/(admin)/term-actions";
import { InPersonSignDialog } from "@/components/terms/documents/InPersonSignDialog";
import {
  TermReasonDialog,
  type TermReasonKind,
} from "@/components/terms/documents/TermReasonDialog";
import {
  downloadTermPdf,
  downloadTermRevocationPdf,
} from "@/components/terms/documents/term-pdf";
import {
  canCancelTerm,
  canDownloadRevocationReceipt,
  canRevokeTerm,
  canSignInPerson,
} from "@/components/terms/documents/term-status";
import { Button } from "@/components/ui/button";
import type { TermDetail } from "@/types/term-document";

const POLL_INTERVAL_MS = 5000;
const POLL_MAX_MS = 5 * 60 * 1000;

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

  const [retries, setRetries] = useState(0);
  // Falha definitiva (pdfFailed) não melhora sozinha: sem espera, só "Gerar de novo".
  const generating =
    term.status === "SIGNED" && !term.pdfReady && !term.pdfFailed;
  // Enquanto o PDF é gerado, confere de tempos em tempos até ficar pronto;
  // desiste após 5 minutos para não consultar a API para sempre.
  // `retries` reinicia a contagem depois de "Gerar de novo".
  useEffect(() => {
    if (!generating) return;
    const timer = setInterval(() => router.refresh(), POLL_INTERVAL_MS);
    const cap = setTimeout(() => clearInterval(timer), POLL_MAX_MS);
    return () => {
      clearInterval(timer);
      clearTimeout(cap);
    };
  }, [generating, router, retries]);

  function retryPdf() {
    startTransition(async () => {
      const result = await retryTermPdfAction(term.id);
      if (result.ok) {
        toast.success("Gerando o documento de novo.");
        setRetries((count) => count + 1);
        router.refresh();
      } else {
        toast.error("Não foi possível gerar o documento.", {
          description: result.message,
        });
      }
    });
  }

  function signAsProfessional() {
    startTransition(async () => {
      const result = await signAsProfessionalAction(term.id);
      if (result.ok) {
        toast.success("Documento assinado.");
        router.refresh();
      } else {
        toast.error("Não foi possível assinar o documento.", {
          description: result.message,
        });
      }
    });
  }

  return (
    <div className="flex flex-wrap gap-2 max-sm:flex-col">
      {canSign && term.canSignAsProfessional && (
        <Button disabled={pending} onClick={signAsProfessional}>
          <Signature aria-hidden="true" />
          {pending ? "Assinando…" : "Assinar"}
        </Button>
      )}
      {canSign && canSignInPerson(term.status) && (
        <Button variant="outline" onClick={() => setSigningHere(true)}>
          <TabletSmartphone aria-hidden="true" />
          Assinar neste aparelho
        </Button>
      )}
      {term.pdfReady && (
        // Cor primária: com o termo assinado, baixar é a ação principal.
        <Button onClick={() => downloadTermPdf(term.id)}>
          <Download aria-hidden="true" />
          Baixar PDF
        </Button>
      )}
      {canDownloadRevocationReceipt(term.status, term.pdfReady) && (
        // Outline: o "Baixar PDF" (documento assinado) segue como ação principal.
        <Button
          variant="outline"
          onClick={() => downloadTermRevocationPdf(term.id)}
        >
          <FileX2 aria-hidden="true" />
          Comprovante de revogação
        </Button>
      )}
      {generating && (
        <Button disabled>
          <Download aria-hidden="true" />
          Gerando documento…
        </Button>
      )}
      {term.pdfFailed && (
        <>
          <p role="alert" className="self-center text-sm text-destructive">
            Não foi possível gerar o documento.
          </p>
          {canSign && (
            <Button
              variant="outline"
              className="h-10"
              disabled={pending}
              onClick={retryPdf}
            >
              <RefreshCw aria-hidden="true" />
              {pending ? "Gerando…" : "Gerar de novo"}
            </Button>
          )}
        </>
      )}
      {canRemove && canCancelTerm(term.status) && (
        <Button variant="outline" onClick={() => setReason("cancel")}>
          <Ban aria-hidden="true" />
          Cancelar documento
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
