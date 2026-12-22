"use client";

import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

type Choice = {
  value: string;
  title: string;
  description?: string;
  disabled?: boolean;
};

type ChoiceListProps = {
  id: string;
  /** Nome do grupo para o leitor de tela. */
  label: string;
  options: Choice[];
  value: string;
  onValueChange: (value: string) => void;
  invalid?: boolean;
};

/** Escolha única em blocos grandes: o bloco inteiro é clicável, com a explicação. */
export function ChoiceList({
  id,
  label,
  options,
  value,
  onValueChange,
  invalid,
}: ChoiceListProps) {
  return (
    <RadioGroup
      id={id}
      tabIndex={-1}
      aria-label={label}
      aria-invalid={invalid || undefined}
      value={value}
      onValueChange={onValueChange}
    >
      {options.map((option) => (
        <label
          key={option.value}
          className="flex cursor-pointer items-start gap-3 rounded-control border border-border p-3 has-disabled:cursor-not-allowed has-disabled:opacity-60 has-data-checked:border-primary has-data-checked:bg-primary/5"
        >
          <RadioGroupItem
            value={option.value}
            disabled={option.disabled}
            aria-label={option.title}
            className="mt-0.5"
          />
          <span className="min-w-0">
            <span className="block text-sm font-medium">{option.title}</span>
            {option.description && (
              <span className="block text-sm text-muted-foreground">
                {option.description}
              </span>
            )}
          </span>
        </label>
      ))}
    </RadioGroup>
  );
}
