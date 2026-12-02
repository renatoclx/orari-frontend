"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowLeftRight, FileSignature, X } from "lucide-react";
import { toast } from "sonner";
import type { ClientOption } from "@/app/(admin)/appointment-actions";
import { createClientPlanAction } from "@/app/(admin)/client-plan-actions";
import { ActiveClientPlansHint } from "@/components/client-plans/ActiveClientPlansHint";
import { ClientPlanSummary } from "@/components/client-plans/ClientPlanSummary";
import {
  otherClassDayCount,
  otherClassErrors,
  toRecurrenceDays,
} from "@/components/class-groups/other-class-groups";
import {
  ScheduleBlock,
  type ScheduleError,
  type ScheduleDraft,
} from "@/components/client-plans/ScheduleBlock";
import {
  addMonths,
  occurrences,
} from "@/components/recurrences/recurrence-schedule";
import { useClientSearch } from "@/components/recurrences/useClientSearch";
import { WeekDayHint } from "@/components/recurrences/WeekDayHint";
import { Combobox } from "@/components/shared/Combobox";
import { DatePicker } from "@/components/shared/DatePicker";
import { FormField } from "@/components/shared/FormField";
import { FormFooter } from "@/components/shared/FormFooter";
import { Button } from "@/components/ui/button";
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
import type { BillingType, NewClientPlanInput } from "@/types/client-plan";
import type { PlanItem } from "@/types/plan";
import type { RecurrenceDay } from "@/types/recurrence";
import { formatDateOnly, formatPrice } from "@/utils/format";
import { shiftDateString } from "@/utils/time";

type ServiceInfo = {
  duration: number;
  priceCents: number | null;
  /** Aceita turmas: pode ser "a combinar" no plano. */
  allowsClasses: boolean;
};

type ClientPlanFormProps = {
  clients: ClientOption[];
  /** Planos que podem ser contratados (ativos, com período e serviços ativos). */
  plans: PlanItem[];
  professionals: { id: string; name: string }[];
  /** Duração e preço avulso de cada serviço, pelo id. */
  services: Record<string, ServiceInfo>;
  /** Turmas ativas (vazia para quem não é ADMIN): cada serviço pode entrar numa. */
  classGroups: ClassGroupItem[];
  /** Hoje e agora no fuso da empresa. */
  today: string;
  nowMinutes: number;
  /**
   * Troca de plano: a contratação atual, que termina na véspera da data da
   * troca. O cliente vem fixo e a "Data de início" vira "Data da troca".
   */
  replacing?: ReplacingPlan;
};

export type ReplacingPlan = {
  id: string;
  client: ClientOption;
  planName: string;
  /** Período ("aaaa-mm-dd"), modalidade e total da contratação atual. */
  startDate: string;
  endDate: string;
  billingType: BillingType;
  totalAmount: string;
};

// Dias entre duas datas "aaaa-mm-dd", contando as duas pontas.
const daysBetween = (from: string, to: string) =>
  Math.round(
    (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) /
      86_400_000,
  ) + 1;

type Errors = Partial<
  Record<"client" | "plan" | "months" | "billing" | "start" | "due", string>
> & {
  schedules?: Record<string, ScheduleError>;
};

const parseDay = (value: string) => {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
};

const EMPTY_SCHEDULE: ScheduleDraft = { professionalId: "", dayTimes: {} };

// Primeiro campo com erro na agenda de um serviço (foco ao enviar).
function scheduleFocusId(serviceId: string, error: ScheduleError): string {
  if (error.professional) return `schedule-${serviceId}-professional`;
  if (error.days) return `schedule-${serviceId}-days`;
  const [key, other] = Object.entries(error.others ?? {})[0] ?? [];
  return key
    ? `schedule-${serviceId}-other-${key}-${other.classGroup ? "class" : "days"}`
    : "";
}

/**
 * Nova contratação: cliente e plano, condições (período, modalidade, datas e
 * valores) e a agenda de cada serviço do plano. Grava tudo de uma vez.
 */
export function ClientPlanForm({
  clients,
  plans,
  professionals,
  services,
  classGroups,
  today,
  nowMinutes,
  replacing,
}: ClientPlanFormProps) {
  const router = useRouter();
  const [clientId, setClientId] = useState(replacing?.client.id ?? "");
  const [planId, setPlanId] = useState("");
  const [months, setMonths] = useState("");
  const [billingType, setBillingType] = useState<BillingType | "">("");
  const [startDate, setStartDate] = useState("");
  const [firstDueDate, setFirstDueDate] = useState("");
  const [schedules, setSchedules] = useState<Record<string, ScheduleDraft>>({});
  const [errors, setErrors] = useState<Errors>({});
  const [pending, startTransition] = useTransition();
  const clientSearch = useClientSearch(clients, clientId);

  const plan = plans.find((item) => item.id === planId);
  const period = plan?.periods.find((item) => item.months === Number(months));
  // Fim = início + meses − 1 dia (ex.: 3 meses a partir de 15/10 → 14/01).
  const endDate =
    startDate && period
      ? shiftDateString(addMonths(startDate, period.months), -1)
      : "";

  // Dias completos (com horário) da agenda principal de um serviço e o fim
  // de cada sessão.
  function mainDaysOf(serviceId: string): RecurrenceDay[] {
    const duration = services[serviceId]?.duration ?? 0;
    const draft = schedules[serviceId] ?? EMPTY_SCHEDULE;
    // A combinar não tem dias (nem ocupa horário do cliente de antemão).
    if (draft.flexible) return [];
    return toRecurrenceDays(draft.dayTimes, duration);
  }

  // A combinar: aulas previstas no período (frequência × semanas), como no backend.
  const isFlexible = (serviceId: string) =>
    Boolean(schedules[serviceId]?.flexible);
  function expectedSessions(sessionsPerWeek: number): number {
    if (!startDate || !endDate) return 0;
    const days =
      Math.round(
        (Date.parse(`${endDate}T00:00:00Z`) -
          Date.parse(`${startDate}T00:00:00Z`)) /
          86_400_000,
      ) + 1;
    return Math.round((days * sessionsPerWeek) / 7);
  }

  // Todos os dias do serviço: a agenda principal e as outras turmas.
  function daysOf(serviceId: string): RecurrenceDay[] {
    const duration = services[serviceId]?.duration ?? 0;
    const others = schedules[serviceId]?.others ?? [];
    return [
      ...mainDaysOf(serviceId),
      ...others.flatMap((other) => toRecurrenceDays(other.dayTimes, duration)),
    ];
  }

  // Sessões dos OUTROS serviços, por dia da semana: o cliente não pode estar em
  // dois atendimentos ao mesmo tempo.
  function extraBusyFor(serviceId: string) {
    const busy: Partial<Record<WeekDay, TimeRange[]>> = {};
    for (const other of plan?.services ?? []) {
      if (other.id === serviceId) continue;
      for (const day of daysOf(other.id)) {
        (busy[day.weekDay] ??= []).push({
          start: day.startTime,
          end: day.endTime,
        });
      }
    }
    return busy;
  }

  // Sessões do serviço no período (data e dia), em ordem.
  const sessionDatesOf = (serviceId: string) =>
    startDate && endDate
      ? occurrences(startDate, endDate, daysOf(serviceId), today, nowMinutes)
          .map((item) => item.date)
          .sort()
      : [];
  // Mista: dias fixos + o restante da frequência a combinar.
  const isMixed = (serviceId: string) =>
    !isFlexible(serviceId) && Boolean(schedules[serviceId]?.restFlexible);
  const perWeekOf = (serviceId: string) =>
    plan?.services.find((item) => item.id === serviceId)?.sessionsPerWeek ?? 0;
  const sessionsOf = (serviceId: string) => {
    if (isFlexible(serviceId)) return expectedSessions(perWeekOf(serviceId));
    const fixed = sessionDatesOf(serviceId).length;
    if (!isMixed(serviceId)) return fixed;
    // As aulas a combinar previstas: a cota que os dias fixos não cobrem.
    const quota = perWeekOf(serviceId) - daysOf(serviceId).length;
    return fixed + (quota > 0 ? expectedSessions(quota) : 0);
  };

  // Comparativo com o avulso: só com todas as agendas completas.
  const complete =
    plan &&
    plan.services.every(
      (service) =>
        isFlexible(service.id) ||
        (isMixed(service.id)
          ? daysOf(service.id).length >= 1 &&
            daysOf(service.id).length < service.sessionsPerWeek
          : daysOf(service.id).length === service.sessionsPerWeek),
    );
  const standalone =
    complete && endDate
      ? plan.services.reduce(
          (sum, service) => {
            const count = sessionsOf(service.id);
            return {
              sessions: sum.sessions + count,
              cents:
                sum.cents + count * (services[service.id]?.priceCents ?? 0),
            };
          },
          { sessions: 0, cents: 0 },
        )
      : undefined;

  function changePlan(next: string) {
    setPlanId(next);
    const chosen = plans.find((item) => item.id === next);
    // Plano com um único período: já vem escolhido.
    setMonths(
      chosen?.periods.length === 1 ? String(chosen.periods[0].months) : "",
    );
    setSchedules({});
    setErrors({});
  }

  // Cliente e período mudam os horários livres: os horários escolhidos saem
  // (os dias marcados e os profissionais continuam).
  function resetTimes() {
    setSchedules((current) =>
      Object.fromEntries(
        Object.entries(current).map(([serviceId, draft]) => [
          serviceId,
          // Na turma, os horários são os dela: não dependem do cliente nem do período.
          draft.classGroupId
            ? draft
            : {
                ...draft,
                dayTimes: Object.fromEntries(
                  Object.keys(draft.dayTimes).map((day) => [day, ""]),
                ),
              },
        ]),
      ),
    );
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const scheduleErrors: NonNullable<Errors["schedules"]> = {};
    for (const service of plan?.services ?? []) {
      const draft = schedules[service.id] ?? EMPTY_SCHEDULE;
      const others = draft.others ?? [];
      // A frequência conta os dias de todas as turmas do serviço.
      const marked =
        Object.keys(draft.dayTimes).length + otherClassDayCount(others);
      const error: ScheduleError = {};
      if (!draft.professionalId)
        error.professional = "Selecione o profissional.";
      // A combinar: só o profissional (não há dias).
      if (draft.flexible) {
        if (error.professional) scheduleErrors[service.id] = error;
        continue;
      }
      if (draft.restFlexible) {
        // Mista: ao menos um dia fixo e ao menos uma aula a combinar.
        if (marked < 1 || marked >= service.sessionsPerWeek) {
          error.days = `Escolha de 1 a ${service.sessionsPerWeek - 1} ${service.sessionsPerWeek - 1 === 1 ? "dia fixo" : "dias fixos"}; o restante fica a combinar.`;
        } else if (daysOf(service.id).length < marked) {
          error.days = "Escolha o horário de cada dia.";
        }
      } else if (marked !== service.sessionsPerWeek) {
        error.days = `Escolha ${service.sessionsPerWeek} ${service.sessionsPerWeek === 1 ? "dia" : "dias"} da semana (o plano prevê ${service.sessionsPerWeek}× por semana).`;
      } else if (Object.keys(draft.dayTimes).length === 0) {
        // A agenda principal também precisa de dia.
        error.days = "Escolha ao menos um dia nesta turma.";
      } else if (daysOf(service.id).length < marked) {
        error.days = "Escolha o horário de cada dia.";
      }
      const othersErrors = otherClassErrors(others);
      if (Object.keys(othersErrors).length > 0) error.others = othersErrors;
      if (error.professional || error.days || error.others) {
        scheduleErrors[service.id] = error;
      }
    }

    const found: Errors = {
      client: clientId ? undefined : "Selecione o cliente.",
      plan: planId ? undefined : "Selecione o plano.",
      months: !planId || period ? undefined : "Selecione o período.",
      billing: billingType ? undefined : "Selecione a modalidade.",
      start: startDate ? undefined : "Informe a data de início.",
      due:
        billingType === "MONTHLY" && !firstDueDate
          ? "Informe o primeiro vencimento (obrigatório no mensal)."
          : undefined,
      schedules:
        Object.keys(scheduleErrors).length > 0 ? scheduleErrors : undefined,
    };
    setErrors(found);

    const firstSchedule = Object.entries(scheduleErrors)[0];
    const firstInvalid = (
      [
        ["client", "client-plan-client"],
        ["plan", "client-plan-plan"],
        ["months", "client-plan-months"],
        ["billing", "client-plan-billing"],
        ["start", "client-plan-start"],
        ["due", "client-plan-due"],
      ] as const
    ).find(([field]) => found[field]);
    if (firstInvalid || firstSchedule || !plan || !period || !billingType) {
      const id = firstInvalid
        ? firstInvalid[1]
        : firstSchedule
          ? scheduleFocusId(firstSchedule[0], firstSchedule[1])
          : "";
      document.getElementById(id)?.focus();
      return;
    }

    startTransition(async () => {
      const result = await createClientPlanAction(
        {
          clientId,
          planId,
          months: period.months,
          billingType,
          startDate,
          ...(firstDueDate && { firstDueDate }),
          // Uma agenda por turma: a principal e as outras (com o profissional
          // de cada turma).
          schedules: plan.services.flatMap(
            (service): NewClientPlanInput["schedules"] => {
              const draft = schedules[service.id];
              const duration = services[service.id]?.duration ?? 0;
              // A combinar: uma agenda só, sem dias nem turma.
              if (draft.flexible) {
                return [
                  {
                    serviceId: service.id,
                    professionalId: draft.professionalId,
                    days: [],
                    flexible: true,
                  },
                ];
              }
              return [
                {
                  serviceId: service.id,
                  professionalId: draft.professionalId,
                  days: mainDaysOf(service.id),
                  classGroupId: draft.classGroupId || undefined,
                },
                ...(draft.others ?? []).map((other) => ({
                  serviceId: service.id,
                  professionalId:
                    classGroups.find((group) => group.id === other.classGroupId)
                      ?.professionalId ?? "",
                  days: toRecurrenceDays(other.dayTimes, duration),
                  classGroupId: other.classGroupId,
                })),
                // Mista: o restante da frequência numa agenda a combinar.
                ...(draft.restFlexible
                  ? [
                      {
                        serviceId: service.id,
                        professionalId: draft.professionalId,
                        days: [],
                        flexible: true,
                      },
                    ]
                  : []),
              ];
            },
          ),
        },
        replacing?.id,
      );

      if (result.ok) {
        toast.success(replacing ? "Plano trocado." : "Contratação realizada.", {
          description: `${plan.name} · ${period.months} meses`,
        });
        router.push(`/pacotes/contratacoes/${result.id}`);
        return;
      }
      toast.error(
        replacing
          ? "Não foi possível trocar o plano."
          : "Não foi possível contratar o plano.",
        {
          description: result.message,
        },
      );
    });
  }

  // Troca: a data vai do dia seguinte ao início da atual (e não antes de hoje)
  // até o fim dela.
  const minStart = replacing
    ? [today, shiftDateString(replacing.startDate, 1)].sort()[1]
    : today;
  // Integral: o valor proporcional aos dias que a atual não vai usar (aproximado).
  const unused =
    replacing?.billingType === "INTEGRAL" &&
    startDate &&
    startDate <= replacing.endDate
      ? (Number(replacing.totalAmount) *
          daysBetween(startDate, replacing.endDate)) /
        daysBetween(replacing.startDate, replacing.endDate)
      : null;

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="flex min-h-0 flex-1 flex-col rounded-card border border-border bg-card"
    >
      {/* relative: os inputs escondidos do Radix (Switch e Select num form) são
          absolutos; presos aqui, não aumentam a altura da página. */}
      <div className="relative min-h-0 flex-1 space-y-8 overflow-auto p-4 md:p-6">
        {replacing && (
          <section className="space-y-1 rounded-control border border-border bg-muted/40 p-4 text-sm">
            <h2 className="font-semibold">Troca de plano</h2>
            <p className="text-muted-foreground">
              A contratação atual ({replacing.planName}, até{" "}
              {formatDateOnly(replacing.endDate)}) termina na véspera da data da
              troca: as aulas dela a partir dessa data são canceladas
              {replacing.billingType === "MONTHLY"
                ? " e as parcelas que vencem a partir dela também."
                : "."}{" "}
              A nova contratação começa na data da troca.
            </p>
            {replacing.billingType === "INTEGRAL" && (
              <p className="text-muted-foreground">
                A atual foi paga à vista:{" "}
                {unused === null
                  ? "escolha a data da troca para ver o valor que sobra."
                  : `sobram cerca de ${formatPrice(unused)} (proporcional aos dias não usados). Combine a diferença com o cliente.`}
              </p>
            )}
          </section>
        )}

        <section className="space-y-4">
          <h2 className="font-semibold">Cliente e plano</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <FormField
              id="client-plan-client"
              label="Cliente"
              required
              error={errors.client}
            >
              <Combobox
                id="client-plan-client"
                options={clientSearch.options.map((item) => ({
                  value: item.id,
                  label: item.name,
                }))}
                value={clientId}
                onValueChange={(next) => {
                  setClientId(next);
                  clientSearch.pick(next);
                  resetTimes();
                  setErrors((current) => ({ ...current, client: undefined }));
                }}
                placeholder="Selecione o cliente"
                searchPlaceholder="Buscar cliente…"
                emptyMessage="Nenhum cliente encontrado."
                loading={clientSearch.loading}
                onSearchChange={clientSearch.search}
                // Na troca, o cliente é o da contratação atual.
                disabled={Boolean(replacing)}
              />
              {!replacing && <ActiveClientPlansHint clientId={clientId} />}
            </FormField>
            <FormField
              id="client-plan-plan"
              label="Plano"
              required
              error={errors.plan}
            >
              <Select value={planId || undefined} onValueChange={changePlan}>
                <SelectTrigger id="client-plan-plan" className="w-full">
                  <SelectValue placeholder="Selecione o plano" />
                </SelectTrigger>
                <SelectContent>
                  {plans.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </div>
          {plan && (
            <p className="text-sm text-muted-foreground">
              Serviços:{" "}
              {plan.services
                .map(
                  (service) =>
                    `${service.name} ${service.sessionsPerWeek}×/sem`,
                )
                .join(", ")}
            </p>
          )}
        </section>

        <section className="space-y-4">
          <h2 className="font-semibold">Condições</h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <FormField
              id="client-plan-months"
              label="Período"
              required
              error={errors.months}
            >
              <Select
                value={months || undefined}
                disabled={!plan}
                onValueChange={(next) => {
                  setMonths(next);
                  resetTimes();
                  setErrors((current) => ({ ...current, months: undefined }));
                }}
              >
                <SelectTrigger id="client-plan-months" className="w-full">
                  <SelectValue placeholder="Selecione o período" />
                </SelectTrigger>
                <SelectContent>
                  {plan?.periods.map((item) => (
                    <SelectItem key={item.months} value={String(item.months)}>
                      {item.months} {item.months === 1 ? "mês" : "meses"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <FormField
              id="client-plan-billing"
              label="Modalidade"
              required
              error={errors.billing}
            >
              <Select
                value={billingType || undefined}
                onValueChange={(next) => {
                  setBillingType(next as BillingType);
                  setErrors((current) => ({ ...current, billing: undefined }));
                }}
              >
                <SelectTrigger id="client-plan-billing" className="w-full">
                  <SelectValue placeholder="Selecione a modalidade" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="INTEGRAL">
                    Integral (pagamento único)
                  </SelectItem>
                  <SelectItem value="MONTHLY">
                    Mensal (uma parcela por mês)
                  </SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <FormField
              id="client-plan-start"
              label={replacing ? "Data da troca" : "Data de início"}
              required
              error={errors.start}
            >
              <DatePicker
                id="client-plan-start"
                name="startDate"
                minDate={parseDay(minStart)}
                maxDate={replacing ? parseDay(replacing.endDate) : undefined}
                onValueChange={(next) => {
                  setStartDate(next);
                  resetTimes();
                  setErrors((current) => ({ ...current, start: undefined }));
                }}
              />
              {startDate && <WeekDayHint date={startDate} />}
            </FormField>
            <FormField
              id="client-plan-due"
              label={
                billingType === "INTEGRAL"
                  ? "Vencimento (opcional)"
                  : "Primeiro vencimento"
              }
              required={billingType === "MONTHLY"}
              error={errors.due}
            >
              <DatePicker
                id="client-plan-due"
                name="firstDueDate"
                minDate={parseDay(today)}
                onValueChange={(next) => {
                  setFirstDueDate(next);
                  setErrors((current) => ({ ...current, due: undefined }));
                }}
              />
            </FormField>
          </div>

          {endDate && (
            <p className="text-sm text-muted-foreground tabular-nums">
              Período da contratação: {formatDateOnly(startDate)} a{" "}
              {formatDateOnly(endDate)}
              {billingType === "MONTHLY" &&
                " · as parcelas seguintes vencem no mesmo dia dos meses seguintes"}
              .
            </p>
          )}

          {plan && period && (
            <ClientPlanSummary
              monthlyPrice={plan.monthlyPrice}
              period={period}
              billingType={billingType}
              standalone={standalone}
            />
          )}
        </section>

        <section className="space-y-4">
          <div>
            <h2 className="font-semibold">Agendamento dos serviços</h2>
            <p className="text-sm text-muted-foreground">
              Agende os dias e horários. Para agendamento em uma turma, os dias
              e horários serão limitados de acordo com o cadastro da turma.
            </p>
          </div>
          {plan ? (
            plan.services.map((service) => (
              <ScheduleBlock
                key={service.id}
                service={{
                  id: service.id,
                  name: service.name,
                  duration: services[service.id]?.duration ?? 0,
                  sessionsPerWeek: service.sessionsPerWeek,
                }}
                professionals={professionals}
                classGroups={classGroups.filter(
                  (group) => group.serviceId === service.id,
                )}
                allowsFlexible={services[service.id]?.allowsClasses ?? false}
                value={schedules[service.id] ?? EMPTY_SCHEDULE}
                onChange={(next) => {
                  setSchedules((current) => ({
                    ...current,
                    [service.id]: next,
                  }));
                  setErrors((current) => ({
                    ...current,
                    schedules: current.schedules && {
                      ...current.schedules,
                      [service.id]: {},
                    },
                  }));
                }}
                clientId={clientId}
                startDate={startDate}
                endDate={endDate}
                extraBusy={extraBusyFor(service.id)}
                sessions={sessionsOf(service.id)}
                firstSession={sessionDatesOf(service.id)[0]}
                error={errors.schedules?.[service.id]}
                ignoreClientPlanId={replacing?.id}
              />
            ))
          ) : (
            <p className="rounded-control border border-dashed border-border px-3 py-2 text-sm text-muted-foreground">
              Selecione o plano para montar a agenda dos serviços.
            </p>
          )}
        </section>
      </div>

      <FormFooter
        note={
          <>
            <span className="text-destructive">*</span> Campos obrigatórios
          </>
        }
      >
        <Button asChild variant="outline">
          <Link
            href={
              replacing
                ? `/pacotes/contratacoes/${replacing.id}`
                : "/pacotes/contratacoes"
            }
          >
            <X aria-hidden="true" />
            Cancelar
          </Link>
        </Button>
        {replacing ? (
          <Button type="submit" disabled={pending}>
            <ArrowLeftRight aria-hidden="true" />
            {pending ? "Trocando…" : "Trocar plano"}
          </Button>
        ) : (
          <Button type="submit" disabled={pending}>
            <FileSignature aria-hidden="true" />
            {pending ? "Contratando…" : "Contratar"}
          </Button>
        )}
      </FormFooter>
    </form>
  );
}
