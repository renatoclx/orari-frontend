import { describe, expect, it } from "vitest";
import {
  hasErrors,
  validateTermTemplateForm,
  type TermTemplateFormValues,
} from "@/components/terms/templates/term-template-validation";
import { emptyTermDoc } from "@/components/terms/term-content";
import type { TermDoc } from "@/types/term";

// Texto com o campo f_prod; os casos mudam só o que testam.
const body = (): TermDoc => ({
  type: "doc",
  content: [
    {
      type: "paragraph",
      content: [
        { type: "text", text: "Produto: " },
        { type: "placeholder", attrs: { source: "field", key: "f_prod" } },
      ],
    },
  ],
});

const valid = (): TermTemplateFormValues => ({
  name: "TCLE Toxina",
  description: "",
  title: "Termo de consentimento",
  subtitle: "",
  body: body(),
  fields: [{ key: "f_prod", label: "Produto", type: "TEXT", required: true }],
  checkItems: [{ key: "img", label: "Autorizo o uso das minhas imagens" }],
});

describe("validateTermTemplateForm", () => {
  it("formulário completo não tem erros", () => {
    const errors = validateTermTemplateForm(valid());
    expect(errors).toEqual({});
    expect(hasErrors(errors)).toBe(false);
  });

  it("pede o nome do modelo", () => {
    expect(validateTermTemplateForm({ ...valid(), name: "  " }).name).toBe(
      "Informe o nome do modelo",
    );
  });

  it("pede o título do termo", () => {
    expect(validateTermTemplateForm({ ...valid(), title: "" }).title).toBe(
      "Informe o título do documento",
    );
  });

  it("pede o texto do termo", () => {
    const errors = validateTermTemplateForm({
      ...valid(),
      body: emptyTermDoc(),
      fields: [],
    });
    expect(errors.body).toBe("Escreva o texto do documento");
  });

  it("pede o nome de cada campo", () => {
    const values = valid();
    values.fields[0].label = " ";
    expect(validateTermTemplateForm(values).fields).toBe(
      "Dê um nome a cada campo",
    );
  });

  it("recusa campos com o mesmo nome, sem diferenciar acentos nem maiúsculas", () => {
    const values = valid();
    values.body.content.push({
      type: "paragraph",
      content: [
        { type: "placeholder", attrs: { source: "field", key: "f_ret" } },
      ],
    });
    values.fields = [
      { key: "f_prod", label: "Data do retorno", type: "DATE", required: true },
      { key: "f_ret", label: "data do RETORNO", type: "DATE", required: true },
    ];
    expect(validateTermTemplateForm(values).fields).toBe(
      'Já existe um campo chamado "data do RETORNO"',
    );
  });

  it("avisa o campo que não aparece no texto", () => {
    const values = valid();
    values.fields.push({
      key: "f_lote",
      label: "Nº do lote",
      type: "TEXT",
      required: false,
    });
    expect(validateTermTemplateForm(values).fields).toBe(
      'O campo "Nº do lote" não aparece no texto',
    );
  });

  it("pede o texto de cada item de marcar", () => {
    const values = valid();
    values.checkItems[0].label = "";
    expect(validateTermTemplateForm(values).checkItems).toBe(
      "Escreva o texto de cada item de marcar",
    );
  });

  it("avisa quando o texto tem etiqueta de campo que não existe mais", () => {
    const values = valid();
    values.fields = [];
    expect(validateTermTemplateForm(values).fields).toBe(
      "O texto tem um campo que não existe mais. Apague essa etiqueta e insira o campo de novo.",
    );
  });
});
