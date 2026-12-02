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
  /** Todas as agendas da contratação: a mudança vale para o serviço inteiro. */
  schedules: ClientPlanSchedule[];
};

const dayKey = (day: { weekDay: string; startTime: string }) =>
  `${day.weekDay}-${day.startTime}`;

/**
 * "Alterar agenda" de uma contratação vigente, sem mexer em valores, sempre o
 * serviço inteiro: todos os dias fixos passam a ser a combinar, ou a agenda a
 * combinar vira dias fixos (todas as aulas da semana). Não há meio-termo. Para
 * trocar a turma ou os dias fixos entre si, há "Trocar turma ou dias".
 */
export function PlanScheduleDialog({
  schedule,
  onOpenChange,
  schedules,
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
                ? "Escolha os dias fixos, a partir de hoje: todas as aulas da semana passam a ter dia e horário."
                : "Todos os dias fixos passam a ser a combinar, a partir de agora. As aulas futuras deles são canceladas (o horário e a vaga ficam livres)."}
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
              // As agendas fixas ativas do mesmo serviço (podem ser turmas
              // diferentes): todas passam a ser a combinar.
              fixed={schedules.filter(
                (item) =>
                  item.isActive &&
                  !item.weeklyQuota &&
                  item.service.id === schedule.service.id,
              )}
              onDone={() => onOpenChange(false)}
            />
          ))}
      </DialogContent>
    </Dialog>
  );
}

// Dias fixos → a combinar: todos os dias fixos do serviço, de uma vez.
function ReleaseForm({
  fixed,
  onDone,
}: {
  fixed: ClientPlanSchedule[];
  onDone: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const days = fixed.flatMap((item) => item.days);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      // Uma agenda por vez (cada turma é uma agenda); a cota a combinar soma.
      for (const item of fixed) {
        const result = await releaseToFlexibleAction(item.id, item.days);
        if (!result.ok) {
          toast.error("Não foi possível alterar a agenda.", {
            description: result.message,
          });
          return;
        }
      }
      toast.success("Agenda alterada.", {
        description: `${days.length}× por semana a combinar.`,
      });
      onDone();
    });
  }

  return (
    <form noValidate onSubmit={submit} className="space-y-4">
      <div className="space-y-2">
        <p className="text-sm font-medium">Dias fixos de hoje</p>
        <ul className="divide-y divide-border rounded-control border border-border">
          {days.map((day) => (
            <li
              key={dayKey(day)}
              className="flex min-h-10 items-center px-3 py-2 text-sm tabular-nums"
            >
              {weekDayLong(day.weekDay)}, {day.startTime}–{day.endTime}
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted-foreground">
          Sem dias fixos: até {days.length}{" "}
          {days.length === 1 ? "aula" : "aulas"} por semana. As aulas a mais
          serão recusadas.
        </p>
      </div>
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
} & Omit<PlanScheduleDialogProps, "schedule" | "onOpenChange" | "schedules">) {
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
      // Tudo ou nada: todas as aulas da semana ficam fixas.
      days:
        marked !== quota
          ? `Escolha ${quota === 1 ? "1 dia" : `${quota} dias`} (as ${quota} aulas da semana).`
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
        label={`Dias fixos (escolha ${quota})`}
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
