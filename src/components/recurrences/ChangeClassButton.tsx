"use client";

import { ArrowLeftRight, X } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { changeClassGroupAction } from "@/app/(admin)/recurrence-actions";
import { ClassDaysField } from "@/components/class-groups/ClassDaysField";
import {
  classGroupLabel,
  describeClassDays,
} from "@/components/class-groups/class-group-rules";
import { toRecurrenceDays } from "@/components/class-groups/other-class-groups";
import type { DayTimes } from "@/components/recurrences/RecurrenceDaysField";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ClassGroupItem } from "@/types/class-group";
import type { WeekDay } from "@/types/business-hour";

type ChangeClassButtonProps = {
  recurrenceId: string;
  clientName: string;
  /** Agenda de plano: a aula sem dia novo fica para reposição. */
  isPackage: boolean;
  /** Os dias de hoje na turma: a troca mantém a quantidade. */
  currentDays: { weekDay: WeekDay; startTime: string }[];
  /** Turma de hoje: vem escolhida (para mudar só os dias). */
  currentClassGroupId: string;
  /** Turmas ativas do mesmo serviço, inclusive a atual. */
  classGroups: ClassGroupItem[];
  /** Fim da recorrência ("aaaa-mm-dd"), quando conhecido: limita o "A partir de". */
  endDate?: string;
  /** Só o ícone (listas apertadas, como os alunos fixos da turma). */
  compact?: boolean;
  /** Chamado depois da troca (ex.: buscar de novo). */
  onChanged?: () => void;
};

// "aaaa-mm-dd" → Date local (o calendário compara no relógio do navegador).
const parseDay = (value: string) => {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
};

// Os dias de hoje no formato do campo (um horário por dia da semana).
const toDayTimes = (days: { weekDay: WeekDay; startTime: string }[]) =>
  Object.fromEntries(
    days.map((day) => [day.weekDay, day.startTime]),
  ) as DayTimes;

/**
 * "Trocar turma ou dias": o aluno passa para outra turma do mesmo serviço, ou
 * para outros dias da mesma turma, com a mesma quantidade de dias. Abre com a
 * turma e os dias de hoje: para mudar um dia só, troca-se só ele. As aulas
 * futuras vão para os dias novos da mesma semana; as passadas ficam como estão.
 */
export function ChangeClassButton({
  recurrenceId,
  clientName,
  isPackage,
  currentDays,
  currentClassGroupId,
  classGroups,
  endDate,
  compact = false,
  onChanged,
}: ChangeClassButtonProps) {
  const [open, setOpen] = useState(false);
  const [classGroupId, setClassGroupId] = useState("");
  const [dayTimes, setDayTimes] = useState<DayTimes>({});
  const [from, setFrom] = useState("");
  const [errors, setErrors] = useState<{ classGroup?: string; days?: string }>(
    {},
  );
  const [pending, startTransition] = useTransition();
  const needed = currentDays.length;
  const classGroup = classGroups.find((group) => group.id === classGroupId);
  const label = `Trocar turma ou dias de ${clientName}`;
  // A turma de hoje só vem escolhida se ainda estiver ativa (na lista).
  const startGroup = classGroups.some(
    (group) => group.id === currentClassGroupId,
  )
    ? currentClassGroupId
    : "";

  // Cada abertura começa com a turma e os dias de hoje.
  function openDialog() {
    setClassGroupId(startGroup);
    setDayTimes(startGroup ? toDayTimes(currentDays) : {});
    setFrom("");
    setErrors({});
    setOpen(true);
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const marked = Object.keys(dayTimes).length;
    // Mesma turma e mesmos dias: não há o que trocar.
    const unchanged =
      classGroupId === currentClassGroupId &&
      marked === needed &&
      currentDays.every((day) => dayTimes[day.weekDay] === day.startTime);
    const found = {
      classGroup: classGroup ? undefined : "Selecione a turma.",
      days: !classGroup
        ? undefined
        : marked !== needed
          ? `Escolha ${needed} ${needed === 1 ? "dia" : "dias"}, a mesma quantidade de hoje.`
          : unchanged
            ? "Mude a turma ou algum dos dias."
            : undefined,
    };
    setErrors(found);
    if (found.classGroup || found.days || !classGroup) {
      document
        .getElementById(
          found.classGroup ? "change-class-group" : "change-class-days",
        )
        ?.focus();
      return;
    }

    startTransition(async () => {
      const result = await changeClassGroupAction(recurrenceId, {
        classGroupId: classGroup.id,
        days: toRecurrenceDays(dayTimes, classGroup.service.duration),
        ...(from && { from }),
      });
      if (result.ok) {
        toast.success("Turma e dias atualizados.", {
          description: `${clientName} · ${classGroupLabel(classGroup)}`,
        });
        setOpen(false);
        onChanged?.();
        return;
      }
      toast.error("Não foi possível trocar a turma ou os dias.", {
        description: result.message,
      });
    });
  }

  return (
    <>
      {compact ? (
        <Hint label="Trocar turma ou dias">
          <Button
            variant="ghost"
            size="icon"
            aria-label={label}
            onClick={openDialog}
          >
            <ArrowLeftRight aria-hidden="true" />
          </Button>
        </Hint>
      ) : (
        <Button variant="outline" size="sm" onClick={openDialog}>
          <ArrowLeftRight aria-hidden="true" />
          Trocar turma ou dias
        </Button>
      )}

      <Dialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
        <DialogContent className="sm:max-w-lg">
          <form noValidate onSubmit={submit} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Trocar turma ou dias</DialogTitle>
              <DialogDescription>
                As aulas futuras de {clientName} vão para a turma e os dias
                escolhidos, na mesma semana. Para mudar um dia só, troque só
                ele. As aulas que já aconteceram ficam como estão.
              </DialogDescription>
            </DialogHeader>

            <p className="text-sm">
              <span className="text-muted-foreground">Hoje: </span>
              <span className="tabular-nums">
                {describeClassDays(currentDays)}
              </span>
            </p>

            <FormField
              id="change-class-group"
              label="Turma"
              required
              error={errors.classGroup}
            >
              <Select
                value={classGroupId || undefined}
                // Outra turma, outros horários: os dias recomeçam (de volta à
                // turma de hoje, voltam os dias de hoje).
                onValueChange={(next) => {
                  setClassGroupId(next);
                  setDayTimes(
                    next === currentClassGroupId ? toDayTimes(currentDays) : {},
                  );
                  setErrors({});
                }}
              >
                <SelectTrigger
                  id="change-class-group"
                  className="w-full"
                  aria-invalid={errors.classGroup ? true : undefined}
                >
                  <SelectValue placeholder="Selecione a turma" />
                </SelectTrigger>
                <SelectContent>
                  {classGroups.map((group) => (
                    <SelectItem key={group.id} value={group.id}>
                      {classGroupLabel(group)} · {group.professional.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            {classGroup && (
              <FormField
                id="change-class-days"
                label={`Dias (escolha ${needed})`}
                required
                error={errors.days}
              >
                <ClassDaysField
                  id="change-class-days"
                  slots={classGroup.days}
                  value={dayTimes}
                  onChange={(next) => {
                    setDayTimes(next);
                    setErrors((current) => ({ ...current, days: undefined }));
                  }}
                  invalid={Boolean(errors.days)}
                  maxDays={needed}
                />
              </FormField>
            )}

            <FormField id="change-class-from" label="A partir de">
              <DatePicker
                id="change-class-from"
                name="from"
                placeholder="Próxima aula"
                minDate={new Date()}
                maxDate={endDate ? parseDay(endDate) : undefined}
                onValueChange={setFrom}
              />
            </FormField>

            <p className="text-sm text-muted-foreground">
              {isPackage
                ? "Se o novo dia de alguma semana já tiver passado, a aula daquela semana fica para reposição."
                : "Se o novo dia de alguma semana já tiver passado, a aula daquela semana é cancelada, com a cobrança."}
            </p>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={() => setOpen(false)}
              >
                <X aria-hidden="true" />
                Cancelar
              </Button>
              <Button type="submit" disabled={pending}>
                <ArrowLeftRight aria-hidden="true" />
                {pending ? "Salvando…" : "Trocar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
