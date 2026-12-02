import { CalendarClock, Plus } from "lucide-react";
import { AppointmentBlock } from "@/components/agenda/AppointmentBlock";
import { ClassSessionBlock } from "@/components/agenda/ClassSessionBlock";
import {
  classSessionKey,
  type AgendaClassSession,
} from "@/components/agenda/class-session-blocks";
import { layoutLanes } from "@/components/agenda/block-lanes";
import { visibleAppointments } from "@/components/agenda/visible-appointments";
import type { GridRange } from "@/components/agenda/agenda-range";
import type { AgendaAppointment, TimeRange } from "@/types/agenda";
import { minutesToTime, timeToMinutes } from "@/utils/time";

/** Cada linha da grade é um intervalo de 30 minutos. */
export const SLOT_MINUTES = 30;
/** Altura do intervalo na grade do dia; a semana usa uma menor. */
export const DAY_SLOT_HEIGHT = 48;

// "closed": fora das janelas de atendimento (inclui o intervalo entre janelas):
// só aceita encaixe.
type SlotState = "free" | "past" | "closed" | "blocked" | "occupied";

/** Os horários de início dos intervalos da grade, em minutos. */
export function gridSlots(range: GridRange): number[] {
  return Array.from(
    { length: Math.ceil((range.end - range.start) / SLOT_MINUTES) },
    (_, index) => range.start + index * SLOT_MINUTES,
  );
}

/** Coluna fixa à esquerda com os horários (inteiros em destaque). */
export function AgendaTimeLabels({
  range,
  slotHeight,
}: {
  range: GridRange;
  slotHeight: number;
}) {
  const pxPerMinute = slotHeight / SLOT_MINUTES;
  return (
    <div
      className="sticky left-0 z-20 bg-card"
      style={{ height: (range.end - range.start) * pxPerMinute }}
    >
      {gridSlots(range).map((slot) => (
        <div key={slot} className="relative" style={{ height: slotHeight }}>
          <time
            className={`absolute top-1 right-2 text-xs tabular-nums ${
              slot % 60 === 0 ? "text-foreground" : "text-muted-foreground"
            }`}
          >
            {minutesToTime(slot)}
          </time>
        </div>
      ))}
    </div>
  );
}

type AgendaColumnProps = {
  /** Dono da coluna: os blocos e o "ocupado" são só os dele. */
  professionalId: string;
  /** Agendamentos do dia da coluna (de qualquer profissional; a coluna filtra). */
  appointments: AgendaAppointment[];
  /** Sessões de turma do dia da coluna. */
  classSessions: AgendaClassSession[];
  range: GridRange;
  slotHeight: number;
  /** Trechos fora do expediente, hachurados. */
  unavailable: TimeRange[];
  /** Intervalos entre janelas de atendimento (almoço), em cinza. */
  breaks: TimeRange[];
  /** Horários bloqueados na agenda: hachurados, com "Agenda bloqueada"; só encaixe. */
  blocked: TimeRange[];
  /** Minutos do dia antes dos quais já passou (não se agenda no passado). */
  pastMinutes: number;
  /** "HH:mm" de agora, quando a coluna é de hoje; nulo nos outros dias. */
  now: string | null;
  /** A bolinha da linha do "agora" sai só numa coluna (a primeira visível). */
  nowDot: boolean;
  /**
   * Complementos dos rótulos para leitor de tela: "com Camila" e "para
   * Camila" no dia; "na segunda, 07/12" na semana.
   */
  slotContext: { with: string; for: string };
  /** Situação só pelo ícone nos blocos (colunas estreitas da semana). */
  compact?: boolean;
  onSlotSelect?: (time: string) => void;
  onSlotPast?: () => void;
  onSlotOverbooking?: (time: string) => void;
  onAppointmentSelect?: (appointment: AgendaAppointment) => void;
  onClassSessionSelect?: (session: AgendaClassSession) => void;
  className?: string;
};

/**
 * Uma coluna da grade da agenda: intervalos clicáveis (agendar, encaixar ou
 * "já passou"), sombreados de fora do expediente, intervalo e bloqueio, os
 * blocos de um profissional e a linha do "agora". A grade do dia tem uma por
 * profissional; a da semana, uma por dia.
 */
export function AgendaColumn({
  professionalId,
  appointments,
  classSessions: sessions,
  range,
  slotHeight,
  unavailable,
  breaks,
  blocked,
  pastMinutes,
  now,
  nowDot,
  slotContext,
  compact,
  onSlotSelect,
  onSlotPast,
  onSlotOverbooking,
  onAppointmentSelect,
  onClassSessionSelect,
  className,
}: AgendaColumnProps) {
  const pxPerMinute = slotHeight / SLOT_MINUTES;
  const gridHeight = (range.end - range.start) * pxPerMinute;

  // Posição vertical de um horário na grade.
  function toPixels(time: string): number {
    return (timeToMinutes(time) - range.start) * pxPerMinute;
  }

  // Situação de um intervalo: livre, já passou, fora do funcionamento ou
  // ocupado (se sobrepõe a um agendamento; cancelados liberam o horário).
  function slotState(slot: number): SlotState {
    const end = slot + SLOT_MINUTES;
    if (slot < pastMinutes) return "past";
    const overlaps = (gap: TimeRange) =>
      timeToMinutes(gap.start) < end && timeToMinutes(gap.end) > slot;
    // Bloqueado na agenda: como fora do funcionamento, só encaixe.
    if (blocked.some(overlaps)) return "blocked";
    // Fora de qualquer janela (inclusive o intervalo entre janelas): encaixe.
    if (unavailable.some(overlaps) || breaks.some(overlaps)) return "closed";
    const occupied = appointments.some(
      (appointment) =>
        appointment.professionalId === professionalId &&
        appointment.status !== "CANCELLED" &&
        timeToMinutes(appointment.start) < end &&
        timeToMinutes(appointment.end) > slot,
    );
    return occupied ? "occupied" : "free";
  }

  // Os alunos de uma turma viram um bloco só, por sessão (class-session-blocks).
  const singles = appointments.filter(
    (appointment) => appointment.classSession === null,
  );
  const shownAppointments = visibleAppointments(
    singles,
    sessions,
    professionalId,
  );
  const shownSessions = sessions.filter(
    (session) => session.professionalId === professionalId,
  );
  // Blocos que se sobrepõem dividem a largura da coluna, cada um com o seu clique.
  const lanes = layoutLanes([
    ...shownAppointments.map((a) => ({ key: `a-${a.id}`, range: a })),
    ...shownSessions.map((s) => ({
      key: `s-${classSessionKey(s)}`,
      range: s,
    })),
  ]);

  const nowMinutes = now === null ? null : timeToMinutes(now);
  const showNow =
    nowMinutes !== null && nowMinutes >= range.start && nowMinutes <= range.end;

  return (
    <div
      className={`relative border-l border-border ${className ?? ""}`}
      style={{ height: gridHeight }}
    >
      {gridSlots(range).map((slot) => {
        const line = `border-t border-border ${
          slot % 60 === 0 ? "" : "border-dashed"
        }`;
        const time = minutesToTime(slot);
        const state = slotState(slot);

        if (!onSlotSelect || state === "occupied") {
          return (
            <div key={slot} className={line} style={{ height: slotHeight }} />
          );
        }

        // Passou: o clique explica que não dá para agendar.
        if (state === "past") {
          return (
            <button
              key={slot}
              type="button"
              onClick={() => onSlotPast?.()}
              aria-label={`${time} já passou ${slotContext.for}`}
              className={`block w-full cursor-not-allowed ${line}`}
              style={{ height: slotHeight }}
            />
          );
        }

        // Fora do funcionamento: só encaixe. O botão fica acima do
        // sombreado (z-[1]) para o destaque do mouse aparecer.
        if (state === "closed" || state === "blocked") {
          return (
            <button
              key={slot}
              type="button"
              onClick={() => onSlotOverbooking?.(time)}
              aria-label={`Encaixar às ${time} ${slotContext.with}, ${state === "blocked" ? "horário bloqueado" : "fora do horário de funcionamento"}`}
              className={`relative z-[1] flex w-full cursor-pointer items-center justify-center text-xs text-transparent transition-colors hover:bg-muted hover:text-foreground focus-visible:bg-muted focus-visible:text-foreground ${line}`}
              style={{ height: slotHeight }}
            >
              <CalendarClock className="mr-1 size-3.5" aria-hidden="true" />
              Encaixar às {time}
            </button>
          );
        }

        // Intervalo livre: clicável, com o "+" aparecendo ao passar o mouse.
        return (
          <button
            key={slot}
            type="button"
            onClick={() => onSlotSelect(time)}
            aria-label={`Agendar às ${time} ${slotContext.with}`}
            className={`group/slot flex w-full cursor-pointer items-center justify-center text-xs text-transparent transition-colors hover:bg-brand/10 hover:text-brand focus-visible:bg-brand/10 focus-visible:text-brand ${line}`}
            style={{ height: slotHeight }}
          >
            <Plus className="mr-1 size-3.5" aria-hidden="true" />
            Agendar às {time}
          </button>
        );
      })}

      {unavailable.map((area) => (
        <div
          key={area.start}
          className="pointer-events-none absolute inset-x-0 bg-unavailable"
          style={{
            top: toPixels(area.start),
            height: toPixels(area.end) - toPixels(area.start),
          }}
          aria-hidden="true"
        />
      ))}

      {/* Bloqueado na agenda: a hachura do fora do expediente, com o nome. */}
      {blocked.map((area) => (
        <div
          key={`blocked-${area.start}`}
          className="pointer-events-none absolute inset-x-0 flex items-start justify-center border-y border-border bg-unavailable pt-1 text-xs font-medium text-muted-foreground"
          style={{
            top: toPixels(area.start),
            height: toPixels(area.end) - toPixels(area.start),
          }}
        >
          <span className="rounded-control bg-card px-1.5">
            Agenda bloqueada
          </span>
        </div>
      ))}

      {/* Intervalo entre janelas (almoço): área cinza, sem agendamento. */}
      {breaks.map((gap) => (
        <div
          key={gap.start}
          className="pointer-events-none absolute inset-x-0 flex items-center justify-center border-y border-border bg-muted text-xs font-medium text-muted-foreground"
          style={{
            top: toPixels(gap.start),
            height: toPixels(gap.end) - toPixels(gap.start),
          }}
        >
          Intervalo
        </div>
      ))}

      {shownAppointments.map((appointment) => (
        <AppointmentBlock
          key={appointment.id}
          appointment={appointment}
          onSelect={onAppointmentSelect}
          lane={lanes.get(`a-${appointment.id}`)}
          compact={compact}
          top={toPixels(appointment.start)}
          height={toPixels(appointment.end) - toPixels(appointment.start)}
        />
      ))}
      {shownSessions.map((session) => (
        <ClassSessionBlock
          key={classSessionKey(session)}
          session={session}
          onSelect={onClassSessionSelect}
          lane={lanes.get(`s-${classSessionKey(session)}`)}
          top={toPixels(session.start)}
          height={toPixels(session.end) - toPixels(session.start)}
        />
      ))}

      {showNow && (
        <div
          className="pointer-events-none absolute inset-x-0 z-10 h-px bg-brand"
          style={{ top: toPixels(now as string) }}
          aria-hidden="true"
        >
          {/* Uma bolinha só: na primeira coluna; no celular, na visível. */}
          <span
            className={`absolute -top-1 -left-1 size-2 rounded-full bg-brand ${
              nowDot ? "" : "md:hidden"
            }`}
          />
        </div>
      )}
    </div>
  );
}
