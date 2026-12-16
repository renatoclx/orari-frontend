import { describe, expect, it } from "vitest";
import {
  parseTermFilters,
  termPeriod,
  termQuery,
} from "@/components/terms/documents/term-filters";

const UUID = "0b9c1c1e-6a53-4f43-9d7e-1c2f3a4b5c6d";

describe("parseTermFilters", () => {
  it("lê os filtros da URL e ignora valores inválidos", () => {
    expect(
      parseTermFilters({
        cliente: UUID,
        situacao: "SIGNED",
        de: "2026-12-01",
        ate: "xx",
        lote: "nao-uuid",
        page: "3",
      }),
    ).toEqual({
      clientId: UUID,
      status: "SIGNED",
      from: "2026-12-01",
      to: undefined,
      batchId: undefined,
      page: 3,
    });
  });

  it("situação desconhecida vira sem filtro", () => {
    expect(parseTermFilters({ situacao: "X" }).status).toBeUndefined();
  });
});

describe("termQuery", () => {
  it("só leva o que foi escolhido", () => {
    expect(termQuery({ status: "REVOKED", batchId: UUID })).toEqual({
      situacao: "REVOKED",
      lote: UUID,
    });
  });
});

describe("termPeriod", () => {
  it("vai do início do dia inicial ao último instante do final, no fuso da empresa", () => {
    expect(
      termPeriod({ from: "2026-12-01", to: "2026-12-02" }, "America/Sao_Paulo"),
    ).toEqual({
      from: "2026-12-01T03:00:00.000Z",
      to: "2026-12-03T02:59:59.999Z",
    });
  });
});
