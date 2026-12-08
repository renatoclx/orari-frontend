import type { AnamnesisImageRef } from "@/types/anamnesis";
import { isDateString } from "@/utils/time";

// Mesmos limites do backend (image-answer-rules).
export const MAX_ANSWER_IMAGES = 20;
export const MAX_IMAGE_CAPTION = 200;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Fotos de uma resposta guardada ({ images: [{ id, caption?, date }] }).
 * Valor fora do formato devolve `null`: a tela mostra um traço, sem quebrar.
 */
export function readImageAnswer(value: unknown): AnamnesisImageRef[] | null {
  if (!isRecord(value) || !Array.isArray(value.images)) return null;
  const images: AnamnesisImageRef[] = [];
  for (const raw of value.images as unknown[]) {
    if (
      !isRecord(raw) ||
      typeof raw.id !== "string" ||
      typeof raw.date !== "string" ||
      !isDateString(raw.date) ||
      (raw.caption !== undefined && typeof raw.caption !== "string")
    ) {
      return null;
    }
    images.push({
      id: raw.id,
      date: raw.date,
      ...(typeof raw.caption === "string" && { caption: raw.caption }),
    });
  }
  return images;
}

/**
 * Fotos agrupadas pela data em que entraram na ficha, da mais antiga para a
 * mais recente (o "antes e depois" lê-se de cima para baixo).
 */
export function groupImagesByDate<T extends { date: string }>(
  images: T[],
): { date: string; images: T[] }[] {
  const groups = new Map<string, T[]>();
  for (const image of images) {
    groups.set(image.date, [...(groups.get(image.date) ?? []), image]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, items]) => ({ date, images: items }));
}
