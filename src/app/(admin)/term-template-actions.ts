"use server";

import { revalidatePath } from "next/cache";
import { termContentChanged } from "@/components/terms/term-content";
import {
  hasErrors,
  validateTermTemplateForm,
  type TermTemplateFormValues,
} from "@/components/terms/templates/term-template-validation";
import { failureFrom, type ActionFailure } from "@/lib/action-result";
import { isUuid } from "@/lib/uuid";
import { getCurrentUser } from "@/services/auth.service";
import {
  createTermTemplate,
  getTermTemplate,
  updateTermTemplate,
} from "@/services/term-template.service";
import type { TermTemplateInput, TermTemplateUpdateInput } from "@/types/term";

export type TermTemplateActionResult = { ok: true } | ActionFailure<"name">;

const PATH = "/termos/modelos";

// Só o ADMIN gerencia modelos (a API também recusa); conferir aqui evita a chamada.
async function ensureAdmin(): Promise<ActionFailure<"name"> | null> {
  const user = await getCurrentUser();
  return user.type === "ADMIN"
    ? null
    : {
        ok: false,
        message: "Só o administrador gerencia os modelos de termo.",
      };
}

/** Conteúdo da versão já limpo (a API não aceita textos vazios opcionais). */
function contentInput(values: TermTemplateFormValues) {
  const subtitle = values.subtitle.trim();
  return {
    title: values.title.trim(),
    ...(subtitle && { subtitle }),
    body: values.body,
    fields: values.fields.map((field) => ({
      ...field,
      label: field.label.trim(),
    })),
    checkItems: values.checkItems.map((item) => ({
      ...item,
      label: item.label.trim(),
    })),
  };
}

/** Cadastro: o modelo nasce ativo, na versão 1. Nome repetido (409) vai para o campo. */
export async function createTermTemplateAction(
  values: TermTemplateFormValues,
): Promise<TermTemplateActionResult> {
  const denied = await ensureAdmin();
  if (denied) return denied;
  if (hasErrors(validateTermTemplateForm(values))) {
    return { ok: false, message: "Corrija os campos destacados." };
  }

  const description = values.description.trim();
  const input: TermTemplateInput = {
    name: values.name.trim(),
    ...(description && { description }),
    ...contentInput(values),
  };
  try {
    await createTermTemplate(input);
  } catch (error) {
    return failureFrom(error, "name" as const);
  }
  revalidatePath(PATH);
  return { ok: true };
}

/**
 * Alteração. O conteúdo só vai para a API quando mudou em relação à versão
 * vigente (relida aqui, no servidor): renomear ou mudar a descrição não cria
 * versão nova, mas reenviar o conteúdo cria, mesmo igual.
 */
export async function updateTermTemplateAction(
  id: string,
  values: TermTemplateFormValues,
): Promise<TermTemplateActionResult> {
  const denied = await ensureAdmin();
  if (denied) return denied;
  // O id vem do navegador: fora do formato, nem chega à API.
  if (!isUuid(id)) return { ok: false, message: "Pedido inválido." };
  if (hasErrors(validateTermTemplateForm(values))) {
    return { ok: false, message: "Corrija os campos destacados." };
  }

  try {
    const { currentVersion: current } = await getTermTemplate(id);
    const content = contentInput(values);
    const changed = termContentChanged(
      {
        title: content.title,
        subtitle: content.subtitle ?? "",
        body: content.body,
        fields: content.fields,
        checkItems: content.checkItems,
      },
      {
        title: current.title,
        subtitle: current.subtitle ?? "",
        body: current.body,
        fields: current.fields,
        checkItems: current.checkItems,
      },
    );
    const description = values.description.trim();
    const input: TermTemplateUpdateInput = {
      name: values.name.trim(),
      // A API não aceita descrição vazia: sem texto, o campo não é enviado.
      ...(description && { description }),
      ...(changed && content),
    };
    await updateTermTemplate(id, input);
  } catch (error) {
    return failureFrom(error, "name" as const);
  }
  revalidatePath(PATH);
  return { ok: true };
}

/** Inativar impede novos envios do termo; os já enviados continuam valendo. */
export async function setTermTemplateActiveAction(
  id: string,
  isActive: boolean,
): Promise<TermTemplateActionResult> {
  const denied = await ensureAdmin();
  if (denied) return denied;
  if (!isUuid(id)) return { ok: false, message: "Pedido inválido." };

  try {
    await updateTermTemplate(id, { isActive });
  } catch (error) {
    return failureFrom(error);
  }
  revalidatePath(PATH);
  return { ok: true };
}
