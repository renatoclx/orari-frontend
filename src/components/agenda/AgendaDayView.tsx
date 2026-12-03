"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { LayoutGrid, LayoutList } from "lucide-react";
import { toast } from "sonner";
import { initialGridMinute } from "@/components/agenda/agenda-day-position";
import { agendaHref } from "@/components/agenda/agenda-href";
import { agendaListEntries } from "@/components/agenda/agenda-list";
import { AgendaDayList } from "@/components/agenda/AgendaDayList";
import {
  AgendaDialogs,
  useAgendaDialogs,
} from "@/components/agenda/AgendaDialogs";
import { AgendaViewSwitch } from "@/components/agenda/AgendaViewSwitch";
import { Hint } from "@/components/shared/Hint";
import { Button } from "@/components/ui/button";
import { useAgendaClock } from "@/components/agenda/useAgendaClock";
import { AgendaMobileDays } from "@/components/agenda/AgendaMobileDays";
import { AgendaToolbar } from "@/components/agenda/AgendaToolbar";
import type { AgendaClassSession } from "@/components/agenda/class-session-blocks";
import { DayGrid } from "@/components/agenda/DayGrid";
import type {
  AgendaClientOption,
  AgendaServiceOption,
} from "@/components/agenda/NewAppointmentDialog";
import type { GridRange } from "@/components/agenda/agenda-range";
import type {
  AgendaAppointment,
  AgendaProfessional,
  TimeRange,
} from "@/types/agenda";

type AgendaDayViewProps = {
  /** Dia exibido, "aaaa-mm-dd", e o texto dele por extenso. */
  date: string;
  dateLabel: string;
  /** Profissional filtrado, vindo da URL (?professional=); nulo = padrão. */
  initialFilterId: string | null;
  /** Todos os profissionais ativos (a exibição padrão filtra daqui). */
  professionals: AgendaProfessional[];
  appointments: AgendaAppointment[];
  /** Sessões de turma do dia, inclusive as canceladas e os horários sem alunos. */
  classSessions: AgendaClassSession[];
  range: GridRange;
  /** Trechos fora do expediente, hachurados. */
  unavailable: TimeRange[];
  /** Intervalos entre janelas de atendimento (almoço), em cinza. */
  breaks: TimeRange[];
  /** Horários bloqueados na agenda: hachurados, com "Agenda bloqueada"; só encaixe. */
  blocked: TimeRange[];
  /** Fuso da empresa e o instante (ms) em que o servidor montou a página. */
  timeZone: string;
  serverNow: number;
  services: AgendaServiceOption[];
  clients: AgendaClientOption[];
  /** Agendamento a abrir em detalhes ao chegar (?agendamento=, da busca por cliente). */
  openAppointmentId?: string | null;
};

// Forma de ver o dia no celular; no computador é sempre a grade.
type AgendaView = "list" | "grid";
// A última escolha fica no aparelho (só uma comodidade: sem ela, abre na lista).
const VIEW_STORAGE_KEY = "orari.agenda.view";

function readStoredView(): AgendaView {
  try {
    return localStorage.getItem(VIEW_STORAGE_KEY) === "grid" ? "grid" : "list";
  } catch {
    // Navegação privada ou armazenamento bloqueado: fica o padrão.
    return "list";
  }
}

function storeView(view: AgendaView) {
  try {
    localStorage.setItem(VIEW_STORAGE_KEY, view);
  } catch {
    // Sem armazenamento, a escolha vale só até recarregar.
  }
}

// Avisa quando outra aba muda a escolha.
function subscribeToStorage(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

/**
 * Barra, grade e diálogos do dia. No computador a grade mostra, por padrão, todos
 * os profissionais ativos (o filtro mostra só um); no celular, um
 * profissional por vez, trocado por um menu ao lado do nome. A seleção e os
 * diálogos abertos ficam aqui porque são só estado de tela.
 */
export function AgendaDayView({
  date,
  dateLabel,
  professionals,
  services,
  clients,
  initialFilterId,
  timeZone,
  serverNow,
  openAppointmentId = null,
  ...grid
}: AgendaDayViewProps) {
  // Relógio vivo: o que depende de "agora" acompanha o tempo sem recarregar.
  const { today, nowTime, nowMinutes } = useAgendaClock(timeZone, serverNow);
  // Não se agenda no passado: dias passados inteiros, ou hoje até agora.
  const pastMinutes = date < today ? 24 * 60 : date === today ? nowMinutes : 0;
  const [selectedId, setSelectedId] = useState<string>();
  const [filterId, setFilterId] = useState<string | null>(initialFilterId);
  // Diálogos da agenda (os mesmos da semana), sempre com o dia exibido.
  // Vindo da busca por cliente: os detalhes do agendamento já abrem com o dia.
  const openAppointment = openAppointmentId
    ? grid.appointments.find((item) => item.id === openAppointmentId)
    : undefined;
  const dialogs = useAgendaDialogs(
    openAppointment ? { date, appointment: openAppointment } : null,
  );
  // Tira o ?agendamento= da URL: recarregar a página não reabre os detalhes.
  useEffect(() => {
    if (!openAppointmentId) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("agendamento");
    window.history.replaceState(null, "", url);
    if (!openAppointment) toast.info("Agendamento não encontrado neste dia.");
  }, [openAppointmentId, openAppointment]);
  // Celular: "Lista do dia" por padrão; a grade a um toque. A escolha guardada
  // no aparelho é lida como "loja externa": no servidor vale a lista, e o
  // navegador troca para a guardada sem divergir do HTML do servidor.
  const storedView = useSyncExternalStore(
    subscribeToStorage,
    readStoredView,
    () => "list" as const,
  );
  // O toque vale na hora (o evento "storage" só avisa as outras abas).
  const [chosenView, setChosenView] = useState<AgendaView | null>(null);
  const view = chosenView ?? storedView;

  function changeView(next: AgendaView) {
    setChosenView(next);
    storeView(next);
  }

  // A lista do celular: o que a grade mostra, de todos, em ordem de horário.
  const listEntries = agendaListEntries(
    professionals,
    grid.appointments,
    grid.classSessions,
  );
  const todayMinutes = date === today ? nowMinutes : null;
  // Onde a grade abre: perto de agora (hoje) ou no primeiro atendimento.
  const gridStartMinute = initialGridMinute({
    range: grid.range,
    nowMinutes: todayMinutes,
    starts: [
      ...grid.appointments
        .filter((item) => item.classSession === null)
        .filter((item) => item.status !== "CANCELLED")
        .map((item) => item.start),
      ...grid.classSessions
        .filter((session) => session.cancelledAt === null)
        .map((session) => session.start),
    ],
    unavailable: grid.unavailable,
  });

  // Padrão: todos os profissionais ativos; o filtro mostra só um.
  const visibleIds = filterId
    ? [filterId]
    : professionals.map((professional) => professional.id);

  // Se o escolhido não existe mais (outro dia, outra lista), volta ao primeiro.
  const activeId = professionals.some((item) => item.id === selectedId)
    ? selectedId
    : professionals[0]?.id;

  // Sem nenhum agendamento (de qualquer status): a coluna aparece vazia e o
  // usuário é avisado.
  function warnIfEmpty(professionalId: string) {
    const hasAny = grid.appointments.some(
      (appointment) => appointment.professionalId === professionalId,
    );
    if (hasAny) return;

    const name = professionals.find((item) => item.id === professionalId)?.name;
    toast.info(
      `${name ?? "O profissional"} não possui agendamentos neste dia.`,
    );
  }

  // Chegou à tela já filtrado (pela URL, ao trocar de dia): avisa uma vez.
  useEffect(() => {
    if (initialFilterId) warnIfEmpty(initialFilterId);
    // Só na chegada à tela.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // O filtro vai para a URL sem recarregar os dados: a troca de dia e o
  // calendário o levam junto, e a tela pode ser recarregada ou compartilhada.
  function applyFilter(professionalId: string | null) {
    setFilterId(professionalId);

    const url = new URL(window.location.href);
    if (professionalId) {
      url.searchParams.set("professional", professionalId);
    } else {
      url.searchParams.delete("professional");
    }
    window.history.replaceState(null, "", url);
  }

  function handleFilterChange(professionalId: string) {
    applyFilter(professionalId);
    warnIfEmpty(professionalId);
  }

  return (
    <>
      {/* No celular, a troca de dia é pela faixa (as setas são do computador). */}
      <AgendaMobileDays date={date} today={today} />

      <AgendaToolbar
        date={date}
        dateLabel={dateLabel}
        professionals={professionals}
        filterId={filterId}
        onFilterChange={handleFilterChange}
        onShowAll={() => applyFilter(null)}
        viewToggle={<ViewToggle view={view} onChange={changeView} />}
        // A semana é de um profissional: o filtrado agora (sem filtro, o
        // servidor escolhe o primeiro).
        viewSwitch={
          <AgendaViewSwitch
            view="dia"
            hrefs={{
              dia: agendaHref(date, filterId, "dia"),
              semana: agendaHref(date, filterId, "semana"),
            }}
          />
        }
        onNewAppointment={() =>
          dialogs.create({
            date,
            professionalId: filterId ?? activeId ?? null,
            time: null,
            overbooking: false,
          })
        }
        onOverbooking={() =>
          dialogs.create({
            date,
            professionalId: filterId ?? activeId ?? null,
            time: null,
            overbooking: true,
          })
        }
      />

      <DayGrid
        professionals={professionals}
        desktopVisibleIds={visibleIds}
        mobileProfessionalId={activeId}
        onMobileProfessionalChange={setSelectedId}
        onSlotSelect={(professionalId, time) =>
          dialogs.create({ date, professionalId, time, overbooking: false })
        }
        onSlotPast={() =>
          toast.info("Não é possível agendar em horário que já passou.")
        }
        onSlotOverbooking={(professionalId, time) =>
          dialogs.create({ date, professionalId, time, overbooking: true })
        }
        onAppointmentSelect={(appointment) => dialogs.view(date, appointment)}
        onClassSessionSelect={(session) =>
          dialogs.openClassSession(date, session)
        }
        now={date === today ? nowTime : null}
        pastMinutes={pastMinutes}
        initialMinute={gridStartMinute}
        // Reposiciona ao trocar de dia e quando a grade volta a aparecer.
        scrollKey={`${date}-${view}`}
        // Na lista, a grade some só no celular (no computador ela é a agenda).
        className={view === "list" ? "max-md:hidden" : undefined}
        {...grid}
      />

      {view === "list" && (
        <AgendaDayList
          entries={listEntries}
          nowMinutes={todayMinutes}
          scrollKey={`${date}-${view}`}
          onAppointmentSelect={(appointment) => dialogs.view(date, appointment)}
          onClassSessionSelect={(session) =>
            dialogs.openClassSession(date, session)
          }
          className="md:hidden"
        />
      )}

      <AgendaDialogs
        controller={dialogs}
        professionals={professionals}
        services={services}
        clients={clients}
        appointments={grid.appointments}
        timeZone={timeZone}
        today={today}
        nowTime={nowTime}
        nowMinutes={nowMinutes}
      />
    </>
  );
}

/** Lista ou Grade, ao lado da data; só no celular (no computador, só a grade). */
function ViewToggle({
  view,
  onChange,
}: {
  view: AgendaView;
  onChange: (view: AgendaView) => void;
}) {
  const options = [
    { value: "list", label: "Ver em lista", icon: LayoutList },
    { value: "grid", label: "Ver em grade", icon: LayoutGrid },
  ] as const;
  return (
    <div
      role="group"
      aria-label="Forma de ver a agenda"
      className="flex shrink-0 gap-0.5 rounded-control border border-border bg-card p-0.5 md:hidden"
    >
      {options.map(({ value, label, icon: Icon }) => (
        <Hint key={value} label={label}>
          <Button
            variant={view === value ? "secondary" : "ghost"}
            size="icon-sm"
            aria-label={label}
            aria-pressed={view === value}
            onClick={() => onChange(value)}
          >
            <Icon aria-hidden="true" />
          </Button>
        </Hint>
      ))}
    </div>
  );
}
