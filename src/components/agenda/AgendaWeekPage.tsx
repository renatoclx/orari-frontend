import Link from "next/link";
import { AutoRefresh } from "@/components/layout/AutoRefresh";
import { blockRangesOfDay } from "@/components/agenda-blocks/agenda-block";
import {
  toAgendaAppointment,
  toAgendaClassSessions,
} from "@/components/agenda/agenda-data";
import { computeGridRange, gridAreas } from "@/components/agenda/agenda-range";
import {
  groupByDay,
  weekDays,
  weekLabel,
} from "@/components/agenda/agenda-week";
import { AgendaToolbar } from "@/components/agenda/AgendaToolbar";
import {
  AgendaWeekView,
  type AgendaWeekColumn,
} from "@/components/agenda/AgendaWeekView";
import { splitClassSessions } from "@/components/agenda/class-session-blocks";
import { listAgendaBlocks } from "@/services/agenda-block.service";
import { listAppointments } from "@/services/appointment.service";
import { getCurrentUser } from "@/services/auth.service";
import { listAllBusinessHours } from "@/services/business-hour.service";
import { listClassSessions } from "@/services/class-session.service";
import { listPeople } from "@/services/people.service";
import { listServices } from "@/services/service.service";
import type { TimeRange } from "@/types/agenda";
import { canAccess } from "@/utils/access";
import { dayBounds, isDateString, toDateString, weekDayOf } from "@/utils/time";

type AgendaWeekPageProps = {
  /** searchParams da rota (?date=, ?professional=). */
  searchParams: Record<string, string | string[] | undefined>;
};

/**
 * Agenda da semana (segunda a domingo) de um profissional, só no computador
 * (screens/agendamentos.md, "Visualização da semana"). Mesmas fontes do dia,
 * com o período da semana e só o profissional escolhido.
 */
export async function AgendaWeekPage({ searchParams }: AgendaWeekPageProps) {
  const currentUser = await getCurrentUser();
  const timeZone = currentUser.company.timezone;
  // Instante em que a página foi montada: o relógio da tela começa nele.
  const renderedAt = new Date();
  const today = toDateString(renderedAt, timeZone);

  // Sem data (ou data inválida) na URL, a semana de hoje.
  const requested = searchParams.date;
  const date =
    typeof requested === "string" && isDateString(requested)
      ? requested
      : today;
  const days = weekDays(date);
  const label = weekLabel(days);

  const people = await listPeople({
    type: "PROFESSIONAL",
    page: 1,
    limit: 100,
  });
  // Os mesmos do dia: ativos, em ordem alfabética.
  const professionals = people.items
    .filter((person) => person.deletedAt === null)
    .map((person) => ({ id: person.id, name: person.name }))
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

  if (professionals.length === 0) {
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-4">
        <h1 className="text-2xl font-semibold">Agendamentos</h1>
        <AgendaToolbar mode="semana" date={date} dateLabel={label} />
        <p className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 rounded-card border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          Nenhum profissional cadastrado.
          <Link
            href="/profissionais/novo"
            className="font-medium text-primary hover:underline"
          >
            Cadastrar profissional
          </Link>
        </p>
      </div>
    );
  }

  // A semana é de um profissional: o da URL (o filtrado no dia) ou o primeiro.
  const requestedProfessional = searchParams.professional;
  const professionalId =
    typeof requestedProfessional === "string" &&
    professionals.some((item) => item.id === requestedProfessional)
      ? requestedProfessional
      : professionals[0].id;

  const period = {
    from: dayBounds(days[0], timeZone).from,
    to: dayBounds(days[6], timeZone).to,
    professionalId,
  };

  const [
    appointments,
    businessHours,
    clients,
    services,
    classSessions,
    blocks,
  ] = await Promise.all([
    listAppointments(period),
    listAllBusinessHours(),
    // RASCUNHO: opções do formulário de novo agendamento (primeiros 100).
    listPeople({ type: "CLIENT", page: 1, limit: 100 }),
    listServices({ page: 1, limit: 100 }),
    // Como no dia: a consulta por sessão é só do ADMIN, com Turmas liberadas.
    currentUser.type === "ADMIN" &&
    canAccess(currentUser.access, "class-groups")
      ? listClassSessions(period)
      : null,
    listAgendaBlocks({ from: days[0], to: days[6] }),
  ]);

  const appointmentsByDay = groupByDay(
    appointments,
    days,
    (item) => item.startAt,
    timeZone,
  );
  const sessionsByDay = classSessions
    ? groupByDay(classSessions, days, (item) => item.startAt, timeZone)
    : null;

  // Cada dia como a grade do dia o veria (horários no fuso da empresa).
  const perDay = days.map((day) => {
    const dayEnd = dayBounds(day, timeZone).to;
    const dayAppointments = (appointmentsByDay.get(day) ?? []).map((item) =>
      toAgendaAppointment(item, timeZone, dayEnd),
    );
    const daySessions = sessionsByDay
      ? toAgendaClassSessions(
          sessionsByDay.get(day) ?? [],
          dayAppointments,
          timeZone,
          dayEnd,
        )
      : splitClassSessions(dayAppointments).sessions;
    const windows: TimeRange[] = businessHours
      .filter((hours) => hours.weekDay === weekDayOf(day))
      .map((hours) => ({ start: hours.openAt, end: hours.closeAt }));
    return {
      date: day,
      appointments: dayAppointments,
      classSessions: daySessions,
      windows,
      blocked: blockRangesOfDay(blocks, day, timeZone),
    };
  });

  // Uma faixa de horários só para os 7 dias: da abertura mais cedo ao
  // fechamento mais tarde da semana, com a mesma folga do dia.
  const allWindows = perDay.flatMap((day) => day.windows);
  const range = computeGridRange(allWindows, [
    ...perDay.flatMap((day) => day.appointments),
    ...perDay.flatMap((day) => day.blocked),
  ]);

  const columns: AgendaWeekColumn[] = perDay.map((day) => {
    const areas = gridAreas(day.windows, range);
    return {
      date: day.date,
      appointments: day.appointments,
      classSessions: day.classSessions,
      unavailable: areas.outside,
      breaks: areas.breaks,
      blocked: day.blocked,
    };
  });

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      {/* Mostra o que entrou por outros lugares (ex.: o celular do cliente). */}
      <AutoRefresh />
      <h1 className="text-2xl font-semibold">Agendamentos</h1>
      <AgendaWeekView
        date={date}
        weekLabel={label}
        professionals={professionals}
        professionalId={professionalId}
        columns={columns}
        range={range}
        // A abertura mais cedo da semana: onde a grade abre sem atendimentos.
        opening={gridAreas(allWindows, range).outside}
        timeZone={timeZone}
        serverNow={renderedAt.getTime()}
        services={services.items
          .filter((service) => service.isActive)
          .map((service) => ({
            id: service.id,
            name: service.name,
            duration: service.duration,
            allowsClasses: service.allowsClasses,
          }))}
        clients={clients.items
          .filter((client) => client.deletedAt === null)
          .map((client) => ({ id: client.id, name: client.name }))}
      />
    </div>
  );
}
