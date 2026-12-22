"use client";

import { FormField } from "@/components/shared/FormField";
import { MaskedInput } from "@/components/shared/MaskedInput";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ClubCancelPreview } from "@/types/club";
import type { PaymentMethodItem } from "@/types/payment-method";
import { formatPrice } from "@/utils/format";
import { maskCurrency } from "@/utils/masks";

type RefundFieldsProps = {
  refund: NonNullable<ClubCancelPreview["refund"]>;
  /** Centavos, só dígitos; vazio = sem devolução. */
  amount: string;
  onAmountChange: (digits: string) => void;
  amountError?: string;
  methods: PaymentMethodItem[];
  methodId: string;
  onMethodChange: (id: string) => void;
  methodError?: string;
};

/** Devolução do adiantado: a conta sugerida, o valor final e como foi devolvido. */
export function RefundFields({
  refund,
  amount,
  onAmountChange,
  amountError,
  methods,
  methodId,
  onMethodChange,
  methodError,
}: RefundFieldsProps) {
  return (
    <section className="space-y-3 rounded-control border border-border p-3">
      <h3 className="font-semibold">Devolução ao cliente</h3>
      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 tabular-nums">
        <dt className="text-muted-foreground">Pagou adiantado</dt>
        <dd className="text-right">{formatPrice(refund.paid)}</dd>
        <dt className="text-muted-foreground">
          Usou {refund.monthsUsed} {refund.monthsUsed === 1 ? "mês" : "meses"} a{" "}
          {formatPrice(refund.fullMonthlyPrice)} (preço do mensal)
        </dt>
        <dd className="text-right">
          − {formatPrice(refund.monthsUsed * Number(refund.fullMonthlyPrice))}
        </dd>
        <dt className="font-medium">Sobra para devolver</dt>
        <dd className="text-right font-medium">
          {formatPrice(refund.suggested)}
        </dd>
      </dl>
      <FormField
        id="cancel-refund"
        label="Valor a devolver"
        error={amountError}
      >
        <MaskedInput
          id="cancel-refund"
          mask={maskCurrency}
          value={amount}
          onValueChange={onAmountChange}
          inputMode="numeric"
          placeholder="R$ 0,00"
          aria-invalid={amountError ? true : undefined}
        />
      </FormField>
      {Number(amount) > 0 ? (
        <>
          <FormField
            id="cancel-method"
            label="Devolvido em"
            required
            error={methodError}
          >
            <Select value={methodId} onValueChange={onMethodChange}>
              <SelectTrigger
                id="cancel-method"
                className="w-full"
                aria-invalid={methodError ? true : undefined}
              >
                <SelectValue placeholder="Selecione" />
              </SelectTrigger>
              <SelectContent>
                {methods.map((method) => (
                  <SelectItem key={method.id} value={method.id}>
                    {method.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <p className="text-muted-foreground">
            O Orari não envia o dinheiro: quem devolve é você. Fica em Contas a
            pagar, como pago.
          </p>
        </>
      ) : (
        <p className="text-muted-foreground">
          Sem devolver, o cliente usa até o fim do prazo.
        </p>
      )}
    </section>
  );
}
