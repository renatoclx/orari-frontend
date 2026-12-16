import type { MergedField } from "@/types/term-document";

/** Campos de cada termo, como vieram da API ao abrir o preenchimento dele. */
export type FieldsByTemplate = Record<string, MergedField[]>;

// O envio manda um único mapa de valores: campo com a mesma chave em dois
// termos é o mesmo dado (ex.: produto), por isso a união não repete.
export function fieldsOfSelection(
  byTemplate: FieldsByTemplate,
  templateIds: string[],
): MergedField[] {
  const seen = new Set<string>();
  const result: MergedField[] = [];
  for (const id of templateIds) {
    for (const field of byTemplate[id] ?? []) {
      if (seen.has(field.mergeKey)) continue;
      seen.add(field.mergeKey);
      result.push(field);
    }
  }
  return result;
}

// Erro por campo, para mostrar embaixo de cada um no dialog.
export function fieldErrors(
  fields: MergedField[],
  values: Record<string, string>,
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of fields) {
    if (field.required && !(values[field.mergeKey] ?? "").trim()) {
      errors[field.mergeKey] = "Preencha este campo";
    }
  }
  return errors;
}

// Tirar um termo limpa o que foi digitado nele; o que outro termo escolhido
// também usa continua, para não apagar o preenchimento dele.
export function valuesAfterRemoval(
  values: Record<string, string>,
  byTemplate: FieldsByTemplate,
  removedId: string,
  remainingIds: string[],
): Record<string, string> {
  const stillUsed = new Set(
    fieldsOfSelection(byTemplate, remainingIds).map((field) => field.mergeKey),
  );
  const result = { ...values };
  for (const field of byTemplate[removedId] ?? []) {
    if (!stillUsed.has(field.mergeKey)) delete result[field.mergeKey];
  }
  return result;
}
