"use server";

import { revalidatePath } from "next/cache";
import { CASH_FLOW_PATH } from "@/components/cash-flow/cash-flow-filters";
import { failureFrom, type ActionFailure } from "@/lib/action-result";
import { saveOpeningBalance } from "@/services/cash-flow.service";
import { isDateString } from "@/utils/time";

type Result = { ok: true } | ActionFailure;

/**
 * Saldo inicial do fluxo de caixa. O valor chega em centavos (máscara de
 * moeda) e vai em reais; a regra da data (hoje ou antes) é do servidor.
 */
export async function saveOpeningBalanceAction(input: {
  cents: number;
  startDate: string;
}): Promise<Result> {
  if (!Number.isInteger(input.cents)) {
    return { ok: false, message: "Informe o valor." };
  }
  if (!isDateString(input.startDate)) {
    return { ok: false, message: "Informe a data." };
  }
  try {
    await saveOpeningBalance({
      amount: input.cents / 100,
      startDate: input.startDate,
    });
  } catch (error) {
    return failureFrom(error);
  }
  revalidatePath(CASH_FLOW_PATH);
  return { ok: true };
}
