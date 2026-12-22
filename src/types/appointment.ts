// Espelha a resposta de /appointments do backend.

/** Mesmos valores do enum AppointmentStatus do backend. */
export type AppointmentStatus =
  | "SCHEDULED"
  | "CONFIRMED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW";

/**
 * Mesmos valores do enum AppointmentCancelReason: cancelamento pela clínica na
 * turma (sessão cancelada ou saída do aluno). Nulo no cancelamento comum.
 */
export type AppointmentCancelReason = "CLASS_SESSION_CANCELLED" | "CLASS_LEFT";

/** Pessoa ligada ao agendamento (cliente ou profissional), só o que a agenda usa. */
export type AppointmentPerson = {
  id: string;
  name: string;
  photoUrl: string | null;
};

/** Serviço ligado ao agendamento, só o que a agenda usa. */
export type AppointmentService = {
  id: string;
  name: string;
  color: string | null;
  /** Em minutos. */
  duration: number;
};

export type AppointmentItem = {
  id: string;
  clientId: string;
  professionalId: string;
  serviceId: string;
  /** Início e fim em UTC (ISO 8601). */
  startAt: string;
  endAt: string;
  status: AppointmentStatus;
  /** Por que a clínica cancelou a aula de turma (nulo nos demais casos). */
  cancelReason: AppointmentCancelReason | null;
  /** Encaixe: marcado fora do horário de funcionamento (retrato do momento). */
  overBooking: boolean;
  /** Onde foi marcado: na clínica ou pelo cliente, no portal (API antiga: ausente). */
  source?: "CLINIC" | "PORTAL";
  note: string | null;
  client: AppointmentPerson;
  professional: AppointmentPerson;
  service: AppointmentService;
  /** Recorrência de origem (nulo no agendamento avulso); `clientPlanId` se for de pacote. */
  recurringAppointment: { id: string; clientPlanId: string | null } | null;
  /**
   * Situação do pagamento do agendamento (nulo quando não há: a sessão de pacote
   * não tem o seu). Só para a tela saber se já foi pago.
   */
  payment: {
    status: "PENDING" | "PAID" | "CANCELLED";
    deletedAt: string | null;
  } | null;
  /** Pelo clube: não gera cobrança (API antiga: ausente). */
  clubUsage?: AppointmentClub | null;
  /** Sessão de turma a que o agendamento pertence (nulo fora de turma). */
  classSession: AppointmentClassSession | null;
};

export type AppointmentClub = {
  /** Quem liberou fora da regra; nulo quando gastou crédito. */
  releasedById: string | null;
  /** Crédito da falta já devolvido. */
  returnedAt: string | null;
};

/** A sessão de turma, como vem no agendamento. */
export type AppointmentClassSession = {
  id: string;
  /** Turma fixa de origem (nulo na sessão avulsa, de agendamento que virou turma). */
  classGroupId: string | null;
  capacity: number;
  /** Sessão cancelada pela clínica (nulo enquanto vale). */
  cancelledAt: string | null;
};
