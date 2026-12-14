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
    expect(
      isBlank([
        [p, p, p],
        [p, p, p],
      ]),
    ).toBe(false));
});

describe("exportSize", () => {
  it("mantém a proporção da área de desenho", () => {
    expect(exportSize(464, 192)).toEqual({ width: 600, height: 248 });
  });
  it("mantém a proporção em áreas altas, com lado máximo 600", () => {
    const { width, height } = exportSize(300, 900);
    expect(width / height).toBeCloseTo(300 / 900, 1);
    expect(Math.max(width, height)).toBeLessThanOrEqual(600);
  });
  it("usa um tamanho seguro com medidas inválidas", () => {
    expect(exportSize(0, 100)).toEqual({ width: 600, height: 200 });
    expect(exportSize(NaN, NaN)).toEqual({ width: 600, height: 200 });
  });
});
