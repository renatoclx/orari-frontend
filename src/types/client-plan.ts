// Espelha a resposta de /client-plans do backend (com cliente, plano e agendas).
import type { RecurrenceDay } from "@/types/recurrence";

export type BillingType = "INTEGRAL" | "MONTHLY";

/** Situação da contratação (filtro da API e etiqueta da tela). */
export type ClientPlanStatus = "active" | "cancelled" | "ended" | "replaced";

/** Agenda de um serviço do plano (uma recorrência por serviço). */
export type ClientPlanSchedule = {
  /** Id da recorrência: os detalhes dela mostram as sessões. */
  id: string;
  isActive: boolean;
  service: { id: string; name: string; color: string | null; duration: number };
  professional: { id: string; name: string; photoUrl: string | null };
  days: RecurrenceDay[];
  /** Período da agenda (instante ISO da data): muda quando a agenda é alterada. */
  startDate?: string;
  endDate?: string | null;
  /** Turma em que a agenda está encaixada (nulo fora de turma). */
  classGroupId?: string | null;
  /** Agenda "a combinar": aulas por semana, sem dias fixos (nulo = dias fixos). */
  weeklyQuota?: number | null;
  /** A combinar: aulas da semana atual que já contam na cota (só na consulta). */
  weekUsed?: number | null;
};

export type ClientPlanItem = {
  id: string;
  billingType: BillingType;
  months: number;
  /** Datas de calendário, "aaaa-mm-dd". */
  startDate: string;
  endDate: string;
  firstDueDate: string | null;
  /** Valores congelados na contratação, em reais (texto decimal). */
  monthlyAmount: string;
  /** Desconto aplicado conforme a modalidade. */
  discountPercent: string;
  totalAmount: string;
  /** Instante do cancelamento (ISO); nulo enquanto não cancelada. */
  cancelledAt: string | null;
  /** Troca de plano: a contratação que substituiu esta (nulo sem troca). */
  replacedById?: string | null;
  client: { id: string; name: string; photoUrl: string | null };
  plan: { id: string; name: string };
  schedules: ClientPlanSchedule[];
  /** Andamento das sessões (só na consulta de uma contratação). */
  progress?: ClientPlanProgress;
};

/**
 * Sessões previstas (as não canceladas dos dias fixos e as aulas previstas da
 * agenda a combinar), realizadas, faltas e o início da próxima (ISO, ou nulo).
 */
export type ClientPlanProgress = {
  total: number;
  completed: number;
  noShows: number;
  nextAt: string | null;
};

/** Corpo de POST /client-plans. */
export type NewClientPlanInput = {
  clientId: string;
  planId: string;
  months: number;
  billingType: BillingType;
  startDate: string;
  firstDueDate?: string;
  schedules: {
    serviceId: string;
    professionalId: string;
    days: RecurrenceDay[];
    /** Turma fixa em que este serviço entra (os dias são horários dela). */
    classGroupId?: string;
    /** A combinar: sem dias; a clínica encaixa o aluno nas turmas, até a frequência. */
    flexible?: boolean;
  }[];
};
