"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";
import {
  canCancelAppointment,
  canMarkNoShow,
  hasStarted,
} from "@/components/agenda/appointment-rules";
import { AppointmentDetailsDialog } from "@/components/agenda/AppointmentDetailsDialog";
import type { AgendaClassSession } from "@/components/agenda/class-session-blocks";
import { ClassSessionDialog } from "@/components/agenda/ClassSessionDialog";
import { ConvertToClassDialog } from "@/components/agenda/ConvertToClassDialog";
import {
  NewAppointmentDialog,
  type AgendaClientOption,
  type AgendaServiceOption,
} from "@/components/agenda/NewAppointmentDialog";
import { RescheduleAppointmentDialog } from "@/components/agenda/RescheduleAppointmentDialog";
import { ClientPlanDialog } from "@/components/client-plans/ClientPlanDialog";
import { RecurrenceSessionsDialog } from "@/components/recurrences/RecurrenceSessionsDialog";
import type { AgendaAppointment, AgendaProfessional } from "@/types/agenda";

// Cada abertura guarda o dia do que foi clicado: no dia ele é sempre o mesmo,
// na semana muda de coluna para coluna. As regras (cancelar, falta, "já
// começou") e os diálogos dependem desse dia.
type OnDay<T> = { date: string } & T;

// Novo agendamento: aberto pelo botão (sem preenchimento), por um intervalo
// livre ou pelo "Encaixar horário" (fora do funcionamento).
type CreatingState = OnDay<{
  professionalId: string | null;
  time: string | null;
  overbooking: boolean;
}>;

/**
 * Estado dos diálogos da agenda (só estado de tela). A visão (dia ou semana)
 * abre por aqui; o <AgendaDialogs> desenha.
 */
export function useAgendaDialogs(
  /** Detalhes já abertos ao montar (ex.: vindo da busca por cliente). */
  initialViewing: OnDay<{ appointment: AgendaAppointment }> | null = null,
) {
  const [creating, setCreating] = useState<CreatingState | null>(null);
  const [viewing, setViewing] = useState<OnDay<{
    appointment: AgendaAppointment;
  }> | null>(initialViewing);
  // Agendamento em alteração (o dialog de novo agendamento em modo de edição).
  const [editing, setEditing] = useState<OnDay<{
    appointment: AgendaAppointment;
  }> | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  // Recorrência cujas sessões estão abertas em diálogo ("Ver sessões").
  const [sessionsOf, setSessionsOf] = useState<string | null>(null);
  // Contratação aberta em diálogo ("Ver contratação" na sessão de pacote).
  const [clientPlanOf, setClientPlanOf] = useState<string | null>(null);
  // Sessão de recorrência em remanejamento.
  const [rescheduling, setRescheduling] = useState<OnDay<{
    appointment: AgendaAppointment;
  }> | null>(null);
  // Sessão de turma aberta em diálogo (vagas e alunos).
  const [classSession, setClassSession] = useState<OnDay<{
    session: AgendaClassSession;
  }> | null>(null);
  // Agendamento que está virando turma (o diálogo pede as vagas).
  const [converting, setConverting] = useState<OnDay<{
    appointment: AgendaAppointment;
  }> | null>(null);

  return {
    state: {
      creating,
      viewing,
      editing,
      editOpen,
      sessionsOf,
      clientPlanOf,
      rescheduling,
      classSession,
      converting,
    },
    set: {
      setCreating,
      setViewing,
      setEditing,
      setEditOpen,
      setSessionsOf,
      setClientPlanOf,
      setRescheduling,
      setClassSession,
      setConverting,
    },
    /** Novo agendamento (ou encaixe), com o que já se sabe preenchido. */
    create: (opening: CreatingState) => setCreating(opening),
    /** Detalhes de um agendamento do dia `date`. */
    view: (date: string, appointment: AgendaAppointment) =>
      setViewing({ date, appointment }),
    /** Sessão de turma (vagas e alunos) do dia `date`. */
    openClassSession: (date: string, session: AgendaClassSession) =>
      setClassSession({ date, session }),
  };
}

export type AgendaDialogsController = ReturnType<typeof useAgendaDialogs>;

type AgendaDialogsProps = {
  controller: AgendaDialogsController;
  professionals: AgendaProfessional[];
  services: AgendaServiceOption[];
  clients: AgendaClientOption[];
  /** Agendamentos exibidos: o aluno da sessão abre o dele. */
  appointments: AgendaAppointment[];
  timeZone: string;
  /** Relógio da agenda (useAgendaClock). */
  today: string;
  nowTime: string;
  nowMinutes: number;
};

/** Os diálogos da agenda, os mesmos na visão do dia e na da semana. */
export function AgendaDialogs({
  controller,
  professionals,
  services,
  clients,
  appointments,
  timeZone,
  today,
  nowTime,
  nowMinutes,
}: AgendaDialogsProps) {
  const { state, set } = controller;
  const { setRescheduling } = set;
  // Estável: o diálogo de remanejar o usa como dependência de um efeito.
  // O setter é estável; ele entra nas dependências só para o React Compiler.
  const closeReschedule = useCallback(
    () => setRescheduling(null),
    [setRescheduling],
  );

  const viewingDate = state.viewing?.date ?? today;

  // Vira turma: ainda não começou, serviço que aceita turma e fora de turma.
  function canConvertToClass(appointment: AgendaAppointment): boolean {
    return (
      canCancelAppointment(appointment, viewingDate, today, nowMinutes) &&
      appointment.classSession === null &&
      services.some(
        (service) =>
          service.id === appointment.serviceId && service.allowsClasses,
      )
    );
  }

  // O aluno da sessão abre o diálogo do agendamento dele (falta, cancelar).
  function openParticipant(appointmentId: string) {
    const appointment = appointments.find((item) => item.id === appointmentId);
    if (!appointment) {
      toast.info("Atualize a agenda para ver este agendamento.");
      return;
    }
    const date = state.classSession?.date ?? today;
    set.setClassSession(null);
    set.setViewing({ date, appointment });
  }

  return (
    <>
      <NewAppointmentDialog
        // Remonta o formulário a cada abertura, para os campos começarem limpos.
        key={`${state.creating?.date}-${state.creating?.professionalId}-${state.creating?.time}-${state.creating?.overbooking}`}
        open={state.creating !== null}
        onOpenChange={(open) => !open && set.setCreating(null)}
        professionals={professionals}
        services={services}
        clients={clients}
        date={state.creating?.date ?? today}
        today={today}
        initial={
          state.creating ?? {
            professionalId: null,
            time: null,
            overbooking: false,
          }
        }
      />

      {/* Alteração: o mesmo dialog, preenchido com o agendamento. */}
      <NewAppointmentDialog
        key={state.editing?.appointment.id ?? "editing"}
        open={state.editOpen}
        onOpenChange={set.setEditOpen}
        professionals={professionals}
        services={services}
        clients={clients}
        date={state.editing?.date ?? today}
        today={today}
        initial={{ professionalId: null, time: null, overbooking: false }}
        editing={state.editing?.appointment}
      />

      <AppointmentDetailsDialog
        appointment={state.viewing?.appointment ?? null}
        canCancel={(appointment) =>
          canCancelAppointment(appointment, viewingDate, today, nowMinutes)
        }
        canMarkNoShow={(appointment) =>
          canMarkNoShow(appointment, viewingDate, today, nowMinutes)
        }
        canConvertToClass={canConvertToClass}
        onConvertToClass={(appointment) => {
          set.setViewing(null);
          set.setConverting({ date: viewingDate, appointment });
        }}
        onEdit={(appointment) => {
          set.setViewing(null);
          set.setEditing({ date: viewingDate, appointment });
          set.setEditOpen(true);
        }}
        onViewSessions={(recurrenceId) => {
          set.setViewing(null);
          set.setSessionsOf(recurrenceId);
        }}
        onViewClientPlan={(clientPlanId) => {
          set.setViewing(null);
          set.setClientPlanOf(clientPlanId);
        }}
        onReschedule={(appointment) => {
          set.setViewing(null);
          set.setRescheduling({ date: viewingDate, appointment });
        }}
        onOpenChange={(open) => !open && set.setViewing(null)}
      />

      <ClassSessionDialog
        session={state.classSession?.session ?? null}
        date={state.classSession?.date ?? today}
        started={
          state.classSession !== null &&
          hasStarted(
            state.classSession.session.start,
            state.classSession.date,
            today,
            nowMinutes,
          )
        }
        clients={clients}
        onOpenAppointment={openParticipant}
        onOpenChange={(open) => !open && set.setClassSession(null)}
      />

      <ConvertToClassDialog
        appointment={state.converting?.appointment ?? null}
        onClose={() => set.setConverting(null)}
        onConverted={(appointment, session) => {
          const date = state.converting?.date ?? today;
          set.setConverting(null);
          // Abre a turma recém-criada, com o cliente do agendamento como aluno.
          set.setClassSession({
            date,
            session: {
              id: session.id,
              professionalId: appointment.professionalId,
              classGroupId: null,
              classGroupName: null,
              start: appointment.start,
              end: appointment.end,
              serviceName: appointment.serviceName,
              serviceColor: appointment.serviceColor,
              durationMinutes: appointment.durationMinutes,
              professionalName: appointment.professionalName,
              capacity: session.capacity,
              occupied: session.occupied,
              members: [appointment],
              cancelledAt: null,
              cancellationNote: null,
            },
          });
        }}
      />

      <ClientPlanDialog
        clientPlanId={state.clientPlanOf}
        today={today}
        onViewSessions={(recurrenceId) => {
          set.setClientPlanOf(null);
          set.setSessionsOf(recurrenceId);
        }}
        onOpenChange={(open) => !open && set.setClientPlanOf(null)}
      />

      <RecurrenceSessionsDialog
        recurrenceId={state.sessionsOf}
        timeZone={timeZone}
        today={today}
        nowTime={nowTime}
        onOpenChange={(open) => !open && set.setSessionsOf(null)}
      />

      <RescheduleAppointmentDialog
        appointment={state.rescheduling?.appointment ?? null}
        date={state.rescheduling?.date ?? today}
        today={today}
        onClose={closeReschedule}
      />
    </>
  );
}
