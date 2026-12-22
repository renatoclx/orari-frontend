"use server";

import { revalidatePath } from "next/cache";
import {
  ACCESS_GROUPS,
  ACCESS_TEMPLATES,
  applyTemplate,
  entriesFromMatrix,
  toggleGroup,
} from "@/components/companies/company-access";
import { SEGMENTS } from "@/components/subscriptions/subscription-catalog";
import {
  hasErrors,
  toSubscriptionInput,
  validateSubscriptionForm,
  type SubscriptionFormValues,
} from "@/components/subscriptions/subscription-form";
import { failureFrom, type ActionFailure } from "@/lib/action-result";
import { isUuid } from "@/lib/uuid";
import { getCurrentUser } from "@/services/auth.service";
import { saveCompanyAccess } from "@/services/company-access.service";
import { getCompany } from "@/services/company.service";
import {
  cancelSubscription,
  getSubscription,
  reactivateSubscription,
  saveSubscription,
} from "@/services/subscription.service";

// Assinaturas das empresas, só do SUPER_ADMIN (screens/assinaturas.md).

export type SubscriptionActionResult = { ok: true } | ActionFailure;

// A API recusa quem não é SUPER_ADMIN; conferir aqui evita chamá-la.
async function ensureSuperAdmin(): Promise<ActionFailure | null> {
  const { type } = await getCurrentUser();
  return type === "SUPER_ADMIN"
    ? null
    : { ok: false, message: "Só o super administrador gerencia assinaturas." };
}

export async function saveSubscriptionAction(
  companyId: string,
  values: SubscriptionFormValues,
): Promise<SubscriptionActionResult> {
  const denied = await ensureSuperAdmin();
  if (denied) return denied;
  if (!isUuid(companyId)) return { ok: false, message: "Empresa inválida." };
  // A tela já confere; aqui de novo, pois a action pode ser chamada direto.
  if (hasErrors(validateSubscriptionForm(values))) {
    return { ok: false, message: "Confira os campos da assinatura." };
  }

  try {
    await saveSubscription(companyId, toSubscriptionInput(values));
    revalidatePath("/assinaturas");
    return { ok: true };
  } catch (error) {
    return failureFrom(error);
  }
}

/**
 * Aplica à empresa os acessos e limites do segmento dela: o modelo de acesso,
 * os profissionais incluídos mais os extras e, com o adicional, as linhas das
 * fichas de atendimento. Segmento e adicionais são lidos da API (o que está
 * salvo). Substitui a matriz atual (como "Preencher acessos como" em Empresas).
 */
export async function applySegmentAccessAction(
  companyId: string,
): Promise<SubscriptionActionResult> {
  const denied = await ensureSuperAdmin();
  if (denied) return denied;
  if (!isUuid(companyId)) return { ok: false, message: "Empresa inválida." };

  try {
    const [{ segment }, subscription] = await Promise.all([
      getCompany(companyId),
      getSubscription(companyId),
    ]);
    const templateKey = SEGMENTS.find((item) => item.key === segment)?.template;
    const template = ACCESS_TEMPLATES.find((item) => item.key === templateKey);
    if (!template) {
      return { ok: false, message: "Segmento sem modelo de acesso." };
    }

    const { matrix, limits } = applyTemplate(template);
    const anamnesis = ACCESS_GROUPS.find(
      (group) => group.label === "Fichas de atendimento",
    );
    const finalMatrix =
      subscription?.anamnesisAddon && anamnesis
        ? toggleGroup(matrix, anamnesis.features, true)
        : matrix;

    await saveCompanyAccess(companyId, {
      features: entriesFromMatrix(finalMatrix),
      limits: {
        professionals:
          limits.professionals + (subscription?.extraProfessionals ?? 0),
        admins: limits.admins,
      },
    });
    return { ok: true };
  } catch (error) {
    return failureFrom(error);
  }
}

/** Cancela a assinatura (a data sai sozinha) ou desfaz o cancelamento. */
export async function setSubscriptionCanceledAction(
  companyId: string,
  canceled: boolean,
): Promise<SubscriptionActionResult> {
  const denied = await ensureSuperAdmin();
  if (denied) return denied;
  if (!isUuid(companyId)) return { ok: false, message: "Empresa inválida." };
  try {
    if (canceled) await cancelSubscription(companyId);
    else await reactivateSubscription(companyId);
    revalidatePath("/assinaturas");
    revalidatePath(`/assinaturas/${companyId}`);
    revalidatePath("/painel");
    return { ok: true };
  } catch (error) {
    return failureFrom(error);
  }
}
