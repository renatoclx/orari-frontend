import { WEEK_DAYS } from "@/components/recurrences/recurrence-schedule";
import type { WeekDay } from "@/types/business-hour";
import type {
  Club,
  ClubBenefit,
  ClubBenefitBalance,
  ClubPrice,
  ClubSubscription,
  ClubSubscriptionStatus,
} from "@/types/club";
import { formatPrice } from "@/utils/format";

/** "Flex" → "Clube Flex"; "Clube Flex" fica como está. */
export function clubTitle(name: string): string {
  return /^clube\b/i.test(name.trim()) ? name.trim() : `Clube ${name.trim()}`;
}

/** "2027-01-19" → "19/01" */
export function shortDate(value: string): string {
  const [, month, day] = value.slice(0, 10).split("-");
  return `${day}/${month}`;
}

/** ["a", "b", "c"] → "a, b e c" */
export function joinNames(names: string[]): string {
  if (names.length < 2) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} e ${names.at(-1)}`;
}

/**
 * Dias do clube por extenso: três ou mais seguidos viram "de segunda a quarta";
 * os demais são listados.
 */
export function weekDaysText(weekDays: WeekDay[]): string {
  const positions = WEEK_DAYS.flatMap((day, index) =>
    weekDays.includes(day.id) ? [index] : [],
  );
  if (positions.length === WEEK_DAYS.length) return "todos os dias";
  const names = positions.map((index) =>
    WEEK_DAYS[index].long.toLowerCase().replace("-feira", ""),
  );
  const last = positions.length - 1;
  const inARow = positions[last] - positions[0] === last;
  return positions.length >= 3 && inARow
    ? `de ${names[0]} a ${names[last]}`
    : joinNames(names);
}

/** "4 por mês", "1 por semana" ou "à vontade". */
export function quantityText(
  benefit: Pick<ClubBenefit, "quantity" | "period">,
): string {
  if (benefit.quantity === null) return "à vontade";
  return `${benefit.quantity} por ${benefit.period === "WEEK" ? "semana" : "mês"}`;
}

/** "Corte ou Barba: 4 por mês" (os serviços dividem a mesma quantidade). */
export function benefitText(
  benefit: Pick<
    ClubBenefit,
    "allServices" | "services" | "quantity" | "period"
  >,
): string {
  const names = benefit.services.map((service) => service.name);
  const services = benefit.allServices
    ? "Todos os serviços"
    : names.length < 2
      ? (names[0] ?? "")
      : `${names.slice(0, -1).join(", ")} ou ${names.at(-1)}`;
  return `${services}: ${quantityText(benefit)}`;
}

/** Total pago de uma vez no adiantado, em reais. */
export function upfrontTotal(
  price: Pick<ClubPrice, "months" | "monthlyPrice">,
): number {
  // Em centavos: multiplicar decimais direto acumula erro.
  return (price.months * Math.round(Number(price.monthlyPrice) * 100)) / 100;
}

/** "Mensal: R$ 170,00" ou "12 meses adiantado: R$ 1.800,00 (R$ 150,00 por mês)". */
export function priceText(
  price: Pick<ClubPrice, "billing" | "months" | "monthlyPrice">,
): string {
  const monthly = formatPrice(price.monthlyPrice);
  return price.billing === "MONTHLY"
    ? `Mensal: ${monthly}`
    : `${price.months} meses adiantado: ${formatPrice(upfrontTotal(price))} (${monthly} por mês)`;
}

export const periodName = (balance: Pick<ClubBenefitBalance, "period">) =>
  balance.period === "WEEK" ? "nesta semana" : "neste mês";

/** "3 de 4 até 19/01", "3 de 4 nesta semana" ou "à vontade". */
export function balanceText(balance: ClubBenefitBalance): string {
  if (balance.quantity === null || balance.remaining === null) {
    return "à vontade";
  }
  const until =
    balance.period === "WEEK"
      ? periodName(balance)
      : `até ${shortDate(balance.periodEnd)}`;
  return `${balance.remaining} de ${balance.quantity} ${until}`;
}

type StatusView = {
  label: string;
  variant: "success" | "secondary" | "destructive" | "outline";
  /** O que a situação quer dizer, para quem abre os detalhes. */
  description: string;
};

export const SUBSCRIPTION_STATUS: Record<ClubSubscriptionStatus, StatusView> = {
  ACTIVE: {
    label: "Ativa",
    variant: "success",
    description: "Pagamento em dia.",
  },
  LATE: {
    label: "Em atraso",
    variant: "secondary",
    description: "A mensalidade venceu, mas ainda dá para usar.",
  },
  SUSPENDED: {
    label: "Suspensa",
    variant: "destructive",
    description: "Volta quando você receber a mensalidade.",
  },
  AWAITING_PAYMENT: {
    label: "Aguardando pagamento",
    variant: "secondary",
    description: "Começa quando você receber o pagamento.",
  },
  ENDING: {
    label: "Cancelada, em uso",
    variant: "outline",
    description: "Dá para usar até o último dia.",
  },
  ENDED: {
    label: "Encerrada",
    variant: "outline",
    description: "Não dá mais para usar.",
  },
};

export const SUBSCRIPTION_STATUSES = Object.keys(
  SUBSCRIPTION_STATUS,
) as ClubSubscriptionStatus[];

/** Coluna Renovação: a próxima data importante da assinatura. */
export function renewalText(
  item: Pick<
    ClubSubscription,
    "status" | "billing" | "renewsOn" | "endDate" | "suspendedSince"
  >,
): string | null {
  if (item.status === "SUSPENDED") {
    return item.suspendedSince
      ? `Suspensa desde ${shortDate(item.suspendedSince)}`
      : null;
  }
  if (item.status === "AWAITING_PAYMENT") return null;
  if (item.status === "ENDED") {
    return item.endDate ? `Terminou em ${shortDate(item.endDate)}` : null;
  }
  // O adiantado não renova sozinho: o que importa é até quando vale.
  if (item.status === "ENDING" || item.billing === "UPFRONT") {
    return item.endDate ? `Vale até ${shortDate(item.endDate)}` : null;
  }
  return item.renewsOn ? `Renova em ${shortDate(item.renewsOn)}` : null;
}

/** "12 assinantes" / "1 assinante". */
export function subscribersText(count: number): string {
  return `${count} ${count === 1 ? "assinante" : "assinantes"}`;
}

/** Dias da semana e benefícios em uma frase, para o resumo do clube. */
export function clubValidity(club: Pick<Club, "weekDays">): string {
  const days = weekDaysText(club.weekDays);
  return `Vale ${days.startsWith("de ") || days === "todos os dias" ? days : `só ${days}`}`;
}

/** "5 dias" / "1 dia". */
export function daysText(days: number): string {
  return `${days} ${days === 1 ? "dia" : "dias"}`;
}

/** O prazo de atraso, no botão de Assinantes. */
export function toleranceLabel(days: number): string {
  return days === 0
    ? "Suspender assim que atrasar"
    : `Suspender após ${daysText(days)} de atraso`;
}

/** Nome da ação de troca: o adiantado também se renova por ela. */
export function changeLabel(item: Pick<ClubSubscription, "billing">): string {
  return item.billing === "UPFRONT"
    ? "Renovar ou trocar de clube"
    : "Trocar de clube";
}
