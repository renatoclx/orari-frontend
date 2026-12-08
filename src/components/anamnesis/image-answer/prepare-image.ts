import { fitInside } from "@/components/client-app/resize-photo";

// A foto é reduzida no navegador antes do envio: a da câmera passa fácil de
// 5 MB. A inteira fica com até 1600 px no lado maior (dá para ampliar e ver
// detalhe); a miniatura é um quadrado de 480 px (galeria e PDF).
const IMAGE_MAX_SIDE = 1600;
const THUMB_SIDE = 480;
const QUALITY = 0.85;

export class ImagePrepareError extends Error {
  constructor() {
    super("Não foi possível abrir esta imagem. Use JPEG ou PNG.");
    this.name = "ImagePrepareError";
  }
}

/** O maior quadrado no centro da imagem (o recorte da miniatura). */
export function centerSquare(
  width: number,
  height: number,
): { sx: number; sy: number; size: number } {
  const size = Math.min(width, height);
  return {
    sx: Math.round((width - size) / 2),
    sy: Math.round((height - size) / 2),
    size,
  };
}

function toJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new ImagePrepareError())),
      "image/jpeg",
      QUALITY,
    ),
  );
}

/**
 * Foto pronta para enviar (só no navegador): a imagem reduzida e a miniatura
 * quadrada, ambas em JPEG. Formato que o navegador não abre (HEIC em alguns
 * aparelhos, arquivo corrompido) vira ImagePrepareError, com texto para o usuário.
 */
export async function prepareAnamnesisImage(
  file: Blob,
): Promise<{ image: Blob; thumb: Blob }> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new ImagePrepareError();
  }

  try {
    const full = fitInside(bitmap.width, bitmap.height, IMAGE_MAX_SIDE);
    const fullCanvas = document.createElement("canvas");
    fullCanvas.width = full.width;
    fullCanvas.height = full.height;
    fullCanvas
      .getContext("2d")
      ?.drawImage(bitmap, 0, 0, full.width, full.height);

    const { sx, sy, size } = centerSquare(bitmap.width, bitmap.height);
    const thumbSide = Math.min(THUMB_SIDE, size);
    const thumbCanvas = document.createElement("canvas");
    thumbCanvas.width = thumbSide;
    thumbCanvas.height = thumbSide;
    thumbCanvas
      .getContext("2d")
      ?.drawImage(bitmap, sx, sy, size, size, 0, 0, thumbSide, thumbSide);

    return {
      image: await toJpeg(fullCanvas),
      thumb: await toJpeg(thumbCanvas),
    };
  } finally {
    bitmap.close();
  }
}
