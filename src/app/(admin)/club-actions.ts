"use server";

import { revalidatePath } from "next/cache";
import {
  settlePaymentsAction,
  type SettlePaymentsResult,
} from "@/app/(admin)/payment-actions";
import {
  hasErrors,
  toClubInput,
  validateClubForm,
  type ClubFormValues,
} from "@/components/club/club-validation";
import { toleranceError } from "@/components/club/subscription-rules";
import { failureFrom, type ActionFailure } from "@/lib/action-result";
import {
  cancelClubSubscription,
  changeClubSubscription,
  createClub,
  createClubSubscription,
  getClubCancelPreview,
  listEligibleAppointments,
  previewClubChange,
  updateClub,
  updateClubSettings,
} from "@/services/club.service";
import type {
  ClubCancelInput,
  ClubCancelPreview,
  ClubChangeInput,
  ClubChangePreview,
  ClubSubscriptionInput,
  EligibleAppointment,
} from "@/types/club";
import { isDateString } from "@/utils/time";

export type ClubActionResult = { ok: true } | ActionFailure<"name" | "client">;

// As duas listas mudam juntas: os assinantes contam nos clubes.
function revalidateClub() {
  revalidatePath("/clube/clubes");
  revalidatePath("/clube/assinantes");
}

// Executa a gravação e traduz a recusa da API para a tela.
async function run(
  operation: () => Promise<unknown>,
  conflictField?: "name" | "client",
): Promise<ClubActionResult> {
  try {
    await operation();
  } catch (error) {
    return failureFrom(error, conflictField);
  }
  revalidateClub();
  return { ok: true };
}

/**
 * Cadastro ou alteração (com `id`). `applyToCurrent`: a mudança vale também para
 * quem já assina, na próxima renovação de cada um.
 */
export async function saveClubAction(
  values: ClubFormValues,
  id?: string,
  applyToCurrent = false,
): Promise<ClubActionResult> {
  if (hasErrors(validateClubForm(values))) {
    return { ok: false, message: "Corrija os campos destacados." };
  }
  const input = toClubInput(values);
  return run(
    () =>
      id ? updateClub(id, { ...input, applyToCurrent }) : createClub(input),
    "name",
  );
}

export async function setClubActiveAction(
  id: string,
  isActive: boolean,
): Promise<ClubActionResult> {
  return run(() => updateClub(id, { isActive }));
}

export type EligibleAppointmentsResult =
  { ok: true; items: EligibleAppointment[] } | ActionFailure;

/** Horários já marcados que o clube cobre, para a tela de inscrição. */
export async function listEligibleAppointmentsAction(params: {
  clientId: string;
  priceId: string;
  startDate: string;
}): Promise<EligibleAppointmentsResult> {
  try {
    return { ok: true, items: await listEligibleAppointments(params) };
  } catch (error) {
    return failureFrom(error);
  }
}

export async function createClubSubscriptionAction(
  input: ClubSubscriptionInput,
): Promise<ClubActionResult> {
  if (!input.clientId || !input.clubId || !input.priceId) {
    return { ok: false, message: "Escolha o cliente, o clube e o pagamento." };
  }
  if (!isDateString(input.startDate)) {
    return { ok: false, message: "Informe a data de início." };
  }
  // O 409 é cliente que já tem clube: aparece no campo.
  return run(() => createClubSubscription(input), "client");
}

export type ClubChangePreviewResult =
  { ok: true; preview: ClubChangePreview } | ActionFailure;

/** Horários que perdem a cobertura com a troca, para mostrar antes. */
export async function previewClubChangeAction(
  id: string,
  input: ClubChangeInput,
): Promise<ClubChangePreviewResult> {
  try {
    return { ok: true, preview: await previewClubChange(id, input) };
  } catch (error) {
    return failureFrom(error);
  }
}

export async function changeClubSubscriptionAction(
  id: string,
  input: ClubChangeInput,
): Promise<ClubActionResult> {
  return run(() => changeClubSubscription(id, input));
}

export type ClubCancelPreviewResult =
  { ok: true; preview: ClubCancelPreview } | ActionFailure;

/** O que acontece ao cancelar, para o diálogo mostrar antes de confirmar. */
export async function getClubCancelPreviewAction(
  id: string,
): Promise<ClubCancelPreviewResult> {
  try {
    return { ok: true, preview: await getClubCancelPreview(id) };
  } catch (error) {
    return failureFrom(error);
  }
}

export async function cancelClubSubscriptionAction(
  id: string,
  input: ClubCancelInput,
): Promise<ClubActionResult> {
  if (input.refundAmount && !input.paymentMethodId) {
    return { ok: false, message: "Escolha como o valor foi devolvido." };
  }
  return run(() => cancelClubSubscription(id, input));
}

export async function saveClubToleranceAction(
  days: string,
): Promise<ClubActionResult> {
  const message = toleranceError(days);
  if (message) return { ok: false, message };
  return run(() => updateClubSettings({ toleranceDays: Number(days) }));
}

/** Baixa da mensalidade: a mesma de Contas a receber. */
export async function settleClubPaymentAction(input: {
  paymentId: string;
  paymentMethodId: string;
  paidDate?: string;
}): Promise<SettlePaymentsResult> {
  const { paymentId, ...rest } = input;
  const result = await settlePaymentsAction({
    paymentIds: [paymentId],
    ...rest,
  });
  if (result.ok) revalidateClub();
  return result;
}
