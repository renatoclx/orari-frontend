import type { MergedField } from "@/types/term-document";

export type SendFormValues = {
  clientId: string;
  professionalId: string;
  templateIds: string[];
  /** Valores por `mergeKey`. */
  fieldValues: Record<string, string>;
};

export type SendFormErrors = Partial<
  Record<"client" | "professional" | "templates" | "fields", string>
>;

// Confere antes de chamar a API (a prévia exige o mesmo que o envio).
export function validateSendForm(
  values: SendFormValues,
  mergedFields: MergedField[],
): SendFormErrors {
  const errors: SendFormErrors = {};
  if (!values.clientId) errors.client = "Escolha o cliente";
  if (!values.professionalId) errors.professional = "Escolha o profissional";
  if (values.templateIds.length === 0) {
    errors.templates = "Escolha ao menos um termo";
  }

  // Rótulos na ordem em que os campos aparecem na tela.
  const missing = mergedFields
    .filter(
      (field) =>
        field.required && !(values.fieldValues[field.mergeKey] ?? "").trim(),
    )
    .map((field) => field.label);
  if (missing.length > 0) errors.fields = `Preencha: ${missing.join(", ")}`;

  return errors;
}
