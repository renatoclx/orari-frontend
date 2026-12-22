"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteAppSignatureAction } from "@/app/app/term-actions";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Button } from "@/components/ui/button";

/**
 * Assinatura guardada do cliente (Menu → Termos): mostra a que será oferecida
 * nos próximos termos e deixa apagar. Sem assinatura guardada, nada aparece.
 */
export function AppSavedSignature({ image }: { image: string }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  function remove() {
    startTransition(async () => {
      const result = await deleteAppSignatureAction();
      if (result.ok) {
        // A revalidação do app tira este bloco da tela.
        toast.success("Assinatura apagada.");
        setConfirming(false);
      } else toast.error(result.message);
    });
  }

  return (
    <section
      aria-labelledby="app-saved-signature-title"
      className="space-y-3 rounded-card border border-border bg-card p-4"
    >
      <div className="space-y-1">
        <h2 id="app-saved-signature-title" className="text-base font-semibold">
          Sua assinatura guardada
        </h2>
        <p className="text-sm text-muted-foreground">
          É oferecida quando você assina um documento, para não precisar assinar
          de novo.
        </p>
      </div>
      {/* Papel branco nos dois temas, como na área de assinatura. */}
      {/* eslint-disable-next-line @next/next/no-img-element -- data URL local */}
      <img
        src={image}
        alt="Sua assinatura guardada"
        className="h-24 w-full rounded-card border border-border bg-white object-contain"
      />
      <Button
        variant="outline"
        className="h-12 w-full text-destructive hover:bg-destructive/10 hover:text-destructive"
        onClick={() => setConfirming(true)}
      >
        <Trash2 aria-hidden="true" />
        Apagar assinatura
      </Button>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Apagar sua assinatura?"
        description="Os documentos que você já assinou não mudam. No próximo documento, você assina de novo."
        confirmLabel="Apagar"
        pendingLabel="Apagando…"
        pending={pending}
        destructive
        icon={Trash2}
        onConfirm={remove}
      />
    </section>
  );
}
