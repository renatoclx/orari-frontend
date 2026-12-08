"use client";

import { Trash2, X } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { groupImagesByDate } from "@/components/anamnesis/image-answer/image-answer";
import { RemoveImageDialog } from "@/components/anamnesis/image-answer/RemoveImageDialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { AnamnesisImageRef } from "@/types/anamnesis";
import { formatDateOnly } from "@/utils/format";

// A rota do Next repassa a sessão (a tag <img> não manda o token).
const imageUrl = (id: string, variant: "thumb" | "full") =>
  `/anamnese/imagens/${encodeURIComponent(id)}?variant=${variant}`;

type ImageGalleryProps = {
  images: AnamnesisImageRef[];
  /** Ficha da galeria: a remoção revalida a página dela. */
  clientId: string;
  anamnesisId: string;
  /** Só o ADMIN remove fotos. */
  canRemove: boolean;
};

/**
 * Fotos de uma resposta, agrupadas pela data em que entraram (da mais antiga
 * para a mais recente: o "antes e depois" se lê de cima para baixo). Todas as
 * miniaturas têm o mesmo tamanho; clicar abre a foto inteira.
 */
export function ImageGallery({
  images,
  clientId,
  anamnesisId,
  canRemove,
}: ImageGalleryProps) {
  const [open, setOpen] = useState<AnamnesisImageRef | null>(null);
  // Guarda a foto aberta para o conteúdo não sumir durante a animação de fechar.
  const [shown, setShown] = useState<AnamnesisImageRef | null>(null);
  const [removing, setRemoving] = useState(false);

  function view(image: AnamnesisImageRef) {
    setShown(image);
    setOpen(image);
  }

  return (
    <div className="mt-1 space-y-3 whitespace-normal">
      {groupImagesByDate(images).map((group) => (
        <section key={group.date} aria-label={formatDateOnly(group.date)}>
          <p className="mb-1.5 text-xs font-medium text-muted-foreground tabular-nums">
            {formatDateOnly(group.date)}
          </p>
          <ul className="flex flex-wrap gap-3">
            {group.images.map((image) => (
              <li key={image.id} className="w-36 sm:w-40">
                <button
                  type="button"
                  onClick={() => view(image)}
                  className="block rounded-control"
                  aria-label={`Ver foto${image.caption ? `: ${image.caption}` : ""}`}
                >
                  <Image
                    src={imageUrl(image.id, "thumb")}
                    alt=""
                    width={160}
                    height={160}
                    unoptimized
                    className="size-36 rounded-control border border-border bg-muted object-cover sm:size-40"
                  />
                </button>
                {image.caption && (
                  <p className="mt-1 text-xs break-words">{image.caption}</p>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}

      <Dialog
        open={open !== null}
        onOpenChange={(next) => !next && setOpen(null)}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Foto</DialogTitle>
            <DialogDescription>
              {shown && `Anexada em ${formatDateOnly(shown.date)}`}
            </DialogDescription>
          </DialogHeader>
          {shown && (
            <figure className="space-y-2">
              {/* Tamanho real só depois de carregar: proporção livre, contida na tela. */}
              <Image
                src={imageUrl(shown.id, "full")}
                alt={shown.caption ?? "Foto da ficha"}
                width={1600}
                height={1600}
                unoptimized
                className="mx-auto h-auto max-h-[70vh] w-auto max-w-full rounded-control object-contain"
              />
              {shown.caption && (
                <figcaption className="text-sm break-words">
                  {shown.caption}
                </figcaption>
              )}
            </figure>
          )}
          <DialogFooter>
            {canRemove && shown && (
              <Button
                type="button"
                variant="destructive"
                onClick={() => setRemoving(true)}
              >
                <Trash2 aria-hidden="true" />
                Remover foto
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(null)}
            >
              <X aria-hidden="true" />
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {canRemove && shown && (
        <RemoveImageDialog
          open={removing}
          onOpenChange={setRemoving}
          clientId={clientId}
          anamnesisId={anamnesisId}
          imageId={shown.id}
          onRemoved={() => setOpen(null)}
        />
      )}
    </div>
  );
}
