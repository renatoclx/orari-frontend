"use client";

import { useRef, useState } from "react";
import {
  getClubCoverageAction,
  type ClubCoverageInput,
} from "@/app/(admin)/appointment-actions";
import { ClubBookingDialog } from "@/components/club/ClubBookingDialog";
import type { ClubBookingChoice, ClubCoverage } from "@/types/club";

type Question = {
  coverage: ClubCoverage;
  canRelease: boolean;
  clientName: string;
  serviceName: string;
  date: string;
};

type Answer =
  /** Pode salvar; sem `club`, o cliente não é assinante. */
  | { ok: true; club?: ClubBookingChoice }
  /** Sem mensagem: a pessoa voltou ao agendamento. */
  | { ok: false; message?: string };

/**
 * Antes de salvar um agendamento: se o cliente é do clube, abre o dialog e
 * espera a decisão. Quem chama só faz `await ask(...)` e renderiza `dialog`.
 */
export function useClubChoice() {
  const [question, setQuestion] = useState<Question | null>(null);
  const resolver = useRef<((answer: Answer) => void) | null>(null);

  async function ask(
    input: ClubCoverageInput & { clientName: string; serviceName: string },
  ): Promise<Answer> {
    const { clientName, serviceName, ...query } = input;
    const result = await getClubCoverageAction(query);
    if (!result.ok) return { ok: false, message: result.message };
    const { coverage, canRelease } = result;
    if (!coverage) return { ok: true };

    return new Promise((resolve) => {
      resolver.current = resolve;
      setQuestion({
        coverage,
        canRelease,
        clientName,
        serviceName,
        date: input.date,
      });
    });
  }

  function answer(value: Answer) {
    setQuestion(null);
    resolver.current?.(value);
    resolver.current = null;
  }

  const dialog = question && (
    <ClubBookingDialog
      open
      {...question}
      onOpenChange={(open) => !open && answer({ ok: false })}
      onUseClub={() => answer({ ok: true, club: "USE" })}
      onCharge={() => answer({ ok: true, club: "CHARGE" })}
      onRelease={() => answer({ ok: true, club: "RELEASE" })}
      onPickOther={() => answer({ ok: false })}
    />
  );

  return { ask, dialog };
}
