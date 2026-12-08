import { beforeEach, describe, expect, it, vi } from "vitest";

// A sessão lê cookies do Next e o apiFetch usa o redirect: aqui só importa o
// que a rota faz com o resultado do serviço.
vi.mock("@/services/session", () => ({ getAccessToken: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/services/anamnesis.service", () => ({
  getAnamnesisImage: vi.fn(),
}));

import { ApiError } from "@/services/api";
import { getAnamnesisImage } from "@/services/anamnesis.service";
import { GET } from "./route";

const ID = "3f2b8c1e-1d2a-4b5c-9e8f-0a1b2c3d4e5f";
const getImage = vi.mocked(getAnamnesisImage);

const call = (imageId: string, query = "") =>
  GET(new Request(`http://app.test/img${query}`), {
    params: Promise.resolve({ imageId }),
  } as never);

describe("GET /anamnese/imagens/[imageId]", () => {
  beforeEach(() => {
    getImage.mockReset();
  });

  it("devolve os bytes com cache curto e privado", async () => {
    getImage.mockResolvedValue({
      bytes: new TextEncoder().encode("JPEG").buffer as ArrayBuffer,
      contentType: "image/jpeg",
    });

    const response = await call(ID, "?variant=thumb");

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/jpeg");
    expect(response.headers.get("cache-control")).toBe("private, max-age=300");
    expect(getImage).toHaveBeenCalledWith(ID, "thumb");
  });

  it("sem variante válida, pede a foto inteira", async () => {
    getImage.mockResolvedValue({
      bytes: new ArrayBuffer(0),
      contentType: "image/jpeg",
    });
    await call(ID, "?variant=outra");
    expect(getImage).toHaveBeenCalledWith(ID, "full");
  });

  it("id inválido é 404 em JSON, sem chamar a API", async () => {
    const response = await call("x");
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ message: "Foto não encontrada." });
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(getImage).not.toHaveBeenCalled();
  });

  it("erro da API volta com o status e a mensagem, sem cache", async () => {
    getImage.mockRejectedValue(new ApiError(404, "Foto não encontrada"));
    const response = await call(ID);
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ message: "Foto não encontrada" });
    expect(response.headers.get("cache-control")).toBe("no-store");
  });
});
