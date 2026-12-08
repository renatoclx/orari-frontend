import { describe, expect, it } from "vitest";
import {
  groupImagesByDate,
  readImageAnswer,
} from "@/components/anamnesis/image-answer/image-answer";

const ID = "3f2b8c1e-1d2a-4b5c-9e8f-0a1b2c3d4e5f";

describe("readImageAnswer", () => {
  it("aceita o formato guardado pela API", () => {
    expect(
      readImageAnswer({
        images: [{ id: ID, caption: "Frente", date: "2026-10-20" }],
      }),
    ).toEqual([{ id: ID, caption: "Frente", date: "2026-10-20" }]);
  });

  it("recusa valor fora do formato", () => {
    expect(readImageAnswer(null)).toBeNull();
    expect(readImageAnswer({ images: "x" })).toBeNull();
    expect(
      readImageAnswer({ images: [{ id: 1, date: "2026-10-20" }] }),
    ).toBeNull();
    expect(readImageAnswer({ images: [{ id: ID }] })).toBeNull();
    expect(
      readImageAnswer({ images: [{ id: ID, date: "2026-10-20", caption: 3 }] }),
    ).toBeNull();
  });
});

describe("groupImagesByDate", () => {
  it("agrupa pela data, em ordem cronológica, mantendo a ordem dentro do dia", () => {
    const a = { id: "a", date: "2026-10-25" };
    const b = { id: "b", date: "2026-10-20" };
    const c = { id: "c", date: "2026-10-25" };
    expect(groupImagesByDate([a, b, c])).toEqual([
      { date: "2026-10-20", images: [b] },
      { date: "2026-10-25", images: [a, c] },
    ]);
  });
});
