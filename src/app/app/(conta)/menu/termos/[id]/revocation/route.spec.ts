import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/session", () => ({ getAccessToken: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/services/app-term.service", () => ({
  getClientTermRevocationPdf: vi.fn(),
}));

import { ApiError } from "@/services/api";
import { getClientTermRevocationPdf } from "@/services/app-term.service";
import { GET } from "./route";

const ID = "8b35556b-c495-4238-874a-c36c607597c6";
const getPdf = vi.mocked(getClientTermRevocationPdf);
const call = (id: string) =>
  GET(new Request("http://app.test/app/menu/termos/x/revocation"), {
    params: Promise.resolve({ id }),
  } as never);

describe("GET /app/menu/termos/[id]/revocation", () => {
  beforeEach(() => {
    getPdf.mockReset();
  });

  it("sucesso: bytes como arquivo para baixar, sem cache", async () => {
    getPdf.mockResolvedValue({
      bytes: new TextEncoder().encode("%PDF-1.7").buffer as ArrayBuffer,
      contentType: "application/pdf",
    });
    const response = await call(ID);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("content-disposition")).toBe(
      'attachment; filename="comprovante-revogacao.pdf"',
    );
  });

  it("erro da API: volta para a página do termo, sem arquivo", async () => {
    getPdf.mockRejectedValue(new ApiError(409, "Este documento não foi revogado"));
    const response = await call(ID);
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(
      `http://app.test/app/menu/termos/${ID}`,
    );
    expect(response.headers.get("content-type")).toBeNull();
  });

  it("id fora do formato volta para a lista de termos", async () => {
    const response = await call("abc");
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(
      "http://app.test/app/menu/termos",
    );
    expect(getPdf).not.toHaveBeenCalled();
  });
});
