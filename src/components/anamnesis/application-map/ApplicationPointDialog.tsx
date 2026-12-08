"use client";

import { useState } from "react";
import { Check, Save, Trash2, Undo2, X } from "lucide-react";
import {
  APPLICATION_VIAS,
  DOSE_UNITS,
  formatDose,
  formatPointDate,
  parseDose,
  type PointMode,
  type PointValues,
} from "@/components/anamnesis/application-map/application-map";
import { ToggleButton } from "@/components/anamnesis/records/ToggleButton";
import { DatePicker } from "@/components/shared/DatePicker";
import { FormField } from "@/components/shared/FormField";
import { Hint } from "@/components/shared/Hint";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type {
  ApplicationVia,
  DoseUnit,
  PointApplication,
} from "@/types/anamnesis";
import { COLOR_PALETTE } from "@/utils/color-palette";

const TEXTS: Record<PointMode, { title: string; description: string }> = {
  new: {
    title: "Novo ponto",
    description: "Informe a região e a dosagem aplicada neste ponto.",
  },
  edit: {
    title: "Alterar ponto",
    description: "Informe a região e a dosagem aplicada neste ponto.",
  },
  reapply: {
    title: "Nova aplicação neste ponto",
    description:
      "Informe o que foi aplicado agora. O que já foi feito aqui fica no histórico do ponto.",
  },
};

type ApplicationPointDialogProps = {
  open: boolean;
  mode: PointMode;
  /** Valores que abrem preenchidos; nulo no ponto novo. */
  point: PointValues | null;
  /** O que já foi aplicado no ponto (só na nova aplicação), do mais recente ao mais antigo. */
  history: PointApplication[];
  /** Data mínima da aplicação (AAAA-MM-DD): a última do ponto, na nova aplicação. */
  minDate?: string;
  /**
   * Cor e unidade do ponto novo (as do último ponto marcado) e a data sugerida
   * (a da consulta, AAAA-MM-DD), que também é o limite do calendário.
   */
  defaults: { color: string; unit: DoseUnit; date: string };
  idPrefix: string;
  /** Muda a cada abertura: os campos recomeçam mesmo se o diálogo reabrir durante a animação de fechar. */
  session: number;
  onSave: (values: PointValues) => void;
  /** Remover (ponto desta consulta) ou desfazer a nova aplicação; sem ele, sem botão. */
  onRemove?: () => void;
  onOpenChange: (open: boolean) => void;
};

// Diálogo do ponto do mapa: data, região, dose, via e cor. O conteúdo só existe com o
// diálogo aberto, para os campos começarem limpos a cada ponto.
export function ApplicationPointDialog({
  open,
  mode,
  point,
  history,
  minDate,
  defaults,
  idPrefix,
  session,
  onSave,
  onRemove,
  onOpenChange,
}: ApplicationPointDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{TEXTS[mode].title}</DialogTitle>
          <DialogDescription>{TEXTS[mode].description}</DialogDescription>
        </DialogHeader>
        {history.length > 0 && <PointHistory items={history} />}
        <PointForm
          key={session}
          mode={mode}
          point={point}
          minDate={minDate}
          defaults={defaults}
          idPrefix={idPrefix}
          onSave={onSave}
          onRemove={onRemove}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

// Pequeno histórico do lugar: data, dose e via de cada aplicação já feita.
function PointHistory({ items }: { items: PointApplication[] }) {
  return (
    <section aria-labelledby="point-history-title" className="space-y-1.5">
      <h3
        id="point-history-title"
        className="text-xs font-semibold text-muted-foreground"
      >
        Já realizado neste ponto
      </h3>
      <ul className="max-h-36 divide-y overflow-auto rounded-control border text-sm">
        {items.map((item, index) => (
          <li
            key={index}
            className="grid grid-cols-[minmax(0,1fr)_auto_2.5rem] items-center gap-3 px-3 py-1.5 tabular-nums"
          >
            <span>{formatPointDate(item.date)}</span>
            <span className="text-right font-medium">{formatDose(item)}</span>
            <span className="text-center text-xs font-semibold">
              {item.via}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function PointForm({
  mode,
  point,
  minDate,
  defaults,
  idPrefix,
  onSave,
  onRemove,
  onCancel,
}: Omit<
  ApplicationPointDialogProps,
  "open" | "onOpenChange" | "session" | "history"
> & {
  onCancel: () => void;
}) {
  const [region, setRegion] = useState(point?.region ?? "");
  // A dose fica como texto enquanto se digita ("1," ainda não é número).
  const [dose, setDose] = useState(
    point ? String(point.dose).replace(".", ",") : "",
  );
  const [unit, setUnit] = useState<DoseUnit>(point?.unit ?? defaults.unit);
  const [via, setVia] = useState<ApplicationVia | null>(point?.via ?? null);
  const [color, setColor] = useState(point?.color ?? defaults.color);
  // A data é informada pelo profissional; começa com a da consulta.
  const [date, setDate] = useState(point?.date || defaults.date);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // O diálogo fica num portal, mas o evento do React sobe pela árvore de
    // componentes: sem isto, o Enter aqui enviaria também a ficha.
    event.stopPropagation();
    const parsedDose = parseDose(dose);
    const next: Record<string, string> = {};
    if (!date) next.date = "Informe a data da aplicação.";
    if (!region.trim()) next.region = "Informe a região.";
    if (parsedDose === null) {
      next.dose =
        "Informe a dose (maior que zero, até 9.999, com até 2 casas).";
    }
    if (!via) next.via = "Escolha a via.";
    setErrors(next);
    if (parsedDose === null || !via || Object.keys(next).length > 0) return;
    onSave({ region: region.trim(), dose: parsedDose, unit, via, color, date });
  };

  const id = (name: string) => `${idPrefix}-point-${name}`;
  // Limite do calendário: a data da consulta (ou hoje, sem ela). A data vem
  // como AAAA-MM-DD e vira data local, sem passar por UTC.
  const localDate = (value: string) => {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day);
  };
  const maxDate = defaults.date ? localDate(defaults.date) : new Date();

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <FormField
        id={id("region")}
        label="Região"
        required
        error={errors.region}
      >
        <Input
          id={id("region")}
          value={region}
          onChange={(event) => setRegion(event.target.value)}
          maxLength={100}
          placeholder="Ex.: Corrugador esquerdo"
          autoComplete="off"
          aria-invalid={errors.region ? true : undefined}
          autoFocus
        />
      </FormField>

      <FormField
        id={id("date")}
        label="Data da aplicação"
        required
        error={errors.date}
      >
        <DatePicker
          id={id("date")}
          name={id("date")}
          initialValue={date}
          maxDate={maxDate}
          // Nova aplicação: não antes da última feita no ponto.
          minDate={minDate ? localDate(minDate) : undefined}
          onValueChange={setDate}
        />
      </FormField>

      <FormField id={id("dose")} label="Dose" required error={errors.dose}>
        <div className="flex gap-2">
          <Input
            id={id("dose")}
            // Aceita vírgula (pt-BR): texto com teclado numérico.
            inputMode="decimal"
            value={dose}
            onChange={(event) => setDose(event.target.value)}
            maxLength={7}
            autoComplete="off"
            aria-invalid={errors.dose ? true : undefined}
            className="flex-1"
          />
          <div role="group" aria-label="Unidade" className="flex gap-1.5">
            {DOSE_UNITS.map((option) => (
              <ToggleButton
                key={option}
                pressed={unit === option}
                onClick={() => setUnit(option)}
                className="h-10 w-12"
              >
                {option}
              </ToggleButton>
            ))}
          </div>
        </div>
      </FormField>

      <div className="space-y-2">
        <p id={id("via-label")} className="text-sm leading-none font-medium">
          Via
          <span className="ml-0.5 text-destructive" aria-hidden="true">
            *
          </span>
        </p>
        <div
          role="group"
          aria-labelledby={id("via-label")}
          className="grid grid-cols-3 gap-1.5"
        >
          {APPLICATION_VIAS.map((option) => (
            <Hint key={option.value} label={option.label}>
              <ToggleButton
                pressed={via === option.value}
                onClick={() => setVia(option.value)}
                className="h-10"
              >
                {option.value}
              </ToggleButton>
            </Hint>
          ))}
        </div>
        {errors.via && (
          <p role="alert" className="text-sm text-destructive">
            {errors.via}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <p id={id("color-label")} className="text-sm leading-none font-medium">
          Cor do ponto
        </p>
        {/* Mesma paleta e visual do ColorField, sem "Remover cor": o ponto sempre tem cor. */}
        <div
          role="group"
          aria-labelledby={id("color-label")}
          className="flex flex-wrap gap-2"
        >
          {COLOR_PALETTE.map((option) => {
            const selected = option.value === color;
            return (
              <Hint key={option.value} label={option.label}>
                <button
                  type="button"
                  onClick={() => setColor(option.value)}
                  aria-pressed={selected}
                  aria-label={option.label}
                  style={{ backgroundColor: option.value }}
                  className="flex size-7 items-center justify-center rounded-full text-white transition-transform hover:scale-110"
                >
                  {selected && <Check className="size-4" aria-hidden="true" />}
                </button>
              </Hint>
            );
          })}
        </div>
      </div>

      <DialogFooter>
        {onRemove &&
          (mode === "reapply" ? (
            <Button
              type="button"
              variant="ghost"
              onClick={onRemove}
              className="sm:mr-auto"
            >
              <Undo2 aria-hidden="true" />
              Desfazer aplicação
            </Button>
          ) : (
            <Button
              type="button"
              variant="ghost"
              onClick={onRemove}
              className="text-destructive hover:text-destructive sm:mr-auto"
            >
              <Trash2 aria-hidden="true" />
              Remover
            </Button>
          ))}
        <Button type="button" variant="outline" onClick={onCancel}>
          <X aria-hidden="true" />
          Cancelar
        </Button>
        <Button type="submit">
          <Save aria-hidden="true" />
          Salvar
        </Button>
      </DialogFooter>
    </form>
  );
}
