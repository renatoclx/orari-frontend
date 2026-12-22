"use client";

import { Plus, Trash2 } from "lucide-react";
import { ServicesSelect } from "@/components/club/ServicesSelect";
import type {
  BenefitDraft,
  BenefitLimit,
} from "@/components/club/club-validation";
import { Hint } from "@/components/shared/Hint";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Option = { id: string; name: string };

type BenefitsFieldProps = {
  value: BenefitDraft[];
  onChange: (benefits: BenefitDraft[]) => void;
  /** Erro de cada benefício, pela chave. */
  errors?: Record<string, string>;
  listError?: string;
  services: Option[];
  inactive: Option[];
  newKey: () => string;
};

/**
 * O que o cliente pode usar: cada benefício é um grupo de serviços que divide a
 * mesma quantidade (ex.: 4 por mês entre Corte e Barba).
 */
export function BenefitsField({
  value,
  onChange,
  errors = {},
  listError,
  services,
  inactive,
  newKey,
}: BenefitsFieldProps) {
  const update = (key: string, patch: Partial<BenefitDraft>) =>
    onChange(
      value.map((item) => (item.key === key ? { ...item, ...patch } : item)),
    );

  return (
    <div className="space-y-3">
      {value.map((benefit, index) => {
        const id = `benefit-${benefit.key}`;
        const error = errors[benefit.key];
        return (
          <fieldset
            key={benefit.key}
            id={id}
            tabIndex={-1}
            aria-label={`Item incluso ${index + 1}`}
            aria-describedby={error ? `${id}-error` : undefined}
            className="space-y-3 rounded-control border border-border p-3 outline-none"
          >
            <div className="flex items-end gap-2">
              <div className="min-w-0 flex-1 space-y-2">
                <Label htmlFor={`${id}-scope`}>Serviços</Label>
                <Select
                  value={benefit.allServices ? "all" : "some"}
                  onValueChange={(next) =>
                    update(benefit.key, { allServices: next === "all" })
                  }
                >
                  <SelectTrigger id={`${id}-scope`} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="some">Escolher serviços</SelectItem>
                    <SelectItem value="all">Todos os serviços</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {value.length > 1 && (
                <Hint label="Remover">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remover o item ${index + 1}`}
                    onClick={() =>
                      onChange(value.filter((item) => item.key !== benefit.key))
                    }
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </Hint>
              )}
            </div>

            {!benefit.allServices && (
              <div className="space-y-2">
                <Label htmlFor={`${id}-services`}>Quais</Label>
                <ServicesSelect
                  id={`${id}-services`}
                  options={services}
                  inactive={inactive}
                  value={benefit.serviceIds}
                  onChange={(serviceIds) => update(benefit.key, { serviceIds })}
                  invalid={Boolean(error) && benefit.serviceIds.length === 0}
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor={`${id}-limit`}>Limite</Label>
                <Select
                  value={benefit.limit}
                  onValueChange={(next) =>
                    update(benefit.key, { limit: next as BenefitLimit })
                  }
                >
                  <SelectTrigger id={`${id}-limit`} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MONTH">Por mês</SelectItem>
                    <SelectItem value="WEEK">Por semana</SelectItem>
                    <SelectItem value="FREE">À vontade</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {benefit.limit !== "FREE" && (
                <div className="space-y-2">
                  <Label htmlFor={`${id}-quantity`}>Quantas vezes</Label>
                  <Input
                    id={`${id}-quantity`}
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="Ex.: 4"
                    value={benefit.quantity}
                    onChange={(event) =>
                      update(benefit.key, {
                        quantity: event.target.value
                          .replace(/\D/g, "")
                          .slice(0, 2),
                      })
                    }
                    aria-invalid={
                      (Boolean(error) && !Number(benefit.quantity)) || undefined
                    }
                  />
                </div>
              )}
            </div>

            {(benefit.serviceIds.length > 1 || benefit.allServices) &&
              benefit.limit !== "FREE" && (
                <p className="text-sm text-muted-foreground">
                  O limite é um só, somando todos esses serviços.
                </p>
              )}
            {benefit.limit === "WEEK" && (
              <p className="text-sm text-muted-foreground">
                De segunda a domingo.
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
          </fieldset>
        );
      })}

      <Button
        id="club-add-benefit"
        type="button"
        variant="outline"
        className="max-sm:w-full"
        onClick={() =>
          onChange([
            ...value,
            {
              key: newKey(),
              allServices: false,
              serviceIds: [],
              limit: "MONTH",
              quantity: "",
            },
          ])
        }
      >
        <Plus aria-hidden="true" />
        Incluir mais
      </Button>
      {listError && (
        <p role="alert" className="text-sm text-destructive">
          {listError}
        </p>
      )}
    </div>
  );
}
