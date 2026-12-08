import { beforeEach, describe, expect, it, vi } from "vitest";

const { userMock, uploadMock, removeMock, revalidateMock } = vi.hoisted(() => ({
  userMock: vi.fn(),
  uploadMock: vi.fn(),
  removeMock: vi.fn(),
  revalidateMock: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: revalidateMock }));
vi.mock("@/services/auth.service", () => ({ getCurrentUser: userMock }));
vi.mock("@/services/anamnesis.service", () => ({
  uploadAnamnesisImage: uploadMock,
  removeAnamnesisImage: removeMock,
}));
// O tipo de erro da API vem do apiFetch, que importa "server-only" e o Next.
vi.mock("@/services/api", () => ({
  ApiError: class ApiError extends Error {
    constructor(
      public readonly status: number,
      message: string,
    ) {
      super(message);
    }
  },
}));

import {
  removeAnamnesisImageAction,
  uploadAnamnesisImageAction,
} from "@/app/(admin)/anamnesis-actions";

const CLIENT = "8b35556b-c495-4238-874a-c36c607597c6";
const FICHA = "9c35556b-c495-4238-874a-c36c607597c6";
const IMAGE = "3f2b8c1e-1d2a-4b5c-9e8f-0a1b2c3d4e5f";
const admin = { type: "ADMIN", professional: null };
const professional = { type: "PROFESSIONAL", professional: { id: "p" } };

const form = (clientId = CLIENT) => {
  const data = new FormData();
  data.set("clientId", clientId);
  data.set("image", new Blob(["a"], { type: "image/jpeg" }), "foto.jpg");
  data.set("thumb", new Blob(["b"], { type: "image/jpeg" }), "thumb.jpg");
  return data;
};

describe("uploadAnamnesisImageAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    userMock.mockResolvedValue(professional);
    uploadMock.mockResolvedValue({ id: IMAGE });
  });

  it("envia a foto e a miniatura e devolve o id", async () => {
    await expect(uploadAnamnesisImageAction(form())).resolves.toEqual({
      ok: true,
      id: IMAGE,
    });
    expect(uploadMock).toHaveBeenCalledWith(
      CLIENT,
      expect.any(Blob),
      expect.any(Blob),
    );
  });

  it("sem acesso à anamnese, não chama a API", async () => {
    userMock.mockResolvedValue({ type: "EMPLOYEE", professional: null });
    const result = await uploadAnamnesisImageAction(form());
    expect(result.ok).toBe(false);
    expect(uploadMock).not.toHaveBeenCalled();
  });

  it("cliente inválido ou arquivo ausente não chega à API", async () => {
    await expect(uploadAnamnesisImageAction(form("x"))).resolves.toEqual({
      ok: false,
      message: "Pedido inválido.",
    });
    const noThumb = form();
    noThumb.delete("thumb");
    await expect(uploadAnamnesisImageAction(noThumb)).resolves.toEqual({
      ok: false,
      message: "Pedido inválido.",
    });
    expect(uploadMock).not.toHaveBeenCalled();
  });
});

describe("removeAnamnesisImageAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    userMock.mockResolvedValue(admin);
    removeMock.mockResolvedValue(undefined);
  });

  it("remove com o motivo aparado e revalida a página da ficha", async () => {
    await expect(
      removeAnamnesisImageAction(CLIENT, FICHA, IMAGE, "  Foto errada  "),
    ).resolves.toEqual({ ok: true });
    expect(removeMock).toHaveBeenCalledWith(IMAGE, "Foto errada");
    expect(revalidateMock).toHaveBeenCalledWith(
      `/clientes/${CLIENT}/anamnese/${FICHA}`,
    );
  });

  it("motivo vazio ou acima de 500 caracteres é erro do campo", async () => {
    for (const reason of ["   ", "x".repeat(501)]) {
      await expect(
        removeAnamnesisImageAction(CLIENT, FICHA, IMAGE, reason),
      ).resolves.toEqual({
        ok: false,
        field: "reason",
        message: "Informe o motivo, com até 500 caracteres.",
      });
    }
    expect(removeMock).not.toHaveBeenCalled();
  });

  it("só o ADMIN remove", async () => {
    userMock.mockResolvedValue(professional);
    const result = await removeAnamnesisImageAction(
      CLIENT,
      FICHA,
      IMAGE,
      "Motivo",
    );
    expect(result.ok).toBe(false);
    expect(removeMock).not.toHaveBeenCalled();
  });

  it("ids inválidos não chegam à API", async () => {
    await expect(
      removeAnamnesisImageAction(CLIENT, FICHA, "x", "Motivo"),
    ).resolves.toEqual({ ok: false, message: "Pedido inválido." });
    expect(removeMock).not.toHaveBeenCalled();
  });
});
