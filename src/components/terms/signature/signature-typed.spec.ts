import { describe, expect, it } from "vitest";
import {
  clampTypedName,
  fitFontSize,
  isTypedBlank,
  typedMaxFontSize,
} from "./signature-typed";

describe("isTypedBlank", () => {
  it("vazio e só espaços são em branco", () => {
    expect(isTypedBlank("")).toBe(true);
    expect(isTypedBlank("   ")).toBe(true);
  });
  it("com letras não é em branco", () =>
    expect(isTypedBlank(" Ana ")).toBe(false));
});

describe("typedMaxFontSize", () => {
  it("é uma fração da altura da área", () => {
    expect(typedMaxFontSize(200)).toBeCloseTo(120);
  });
  it("área inválida cai num tamanho seguro", () => {
    expect(typedMaxFontSize(0)).toBe(72);
    expect(typedMaxFontSize(NaN)).toBe(72);
  });
});

describe("fitFontSize", () => {
  it("nome curto usa o tamanho máximo", () => {
    expect(
      fitFontSize({
        widthAtRef: 100,
        refSize: 100,
        maxWidth: 500,
        maxSize: 80,
      }),
    ).toBe(80);
  });
  it("nome longo encolhe na proporção da largura", () => {
    // 1000 px a 100 px de fonte; cabem 500 px -> 50 px
    expect(
      fitFontSize({
        widthAtRef: 1000,
        refSize: 100,
        maxWidth: 500,
        maxSize: 80,
      }),
    ).toBe(50);
  });
  it("nunca passa de um mínimo legível", () => {
    expect(
      fitFontSize({
        widthAtRef: 100000,
        refSize: 100,
        maxWidth: 100,
        maxSize: 80,
      }),
    ).toBe(8);
  });
  it("medidas inválidas devolvem o máximo", () => {
    expect(
      fitFontSize({ widthAtRef: 0, refSize: 100, maxWidth: 500, maxSize: 80 }),
    ).toBe(80);
  });
});

describe("clampTypedName", () => {
  it("corta o nome sugerido no limite do campo", () => {
    expect(clampTypedName("a".repeat(90))).toHaveLength(60);
  });
  it("nome curto fica como está", () => {
    expect(clampTypedName("Ana")).toBe("Ana");
  });
});
