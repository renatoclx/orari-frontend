"use client";

import { useEffect, useState, useTransition } from "react";
import { PenLine, X } from "lucide-react";
import { toast } from "sonner";
import { getMySignatureAction } from "@/app/(admin)/term-actions";
import type { ActionFailure } from "@/lib/action-result";
import { cn } from "@/lib/utils";
import type { TermSignatureStyle } from "@/types/term-document";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SignaturePad, type SignatureResult } from "./SignaturePad";

/** Grava a assinatura: a ação do painel ou a do app (cada uma com a sua sessão). */
export type SaveSignature = (
  image: string,
  style: TermSignatureStyle,
) => Promise<{ ok: true } | ActionFailure>;

/**
 * "Minha assinatura": o profissional guarda a assinatura uma vez e a reusa nos
 * termos. Serve ao painel e ao app: quem usa passa a ação de salvar.
 */
export function MySignatureDialog({
  open,
  onOpenChange,
  canEdit,
  suggestedName,
  onSaved,
  save,
  initialImage,
  app = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Sem "Edita" em termos a API recusa gravar: esconde o "Criar assinatura". */
  canEdit: boolean;
  /** Nome do usuário logado, já preenchido na opção "Digitar". */
  suggestedName: string;
  /** Chamado depois de salvar (ex.: o envio continua sozinho). */
  onSaved?: (image: string) => void;
  /** Ação que grava; cada tela passa a da sua sessão. */
  save: SaveSignature;
  /**
   * Assinatura já conhecida (o app a busca no servidor). Sem ela, o diálogo a
   * busca ao abrir, como no painel. `null` = nenhuma salva.
   */
  initialImage?: string | null;
  /** App do profissional: botões `h-12 w-full` e o desenho em botões de app. */
  app?: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        {/* Montado só aberto: busca a assinatura salva a cada abertura. */}
        {open && (
          <Content
            onClose={() => onOpenChange(false)}
            canEdit={canEdit}
            suggestedName={suggestedName}
            onSaved={onSaved}
            save={save}
            initialImage={initialImage}
            app={app}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function Content({
  onClose,
  canEdit,
  suggestedName,
  onSaved,
  save,
  initialImage,
  app,
}: {
  onClose: () => void;
  canEdit: boolean;
  suggestedName: string;
  onSaved?: (image: string) => void;
  save: SaveSignature;
  initialImage?: string | null;
  app: boolean;
}) {
  // undefined = carregando; null = nenhuma salva.
  const [image, setImage] = useState<string | null | undefined>(initialImage);
  const [drawing, setDrawing] = useState(false);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    // Já veio pronta (app): não há o que buscar.
    if (initialImage !== undefined) return;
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
    // Só na abertura: `initialImage` não muda enquanto o diálogo está aberto.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleConfirm({ image: png, style }: SignatureResult) {
    startTransition(async () => {
      const result = await save(png, style);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success("Assinatura salva.");
      setImage(png);
      setDrawing(false);
      onSaved?.(png);
    });
  }

  return (
    <div className="space-y-4">
      <DialogHeader>
        <DialogTitle>Minha assinatura</DialogTitle>
        <DialogDescription>
          Ela será usada quando você assinar um documento.
        </DialogDescription>
      </DialogHeader>

      {drawing ? (
        <SignaturePad
          suggestedName={suggestedName}
          confirmLabel={pending ? "Salvando…" : "Salvar"}
          disabled={pending}
          appActions={app}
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
          {/* Sem "Edita" não há botão para criar: diz o que fazer, em vez de deixar sem saída. */}
          {image === null && !canEdit && (
            <p className="text-sm text-muted-foreground">
              Peça a quem administra o Orari para cadastrar a sua assinatura.
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className={cn(app && "h-12 w-full")}
              onClick={onClose}
            >
              <X aria-hidden="true" />
              Fechar
            </Button>
            {canEdit && (
              <Button
                type="button"
                className={cn(app && "h-12 w-full")}
                onClick={() => setDrawing(true)}
                disabled={image === undefined}
              >
                <PenLine aria-hidden="true" />
                {image ? "Refazer assinatura" : "Criar assinatura"}
              </Button>
            )}
          </DialogFooter>
        </>
      )}
    </div>
  );
}
