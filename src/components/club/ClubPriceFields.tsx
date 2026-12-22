"use client";

import { ChoiceList } from "@/components/club/ChoiceList";
import { upfrontTotal } from "@/components/club/club-text";
import { isCurrentPrice } from "@/components/club/subscription-rules";
import { FormField } from "@/components/shared/FormField";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Club, ClubPrice, ClubSubscription } from "@/types/club";
import { formatPrice } from "@/utils/format";

type ClubPriceFieldsProps = {
  idPrefix: string;
  /** Clubes ativos. */
  clubs: Club[];
  clubId: string;
  priceId: string;
  onChange: (next: { clubId: string; priceId: string }) => void;
  errors: { club?: string; price?: string };
  /** Na troca, a assinatura de hoje: marca o que o cliente já tem. */
  current?: ClubSubscription;
};

/** Clube e forma de pagamento: os campos comuns à inscrição e à troca. */
export function ClubPriceFields({
  idPrefix,
  clubs,
  clubId,
  priceId,
  onChange,
  errors,
  current,
}: ClubPriceFieldsProps) {
  const club = clubs.find((item) => item.id === clubId);
  const isCurrent = (id: string, price: ClubPrice) =>
    current !== undefined && isCurrentPrice(current, id, price);
  // O mensal já renova sozinho: escolher o mesmo não mudaria nada. O adiantado
  // não renova, e escolher o mesmo é renovar.
  const isDisabled = (id: string, price: ClubPrice) =>
    isCurrent(id, price) && price.billing === "MONTHLY";

  function describe(id: string, price: ClubPrice): string {
    if (isDisabled(id, price)) return "É o atual.";
    if (isCurrent(id, price)) {
      return `É o atual. Renova por mais ${price.months} meses.`;
    }
    return price.billing === "MONTHLY"
      ? "Todo mês, até cancelar"
      : `Sai por ${formatPrice(price.monthlyPrice)} por mês`;
  }

  return (
    <>
      <FormField
        id={`${idPrefix}-club`}
        label="Clube"
        required
        error={errors.club}
      >
        <Select
          value={clubId}
          onValueChange={(next) => {
            // Um preço só: já vem escolhido.
            const options = (
              clubs.find((item) => item.id === next)?.prices ?? []
            ).filter((price) => !isDisabled(next, price));
            onChange({
              clubId: next,
              priceId: options.length === 1 ? options[0].id : "",
            });
          }}
        >
          <SelectTrigger
            id={`${idPrefix}-club`}
            className="w-full"
            aria-invalid={errors.club ? true : undefined}
          >
            <SelectValue placeholder="Selecione o clube" />
          </SelectTrigger>
          <SelectContent>
            {clubs.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FormField>
      {clubs.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Nenhum clube ativo. Crie um em Clubes.
        </p>
      )}
      {club && (
        <FormField
          id={`${idPrefix}-price`}
          label="Forma de pagar"
          required
          error={errors.price}
        >
          <ChoiceList
            id={`${idPrefix}-price`}
            label="Forma de pagar"
            value={priceId}
            onValueChange={(next) => onChange({ clubId, priceId: next })}
            invalid={Boolean(errors.price)}
            options={club.prices.map((price) => ({
              value: price.id,
              disabled: isDisabled(club.id, price),
              title:
                price.billing === "MONTHLY"
                  ? `${formatPrice(price.monthlyPrice)} por mês`
                  : `${price.months} meses adiantado: ${formatPrice(upfrontTotal(price))}`,
              description: describe(club.id, price),
            }))}
          />
        </FormField>
      )}
    </>
  );
}
