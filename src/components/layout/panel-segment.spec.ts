import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { logoSrc, panelSegment } from "@/components/layout/panel-segment";

const SEGMENTS = ["ESSENTIAL", "BARBER", "SALON", "CLINICAL"] as const;

describe("segmento do painel", () => {
  it("usa o segmento da empresa", () => {
    for (const segment of SEGMENTS) {
      expect(panelSegment(segment)).toBe(segment);
    }
  });

  it("sem segmento ou com um desconhecido, o Clinical", () => {
    for (const value of [undefined, null, "", "OUTRO", "toString"]) {
      expect(panelSegment(value)).toBe("CLINICAL");
    }
  });

  it("cada segmento tem os dois arquivos da logo; o Clinical, a de sempre", () => {
    for (const segment of SEGMENTS) {
      for (const variant of ["full", "icon"] as const) {
        expect(existsSync(`public${logoSrc(variant, segment)}`)).toBe(true);
      }
    }
    expect(logoSrc("full", "CLINICAL")).toBe("/logo/logo-full-color.svg");
  });
});
