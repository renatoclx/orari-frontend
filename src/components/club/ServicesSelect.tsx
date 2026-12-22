"use client";

import { useState } from "react";
import { Check, ChevronsUpDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { normalizeText } from "@/utils/text";

type Option = { id: string; name: string };

type ServicesSelectProps = {
  id: string;
  /** Serviços ativos que podem ser escolhidos. */
  options: Option[];
  /** Serviços do clube inativados depois: aparecem marcados e precisam sair. */
  inactive: Option[];
  value: string[];
  onChange: (serviceIds: string[]) => void;
  invalid?: boolean;
};

/** Vários serviços, com busca; os escolhidos aparecem embaixo, com o X para tirar. */
export function ServicesSelect({
  id,
  options,
  inactive,
  value,
  onChange,
  invalid,
}: ServicesSelectProps) {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const visible = options.filter((option) =>
    normalizeText(option.name).includes(normalizeText(term)),
  );
  const chosen = [...options, ...inactive].filter((option) =>
    value.includes(option.id),
  );

  function toggle(serviceId: string) {
    onChange(
      value.includes(serviceId)
        ? value.filter((item) => item !== serviceId)
        : [...value, serviceId],
    );
  }

  return (
    <div className="space-y-2">
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setTerm("");
        }}
      >
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-invalid={invalid || undefined}
            className="w-full justify-between bg-transparent px-2.5 font-normal"
          >
            <span className="truncate text-muted-foreground">
              {value.length === 0
                ? "Selecione os serviços"
                : `${value.length} ${value.length === 1 ? "serviço selecionado" : "serviços selecionados"}`}
            </span>
            <ChevronsUpDown
              className="size-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-(--radix-popover-trigger-width) min-w-56 p-0"
        >
          {/* A filtragem é nossa (acentos); o cmdk só cuida do teclado. */}
          <Command shouldFilter={false}>
            <CommandInput
              value={term}
              onValueChange={setTerm}
              placeholder="Buscar serviço…"
            />
            <CommandList>
              <CommandEmpty>Nenhum serviço encontrado.</CommandEmpty>
              {visible.map((option) => (
                <CommandItem
                  key={option.id}
                  value={option.id}
                  onSelect={() => toggle(option.id)}
                >
                  {option.name}
                  <Check
                    className={cn(
                      "ml-auto size-4",
                      value.includes(option.id) ? "opacity-100" : "opacity-0",
                    )}
                    aria-hidden="true"
                  />
                </CommandItem>
              ))}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {chosen.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Serviços escolhidos">
          {chosen.map((service) => {
            const isInactive = inactive.some((item) => item.id === service.id);
            return (
              <li
                key={service.id}
                className={cn(
                  "flex items-center gap-1 rounded-control bg-muted pl-3 text-sm",
                  isInactive && "text-destructive",
                )}
              >
                {service.name}
                {isInactive && " (inativo)"}
                <button
                  type="button"
                  onClick={() => toggle(service.id)}
                  aria-label={`Remover ${service.name}`}
                  className="rounded-control p-2.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
