import { AutoRefresh } from "@/components/layout/AutoRefresh";
import Link from "next/link";
import { blockRangesOfDay } from "@/components/agenda-blocks/agenda-block";
import { AgendaToolbar } from "@/components/agenda/AgendaToolbar";
import { AgendaDayView } from "@/components/agenda/AgendaDayView";
import {
  toAgendaAppointment,
  toAgendaClassSessions,
} from "@/components/agenda/agenda-data";
import { splitClassSessions } from "@/components/agenda/class-session-blocks";
import { computeGridRange, gridAreas } from "@/components/agenda/agenda-range";
import { isUuid } from "@/lib/uuid";
import { listAgendaBlocks } from "@/services/agenda-block.service";
import { listAppointments } from "@/services/appointment.service";
import { getCurrentUser } from "@/services/auth.service";
import { listBusinessHours } from "@/services/business-hour.service";
import { listClassSessions } from "@/services/class-session.service";
import { listPeople } from "@/services/people.service";
import { listServices } from "@/services/service.service";
import type { TimeRange } from "@/types/agenda";
import { canAccess } from "@/utils/access";
import {
  dayBounds,
  formatLongDate,
  isDateString,
  toDateString,
  weekDayOf,
} from "@/utils/time";

type AgendaDayPageProps = {
  /** searchParams da rota (?date=aaaa-mm-dd). */
  searchParams: Record<string, string | string[] | undefined>;
};

// Agenda de um dia (somente leitura): profissionais ativos, agendamentos do dia
// e horário de funcionamento da empresa, tudo no fuso da empresa.
export async function AgendaDayPage({ searchParams }: AgendaDayPageProps) {
  const currentUser = await getCurrentUser();
  const { company } = currentUser;
  const timeZone = company.timezone;
  // Instante em que a página foi montada: o relógio da tela começa nele.
  const renderedAt = new Date();
  const today = toDateString(renderedAt, timeZone);

  // Sem data (ou data inválida) na URL, exibe hoje.
  const requested = searchParams.date;
  const date =
    typeof requested === "string" && isDateString(requested)
      ? requested
      : today;
  const bounds = dayBounds(date, timeZone);

  const [
    people,
    appointments,
    businessHours,
    clients,
    services,
    classSessions,
    agendaBlocks,
  ] = await Promise.all([
    listPeople({ type: "PROFESSIONAL", page: 1, limit: 100 }),
    listAppointments(bounds),
    listBusinessHours(weekDayOf(date)),
    // RASCUNHO: opções do formulário de novo agendamento (primeiros 100).
    listPeople({ type: "CLIENT", page: 1, limit: 100 }),
    listServices({ page: 1, limit: 100 }),
    // Agenda por sessão (só o ADMIN consulta): traz as vagas, as sessões
    // canceladas e os horários das turmas ainda sem alunos.
    // Sem as turmas liberadas na empresa, a API recusa: nem consulta.
    currentUser.type === "ADMIN" &&
    canAccess(currentUser.access, "class-groups")
      ? listClassSessions(bounds)
      : null,
    // Horários bloqueados do dia (screens/agendamentos.md, "Bloquear horários").
    listAgendaBlocks({ from: date, to: date }),
  ]);

  // Profissional inativo fica fora da grade (a agenda dele será remanejada).
  const professionals = people.items
    .filter((person) => person.deletedAt === null)
    .map((person) => ({ id: person.id, name: person.name }))
    // Ordem alfabética (pt-BR, ignorando acentos), da esquerda para a direita.
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  const visible = new Set(professionals.map((person) => person.id));

  // Filtro vindo da URL; ignora um profissional que não é ativo.
  const requestedProfessional = searchParams.professional;
  const initialFilterId =
    typeof requestedProfessional === "string" &&
    visible.has(requestedProfessional)
      ? requestedProfessional
      : null;

  const agendaAppointments = appointments
    .filter((item) => visible.has(item.professionalId))
    .map((item) => toAgendaAppointment(item, timeZone, bounds.to));

  // Sem a consulta por sessão (outros perfis), as sessões saem dos agendamentos.
  const agendaClassSessions = classSessions
    ? toAgendaClassSessions(
        classSessions.filter((item) => visible.has(item.professional.id)),
        agendaAppointments,
        timeZone,
        bounds.to,
      )
    : splitClassSessions(agendaAppointments).sessions;

  const windows: TimeRange[] = businessHours.map((hours) => ({
    start: hours.openAt,
    end: hours.closeAt,
  }));

  const blocked = blockRangesOfDay(agendaBlocks, date, timeZone);
  // Um bloqueio fora da janela visível também amplia a grade.
  const range = computeGridRange(windows, [...agendaAppointments, ...blocked]);
  const areas = gridAreas(windows, range);

  const dateLabel = formatLongDate(new Date(`${date}T12:00:00Z`));

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      {/* Mostra o que entrou por outros lugares (ex.: o celular do cliente). */}
      <AutoRefresh />
      <h1 className="text-2xl font-semibold">Agendamentos</h1>
      {professionals.length === 0 ? (
        <>
          <AgendaToolbar date={date} dateLabel={dateLabel} />
          <p className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 rounded-card border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            Nenhum profissional cadastrado.
            <Link
              href="/profissionais/novo"
              className="font-medium text-primary hover:underline"
            >
              Cadastrar profissional
            </Link>
          </p>
        </>
      ) : (
        <AgendaDayView
          date={date}
          dateLabel={dateLabel}
          initialFilterId={initialFilterId}
          professionals={professionals}
          appointments={agendaAppointments}
          classSessions={agendaClassSessions}
          range={range}
          unavailable={areas.outside}
          breaks={areas.breaks}
          blocked={blocked}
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
          openAppointmentId={
            typeof searchParams.agendamento === "string" &&
            isUuid(searchParams.agendamento)
              ? searchParams.agendamento
              : null
          }
          clients={clients.items
            .filter((client) => client.deletedAt === null)
            .map((client) => ({ id: client.id, name: client.name }))}
        />
      )}
    </div>
  );
}
