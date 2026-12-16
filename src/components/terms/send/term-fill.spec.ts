import { describe, expect, it } from "vitest";
import {
  fieldErrors,
  fieldsOfSelection,
  valuesAfterRemoval,
} from "@/components/terms/send/term-fill";
import type { MergedField } from "@/types/term-document";

const produto: MergedField = {
  mergeKey: "text:produto",
  label: "Produto",
  type: "TEXT",
  required: true,
};
const lote: MergedField = {
  mergeKey: "text:lote",
  label: "Lote",
  type: "TEXT",
  required: true,
};
const retorno: MergedField = {
  mergeKey: "date:retorno",
  label: "Retorno",
  type: "DATE",
  required: false,
};

describe("fieldsOfSelection", () => {
  it("une os campos dos termos escolhidos, sem repetir, na ordem da escolha", () => {
    const byTemplate = { a: [produto, lote], b: [lote, retorno] };
    expect(fieldsOfSelection(byTemplate, ["b", "a"])).toEqual([
      lote,
      retorno,
      produto,
    ]);
  });

  it("ignora termos sem campos carregados", () => {
    expect(fieldsOfSelection({ a: [produto] }, ["a", "b"])).toEqual([produto]);
  });
});

describe("fieldErrors", () => {
  it("aponta só os obrigatórios vazios (espaços contam como vazio)", () => {
    expect(
      fieldErrors([produto, lote, retorno], { "text:produto": "  " }),
    ).toEqual({
      "text:produto": "Preencha este campo",
      "text:lote": "Preencha este campo",
    });
  });

  it("sem pendência devolve objeto vazio", () => {
    expect(
      fieldErrors([produto, retorno], { "text:produto": "Botox" }),
    ).toEqual({});
  });
});

describe("valuesAfterRemoval", () => {
  it("apaga os valores do termo retirado, menos os usados por outro escolhido", () => {
    const byTemplate = { a: [produto, lote], b: [lote] };
    const values = { "text:produto": "Botox", "text:lote": "A1" };
    expect(valuesAfterRemoval(values, byTemplate, "a", ["b"])).toEqual({
      "text:lote": "A1",
    });
  });

  it("sem outro termo escolhido, apaga tudo do retirado", () => {
    const byTemplate = { a: [produto] };
    expect(
      valuesAfterRemoval({ "text:produto": "Botox" }, byTemplate, "a", []),
    ).toEqual({});
  });
});
