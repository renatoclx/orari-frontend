"use client";

import { useEffect, useState, useTransition } from "react";
import { PenLine, X } from "lucide-react";
import { toast } from "sonner";
import {
  getMySignatureAction,
  saveMySignatureAction,
} from "@/app/(admin)/term-actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SignaturePad } from "./SignaturePad";

/** "Minha assinatura": o profissional guarda a assinatura uma vez e a reusa nos termos. */
export function MySignatureDialog({
  open,
  onOpenChange,
  canEdit,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Sem "Edita" em termos a API recusa gravar: esconde o "Desenhar". */
  canEdit: boolean;
  /** Chamado depois de salvar (ex.: o envio continua sozinho). */
  onSaved?: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        {/* Montado só aberto: busca a assinatura salva a cada abertura. */}
        {open && (
          <Content
            onClose={() => onOpenChange(false)}
            canEdit={canEdit}
            onSaved={onSaved}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function Content({
  onClose,
  canEdit,
  onSaved,
}: {
  onClose: () => void;
  canEdit: boolean;
  onSaved?: () => void;
}) {
  // undefined = carregando; null = nenhuma salva.
  const [image, setImage] = useState<string | null | undefined>(undefined);
  const [drawing, setDrawing] = useState(false);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    let active = true;
    getMySignatureAction()
      .then((result) => {
        if (!active) return;
        if (result.ok) setImage(result.image);
        else {
          toast.error(result.message);
          setImage(null);
        }
      })
      .catch(() => {
        if (!active) return;
        toast.error("Não foi possível carregar a assinatura.");
        setImage(null);
      });
    return () => {
      active = false;
    };
  }, []);

  function handleConfirm(png: string) {
    startTransition(async () => {
      const result = await saveMySignatureAction(png);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success("Assinatura salva.");
      setImage(png);
      setDrawing(false);
      onSaved?.();
    });
  }

  return (
    <div className="space-y-4">
      <DialogHeader>
        <DialogTitle>Minha assinatura</DialogTitle>
        <DialogDescription>
          Ela será usada quando você assinar um termo.
        </DialogDescription>
      </DialogHeader>

      {drawing ? (
        <SignaturePad
          confirmLabel={pending ? "Salvando…" : "Salvar"}
          disabled={pending}
          onConfirm={handleConfirm}
          onCancel={() => setDrawing(false)}
        />
      ) : (
        <>
          <div className="flex h-40 items-center justify-center rounded-card border bg-white p-2 text-sm text-neutral-600">
            {image === undefined ? (
              "Carregando…"
            ) : image ? (
              // eslint-disable-next-line @next/next/no-img-element -- data URL, não há o que otimizar
              <img
                src={image}
                alt="Sua assinatura salva"
                className="max-h-full max-w-full"
              />
            ) : (
              "Nenhuma assinatura cadastrada"
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              <X aria-hidden="true" />
              Fechar
            </Button>
            {canEdit && (
              <Button
                type="button"
                onClick={() => setDrawing(true)}
                disabled={image === undefined}
              >
                <PenLine aria-hidden="true" />
                {image ? "Desenhar nova" : "Desenhar assinatura"}
              </Button>
            )}
          </DialogFooter>
        </>
      )}
    </div>
  );
}
