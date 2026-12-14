import { describe, expect, it } from "vitest";
import { exportSize, isBlank, scaleStrokes } from "./signature-strokes";

describe("scaleStrokes", () => {
  it("converte pontos relativos em pixels", () => {
    expect(scaleStrokes([[{ x: 0.5, y: 0.5 }]], 200, 100)).toEqual([
      [{ x: 100, y: 50 }],
    ]);
  });
});

describe("isBlank", () => {
  const p = { x: 0.1, y: 0.1 };
  it("vazio é em branco", () => expect(isBlank([])).toBe(true));
  it("um ponto é em branco", () => expect(isBlank([[p]])).toBe(true));
  it("dois traços de 3 pontos não é em branco", () =>
    expect(isBlank([[p, p, p], [p, p, p]])).toBe(false));
});

describe("exportSize", () => {
  it("mantém a proporção da área de desenho", () => {
    expect(exportSize(464, 192)).toEqual({ width: 600, height: 248 });
  });
  it("limita a altura em áreas altas", () => {
    expect(exportSize(300, 900).height).toBe(600);
  });
});
