// Validação do formulário de modelo de termo, antes de enviar à API (que
// confere de novo: term-content-rules.ts e os DTOs do backend).
import {
  collectFieldKeys,
  countFieldUses,
} from "@/components/terms/term-content";
import type { TermCheckItem, TermDoc, TermField } from "@/types/term";
import { normalizeText } from "@/utils/text";

// Limites da API (create-term-template.dto.ts).
export const NAME_MAX = 100;
export const DESCRIPTION_MAX = 1000;
export const TITLE_MAX = 200;
export const SUBTITLE_MAX = 200;
export const MAX_FIELDS = 30;
export const FIELD_LABEL_MAX = 60;
export const MAX_CHECK_ITEMS = 20;
export const CHECK_ITEM_MAX = 500;

export type TermTemplateFormValues = {
  name: string;
  description: string;
  title: string;
  subtitle: string;
  body: TermDoc;
  fields: TermField[];
  checkItems: TermCheckItem[];
};

export type TermTemplateFormErrors = Partial<
  Record<"name" | "title" | "body" | "fields" | "checkItems", string>
>;

/** Se o texto tem algo além de espaços: letras ou alguma etiqueta. */
function hasContent(doc: TermDoc): boolean {
  return (
    JSON.stringify(doc.content, (key, value: unknown) =>
      key === "text" && typeof value === "string" ? value.trim() : value,
    ).match(/"text":"[^"]|"type":"placeholder"/) !== null
  );
}

/** Primeiro problema dos campos do atendimento (um aviso por vez basta). */
function fieldsError(fields: TermField[], body: TermDoc): string | undefined {
  if (fields.some((field) => !field.label.trim())) {
    return "Dê um nome a cada campo";
  }
  // Campos de mesmo nome se juntam no envio: dois iguais confundiriam.
  const seen = new Set<string>();
  for (const field of fields) {
    const normalized = normalizeText(field.label.trim());
    if (seen.has(normalized)) {
      return `Já existe um campo chamado "${field.label.trim()}"`;
    }
    seen.add(normalized);
  }
  // Etiqueta de um campo que já não existe: a API recusaria com a chave crua.
  const known = new Set(fields.map((field) => field.key));
  for (const key of collectFieldKeys(body)) {
    if (!known.has(key)) {
      return "O texto tem um campo que não existe mais. Apague essa etiqueta e insira o campo de novo.";
    }
  }
  const unused = fields.find((field) => countFieldUses(body, field.key) === 0);
  return unused
    ? `O campo "${unused.label.trim()}" não aparece no texto`
    : undefined;
}

export function validateTermTemplateForm(
  values: TermTemplateFormValues,
): TermTemplateFormErrors {
  const errors: TermTemplateFormErrors = {};
  if (!values.name.trim()) errors.name = "Informe o nome do modelo";
  if (!values.title.trim()) errors.title = "Informe o título do documento";
  if (!hasContent(values.body)) errors.body = "Escreva o texto do documento";
  const fields = fieldsError(values.fields, values.body);
  if (fields) errors.fields = fields;
  if (values.checkItems.some((item) => !item.label.trim())) {
    errors.checkItems = "Escreva o texto de cada item de marcar";
  }
  return errors;
}

export function hasErrors(errors: TermTemplateFormErrors): boolean {
  return Object.values(errors).some(Boolean);
}
