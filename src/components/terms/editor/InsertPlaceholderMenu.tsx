"use client";

import { Braces } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  TERM_VARIABLES,
  type TermVariableGroup,
} from "@/components/terms/term-variables";
import type { TermField } from "@/types/term";
import { normalizeText } from "@/utils/text";

type InsertPlaceholderMenuProps = {
  fields: TermField[];
  onInsert: (source: "variable" | "field", key: string) => void;
  disabled?: boolean;
};

const GROUPS: TermVariableGroup[] = [
  "Cliente",
  "Empresa",
  "Profissional",
  "Data",
];

// Escolha do dado a inserir no texto: as variáveis do sistema, por grupo, e os
// campos do atendimento deste modelo. A busca ignora acentos.
export function InsertPlaceholderMenu({
  fields,
  onInsert,
  disabled,
}: InsertPlaceholderMenuProps) {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const matches = (label: string) =>
    normalizeText(label).includes(normalizeText(term.trim()));
  const namedFields = fields.filter((field) => field.label.trim());

  const choose = (source: "variable" | "field", key: string) => {
    onInsert(source, key);
    setOpen(false);
    setTerm("");
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" disabled={disabled}>
          <Braces aria-hidden="true" />
          Inserir campo
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 p-0">
        <Command shouldFilter={false}>
          <CommandInput
            value={term}
            onValueChange={setTerm}
            placeholder="Buscar dado…"
            className="mt-2"
          />
          <CommandList>
            <CommandEmpty>Nenhum dado encontrado.</CommandEmpty>
            {GROUPS.map((group) => {
              const items = TERM_VARIABLES.filter(
                (variable) =>
                  variable.group === group && matches(variable.label),
              );
              return items.length ? (
                <CommandGroup key={group} heading={group}>
                  {items.map((variable) => (
                    <CommandItem
                      key={variable.key}
                      value={variable.key}
                      onSelect={() => choose("variable", variable.key)}
                    >
                      {variable.label}
                    </CommandItem>
                  ))}
                </CommandGroup>
              ) : null;
            })}
            {namedFields.some((field) => matches(field.label)) && (
              <CommandGroup heading="Campos do atendimento">
                {namedFields
                  .filter((field) => matches(field.label))
                  .map((field) => (
                    <CommandItem
                      key={field.key}
                      value={`field:${field.key}`}
                      onSelect={() => choose("field", field.key)}
                    >
                      {field.label}
                    </CommandItem>
                  ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
