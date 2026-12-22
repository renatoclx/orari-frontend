import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/session", () => ({ getAccessToken: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/services/term.service", () => ({ getTermPdf: vi.fn() }));

import { ApiError } from "@/services/api";
import { getTermPdf } from "@/services/term.service";
import { GET } from "./route";

const ID = "8b35556b-c495-4238-874a-c36c607597c6";
const getPdf = vi.mocked(getTermPdf);
const call = (id: string) =>
  GET(new Request("http://app.test/pdf"), {
    params: Promise.resolve({ id }),
  } as never);

describe("GET /termos/[id]/pdf", () => {
  beforeEach(() => {
    getPdf.mockReset();
  });

  it("devolve os bytes, sem cache e com nome genérico", async () => {
    getPdf.mockResolvedValue({
      bytes: new TextEncoder().encode("%PDF-1.7").buffer as ArrayBuffer,
      contentType: "application/pdf",
    });
    const response = await call(ID);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("content-disposition")).toBe(
      'inline; filename="documento.pdf"',
    );
  });

  it("repassa o 409 de 'ainda sendo gerado' em JSON", async () => {
    getPdf.mockRejectedValue(
      new ApiError(
        409,
        "O documento ainda está sendo gerado. Tente de novo em instantes",
      ),
    );
    const response = await call(ID);
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({
      message:
        "O documento ainda está sendo gerado. Tente de novo em instantes",
    });
  });

  it("id fora do formato nem chega à API", async () => {
    const response = await call("abc");
    expect(response.status).toBe(404);
    expect(getPdf).not.toHaveBeenCalled();
  });
});
