"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PenLine } from "lucide-react";
import { toast } from "sonner";
import {
  saveProSignatureAction,
  signProTermAction,
} from "@/app/app/term-actions";
import { MenuSubpageHeader } from "@/components/client-app/MenuSubpageHeader";
import { termBadge } from "@/components/client-app/terms/app-terms";
import { MySignatureDialog } from "@/components/terms/signature/MySignatureDialog";
import { TermContent } from "@/components/terms/TermContent";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { isMissingSignatureMessage } from "./pro-terms";
import type { AppTermDetail } from "@/types/app-term";

type ProTermDetailProps = {
  term: AppTermDetail;
  /** Assinatura salva do profissional (null = ainda não cadastrou). */
  savedImage: string | null;
  /** Nome do profissional, sugerido na opção "Digitar". */
  suggestedName: string;
  /** Sem "Edita" em termos a API recusa gravar a assinatura. */
  canEditSignature: boolean;
};

/**
 * Termo do profissional no app: texto completo, o que o cliente marcou e o
 * botão "Assinar" (um toque, usa a assinatura salva). Sem assinatura salva, o
 * toque abre "Minha assinatura" e, ao salvar, assina em seguida.
 */
export function ProTermDetail({
  term,
  savedImage,
  suggestedName,
  canEditSignature,
}: ProTermDetailProps) {
  const router = useRouter();
  const [image, setImage] = useState(savedImage);
  const [signatureOpen, setSignatureOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const badge = termBadge(term.status);

  if (term.cancelled) {
    return (
      <>
        <MenuSubpageHeader
          title="Documento"
          backHref="/app/termos"
          backLabel="Documentos"
        />
        <p className="rounded-card border border-border bg-card p-4 text-sm text-muted-foreground">
          Este documento foi cancelado pela empresa.
        </p>
      </>
    );
  }

  function sign() {
    startTransition(async () => {
      const result = await signProTermAction(term.id);
      if (result.ok) {
        toast.success("Documento assinado.");
        // O termo assinado sai da lista de pendentes: volta a ela.
        router.replace("/app/termos");
        return;
      }
      // A API também recusa quando a assinatura sumiu: leva ao cadastro.
      if (isMissingSignatureMessage(result.message)) {
        setImage(null);
        setSignatureOpen(true);
      } else toast.error(result.message);
    });
  }

  // Sem assinatura salva não adianta chamar a API: abre o cadastro direto.
  function handleSignClick() {
    if (image) sign();
    else setSignatureOpen(true);
  }

  function handleSaved(saved: string) {
    setImage(saved);
    setSignatureOpen(false);
    sign();
  }

  const marked = term.clientChecked ?? [];

  return (
    <>
      <MenuSubpageHeader
        title={term.title}
        description={term.clientName}
        backHref="/app/termos"
        backLabel="Documentos"
      />
      <div>
        <Badge variant={badge.variant}>{badge.label}</Badge>
      </div>

      <article className="rounded-card border border-border bg-card p-4">
        <TermContent doc={term.body} />
      </article>

      {/* O profissional só lê o que o cliente marcou. */}
      {term.checkItems.length > 0 && (
        <ul className="space-y-3">
          {term.checkItems.map((item) => (
            <li key={item.key} className="flex items-start gap-3">
              <Checkbox
                id={`check-${item.key}`}
                disabled
                checked={marked.includes(item.key)}
              />
              <Label htmlFor={`check-${item.key}`}>{item.label}</Label>
            </li>
          ))}
        </ul>
      )}

      {term.canSign && (
        <Button
          className="h-12 w-full"
          disabled={pending}
          onClick={handleSignClick}
        >
          <PenLine aria-hidden="true" />
          {pending ? "Assinando…" : "Assinar"}
        </Button>
      )}

      <MySignatureDialog
        app
        open={signatureOpen}
        onOpenChange={setSignatureOpen}
        canEdit={canEditSignature}
        suggestedName={suggestedName}
        initialImage={image}
        save={(png, style) => saveProSignatureAction({ image: png, style })}
        onSaved={handleSaved}
      />
    </>
  );
}
