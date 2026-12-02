"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { CalendarDays } from "lucide-react";
import { toast } from "sonner";
import {
  AgendaColumn,
  AgendaTimeLabels,
  SLOT_MINUTES,
} from "@/components/agenda/AgendaColumn";
import {
  AgendaDialogs,
  useAgendaDialogs,
} from "@/components/agenda/AgendaDialogs";
import { initialGridMinute } from "@/components/agenda/agenda-day-position";
import {
  agendaHref,
  rememberAgendaView,
} from "@/components/agenda/agenda-href";
import type { GridRange } from "@/components/agenda/agenda-range";
import { weekDayHeader } from "@/components/agenda/agenda-week";
import { AgendaToolbar } from "@/components/agenda/AgendaToolbar";
import { AgendaViewSwitch } from "@/components/agenda/AgendaViewSwitch";
import type { AgendaClassSession } from "@/components/agenda/class-session-blocks";
import type {
  AgendaClientOption,
  AgendaServiceOption,
} from "@/components/agenda/NewAppointmentDialog";
import { useAgendaClock } from "@/components/agenda/useAgendaClock";
import { Button } from "@/components/ui/button";
import type {
  AgendaAppointment,
  AgendaProfessional,
  TimeRange,
} from "@/types/agenda";

// Intervalo de 30 minutos mais baixo que o do dia (48 px): a semana é a visão
// geral, com mais horas na tela e blocos menores.
const WEEK_SLOT_HEIGHT = 36;

/** Um dia da semana, pronto para a coluna (horários no fuso da empresa). */
export type AgendaWeekColumn = {
  date: string;
  appointments: AgendaAppointment[];
  classSessions: AgendaClassSession[];
  unavailable: TimeRange[];
  breaks: TimeRange[];
  blocked: TimeRange[];
};

type AgendaWeekViewProps = {
  /** Dia da URL (está na semana); é o dia que a visão do dia abre. */
  date: string;
  weekLabel: string;
  professionals: AgendaProfessional[];
  /** O profissional da semana. */
  professionalId: string;
  columns: AgendaWeekColumn[];
  range: GridRange;
  /** Fora do expediente na semana toda: diz a abertura mais cedo. */
  opening: TimeRange[];
  timeZone: string;
  serverNow: number;
  services: AgendaServiceOption[];
  clients: AgendaClientOption[];
};

/**
 * Barra, grade de 7 dias e diálogos da semana de um profissional. A troca de
 * profissional vai para a URL (o servidor busca a semana dele); os diálogos
 * são os mesmos do dia, abertos com o dia da coluna clicada.
 */
export function AgendaWeekView({
  date,
  weekLabel,
  professionals,
  professionalId,
  columns,
  range,
  opening,
  timeZone,
  serverNow,
  services,
  clients,
}: AgendaWeekViewProps) {
  const router = useRouter();
  const { today, nowTime, nowMinutes } = useAgendaClock(timeZone, serverNow);
  const dialogs = useAgendaDialogs();
  const scrollRef = useRef<HTMLDivElement>(null);
  const days = columns.map((column) => column.date);
  const allAppointments = columns.flatMap((column) => column.appointments);

  // Onde a grade abre: perto de agora (semana atual) ou no primeiro
  // atendimento da semana, pelo horário; sem nenhum, na abertura mais cedo.
  const startMinute = initialGridMinute({
    range,
    nowMinutes: days.includes(today) ? nowMinutes : null,
    starts: columns.flatMap((column) => [
      ...column.appointments
        .filter((item) => item.classSession === null)
        .filter((item) => item.status !== "CANCELLED")
        .map((item) => item.start),
      ...column.classSessions
        .filter((session) => session.cancelledAt === null)
        .map((session) => session.start),
    ]),
    unavailable: opening,
  });

  // Só ao trocar de semana ou de profissional: os 60 s de atualização não rolam.
  const scrollKey = `${days[0]}-${professionalId}`;
  useEffect(() => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTop =
      ((startMinute - range.start) * WEEK_SLOT_HEIGHT) / SLOT_MINUTES;
    // Só pelo scrollKey: rolar a cada renderização tiraria o usuário do lugar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrollKey]);

  // Botões da barra: o dia de hoje, se está na semana; senão, a segunda (o
  // diálogo não deixa escolher dia passado).
  const defaultDay = days.includes(today) ? today : days[0];

  return (
    <>
      <AgendaToolbar
        mode="semana"
        date={date}
        dateLabel={weekLabel}
        professionals={professionals}
        filterId={professionalId}
        filterLabel="Profissional da semana"
        onFilterChange={(id) => router.push(agendaHref(date, id, "semana"))}
        viewSwitch={
          <AgendaViewSwitch
            view="semana"
            hrefs={{
              dia: agendaHref(date, professionalId, "dia"),
              semana: agendaHref(date, professionalId, "semana"),
            }}
          />
        }
        onNewAppointment={() =>
          dialogs.create({
            date: defaultDay,
            professionalId,
            time: null,
            overbooking: false,
          })
        }
        onOverbooking={() =>
          dialogs.create({
            date: defaultDay,
            professionalId,
            time: null,
            overbooking: true,
          })
        }
      />

      {/* No celular a agenda é sempre do dia (a semana não cabe na tela). */}
      <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-card border border-border bg-card p-8 text-center text-sm text-muted-foreground md:hidden">
        A agenda da semana é para telas maiores.
        <Button asChild className="w-full">
          <Link
            href={agendaHref(date, null, "dia")}
            onClick={() => rememberAgendaView("dia")}
          >
            <CalendarDays aria-hidden="true" />
            Ver o dia
          </Link>
        </Button>
      </div>

      <div
        ref={scrollRef}
        className="min-h-0 flex-1 overflow-auto rounded-card border border-border bg-card max-md:hidden"
      >
        <div className="grid min-w-max grid-cols-[4rem_repeat(7,minmax(8rem,1fr))]">
          <div className="sticky top-0 left-0 z-30 border-b border-border bg-card" />
          {columns.map((column) => {
            const { weekDay, day } = weekDayHeader(column.date);
            const isToday = column.date === today;
            const count = column.appointments.filter(
              (item) => item.status !== "CANCELLED",
            ).length;
            return (
              // O cabeçalho do dia leva à visão do dia, com o profissional.
              <Link
                key={column.date}
                href={agendaHref(column.date, professionalId, "dia")}
                aria-current={isToday ? "date" : undefined}
                className="sticky top-0 z-20 border-b border-l border-border bg-card px-3 py-2 transition-colors hover:bg-muted"
              >
                <p
                  className={`text-sm font-semibold tabular-nums ${
                    isToday ? "text-brand" : ""
                  }`}
                >
                  {weekDay} {day}
                  {isToday && <span className="sr-only"> (hoje)</span>}
                </p>
                <p className="text-xs text-muted-foreground">
                  {count} {count === 1 ? "agendamento" : "agendamentos"}
                </p>
              </Link>
            );
          })}

          <AgendaTimeLabels range={range} slotHeight={WEEK_SLOT_HEIGHT} />

          {columns.map((column) => {
            const { weekDay, day } = weekDayHeader(column.date);
            const context = `em ${weekDay} ${day}`;
            return (
              <AgendaColumn
                key={column.date}
                professionalId={professionalId}
                appointments={column.appointments}
                classSessions={column.classSessions}
                range={range}
                slotHeight={WEEK_SLOT_HEIGHT}
                unavailable={column.unavailable}
                breaks={column.breaks}
                blocked={column.blocked}
                // Não se agenda no passado: dias passados inteiros, ou hoje até agora.
                pastMinutes={
                  column.date < today
                    ? 24 * 60
                    : column.date === today
                      ? nowMinutes
                      : 0
                }
                now={column.date === today ? nowTime : null}
                nowDot
                slotContext={{ with: context, for: context }}
                compact
                onSlotSelect={(time) =>
                  dialogs.create({
                    date: column.date,
                    professionalId,
                    time,
                    overbooking: false,
                  })
                }
                onSlotPast={() =>
                  toast.info("Não é possível agendar em horário que já passou.")
                }
                onSlotOverbooking={(time) =>
                  dialogs.create({
                    date: column.date,
                    professionalId,
                    time,
                    overbooking: true,
                  })
                }
                onAppointmentSelect={(appointment) =>
                  dialogs.view(column.date, appointment)
                }
                onClassSessionSelect={(session) =>
                  dialogs.openClassSession(column.date, session)
                }
              />
            );
          })}
        </div>
      </div>

      <AgendaDialogs
        controller={dialogs}
        // Todos os profissionais, como no dia: o da semana só vem preenchido.
        professionals={professionals}
        services={services}
        clients={clients}
        appointments={allAppointments}
        timeZone={timeZone}
        today={today}
        nowTime={nowTime}
        nowMinutes={nowMinutes}
      />
    </>
  );
}
