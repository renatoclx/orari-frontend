"use client";

import { useState } from "react";
import { ChevronRight, Signature } from "lucide-react";
import { saveProSignatureAction } from "@/app/app/term-actions";
import { MySignatureDialog } from "@/components/terms/signature/MySignatureDialog";

/** Linha "Minha assinatura" do menu do profissional: abre o cadastro em diálogo. */
export function ProMySignatureRow({
  initialImage,
  suggestedName,
  canEdit,
  className,
}: {
  initialImage: string | null;
  suggestedName: string;
  canEdit: boolean;
  /** A mesma linha dos demais itens do menu. */
  className: string;
}) {
  const [open, setOpen] = useState(false);
  // Guarda a assinatura nova: o diálogo reabre já com ela, sem recarregar a página.
  const [image, setImage] = useState(initialImage);
  return (
    <>
      <button
        type="button"
        className={`${className} cursor-pointer`}
        onClick={() => setOpen(true)}
      >
        <Signature className="size-6 shrink-0" aria-hidden="true" />
        <span className="min-w-0 flex-1 space-y-0.5">
          <span className="block font-medium">Minha assinatura</span>
          <span className="block text-sm text-muted-foreground">
            Usada quando você assina um documento
          </span>
        </span>
        <ChevronRight
          className="size-5 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
      </button>
      <MySignatureDialog
        app
        open={open}
        onOpenChange={setOpen}
        canEdit={canEdit}
        suggestedName={suggestedName}
        initialImage={image}
        save={(png, style) => saveProSignatureAction({ image: png, style })}
        onSaved={setImage}
      />
    </>
  );
}
