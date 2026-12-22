import type {
  AppointmentClub,
  AppointmentCancelReason,
  AppointmentClassSession,
  AppointmentStatus,
} from "@/types/appointment";

/** Intervalo do dia, em "HH:mm". */
export type TimeRange = {
  start: string;
  end: string;
};

/** Profissional como a agenda o exibe (uma coluna da grade). */
export type AgendaProfessional = {
  id: string;
  name: string;
};

/** Agendamento como a agenda o exibe, com os horários já no fuso da empresa. */
export type AgendaAppointment = {
  id: string;
  professionalId: string;
  clientId: string;
  serviceId: string;
  /** "HH:mm" */
  start: string;
  /** "HH:mm"; "24:00" quando o atendimento vai até o fim do dia. */
  end: string;
  clientName: string;
  clientPhotoUrl: string | null;
  professionalName: string;
  serviceName: string;
  serviceColor: string;
  /** Duração do serviço, em minutos. */
  durationMinutes: number;
  note: string | null;
  status: AppointmentStatus;
  /**
   * Encaixe: agendamento marcado fora do horário de funcionamento (campo
   * `overBooking` da API).
   */
  overbooking: boolean;
  /** Marcado pelo cliente, no portal (campo `source` da API). */
  fromPortal?: boolean;
  /** Recorrência de origem (nulo no agendamento avulso). */
  recurrence: { id: string; clientPlanId: string | null } | null;
  /** O pagamento já foi recebido: a falta não se marca (não há reembolso). */
  paid: boolean;
  /** Atendimento pelo clube (ausente ou nulo nos demais). */
  club?: AppointmentClub | null;
  /** Sessão de turma: os agendamentos dela aparecem num bloco só. */
  classSession: AppointmentClassSession | null;
  /** Aula cancelada pela clínica na turma (sessão cancelada ou saída). */
  cancelReason: AppointmentCancelReason | null;
};
