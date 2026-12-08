"use client";

import { Camera, ImagePlus, Loader2, RotateCcw, Trash2 } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { uploadAnamnesisImageAction } from "@/app/(admin)/anamnesis-actions";
import {
  ImagePrepareError,
  prepareAnamnesisImage,
} from "@/components/anamnesis/image-answer/prepare-image";
import {
  MAX_ANSWER_IMAGES,
  MAX_IMAGE_CAPTION,
} from "@/components/anamnesis/image-answer/image-answer";
import type {
  AnswerDraft,
  DraftImage,
  ImageUpload,
} from "@/components/anamnesis/records/answer-form";
import { CameraCaptureDialog } from "@/components/shared/CameraCaptureDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDateOnly } from "@/utils/format";

type DraftUpdate = (update: (previous: AnswerDraft) => AnswerDraft) => void;

type ImageAnswerFieldProps = {
  value: AnswerDraft;
  /**
   * Recebe uma função sobre o rascunho atual: os envios terminam fora de
   * ordem, e cada um precisa somar à lista mais recente, não à de quando começou.
   */
  update: DraftUpdate;
  clientId: string;
  /** Prefixo único dos ids dos elementos desta pergunta. */
  idPrefix: string;
};

// Miniatura vinda da API (a rota do Next repassa a sessão).
const thumbUrl = (id: string) =>
  `/anamnese/imagens/${encodeURIComponent(id)}?variant=thumb`;

const THUMB_CLASS =
  "size-24 shrink-0 rounded-control border border-border bg-muted object-cover";

/**
 * Fotos de uma pergunta do tipo Imagem. As já gravadas aparecem só para ver
 * (não saem da ficha); as novas são reduzidas no navegador, enviadas na hora e
 * entram no rascunho com legenda opcional. Remover uma nova só a tira daqui.
 */
export function ImageAnswerField({
  value,
  update,
  clientId,
  idPrefix,
}: ImageAnswerFieldProps) {
  const [cameraOpen, setCameraOpen] = useState(false);
  const [prepareError, setPrepareError] = useState<string>();
  const fileInput = useRef<HTMLInputElement>(null);
  const nextKey = useRef(0);
  // Arquivos dos envios (para "Tentar de novo"), fora do rascunho.
  const files = useRef(new Map<string, { image: Blob; thumb: Blob }>());

  // Ao sair da tela, libera as miniaturas locais (blob:) da memória.
  const previews = useRef(new Set<string>());
  useEffect(() => {
    const created = previews.current;
    return () => created.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const saved = value.images.slice(0, value.savedImages);
  const added = value.images.slice(value.savedImages);
  const total = value.images.length + value.uploads.length;
  const full = total >= MAX_ANSWER_IMAGES;

  const setUpload = (key: string, patch: Partial<ImageUpload> | null) =>
    update((previous) => ({
      ...previous,
      uploads: patch
        ? previous.uploads.map((upload) =>
            upload.key === key ? { ...upload, ...patch } : upload,
          )
        : previous.uploads.filter((upload) => upload.key !== key),
    }));

  async function send(key: string) {
    const blobs = files.current.get(key);
    if (!blobs) return;
    setUpload(key, { status: "sending", message: undefined });

    const data = new FormData();
    data.set("clientId", clientId);
    data.set("image", blobs.image, "foto.jpg");
    data.set("thumb", blobs.thumb, "miniatura.jpg");
    let result: Awaited<ReturnType<typeof uploadAnamnesisImageAction>>;
    try {
      result = await uploadAnamnesisImageAction(data);
    } catch {
      result = { ok: false, message: "Não foi possível enviar a foto." };
    }

    if (!result.ok) {
      setUpload(key, { status: "failed", message: result.message });
      return;
    }
    const { id } = result;
    files.current.delete(key);
    // A foto enviada troca de lugar: sai dos envios e entra na lista.
    update((previous) => ({
      ...previous,
      uploads: previous.uploads.filter((upload) => upload.key !== key),
      images: [...previous.images, { id, caption: "" }],
    }));
  }

  async function addFiles(chosen: File[]) {
    setPrepareError(undefined);
    const room = MAX_ANSWER_IMAGES - total;
    for (const file of chosen.slice(0, Math.max(0, room))) {
      let blobs: { image: Blob; thumb: Blob };
      try {
        blobs = await prepareAnamnesisImage(file);
      } catch (error) {
        setPrepareError(
          error instanceof ImagePrepareError
            ? error.message
            : "Não foi possível abrir esta imagem.",
        );
        continue;
      }
      const key = String(nextKey.current++);
      const preview = URL.createObjectURL(blobs.thumb);
      previews.current.add(preview);
      files.current.set(key, blobs);
      update((previous) => ({
        ...previous,
        uploads: [...previous.uploads, { key, status: "sending", preview }],
      }));
      void send(key);
    }
  }

  function removeUpload(key: string) {
    files.current.delete(key);
    setUpload(key, null);
  }

  const setCaption = (id: string, caption: string) =>
    update((previous) => ({
      ...previous,
      images: previous.images.map((image) =>
        image.id === id ? { ...image, caption } : image,
      ),
    }));

  const removeAdded = (id: string) =>
    update((previous) => ({
      ...previous,
      images: previous.images.filter(
        (image, index) => index < previous.savedImages || image.id !== id,
      ),
    }));

  return (
    <div className="space-y-3">
      {(saved.length > 0 || added.length > 0 || value.uploads.length > 0) && (
        <ul className="space-y-3">
          {saved.map((image) => (
            <SavedRow key={image.id} image={image} />
          ))}
          {added.map((image) => (
            <li key={image.id} className="flex items-start gap-3">
              <Image
                src={thumbUrl(image.id)}
                alt="Foto anexada"
                width={96}
                height={96}
                unoptimized
                className={THUMB_CLASS}
              />
              <div className="min-w-0 flex-1 space-y-1.5">
                <label
                  htmlFor={`${idPrefix}-c-${image.id}`}
                  className="text-xs text-muted-foreground"
                >
                  Legenda
                </label>
                <Input
                  id={`${idPrefix}-c-${image.id}`}
                  value={image.caption}
                  maxLength={MAX_IMAGE_CAPTION}
                  onChange={(event) => setCaption(image.id, event.target.value)}
                  autoComplete="off"
                />
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="mt-5"
                aria-label="Remover foto"
                onClick={() => removeAdded(image.id)}
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </li>
          ))}
          {value.uploads.map((upload) => (
            <li key={upload.key} className="flex items-start gap-3">
              <Image
                src={upload.preview}
                alt="Foto em envio"
                width={96}
                height={96}
                unoptimized
                className={THUMB_CLASS}
              />
              <div className="min-w-0 flex-1 space-y-2 pt-1 text-sm">
                {upload.status === "sending" ? (
                  <p
                    className="flex items-center gap-1.5 text-muted-foreground"
                    aria-live="polite"
                  >
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                    Enviando…
                  </p>
                ) : (
                  <>
                    <p role="alert" className="text-destructive">
                      {upload.message ?? "Não foi possível enviar a foto."}
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void send(upload.key)}
                    >
                      <RotateCcw aria-hidden="true" />
                      Tentar de novo
                    </Button>
                  </>
                )}
              </div>
              {upload.status === "failed" && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Remover foto"
                  onClick={() => removeUpload(upload.key)}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* Ao chegar ao limite, os botões somem (a contagem explica por quê). */}
      {!full && (
        <div className="flex gap-2 max-sm:flex-col">
          <Button
            type="button"
            variant="outline"
            className="max-sm:w-full"
            onClick={() => setCameraOpen(true)}
          >
            <Camera aria-hidden="true" />
            Tirar foto
          </Button>
          <Button
            type="button"
            variant="outline"
            className="max-sm:w-full"
            onClick={() => fileInput.current?.click()}
          >
            <ImagePlus aria-hidden="true" />
            Escolher foto
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/*"
            multiple
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(event) => {
              const chosen = Array.from(event.target.files ?? []);
              // Limpa para poder escolher o mesmo arquivo de novo.
              event.target.value = "";
              void addFiles(chosen);
            }}
          />
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        {total} de {MAX_ANSWER_IMAGES} fotos
      </p>
      {prepareError && (
        <p role="alert" className="text-sm text-destructive">
          {prepareError}
        </p>
      )}

      <CameraCaptureDialog
        open={cameraOpen}
        onOpenChange={setCameraOpen}
        crop="none"
        description="Enquadre a área e clique em Capturar."
        onCapture={(file) => void addFiles([file])}
      />
    </div>
  );
}

// Foto já gravada: só para ver; a legenda e a data em que entrou.
function SavedRow({ image }: { image: DraftImage }) {
  return (
    <li className="flex items-start gap-3">
      <Image
        src={thumbUrl(image.id)}
        alt={image.caption || "Foto gravada"}
        width={96}
        height={96}
        unoptimized
        className={THUMB_CLASS}
      />
      <div className="min-w-0 flex-1 pt-1 text-sm">
        {image.caption ? (
          <p className="break-words">{image.caption}</p>
        ) : (
          <p className="text-muted-foreground">Sem legenda</p>
        )}
        {image.date && (
          <p className="text-xs text-muted-foreground tabular-nums">
            {formatDateOnly(image.date)}
          </p>
        )}
      </div>
    </li>
  );
}
