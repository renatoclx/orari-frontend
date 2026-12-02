"use client";

import { useState, useTransition } from "react";
import { CalendarMinus, Pin, X } from "lucide-react";
import { toast } from "sonner";
import {
  fixFlexibleDaysAction,
  releaseToFlexibleAction,
} from "@/app/(admin)/recurrence-actions";
import { ClassDaysField } from "@/components/class-groups/ClassDaysField";
import { ClassGroupSelect } from "@/components/class-groups/ClassGroupSelect";
import { weekDayLong } from "@/components/class-groups/class-group-rules";
import { toRecurrenceDays } from "@/components/class-groups/other-class-groups";
import {
  RecurrenceDaysField,
  type DayTimes,
} from "@/components/recurrences/RecurrenceDaysField";
import { FormField } from "@/components/shared/FormField";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { ClassGroupItem } from "@/types/class-group";
import type { ClientPlanSchedule } from "@/types/client-plan";
import type { RecurrenceDay } from "@/types/recurrence";

type PlanScheduleDialogProps = {
  /** Agenda aberta; nula = fechado. */
  schedule: ClientPlanSchedule | null;
  onOpenChange: (open: boolean) => void;
  clientId: string;
  /** Hoje e o fim da contratação ("aaaa-mm-dd"): os dias fixos novos valem nesse intervalo. */
  today: string;
  endDate: string;
  /** Turmas ativas (o diálogo filtra as do serviço). */
  classGroups: ClassGroupItem[];
  professionals: { id: string; name: string }[];
};

const dayKey = (day: { weekDay: string; startTime: string }) =>
  `${day.weekDay}-${day.startTime}`;

/**
 * "Alterar agenda" de uma contratação vigente, sem mexer em valores: os dias
 * fixos passam a ser a combinar, ou parte da agenda a combinar vira dias fixos.
 * Para trocar a turma ou os dias fixos entre si, há "Trocar turma ou dias".
 */
export function PlanScheduleDialog({
  schedule,
  onOpenChange,
  ...rest
}: PlanScheduleDialogProps) {
  // Guarda a última agenda: o título não muda durante a animação de fechar.
  const [shown, setShown] = useState(schedule);
  if (schedule && schedule !== shown) setShown(schedule);

  return (
    <Dialog open={schedule !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        {shown && (
          <DialogHeader>
            <DialogTitle>Alterar agenda · {shown.service.name}</DialogTitle>
            <DialogDescription>
              {shown.weeklyQuota
                ? "Escolha os dias que passam a ser fixos, a partir de hoje. A agenda a combinar fica com o que sobrar da semana."
                : "Escolha os dias fixos que passam a ser a combinar. As aulas futuras desses dias são canceladas (o horário e a vaga ficam livres) e, a cada semana, a clínica encaixa o aluno numa sessão de turma."}
            </DialogDescription>
          </DialogHeader>
        )}
        {/* O conteúdo só existe aberto: cada abertura começa limpa. */}
        {schedule &&
          (schedule.weeklyQuota ? (
            <FixDaysForm
              key={schedule.id}
              schedule={schedule}
              onDone={() => onOpenChange(false)}
              {...rest}
            />
          ) : (
            <ReleaseForm
              key={schedule.id}
              schedule={schedule}
              onDone={() => onOpenChange(false)}
            />
          ))}
      </DialogContent>
    </Dialog>
  );
}

// Dias fixos → a combinar: marca quais dias deixam de ser fixos.
function ReleaseForm({
  schedule,
  onDone,
}: {
  schedule: ClientPlanSchedule;
  onDone: () => void;
}) {
  const [chosen, setChosen] = useState<string[]>([]);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const days = schedule.days.filter((day) => chosen.includes(dayKey(day)));
    if (days.length === 0) {
      setError("Marque ao menos um dia.");
      return;
    }
    startTransition(async () => {
      const result = await releaseToFlexibleAction(schedule.id, days);
      if (result.ok) {
        toast.success("Agenda alterada.", {
          description: `${days.length === 1 ? "1 dia passou" : `${days.length} dias passaram`} a ser a combinar.`,
        });
        onDone();
      } else {
        toast.error("Não foi possível alterar a agenda.", {
          description: result.message,
        });
      }
    });
  }

  return (
    <form noValidate onSubmit={submit} className="space-y-4">
      <FormField id="release-days" label="Dias fixos de hoje" error={error}>
        <ul
          id="release-days"
          className="divide-y divide-border rounded-control border border-border"
        >
          {schedule.days.map((day) => {
            const key = dayKey(day);
            return (
              <li key={key} className="px-3 py-2">
                <label className="flex min-h-10 items-center gap-3">
                  <Switch
                    checked={chosen.includes(key)}
                    onCheckedChange={(on) => {
                      setError(undefined);
                      setChosen((current) =>
                        on
                          ? [...current, key]
                          : current.filter((item) => item !== key),
                      );
                    }}
                  />
                  <span className="text-sm tabular-nums">
                    {weekDayLong(day.weekDay)}, {day.startTime}–{day.endTime}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </FormField>
      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={onDone}
        >
          <X aria-hidden="true" />
          Cancelar
        </Button>
        <Button type="submit" disabled={pending}>
          <CalendarMinus aria-hidden="true" />
          {pending ? "Salvando…" : "Passar para a combinar"}
        </Button>
      </DialogFooter>
    </form>
  );
}

// A combinar → dias fixos: turma (opcional), profissional e os dias.
function FixDaysForm({
  schedule,
  onDone,
  clientId,
  today,
  endDate,
  classGroups,
  professionals,
}: {
  schedule: ClientPlanSchedule;
  onDone: () => void;
} & Omit<PlanScheduleDialogProps, "schedule" | "onOpenChange">) {
  const quota = schedule.weeklyQuota ?? 0;
  const groups = classGroups.filter(
    (group) => group.service.id === schedule.service.id,
  );
  const [classGroupId, setClassGroupId] = useState("");
  const [professionalId, setProfessionalId] = useState(
    schedule.professional.id,
  );
  const [dayTimes, setDayTimes] = useState<DayTimes>({});
  const [errors, setErrors] = useState<{
    professional?: string;
    days?: string;
  }>({});
  const [pending, startTransition] = useTransition();
  const classGroup = groups.find((group) => group.id === classGroupId);
  const days: RecurrenceDay[] = toRecurrenceDays(
    dayTimes,
    schedule.service.duration,
  );
  const marked = Object.keys(dayTimes).length;

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = {
      professional: professionalId ? undefined : "Selecione o profissional.",
      days:
        marked === 0
          ? "Escolha ao menos um dia."
          : days.length < marked
            ? "Escolha o horário de cada dia."
            : undefined,
    };
    setErrors(found);
    if (found.professional || found.days) return;

    startTransition(async () => {
      const result = await fixFlexibleDaysAction(schedule.id, {
        professionalId,
        ...(classGroup && { classGroupId: classGroup.id }),
        days,
      });
      if (result.ok) {
        toast.success("Agenda alterada.", {
          description: `${days.length === 1 ? "1 dia fixo" : `${days.length} dias fixos`} a partir de hoje.`,
        });
        onDone();
      } else {
        toast.error("Não foi possível alterar a agenda.", {
          description: result.message,
        });
      }
    });
  }

  return (
    <form noValidate onSubmit={submit} className="relative space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {groups.length > 0 && (
          <FormField id="fix-class" label="Turma">
            <ClassGroupSelect
              id="fix-class"
              classGroups={groups}
              value={classGroupId}
              onChange={(next) => {
                setClassGroupId(next);
                // Com turma, o profissional é o dela; os dias recomeçam.
                const group = groups.find((item) => item.id === next);
                if (group) setProfessionalId(group.professionalId);
                setDayTimes({});
              }}
            />
          </FormField>
        )}
        <FormField
          id="fix-professional"
          label="Profissional"
          required
          error={errors.professional}
        >
          <Select
            value={professionalId || undefined}
            disabled={Boolean(classGroup)}
            onValueChange={(next) => {
              setProfessionalId(next);
              // Outro profissional, outros horários livres: os dias continuam.
              setDayTimes(
                Object.fromEntries(
                  Object.keys(dayTimes).map((day) => [day, ""]),
                ) as DayTimes,
              );
            }}
          >
            <SelectTrigger id="fix-professional" className="w-full">
              <SelectValue placeholder="Selecione o profissional" />
            </SelectTrigger>
            <SelectContent>
              {professionals.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
      </div>

      <FormField
        id="fix-days"
        label={`Dias fixos (até ${quota})`}
        required
        error={errors.days}
      >
        {classGroup ? (
          <ClassDaysField
            id="fix-days"
            slots={classGroup.days}
            value={dayTimes}
            onChange={(next) => {
              setDayTimes(next);
              setErrors((current) => ({ ...current, days: undefined }));
            }}
            invalid={Boolean(errors.days)}
            maxDays={quota}
          />
        ) : (
          <RecurrenceDaysField
            id="fix-days"
            value={dayTimes}
            onChange={(next) => {
              setDayTimes(next);
              setErrors((current) => ({ ...current, days: undefined }));
            }}
            invalid={Boolean(errors.days)}
            clientId={clientId}
            professionalId={professionalId}
            duration={schedule.service.duration}
            startDate={today}
            endDate={endDate}
            maxDays={quota}
          />
        )}
      </FormField>

      {marked > 0 && (
        <p className="text-sm text-muted-foreground">
          {marked < quota
            ? `Fica a combinar: ${quota - marked}× por semana.`
            : "A agenda a combinar deixa de existir: todas as aulas ficam fixas."}
        </p>
      )}

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={onDone}
        >
          <X aria-hidden="true" />
          Cancelar
        </Button>
        <Button type="submit" disabled={pending}>
          <Pin aria-hidden="true" />
          {pending ? "Salvando…" : "Fixar dias"}
        </Button>
      </DialogFooter>
    </form>
  );
}
