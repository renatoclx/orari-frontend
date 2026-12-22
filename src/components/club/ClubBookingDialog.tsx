"use client";

import {
  ArrowLeft,
  CalendarSearch,
  CircleCheck,
  CircleX,
  Crown,
  HandCoins,
} from "lucide-react";
import {
  coverageMessage,
  otherTimeHelps,
} from "@/components/club/coverage-text";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ClubCoverage } from "@/types/club";
import { formatPrice } from "@/utils/format";

type ClubBookingDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  coverage: ClubCoverage;
  clientName: string;
  serviceName: string;
  /** Dia do agendamento, "aaaa-mm-dd". */
  date: string;
  /** Só o ADMIN libera fora da regra. */
  canRelease: boolean;
  /** Marcar gastando do saldo (horário coberto). */
  onUseClub: () => void;
  /** Marcar cobrando o preço do serviço. */
  onCharge: () => void;
  /** Marcar sem cobrar e sem gastar saldo, fora da regra. */
  onRelease: () => void;
  /** Voltar ao agendamento para mudar o horário. */
  onPickOther: () => void;
};

// Botões altos e na largura toda: a decisão não pode passar despercebida.
const bigButton = "h-auto min-h-14 w-full text-base whitespace-normal";

/**
 * Ao agendar um assinante: diz se o clube cobre o horário e pede a decisão.
 * Recebe a cobertura pronta da API; não decide regra nenhuma.
 */
export function ClubBookingDialog({
  open,
  onOpenChange,
  coverage,
  clientName,
  serviceName,
  date,
  canRelease,
  onUseClub,
  onCharge,
  onRelease,
  onPickOther,
}: ClubBookingDialogProps) {
  const { title, detail } = coverageMessage({
    coverage,
    clientName,
    serviceName,
    date,
  });
  const chargeLabel =
    coverage.price === null
      ? "Cobrar (serviço sem preço)"
      : `Cobrar ${formatPrice(coverage.price)}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="gap-5 p-6 sm:max-w-lg"
        // Sem detalhe, o título basta (o Radix cobraria a descrição).
        {...(!detail && { "aria-describedby": undefined })}
      >
        <DialogHeader>
          <div className="flex items-start gap-3 pr-6">
            {coverage.covered ? (
              <CircleCheck
                className="mt-0.5 size-6 shrink-0 text-success"
                aria-hidden="true"
              />
            ) : (
              <CircleX
                className="mt-0.5 size-6 shrink-0 text-destructive dark:text-red-400"
                aria-hidden="true"
              />
            )}
            <div className="space-y-1 text-left">
              <DialogTitle className="text-xl leading-snug">
                {title}
              </DialogTitle>
              {detail && (
                <DialogDescription className="text-base">
                  {detail}
                </DialogDescription>
              )}
            </div>
          </div>
        </DialogHeader>

        {coverage.covered ? (
          <div className="grid gap-3">
            <Button className={bigButton} onClick={onUseClub}>
              <Crown aria-hidden="true" />
              Usar o clube, sem cobrar
            </Button>
            <Button variant="outline" className={bigButton} onClick={onCharge}>
              <HandCoins aria-hidden="true" />
              {chargeLabel}
            </Button>
          </div>
        ) : (
          <div className="grid gap-3">
            <Button className={bigButton} onClick={onCharge}>
              <HandCoins aria-hidden="true" />
              {chargeLabel}
            </Button>
            {canRelease && (
              <div className="space-y-1.5">
                <Button
                  variant="outline"
                  className={bigButton}
                  onClick={onRelease}
                  aria-describedby="club-release-note"
                >
                  <Crown aria-hidden="true" />
                  Liberar sem cobrar
                </Button>
                <p
                  id="club-release-note"
                  className="text-center text-sm text-muted-foreground"
                >
                  Não desconta do clube. Seu nome fica registrado.
                </p>
              </div>
            )}
            <Button
              variant="outline"
              className={bigButton}
              onClick={onPickOther}
            >
              {otherTimeHelps(coverage.reason) ? (
                <>
                  <CalendarSearch aria-hidden="true" />
                  Escolher outro horário
                </>
              ) : (
                <>
                  <ArrowLeft aria-hidden="true" />
                  Voltar ao agendamento
                </>
              )}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
