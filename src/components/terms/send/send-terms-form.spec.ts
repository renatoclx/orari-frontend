import { describe, expect, it } from "vitest";
import {
  buildFieldValues,
  validateSendForm,
} from "@/components/terms/send/send-terms-form";
import type { MergedField } from "@/types/term-document";

const fields: MergedField[] = [
  { mergeKey: "text:produto", label: "Produto", type: "TEXT", required: true },
  { mergeKey: "text:lote", label: "Lote", type: "TEXT", required: true },
  { mergeKey: "date:retorno", label: "Retorno", type: "DATE", required: false },
];

const valid = {
  clientId: "c1",
  professionalId: "p1",
  templateIds: ["t1"],
  fieldValues: { "text:produto": "Botox", "text:lote": "A1" },
};

describe("validateSendForm", () => {
  it("não aponta erro quando tudo está preenchido", () => {
    expect(validateSendForm(valid, fields)).toEqual({});
  });

  it("pede o cliente", () => {
    expect(validateSendForm({ ...valid, clientId: "" }, fields)).toEqual({
      client: "Escolha o cliente",
    });
  });

  it("pede o profissional", () => {
    expect(validateSendForm({ ...valid, professionalId: "" }, fields)).toEqual({
      professional: "Escolha o profissional",
    });
  });

  it("pede ao menos um termo", () => {
    expect(validateSendForm({ ...valid, templateIds: [] }, fields)).toEqual({
      templates: "Escolha ao menos um documento",
    });
  });

  it("lista os rótulos dos obrigatórios vazios, na ordem dos campos", () => {
    expect(validateSendForm({ ...valid, fieldValues: {} }, fields)).toEqual({
      fields: "Preencha: Produto, Lote",
    });
  });

  it("trata só espaços como vazio e ignora o opcional", () => {
    const values = {
      ...valid,
      fieldValues: { "text:produto": "Botox", "text:lote": "   " },
    };
    expect(validateSendForm(values, fields)).toEqual({
      fields: "Preencha: Lote",
    });
  });

  it("junta vários erros", () => {
    expect(
      validateSendForm(
        { clientId: "", professionalId: "", templateIds: [], fieldValues: {} },
        [],
      ),
    ).toEqual({
      client: "Escolha o cliente",
      professional: "Escolha o profissional",
      templates: "Escolha ao menos um documento",
    });
  });
});

describe("buildFieldValues", () => {
  it("manda só os campos atuais e tira os vazios opcionais", () => {
    expect(
      buildFieldValues(
        {
          "text:produto": " Botox ",
          "text:lote": "A1",
          "date:retorno": "",
          "text:orfao": "x",
        },
        fields,
      ),
    ).toEqual({ "text:produto": "Botox", "text:lote": "A1" });
  });
});
