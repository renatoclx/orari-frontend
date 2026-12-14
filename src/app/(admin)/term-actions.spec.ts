import { beforeEach, describe, expect, it, vi } from "vitest";

const { verifyMock, revalidateMock } = vi.hoisted(() => ({
  verifyMock: vi.fn(),
  revalidateMock: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: revalidateMock }));
vi.mock("@/services/term.service", () => ({ verifyIdentity: verifyMock }));
// O ApiError vem do apiFetch, que importa "server-only" e o Next.
vi.mock("@/services/api", () => ({
  ApiError: class ApiError extends Error {
    constructor(
      public readonly status: number,
      message: string,
      public readonly body?: unknown,
    ) {
      super(message);
    }
  },
}));

import { verifyIdentityAction } from "@/app/(admin)/term-actions";
import { ApiError } from "@/services/api";

const ID = "8b35556b-c495-4238-874a-c36c607597c6";
const input = { document: "52998224725", birthDate: "2000-01-01" };

describe("verifyIdentityAction", () => {
  beforeEach(() => vi.clearAllMocks());

  it("devolve ok quando a API confere", async () => {
    verifyMock.mockResolvedValue({ ok: true });
    expect(await verifyIdentityAction(ID, input)).toEqual({ ok: true });
    expect(verifyMock).toHaveBeenCalledWith(ID, input);
  });

  it("repassa a mensagem e o motivo da recusa", async () => {
    verifyMock.mockRejectedValue(
      new ApiError(400, "O CPF informado não confere. Restam 2 tentativas.", {
        reason: "DOCUMENT_MISMATCH",
        attemptsLeft: 2,
      }),
    );
    expect(await verifyIdentityAction(ID, input)).toEqual({
      ok: false,
      message: "O CPF informado não confere. Restam 2 tentativas.",
      reason: "DOCUMENT_MISMATCH",
    });
  });

  it("repassa o bloqueio (429)", async () => {
    verifyMock.mockRejectedValue(
      new ApiError(429, "Muitas tentativas erradas.", { reason: "LOCKED" }),
    );
    expect(await verifyIdentityAction(ID, input)).toMatchObject({
      ok: false,
      reason: "LOCKED",
    });
  });

  it("id fora do formato nem chama a API", async () => {
    expect(await verifyIdentityAction("x", input)).toEqual({
      ok: false,
      message: "Pedido inválido.",
    });
    expect(verifyMock).not.toHaveBeenCalled();
  });
});
