import type { AppointmentStatus } from "@/types/appointment";
import type { WeekDay } from "@/types/business-hour";
import type { PaymentStatus } from "@/types/payment";

// Espelha as respostas de /clubs, /club-subscriptions, /club-overview e
// /club-settings do backend. Os valores em dinheiro chegam como texto (Decimal, ex.: "150.00") e
// as datas sem horário, como "aaaa-mm-dd".

/** Mensal sem prazo, ou N meses pagos de uma vez. */
export type ClubBilling = "MONTHLY" | "UPFRONT";
/** Semana: de segunda a domingo. Mês: a partir do dia da entrada do cliente. */
export type ClubBenefitPeriod = "WEEK" | "MONTH";

export type ClubBenefit = {
  id: string;
  allServices: boolean;
  /** Vazio quando vale para todos os serviços. */
  services: { id: string; name: string }[];
  /** Nulo = à vontade. */
  quantity: number | null;
  period: ClubBenefitPeriod;
};

export type ClubPrice = {
  id: string;
  billing: ClubBilling;
  /** 1 no mensal; de 2 a 24 no adiantado. */
  months: number;
  monthlyPrice: string;
};

export type Club = {
  id: string;
  name: string;
  description: string | null;
  weekDays: WeekDay[];
  commissionPercent: string;
  showInApp: boolean;
  isActive: boolean;
  activeSubscribers: number;
  benefits: ClubBenefit[];
  prices: ClubPrice[];
};

/** Corpo de POST /clubs (e, parcial, de PATCH /clubs/:id). */
export type ClubInput = {
  name: string;
  description: string | null;
  weekDays: WeekDay[];
  commissionPercent: number;
  showInApp: boolean;
  benefits: {
    allServices: boolean;
    serviceIds: string[];
    quantity: number | null;
    period: ClubBenefitPeriod;
  }[];
  prices: { billing: ClubBilling; months: number; monthlyPrice: number }[];
};

export type ClubUpdateInput = Partial<ClubInput> & {
  isActive?: boolean;
  /** Também para quem já assina, a partir da próxima renovação de cada um. */
  applyToCurrent?: boolean;
};

export type ClubSubscriptionStatus =
  /** Em dia. */
  | "ACTIVE"
  /** Mensalidade vencida, ainda na tolerância. */
  | "LATE"
  | "SUSPENDED"
  /** Adiantado sem a baixa: ainda não começou. */
  | "AWAITING_PAYMENT"
  /** Cancelada, ainda em uso. */
  | "ENDING"
  | "ENDED";

export type ClubBenefitBalance = {
  benefitId: string;
  /** Nomes dos serviços do benefício. */
  label: string;
  /** Nulo = à vontade. */
  quantity: number | null;
  used: number;
  scheduled: number;
  remaining: number | null;
  period: ClubBenefitPeriod;
  periodEnd: string;
};

export type ClubSubscription = {
  id: string;
  client: { id: string; name: string; photoUrl: string | null };
  club: { id: string; name: string };
  billing: ClubBilling;
  months: number;
  monthlyPrice: string;
  weekDays: WeekDay[];
  status: ClubSubscriptionStatus;
  startDate: string;
  endDate: string | null;
  renewsOn: string | null;
  suspendedSince: string | null;
  /** Suspensa há 30 dias sem pagamento. */
  suggestCancel: boolean;
  /** Adiantado a 15 dias ou menos do fim, sem renovação marcada. */
  endsSoon: boolean;
  pendingChange: { clubName: string; validFrom: string } | null;
  openPayment: {
    id: string;
    amount: string;
    /** Nulo no adiantado que aguarda o pagamento: não tem vencimento. */
    dueDate: string | null;
    isOverdue: boolean;
  } | null;
  balances: ClubBenefitBalance[];
};

/** Horário já marcado que o clube cobre (GET …/eligible-appointments). */
export type EligibleAppointment = {
  id: string;
  /** Instante em UTC. */
  startAt: string;
  service: { id: string; name: string };
  professional: { id: string; name: string };
};

export type ClubSubscriptionInput = {
  clientId: string;
  clubId: string;
  priceId: string;
  startDate: string;
  /** Horários já marcados que passam para o clube. */
  appointmentIds: string[];
};

export type ClubChangeInput = {
  clubId: string;
  priceId: string;
  when: "RENEWAL" | "NOW";
};

/** Horário marcado pelo clube que deixa de estar coberto. */
export type UncoveredAppointment = {
  id: string;
  startAt: string;
  serviceName: string;
};

/** Prévia da troca (não grava nada). */
export type ClubChangePreview = {
  startsOn: string;
  uncoveredAppointments: UncoveredAppointment[];
};

/** Prévia do cancelamento: aqui, sem devolução; em `refund`, com devolução. */
export type ClubCancelPreview = {
  lastDay: string;
  uncoveredAppointments: UncoveredAppointment[];
  /** Só no adiantado; com devolução, a assinatura termina antes. */
  refund: {
    paid: string;
    monthsUsed: number;
    fullMonthlyPrice: string;
    suggested: string;
    lastDay: string;
    uncoveredAppointments: UncoveredAppointment[];
  } | null;
};

export type ClubCancelInput = {
  /** Nulo = sem devolução. */
  refundAmount: number | null;
  /** Obrigatório quando há devolução. */
  paymentMethodId?: string;
};

export type ClubSettings = { toleranceDays: number };

/** O que se decidiu ao agendar um assinante. */
export type ClubBookingChoice = "USE" | "CHARGE" | "RELEASE";

/** O clube do cliente, para a faixa da agenda. */
export type ClubMember = { clubName: string; status: ClubSubscriptionStatus };

/** O clube cobre este agendamento? Alimenta o ClubBookingDialog. */
export type ClubCoverage = {
  subscriptionId: string;
  clubName: string;
  covered: boolean;
  /** Por que não cobre; nulo quando cobre. */
  reason:
    | "DAY"
    | "NO_BALANCE"
    | "SERVICE"
    | "SUSPENDED"
    | "NOT_STARTED"
    | "ENDED"
    | null;
  weekDays: WeekDay[];
  balance: ClubBenefitBalance | null;
  /** Preço do serviço para cobrar à parte; nulo = serviço sem preço. */
  price: string | null;
};

type CountAndAmount = { count: number; amount: string };

/** Os números do Clube (GET /club-overview). */
export type ClubOverview = {
  period: {
    /** Começaram a usar no período. */
    newSubscribers: number;
    cancelled: number;
    /** Mensalidades e adiantados recebidos. */
    received: string;
    visits: number;
    /** Nulo sem assinante no período. */
    visitsPerSubscriber: number | null;
  };
  /** A situação de agora, qualquer que seja o período. */
  today: {
    subscribers: Record<Exclude<ClubSubscriptionStatus, "ENDED">, number>;
    /** Em aberto e ainda não vencido. */
    receivable: CountAndAmount;
    overdue: CountAndAmount;
    /** Total de GET /club-overview/away. */
    away: number;
  };
  /** Sempre os últimos 30 dias. Maior uso primeiro. */
  usage: { from: string; to: string; clubs: ClubUsageByClub[] };
};

export type ClubUsageByClub = {
  clubId: string;
  clubName: string;
  subscribers: number;
  /** Um mês de cada assinante com o mês pago (no adiantado, o valor de um mês). */
  paid: string;
  visits: number;
  /** As visitas pelo preço normal de hoje. */
  regularValue: string;
  /** De serviço sem preço: ficam fora de `regularValue`. */
  visitsWithoutPrice: number;
  commissions: string;
  commissionsAbovePaid: boolean;
};

/** Assinante sem vir há 30 dias ou mais (GET /club-overview/away). */
export type ClubAwayMember = {
  subscriptionId: string;
  client: {
    id: string;
    name: string;
    photoUrl: string | null;
    phone: string | null;
  };
  clubName: string;
  /** Nulo = nunca veio. */
  lastVisitAt: string | null;
  /** Desde a última visita, ou desde a entrada. */
  daysAway: number;
};

/** O clube no histórico do cliente (GET /club-subscriptions/client/:id). */
export type ClientClub = {
  /** A mais recente, aberta ou encerrada; nulo = nunca assinou. */
  subscription: ClubSubscription | null;
  /** Soma todas as assinaturas que o cliente já teve. */
  attendance: {
    visits: number;
    noShows: number;
    /** Liberados sem cobrar. */
    released: number;
    /** Entre visitas em dias diferentes; nulo com menos de duas. */
    averageIntervalDays: number | null;
    lastVisitAt: string | null;
    /** Os últimos 6 meses ("aaaa-mm"), do mais antigo ao atual. */
    byMonth: { month: string; visits: number }[];
  };
};

/** Atendimento marcado pelo clube (os cancelados não vêm). */
export type ClientClubVisit = {
  appointmentId: string;
  startAt: string;
  status: Exclude<AppointmentStatus, "CANCELLED">;
  service: { id: string; name: string };
  professional: { id: string; name: string };
  /** Quem liberou sem cobrar. */
  releasedBy: { id: string; name: string } | null;
  /** Falta que o administrador escolheu não descontar. */
  returnedAt: string | null;
};

export type ClientClubPayment = {
  id: string;
  clubName: string;
  billing: ClubBilling;
  months: number;
  amount: string;
  status: PaymentStatus;
  dueDate: string | null;
  paidAt: string | null;
  /** Mês ou prazo coberto; nulo no adiantado que ainda não começou. */
  periodStart: string | null;
  periodEnd: string | null;
};
