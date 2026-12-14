"use client";

import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { ptBR } from "react-day-picker/locale";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { calendarStartMonth } from "@/utils/calendar-month";
import { maskDate, parseBrDate } from "@/utils/masks";

type DatePickerProps = {
  id: string;
  name: string;
  placeholder?: string;
  /** Datas depois deste limite ficam desabilitadas (ex.: nascimento → hoje). */
  maxDate?: Date;
  /** Datas antes deste limite ficam desabilitadas (ex.: agendamento → hoje). */
  minDate?: Date;
  /** Chamado ao escolher a data, com "aaaa-mm-dd". */
  onValueChange?: (value: string) => void;
  /** Valor inicial, "aaaa-mm-dd" (ou ISO completo; só a data conta). */
  initialValue?: string | null;
};

// "1990-03-15" (ou "1990-03-15T00:00:00.000Z") → data local, sem passar por UTC.
function parseIsoDate(value: string | null | undefined): Date | undefined {
  const match = value?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return undefined;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

// Data local como "aaaa-mm-dd", sem passar por UTC (que poderia mudar o dia).
function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// Data local como "dd/mm/aaaa", o que aparece no campo.
const formatBr = (date: Date) => new Intl.DateTimeFormat("pt-BR").format(date);

/**
 * Campo de data digitável (dd/mm/aaaa, as barras entram sozinhas) ou pelo
 * calendário do ícone. O valor vai no formulário como "aaaa-mm-dd" (campo
 * oculto), o formato que a API espera. A data só vale completa, existente e
 * dentro dos limites; enquanto não, a borda fica vermelha e, ao sair do campo,
 * o texto volta à última data válida.
 */
export function DatePicker({
  id,
  name,
  placeholder = "dd/mm/aaaa",
  maxDate,
  minDate,
  onValueChange,
  initialValue,
}: DatePickerProps) {
  const [date, setDate] = useState<Date | undefined>(() =>
    parseIsoDate(initialValue),
  );
  const [text, setText] = useState(() => (date ? formatBr(date) : ""));
  const [open, setOpen] = useState(false);

  // Os limites comparam só o dia: minDate/maxDate podem vir com horário.
  const inRange = (value: Date) =>
    (!minDate || toIsoDate(value) >= toIsoDate(minDate)) &&
    (!maxDate || toIsoDate(value) <= toIsoDate(maxDate));

  const typed = parseBrDate(text);
  const invalid = text !== "" && (!typed || !inRange(typed));

  // Guarda a data e avisa quem usa só quando ela muda de fato (os filtros
  // trocam a URL a cada aviso).
  function commit(next: Date | undefined) {
    const changed =
      (next ? toIsoDate(next) : "") !== (date ? toIsoDate(date) : "");
    setDate(next);
    if (changed) onValueChange?.(next ? toIsoDate(next) : "");
  }

  function handleType(value: string) {
    const masked = maskDate(value);
    setText(masked);
    if (masked === "") return commit(undefined);
    const parsed = parseBrDate(masked);
    if (parsed && inRange(parsed)) commit(parsed);
  }

  return (
    <>
      <input type="hidden" name={name} value={date ? toIsoDate(date) : ""} />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverAnchor asChild>
          <div className="relative">
            <Input
              id={id}
              value={text}
              onChange={(event) => handleType(event.target.value)}
              onBlur={() => {
                if (invalid) setText(date ? formatBr(date) : "");
              }}
              placeholder={placeholder}
              inputMode="numeric"
              autoComplete="off"
              maxLength={10}
              aria-invalid={invalid || undefined}
              className="pr-10"
            />
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="absolute top-1 right-1 text-muted-foreground"
                aria-label="Abrir calendário"
              >
                <CalendarDays aria-hidden="true" />
              </Button>
            </PopoverTrigger>
          </div>
        </PopoverAnchor>
        <PopoverContent align="start" className="w-auto p-2">
          <Calendar
            mode="single"
            selected={date}
            onSelect={(selected) => {
              setText(selected ? formatBr(selected) : "");
              commit(selected);
              setOpen(false);
            }}
            locale={ptBR}
            // Datas futuras (agendamento): navega mês a mês, a partir de hoje.
            // Passadas (nascimento): mês e ano em listas, pois ficam longe de hoje.
            captionLayout={minDate ? "label" : "dropdown"}
            startMonth={minDate ?? new Date(1900, 0)}
            endMonth={
              minDate
                ? new Date(minDate.getFullYear() + 2, minDate.getMonth())
                : (maxDate ?? new Date())
            }
            defaultMonth={calendarStartMonth({ date, minDate, maxDate })}
            disabled={
              minDate
                ? { before: minDate }
                : maxDate
                  ? { after: maxDate }
                  : undefined
            }
          />
        </PopoverContent>
      </Popover>
    </>
  );
}
