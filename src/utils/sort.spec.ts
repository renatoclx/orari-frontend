import { describe, expect, it } from "vitest";
import {
  appendSort,
  keepSort,
  nextSort,
  readSort,
  sortQuery,
} from "@/utils/sort";

const KEYS = ["name", "birthDate"] as const;

describe("readSort", () => {
  it("sem parâmetros, vale a coluna padrão em ordem crescente", () => {
    expect(readSort({}, KEYS, "name")).toEqual({ by: "name", dir: "asc" });
  });

  it("lê a coluna e o sentido da URL", () => {
    expect(readSort({ ordem: "birthDate", dir: "desc" }, KEYS, "name")).toEqual(
      { by: "birthDate", dir: "desc" },
    );
  });

  it("ignora coluna desconhecida e sentido inválido", () => {
    expect(readSort({ ordem: "senha", dir: "x" }, KEYS, "name")).toEqual({
      by: "name",
      dir: "asc",
    });
  });
});

describe("sortQuery", () => {
  it("a ordem padrão não vai para a URL", () => {
    expect(sortQuery({ by: "name", dir: "asc" }, "name")).toEqual({
      ordem: undefined,
      dir: undefined,
    });
  });

  it("o padrão invertido guarda só o sentido; outra coluna, a coluna", () => {
    expect(sortQuery({ by: "name", dir: "desc" }, "name")).toEqual({
      ordem: "name",
      dir: "desc",
    });
    expect(sortQuery({ by: "birthDate", dir: "asc" }, "name")).toEqual({
      ordem: "birthDate",
      dir: undefined,
    });
  });
});

describe("nextSort", () => {
  it("a mesma coluna inverte; outra começa crescente", () => {
    expect(nextSort({ by: "name", dir: "asc" }, "name")).toEqual({
      by: "name",
      dir: "desc",
    });
    expect(nextSort({ by: "name", dir: "desc" }, "birthDate")).toEqual({
      by: "birthDate",
      dir: "asc",
    });
  });
});

describe("keepSort", () => {
  it("copia só a ordem e o sentido", () => {
    const from = new URLSearchParams("q=ana&ordem=status&dir=desc&page=3");
    expect(keepSort(from, new URLSearchParams("q=bia")).toString()).toBe(
      "q=bia&ordem=status&dir=desc",
    );
  });
});

describe("appendSort", () => {
  it("manda sortBy e sortDir à API só quando há ordem", () => {
    const query = new URLSearchParams();
    appendSort(query, undefined);
    expect(query.size).toBe(0);
    appendSort(query, { by: "name", dir: "desc" });
    expect(query.toString()).toBe("sortBy=name&sortDir=desc");
  });
});
