import { describe, expect, it } from "vitest";
import {
  accumulates,
  formatAnswer,
} from "@/components/anamnesis/records/answer-format";

describe("formatAnswer: pergunta do tipo Imagem", () => {
  const q = { type: "IMAGE" } as const;
  const photo = (id: string) => ({ id, date: "2026-10-20" });

  it("resume pela quantidade de fotos", () => {
    expect(formatAnswer(q, { images: [photo("a")] })).toBe("1 foto");
    expect(
      formatAnswer(q, { images: [photo("a"), photo("b"), photo("c")] }),
    ).toBe("3 fotos");
    expect(formatAnswer(q, { images: [] })).toBeNull();
    expect(formatAnswer(q, "x")).toBeNull();
  });
});

describe("accumulates", () => {
  it("mapa e fotos acumulam (ficam fora da linha do tempo); os demais, não", () => {
    expect(accumulates("APPLICATION_MAP")).toBe(true);
    expect(accumulates("IMAGE")).toBe(true);
    expect(accumulates("SHORT_TEXT")).toBe(false);
  });
});

describe("formatAnswer", () => {
  it("formata sim ou não, com e sem detalhe", () => {
    const q = { type: "YES_NO" } as const;
    expect(formatAnswer(q, { answer: true, detail: "Dipirona" })).toBe(
      "Sim: Dipirona",
    );
    expect(formatAnswer(q, { answer: true })).toBe("Sim");
    expect(formatAnswer(q, { answer: false })).toBe("Não");
  });

  it("junta as escolhas múltiplas", () => {
    expect(
      formatAnswer({ type: "MULTIPLE_CHOICE" }, ["Corrida", "Natação"]),
    ).toBe("Corrida, Natação");
  });

  it("mostra a data pura sem voltar um dia", () => {
    expect(formatAnswer({ type: "DATE" }, "2019-03-14")).toBe("14/03/2019");
  });

  it("mostra a escala e o número", () => {
    expect(formatAnswer({ type: "SCALE" }, 7)).toBe("7 de 10");
    expect(formatAnswer({ type: "SCALE" }, 0)).toBe("0 de 10");
    expect(formatAnswer({ type: "NUMBER" }, 68.5)).toBe("68,5");
  });

  it("mostra o texto como veio", () => {
    expect(formatAnswer({ type: "LONG_TEXT" }, "Dor lombar")).toBe(
      "Dor lombar",
    );
    expect(formatAnswer({ type: "SINGLE_CHOICE" }, "Casado(a)")).toBe(
      "Casado(a)",
    );
  });

  it("devolve null para formato inesperado, sem expor o valor", () => {
    expect(formatAnswer({ type: "SCALE" }, "7")).toBeNull();
    expect(formatAnswer({ type: "YES_NO" }, "sim")).toBeNull();
    expect(formatAnswer({ type: "MULTIPLE_CHOICE" }, [])).toBeNull();
    expect(formatAnswer({ type: "DATE" }, "14/03/2019")).toBeNull();
    expect(formatAnswer({ type: "SHORT_TEXT" }, null)).toBeNull();
  });
});

describe("formatAnswer: mapa de aplicação", () => {
  const q = { type: "APPLICATION_MAP" } as const;
  const p = (dose: number) => ({
    x: 1,
    y: 1,
    region: "r",
    dose,
    unit: "U",
    via: "IM",
    color: "#2563EB",
    date: "2026-12-08",
  });

  it("resume a quantidade de pontos e o total", () => {
    expect(formatAnswer(q, { points: [p(4), p(6)] })).toBe("2 pontos · 10 U");
    expect(formatAnswer(q, { points: [p(6)] })).toBe("1 ponto · 6 U");
  });

  it("valor malformado ou sem pontos é null", () => {
    expect(formatAnswer(q, [p(6)])).toBeNull();
    expect(formatAnswer(q, { points: [] })).toBeNull();
  });
});
