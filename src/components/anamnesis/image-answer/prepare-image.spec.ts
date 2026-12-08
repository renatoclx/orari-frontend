import { afterEach, describe, expect, it, vi } from "vitest";
import {
  centerSquare,
  ImagePrepareError,
  prepareAnamnesisImage,
} from "@/components/anamnesis/image-answer/prepare-image";

describe("centerSquare", () => {
  it("recorta o maior quadrado do centro", () => {
    expect(centerSquare(4000, 3000)).toEqual({ sx: 500, sy: 0, size: 3000 });
    expect(centerSquare(3000, 4000)).toEqual({ sx: 0, sy: 500, size: 3000 });
    expect(centerSquare(800, 800)).toEqual({ sx: 0, sy: 0, size: 800 });
  });
});

describe("prepareAnamnesisImage", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("arquivo que o navegador não abre vira erro com mensagem para o usuário", async () => {
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn().mockRejectedValue(new Error("decode")),
    );
    const promise = prepareAnamnesisImage(new Blob(["x"]));
    await expect(promise).rejects.toBeInstanceOf(ImagePrepareError);
    await expect(promise).rejects.toThrow(
      "Não foi possível abrir esta imagem. Use JPEG ou PNG.",
    );
  });
});
