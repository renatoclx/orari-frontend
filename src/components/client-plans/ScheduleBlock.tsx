"use client";

import { shortDayLabel } from "@/components/recurrences/recurrence-schedule";
import {
  RecurrenceDaysField,
  type DayTimes,
} from "@/components/recurrences/RecurrenceDaysField";
import { ClassDaysField } from "@/components/class-groups/ClassDaysField";
import { ClassGroupSelect } from "@/components/class-groups/ClassGroupSelect";
import {
  otherClassDayCount,
  type OtherClassDraft,
  type OtherClassError,
} from "@/components/class-groups/other-class-groups";
import { OtherClassGroupsField } from "@/components/class-groups/OtherClassGroupsField";
import { FormField } from "@/components/shared/FormField";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { TimeRange } from "@/types/agenda";
import type { WeekDay } from "@/types/business-hour";
import type { ClassGroupItem } from "@/types/class-group";
import { formatDuration } from "@/utils/format";
import { cn } from "cn";

/** Agenda de um serviço como o formulário a edita ("" ou ausente = sem turma). */
export type ScheduleDraft = {
  professionalId: string;
  dayTimes: DayTimes;
  classGroupId?: string;
  /**
   * Outras turmas do mesmo serviço (ex.: segunda numa, quinta em outra): cada
   * uma vira uma agenda, e os dias de todas somam a frequência do plano.
   */
  others?: OtherClassDraft[];
  /**
   * A combinar: sem dias fixos; a clínica encaixa o aluno nas sessões de turma
   * do serviço, até a frequência do plano por semana, sem cobrança.
   */
  flexible?: boolean;
  /**
   * Agenda mista (só em "Dias fixos"): os dias marcados ficam abaixo da
   * frequência e o restante da semana fica a combinar.
   */
  restFlexible?: boolean;
};

/** Erros da agenda de um serviço, inclusive os de cada outra turma. */
export type ScheduleError = {
  professional?: string;
  days?: string;
  others?: Record<string, OtherClassError>;
};

type ScheduleBlockProps = {
  service: {
    id: string;
    name: string;
    duration: number;
    sessionsPerWeek: number;
  };
  professionals: { id: string; name: string }[];
  /** Turmas ativas deste serviço: a agenda pode entrar numa delas. */
  classGroups: ClassGroupItem[];
  /** O serviço aceita turmas: pode ser "a combinar". */
  allowsFlexible: boolean;
  value: ScheduleDraft;
  onChange: (value: ScheduleDraft) => void;
  /** Dados do período (sem eles, os horários pedem que sejam escolhidos). */
  clientId: string;
  startDate: string;
  endDate: string;
  /** Sessões dos outros serviços desta contratação, por dia da semana. */
  extraBusy: Partial<Record<WeekDay, TimeRange[]>>;
  /** Quantas sessões este serviço terá no período (0 = ainda sem agenda). */
  sessions: number;
  /** Data da primeira sessão ("aaaa-mm-dd"), quando há agenda. */
  firstSession?: string;
  error?: ScheduleError;
  /** Troca de plano: as aulas da contratação atual não ocupam horário. */
  ignoreClientPlanId?: string;
};

/**
 * Agenda de um serviço do plano: profissional e exatamente a quantidade de dias
 * da semana que o plano prevê, com os horários livres no período inteiro.
 */
export function ScheduleBlock({
  service,
  professionals,
  classGroups,
  allowsFlexible,
  value,
  onChange,
  clientId,
  startDate,
  endDate,
  extraBusy,
  sessions,
  firstSession,
  error = {},
  ignoreClientPlanId,
}: ScheduleBlockProps) {
  const others = value.others ?? [];
  const mainMarked = Object.keys(value.dayTimes).length;
  // Os dias de todas as turmas contam para a frequência.
  const othersMarked = otherClassDayCount(others);
  const marked = mainMarked + othersMarked;
  const needed = service.sessionsPerWeek;
  const ids = {
    classGroup: `schedule-${service.id}-class`,
    professional: `schedule-${service.id}-professional`,
    days: `schedule-${service.id}-days`,
  };
  const classGroup = classGroups.find(
    (group) => group.id === value.classGroupId,
  );
  const flexible = Boolean(value.flexible);
  // Mista: ao menos uma aula da semana fica a combinar.
  const rest = !flexible && Boolean(value.restFlexible);
  const fixedLimit = rest ? needed - 1 : needed;
  const restCount = Math.max(needed - marked, 0);
  // Trocar o modo recomeça a agenda; o profissional continua.
  const setMode = (next: boolean) =>
    onChange({
      professionalId: classGroup ? "" : value.professionalId,
      dayTimes: {},
      flexible: next,
    });

  return (
    <div className="space-y-4 rounded-control border border-border p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold">
          {service.name}
          <span className="ml-2 text-sm font-normal text-muted-foreground">
            {formatDuration(service.duration)} por atendimento
          </span>
        </h3>
        <p
          className={cn(
            "text-sm tabular-nums",
            flexible ||
              (rest ? marked >= 1 && marked < needed : marked === needed)
              ? "text-success"
              : "text-muted-foreground",
          )}
        >
          {flexible
            ? `A combinar · ${needed}× por semana`
            : rest
              ? `${marked} ${marked === 1 ? "dia fixo" : "dias fixos"} + ${restCount} a combinar por semana`
              : `${marked} de ${needed} ${needed === 1 ? "dia" : "dias"} por semana`}
          {sessions > 0 &&
            ` · ${sessions} ${sessions === 1 ? "sessão" : "sessões"} no período`}
          {!flexible &&
            firstSession &&
            ` · primeira em ${shortDayLabel(firstSession)}`}
        </p>
      </div>

      {/* Dias fixos (recorrência) ou a combinar (encaixe semana a semana nas
          turmas): só para serviço que aceita turma. */}
      {allowsFlexible && (
        <div
          role="group"
          aria-label={`Agenda de ${service.name}`}
          className="inline-flex gap-0.5 rounded-control border border-border bg-card p-0.5"
        >
          {(
            [
              [false, "Dias fixos"],
              [true, "A combinar"],
            ] as const
          ).map(([mode, label]) => (
            <Button
              key={label}
              type="button"
              size="sm"
              variant={flexible === mode ? "secondary" : "ghost"}
              aria-pressed={flexible === mode}
              onClick={() => flexible !== mode && setMode(mode)}
            >
              {label}
            </Button>
          ))}
        </div>
      )}

      <div className="grid max-w-2xl gap-4 md:grid-cols-2">
        {classGroups.length > 0 && !flexible && (
          <FormField id={ids.classGroup} label="Turma">
            <ClassGroupSelect
              id={ids.classGroup}
              classGroups={classGroups}
              value={value.classGroupId ?? ""}
              // Com turma, o profissional é o dela; os dias (e as outras
              // turmas) recomeçam.
              onChange={(next) => {
                const group = classGroups.find((item) => item.id === next);
                onChange({
                  classGroupId: next,
                  professionalId: group?.professionalId ?? value.professionalId,
                  dayTimes: {},
                  others: [],
                });
              }}
            />
          </FormField>
        )}
        <FormField
          id={ids.professional}
          label="Profissional"
          required
          error={error.professional}
        >
          <Select
            value={value.professionalId || undefined}
            disabled={Boolean(classGroup)}
            onValueChange={(professionalId) =>
              // Outro profissional, outros horários livres: os dias continuam.
              onChange({
                ...value,
                professionalId,
                dayTimes: Object.fromEntries(
                  Object.keys(value.dayTimes).map((day) => [day, ""]),
                ),
              })
            }
          >
            <SelectTrigger id={ids.professional} className="w-full">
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

      {/* Mista: parte da frequência em dias fixos e o resto a combinar. */}
      {allowsFlexible && !flexible && needed > 1 && (
        <label className="flex max-w-2xl items-start gap-3">
          <Switch
            className="mt-0.5"
            checked={rest}
            onCheckedChange={(checked) =>
              // Os dias continuam; no limite menor, sai o excesso pela validação.
              onChange({ ...value, restFlexible: checked })
            }
          />
          <span className="text-sm">
            Parte dos dias fixa, o restante a combinar
            <span className="block text-muted-foreground">
              {needed - 1 === 1
                ? "Marque 1 dia fixo"
                : `Marque de 1 a ${needed - 1} dias fixos`}
              ; as aulas que faltarem na semana são encaixadas nas turmas de{" "}
              {service.name}.
            </span>
          </span>
        </label>
      )}

      {flexible ? (
        <p className="max-w-2xl text-sm text-muted-foreground">
          Sem dias fixos: a cada semana, a clínica coloca o aluno nas sessões de
          turma de {service.name} (pela agenda ou em Turmas), até {needed}{" "}
          {needed === 1 ? "aula" : "aulas"} por semana, sem cobrança. A aula a
          mais na semana é recusada.
        </p>
      ) : (
        <FormField
          id={ids.days}
          label={
            rest
              ? needed - 1 === 1
                ? "Dia fixo (escolha 1)"
                : `Dias fixos (escolha de 1 a ${needed - 1})`
              : `Dias da semana (escolha ${needed})`
          }
          required
          error={error.days}
        >
          {/* Na turma, os dias são os horários dela; fora, os horários livres. */}
          {classGroup ? (
            <ClassDaysField
              id={ids.days}
              slots={classGroup.days}
              value={value.dayTimes}
              onChange={(dayTimes) => onChange({ ...value, dayTimes })}
              invalid={Boolean(error.days)}
              // As outras turmas usam parte da frequência (e a mista, uma aula).
              maxDays={fixedLimit - othersMarked}
            />
          ) : (
            <RecurrenceDaysField
              id={ids.days}
              value={value.dayTimes}
              onChange={(dayTimes) => onChange({ ...value, dayTimes })}
              invalid={Boolean(error.days)}
              clientId={clientId}
              professionalId={value.professionalId}
              duration={service.duration}
              startDate={startDate}
              endDate={endDate}
              extraBusy={extraBusy}
              maxDays={fixedLimit}
              ignoreClientPlanId={ignoreClientPlanId}
            />
          )}
        </FormField>
      )}

      {/* Outras turmas do serviço: só a partir da turma principal e quando a
          frequência pede mais de um dia. */}
      {!flexible && classGroup && needed > 1 && classGroups.length > 1 && (
        <OtherClassGroupsField
          idPrefix={`schedule-${service.id}-other`}
          classGroups={classGroups.filter(
            (group) => group.id !== classGroup.id,
          )}
          value={others}
          onChange={(next) => onChange({ ...value, others: next })}
          maxDays={fixedLimit - mainMarked}
          errors={error.others}
        />
      )}
    </div>
  );
}
