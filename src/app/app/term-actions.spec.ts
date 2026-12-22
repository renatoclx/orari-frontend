import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  verify: vi.fn(),
  sign: vi.fn(),
  revoke: vi.fn(),
  proSign: vi.fn(),
  proSave: vi.fn(),
  revalidate: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: m.revalidate }));
vi.mock("@/services/app-term.service", () => ({
  verifyClientTermIdentity: m.verify,
  signClientTerm: m.sign,
  revokeClientTerm: m.revoke,
}));
vi.mock("@/services/app-pro-term.service", () => ({
  signProTerm: m.proSign,
  saveProMySignature: m.proSave,
}));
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

import {
  revokeAppTermAction,
  saveProSignatureAction,
  signAppTermAction,
  signProTermAction,
  verifyAppTermIdentityAction,
} from "@/app/app/term-actions";
import { ApiError } from "@/services/api";

const ID = "8b35556b-c495-4238-874a-c36c607597c6";
const identity = { document: "52998224725", birthDate: "2000-01-01" };
const signInput = {
  ...identity,
  image: "data:image/png;base64,AAA",
  style: "DRAWN" as const,
  checkedItems: ["a"],
};
const TERM = { id: ID, status: "SIGNED" };

beforeEach(() => vi.clearAllMocks());

describe("verifyAppTermIdentityAction", () => {
  it("devolve ok quando a API confere", async () => {
    m.verify.mockResolvedValue({ ok: true });
    expect(await verifyAppTermIdentityAction(ID, identity)).toEqual({
      ok: true,
    });
    expect(m.verify).toHaveBeenCalledWith(ID, identity);
  });

  it("repassa mensagem e motivo do 400", async () => {
    m.verify.mockRejectedValue(
      new ApiError(400, "O CPF informado não confere.", {
        reason: "DOCUMENT_MISMATCH",
        attemptsLeft: 2,
      }),
    );
    expect(await verifyAppTermIdentityAction(ID, identity)).toEqual({
      ok: false,
      message: "O CPF informado não confere.",
      reason: "DOCUMENT_MISMATCH",
    });
  });

  it("repassa a trava (429 LOCKED)", async () => {
    m.verify.mockRejectedValue(
      new ApiError(429, "Muitas tentativas.", { reason: "LOCKED" }),
    );
    expect(await verifyAppTermIdentityAction(ID, identity)).toMatchObject({
      ok: false,
      reason: "LOCKED",
    });
  });

  it("id inválido não chama a API", async () => {
    expect(await verifyAppTermIdentityAction("x", identity)).toMatchObject({
      ok: false,
    });
    expect(m.verify).not.toHaveBeenCalled();
  });
});

describe("signAppTermAction", () => {
  it("assina, devolve o termo e revalida", async () => {
    m.sign.mockResolvedValue(TERM);
    expect(await signAppTermAction(ID, signInput)).toEqual({
      ok: true,
      term: TERM,
    });
    expect(m.sign).toHaveBeenCalledWith(ID, signInput);
    expect(m.revalidate).toHaveBeenCalled();
  });

  it("repassa o 400 com motivo", async () => {
    m.sign.mockRejectedValue(
      new ApiError(400, "Data não confere.", { reason: "BIRTHDATE_MISMATCH" }),
    );
    expect(await signAppTermAction(ID, signInput)).toEqual({
      ok: false,
      message: "Data não confere.",
      reason: "BIRTHDATE_MISMATCH",
    });
    expect(m.revalidate).not.toHaveBeenCalled();
  });

  it("repassa o 429 LOCKED", async () => {
    m.sign.mockRejectedValue(
      new ApiError(429, "Travado.", { reason: "LOCKED" }),
    );
    expect(await signAppTermAction(ID, signInput)).toMatchObject({
      reason: "LOCKED",
    });
  });

  it("id inválido não chama a API", async () => {
    await signAppTermAction("../x", signInput);
    expect(m.sign).not.toHaveBeenCalled();
  });
});

describe("revokeAppTermAction", () => {
  it("revoga e revalida", async () => {
    m.revoke.mockResolvedValue({ ...TERM, status: "REVOKED" });
    expect(await revokeAppTermAction(ID)).toMatchObject({ ok: true });
    expect(m.revalidate).toHaveBeenCalled();
  });

  it("repassa o 409", async () => {
    m.revoke.mockRejectedValue(
      new ApiError(409, "Só um documento assinado pode ser revogado"),
    );
    expect(await revokeAppTermAction(ID)).toEqual({
      ok: false,
      message: "Só um documento assinado pode ser revogado",
    });
  });

  it("id inválido não chama a API", async () => {
    await revokeAppTermAction("x");
    expect(m.revoke).not.toHaveBeenCalled();
  });
});

describe("signProTermAction", () => {
  it("assina e revalida", async () => {
    m.proSign.mockResolvedValue(TERM);
    expect(await signProTermAction(ID)).toEqual({ ok: true, term: TERM });
    expect(m.revalidate).toHaveBeenCalled();
  });

  it("repassa o 400 sem assinatura salva", async () => {
    m.proSign.mockRejectedValue(
      new ApiError(400, "Cadastre sua assinatura antes de assinar"),
    );
    expect(await signProTermAction(ID)).toEqual({
      ok: false,
      message: "Cadastre sua assinatura antes de assinar",
    });
  });

  it("id inválido não chama a API", async () => {
    await signProTermAction("x");
    expect(m.proSign).not.toHaveBeenCalled();
  });
});

describe("saveProSignatureAction", () => {
  it("salva a assinatura", async () => {
    m.proSave.mockResolvedValue({ image: "i", style: "DRAWN" });
    expect(await saveProSignatureAction({ image: "i", style: "DRAWN" })).toEqual(
      { ok: true, image: "i", style: "DRAWN" },
    );
    expect(m.proSave).toHaveBeenCalledWith("i", "DRAWN");
  });

  it("repassa o 400", async () => {
    m.proSave.mockRejectedValue(new ApiError(400, "Imagem inválida."));
    expect(
      await saveProSignatureAction({ image: "x", style: "TYPED" }),
    ).toEqual({ ok: false, message: "Imagem inválida." });
  });
});
