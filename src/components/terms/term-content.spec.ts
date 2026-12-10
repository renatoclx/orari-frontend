import { describe, expect, it } from "vitest";
import {
  collectFieldKeys,
  countFieldUses,
  fillForPreview,
  removeFieldPlaceholders,
  stableJson,
  termContentChanged,
  type TermVersionDraft,
} from "@/components/terms/term-content";
import { TERM_VARIABLES } from "@/components/terms/term-variables";
import type { TermDoc, TermField } from "@/types/term";

const product: TermField = {
  key: "f_prod",
  label: "Produto",
  type: "TEXT",
  required: true,
};

// Termo com o nome do cliente e o campo Produto em dois parágrafos.
const doc = (): TermDoc => ({
  type: "doc",
  content: [
    {
      type: "paragraph",
      content: [
        { type: "text", text: "Eu, " },
        {
          type: "placeholder",
          attrs: { source: "variable", key: "client.name" },
        },
        { type: "text", text: ", autorizo o uso de " },
        { type: "placeholder", attrs: { source: "field", key: "f_prod" } },
        { type: "text", text: "." },
      ],
    },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "Produto conferido: " },
        { type: "placeholder", attrs: { source: "field", key: "f_prod" } },
      ],
    },
  ],
});

const draft = (): TermVersionDraft => ({
  title: "Termo de consentimento",
  subtitle: "",
  body: doc(),
  fields: [product],
  checkItems: [{ key: "img", label: "Autorizo o uso das minhas imagens" }],
});

describe("fillForPreview", () => {
  it("troca variáveis pelo exemplo e campos pelo rótulo, em negrito, sem mutar a entrada", () => {
    const input = doc();
    const before = JSON.stringify(input);

    const filled = fillForPreview(input, [product]);

    expect(filled.content[0]).toEqual({
      type: "paragraph",
      content: [
        { type: "text", text: "Eu, " },
        { type: "text", text: "Maria da Silva", marks: [{ type: "bold" }] },
        { type: "text", text: ", autorizo o uso de " },
        { type: "text", text: "[Produto]", marks: [{ type: "bold" }] },
        { type: "text", text: "." },
      ],
    });
    expect(JSON.stringify(input)).toBe(before);
  });
});

describe("countFieldUses", () => {
  it("conta as ocorrências do campo em todos os parágrafos", () => {
    expect(countFieldUses(doc(), "f_prod")).toBe(2);
    expect(countFieldUses(doc(), "f_outro")).toBe(0);
  });
});

describe("removeFieldPlaceholders", () => {
  it("tira as etiquetas do campo e mantém o resto do texto", () => {
    const input = doc();
    const result = removeFieldPlaceholders(input, "f_prod");

    expect(countFieldUses(result, "f_prod")).toBe(0);
    expect(result.content[1]).toEqual({
      type: "paragraph",
      content: [{ type: "text", text: "Produto conferido: " }],
    });
    // A variável do cliente continua no primeiro parágrafo.
    expect(JSON.stringify(result)).toContain("client.name");
    // A entrada não muda.
    expect(countFieldUses(input, "f_prod")).toBe(2);
  });
});

describe("termContentChanged", () => {
  it("é falso para conteúdos iguais", () => {
    expect(termContentChanged(draft(), draft())).toBe(false);
  });

  it("é verdadeiro quando muda só o texto de um item de marcar", () => {
    const changed = draft();
    changed.checkItems = [{ key: "img", label: "Autorizo o uso de imagens" }];
    expect(termContentChanged(draft(), changed)).toBe(true);
  });
});

describe("TERM_VARIABLES", () => {
  it("tem as mesmas chaves, na mesma ordem, que o backend aceita", () => {
    expect(TERM_VARIABLES.map((variable) => variable.key)).toEqual([
      "client.name",
      "client.document",
      "client.birthDate",
      "client.phone",
      "client.email",
      "client.address",
      "company.name",
      "company.document",
      "company.phone",
      "company.address",
      "company.city",
      "professional.name",
      "professional.registration",
      "date.today",
      "date.todayLong",
    ]);
  });
});

describe("collectFieldKeys", () => {
  it("lista as chaves de campo do texto, sem repetir e sem variáveis", () => {
    expect([...collectFieldKeys(doc())]).toEqual(["f_prod"]);
  });
});

describe("stableJson", () => {
  it("não depende da ordem das chaves", () => {
    expect(stableJson({ a: 1, b: { c: 2, d: 3 } })).toBe(
      stableJson({ b: { d: 3, c: 2 }, a: 1 }),
    );
  });
});
