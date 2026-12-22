"use client";

import {
  clubCommissionCents,
  type ExampleService,
} from "@/components/club/commission-example";
import { parsePercent } from "@/components/plans/plan-pricing";
import { FormField } from "@/components/shared/FormField";
import { Input } from "@/components/ui/input";
import { formatPrice } from "@/utils/format";

type ClubCommissionFieldProps = {
  value: string;
  onChange: (value: string) => void;
  error?: string;
  /** Serviço da empresa usado no exemplo em reais. */
  example: ExampleService;
};

/** Comissão nos atendimentos do clube, com o exemplo em reais ao digitar. */
export function ClubCommissionField({
  value,
  onChange,
  error,
  example,
}: ClubCommissionFieldProps) {
  const percent = parsePercent(value);
  const valid = value.trim() !== "" && percent >= 0 && percent <= 100;
  return (
    <div className="space-y-2">
      <FormField
        id="club-commission"
        label="Comissão pelo clube"
        required
        error={error}
      >
        <div className="flex items-center gap-2">
          <Input
            id="club-commission"
            inputMode="decimal"
            autoComplete="off"
            className="w-24"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby="club-commission-example"
          />
          <span className="text-sm">% da comissão normal</span>
        </div>
      </FormField>
      <p
        id="club-commission-example"
        role="status"
        className="rounded-control bg-muted px-3 py-2 text-sm tabular-nums"
      >
        {example.name} de {formatPrice(example.priceCents / 100)}: o
        profissional ganha {formatPrice(example.commissionCents / 100)}
        {valid && (
          <>
            {" "}
            e, pelo clube,{" "}
            <strong>
              {percent === 0
                ? "nada"
                : formatPrice(clubCommissionCents(example, percent) / 100)}
            </strong>
          </>
        )}
        {"."}
      </p>
    </div>
  );
}
