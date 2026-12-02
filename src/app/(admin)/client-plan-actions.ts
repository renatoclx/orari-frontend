"use server";

import { revalidatePath } from "next/cache";
import { failureFrom, type ActionFailure } from "@/lib/action-result";
import { getCurrentUser } from "@/services/auth.service";
import {
  cancelClientPlan,
  changeClientPlan,
  createClientPlan,
  getClientPlan,
  listClientPlans,
} from "@/services/client-plan.service";
import { listClientPlanPayments } from "@/services/payment.service";
import type { ClientPlanItem, NewClientPlanInput } from "@/types/client-plan";
import type { PaymentItem } from "@/types/payment";
import { isDateString, toDateString } from "@/utils/time";

export type ClientPlanSummaryResult =
  { ok: true; item: ClientPlanItem; payments: PaymentItem[] } | ActionFailure;

/** Contratação e parcelas, para o diálogo aberto pela agenda. */
export async function getClientPlanSummaryAction(
  id: string,
): Promise<ClientPlanSummaryResult> {
  try {
    const [item, payments] = await Promise.all([
      getClientPlan(id),
      listClientPlanPayments(id),
    ]);
    return { ok: true, item, payments };
  } catch (error) {
    return failureFrom(error);
  }
}

/** Contratação vigente resumida: o que o aviso da nova contratação mostra. */
export type ActiveClientPlan = {
  id: string;
  planName: string;
  endDate: string;
};
export type ActiveClientPlansResult =
  { ok: true; items: ActiveClientPlan[] } | ActionFailure;

/**
 * Contratações vigentes do cliente (ativas, inclusive as que ainda vão
 * começar), para avisar na nova contratação. Só avisa: não impede contratar.
 */
export async function listActiveClientPlansAction(
  clientId: string,
): Promise<ActiveClientPlansResult> {
  try {
    const result = await listClientPlans({
      clientId,
      status: "active",
      page: 1,
      limit: 10,
    });
    return {
      ok: true,
      items: result.items.map((item) => ({
        id: item.id,
        planName: item.plan.name,
        endDate: item.endDate,
      })),
    };
  } catch (error) {
    return failureFrom(error);
  }
}

export type CreateClientPlanResult = { ok: true; id: string } | ActionFailure;
export type ClientPlanActionResult = { ok: true } | ActionFailure;

/**
 * Contrata o plano: contratação, agendas e pagamentos de uma vez (tudo ou nada).
 * As regras de valor, frequência e conflito são do servidor; aqui só o básico.
 */
export async function createClientPlanAction(
  input: NewClientPlanInput,
  /** Troca de plano: a contratação que a nova substitui (do mesmo cliente). */
  replacingId?: string,
): Promise<CreateClientPlanResult> {
  try {
    const { company } = await getCurrentUser();
    const today = toDateString(new Date(), company.timezone);

    if (!isDateString(input.startDate) || input.startDate < today) {
      return {
        ok: false,
        message: "A data de início deve ser hoje ou uma data futura.",
      };
    }
    if (input.billingType === "MONTHLY" && !input.firstDueDate) {
      return {
        ok: false,
        message: "Informe o primeiro vencimento (obrigatório no mensal).",
      };
    }

    const created = replacingId
      ? await changeClientPlan(replacingId, input)
      : await createClientPlan(input);
    if (replacingId) revalidatePath(`/pacotes/contratacoes/${replacingId}`);
    revalidatePath("/pacotes/contratacoes");
    revalidatePath("/recorrencias");
    revalidatePath("/");
    return { ok: true, id: created.id };
  } catch (error) {
    return failureFrom(error);
  }
}

export async function cancelClientPlanAction(
  id: string,
): Promise<ClientPlanActionResult> {
  try {
    await cancelClientPlan(id);
  } catch (error) {
    return failureFrom(error);
  }
  revalidatePath("/pacotes/contratacoes");
  revalidatePath(`/pacotes/contratacoes/${id}`);
  revalidatePath("/recorrencias");
  revalidatePath("/");
  return { ok: true };
}
