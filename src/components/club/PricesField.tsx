"use client";

import { Plus, Trash2 } from "lucide-react";
import type { UpfrontDraft } from "@/components/club/club-validation";
import { FormField } from "@/components/shared/FormField";
import { Hint } from "@/components/shared/Hint";
import { MaskedInput } from "@/components/shared/MaskedInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatPrice } from "@/utils/format";
import { maskCurrency } from "@/utils/masks";

type PricesFieldProps = {
  /** Centavos, só dígitos; vazio = não oferece o mensal. */
  monthlyPrice: string;
  onMonthlyChange: (digits: string) => void;
  monthlyError?: string;
  upfront: UpfrontDraft[];
  onUpfrontChange: (options: UpfrontDraft[]) => void;
  /** Erro de cada opção adiantada, pela chave. */
  upfrontErrors?: Record<string, string>;
  newKey: () => string;
};

// "R$ 1.800,00 de uma vez, R$ 240,00 a menos que no mensal"

function upfrontSummary(option: UpfrontDraft, monthlyCents: number) {
  const total = Number(option.months) * Number(option.price);
  if (!total) return null;
  const saved = Number(option.months) * monthlyCents - total;
  return `${formatPrice(total / 100)} de uma vez${saved > 0 ? `, ${formatPrice(saved / 100)} a menos que no mensal` : ""}`;
}

/** Preço do mensal (sem prazo) e as opções de pagamento adiantado. */
export function PricesField({
  monthlyPrice,
  onMonthlyChange,
  monthlyError,
  upfront,
  onUpfrontChange,
  upfrontErrors = {},
  newKey,
}: PricesFieldProps) {
  const update = (key: string, patch: Partial<UpfrontDraft>) =>
    onUpfrontChange(
      upfront.map((item) => (item.key === key ? { ...item, ...patch } : item)),
    );

  return (
    <div className="space-y-4">
      <FormField id="club-monthly-price" label="Por mês" error={monthlyError}>
        <MaskedInput
          id="club-monthly-price"
          mask={maskCurrency}
          value={monthlyPrice}
          onValueChange={onMonthlyChange}
          inputMode="numeric"
          placeholder="R$ 0,00"
          aria-invalid={monthlyError ? true : undefined}
        />
      </FormField>

      <div className="space-y-3">
        <div>
          <p className="text-sm font-medium">Adiantado (opcional)</p>
          <p className="text-sm text-muted-foreground">
            Vários meses pagos de uma vez. O preço não muda até o fim.
          </p>
        </div>
        {upfront.map((option) => {
          const id = `upfront-${option.key}`;
          const error = upfrontErrors[option.key];
          const summary = upfrontSummary(option, Number(monthlyPrice));
          return (
            <div
              key={option.key}
              className="space-y-2 rounded-control border border-border p-3"
            >
              <div className="flex items-end gap-3">
                <div className="w-20 shrink-0 space-y-2">
                  <Label htmlFor={`${id}-months`}>Meses</Label>
                  <Input
                    id={`${id}-months`}
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="12"
                    value={option.months}
                    onChange={(event) =>
                      update(option.key, {
                        months: event.target.value
                          .replace(/\D/g, "")
                          .slice(0, 2),
                      })
                    }
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? `${id}-error` : undefined}
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  <Label htmlFor={`${id}-price`}>Valor por mês</Label>
                  <MaskedInput
                    id={`${id}-price`}
                    mask={maskCurrency}
                    value={option.price}
                    onValueChange={(price) => update(option.key, { price })}
                    inputMode="numeric"
                    placeholder="R$ 0,00"
                    aria-invalid={error ? true : undefined}
                  />
                </div>
                <Hint label="Remover">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remover a opção de ${option.months || "?"} meses`}
                    onClick={() =>
                      onUpfrontChange(
                        upfront.filter((item) => item.key !== option.key),
                      )
                    }
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </Hint>
              </div>
              {summary && (
                <p
                  role="status"
                  className="text-sm text-muted-foreground tabular-nums"
                >
                  {summary}
                </p>
              )}
              {error && (
                <p
                  id={`${id}-error`}
                  role="alert"
                  className="text-sm text-destructive"
                >
                  {error}
                </p>
              )}
            </div>
          );
        })}
        <Button
          type="button"
          variant="outline"
          className="max-sm:w-full"
          onClick={() =>
            onUpfrontChange([
              ...upfront,
              { key: newKey(), months: "", price: "" },
            ])
          }
        >
          <Plus aria-hidden="true" />
          Adicionar prazo
        </Button>
      </div>
    </div>
  );
}
