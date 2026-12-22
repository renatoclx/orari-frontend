import { parsePercent, toCents } from "@/components/plans/plan-pricing";
import type { WeekDay } from "@/types/business-hour";
import type { Club, ClubInput } from "@/types/club";

/** Quanto o cliente pode usar: por mês, por semana ou à vontade. */
export type BenefitLimit = "MONTH" | "WEEK" | "FREE";

/** Benefício como o formulário o edita, com a chave da linha. */
export type BenefitDraft = {
  key: string;
  allServices: boolean;
  serviceIds: string[];
  limit: BenefitLimit;
  quantity: string;
};

/** Opção de pagamento adiantado; `price` em centavos, só dígitos. */
export type UpfrontDraft = { key: string; months: string; price: string };

export type ClubFormValues = {
  name: string;
  description: string;
  weekDays: WeekDay[];
  commissionPercent: string;
  showInApp: boolean;
  benefits: BenefitDraft[];
  /** Preço do mensal em centavos, só dígitos; vazio = não oferece o mensal. */
  monthlyPrice: string;
  upfront: UpfrontDraft[];
};

export type ClubFormErrors = {
  name?: string;
  description?: string;
  weekDays?: string;
  commissionPercent?: string;
  /** Falta ao menos um benefício. */
  benefitList?: string;
  /** Erro de cada benefício, pela chave da linha. */
  benefits?: Record<string, string>;
  /** Falta ao menos um preço. */
  monthlyPrice?: string;
  /** Erro de cada opção adiantada, pela chave da linha. */
  upfront?: Record<string, string>;
};

export const NAME_MAX = 100;
export const DESCRIPTION_MAX = 500;
export const QUANTITY_MAX = 99;
export const UPFRONT_MONTHS = { min: 2, max: 24 };

const isWhole = (text: string, min: number, max: number) =>
  /^\d+$/.test(text) && Number(text) >= min && Number(text) <= max;

function benefitError(
  benefit: BenefitDraft,
  inactiveIds: string[],
): string | undefined {
  if (!benefit.allServices) {
    if (benefit.serviceIds.length === 0) {
      return "Escolha os serviços.";
    }
    if (benefit.serviceIds.some((id) => inactiveIds.includes(id))) {
      return "Tire os serviços inativos.";
    }
  }
  if (benefit.limit !== "FREE" && !isWhole(benefit.quantity, 1, QUANTITY_MAX)) {
    return `Informe a quantidade, de 1 a ${QUANTITY_MAX}.`;
  }
  return undefined;
}

/**
 * Regras do cadastro do clube, as mesmas da API: nome, ao menos um dia, um
 * benefício e um preço. `inactiveIds`: serviços do clube inativados depois.
 */
export function validateClubForm(
  values: ClubFormValues,
  inactiveIds: string[] = [],
): ClubFormErrors {
  const errors: ClubFormErrors = {};

  if (!values.name.trim()) errors.name = "Informe o nome do clube.";
  else if (values.name.trim().length > NAME_MAX) {
    errors.name = `Use até ${NAME_MAX} letras.`;
  }
  if (values.description.trim().length > DESCRIPTION_MAX) {
    errors.description = `Use até ${DESCRIPTION_MAX} letras.`;
  }
  if (values.weekDays.length === 0) {
    errors.weekDays = "Escolha ao menos um dia da semana.";
  }
  const percent = parsePercent(values.commissionPercent);
  if (
    !/^\d+([.,]\d{1,2})?$/.test(values.commissionPercent.trim()) ||
    percent > 100
  ) {
    errors.commissionPercent = "Informe de 0 a 100.";
  }

  if (values.benefits.length === 0) {
    errors.benefitList = "Inclua ao menos um serviço.";
  }
  const benefits: Record<string, string> = {};
  for (const benefit of values.benefits) {
    const error = benefitError(benefit, inactiveIds);
    if (error) benefits[benefit.key] = error;
  }
  if (Object.keys(benefits).length > 0) errors.benefits = benefits;

  if (!Number(values.monthlyPrice) && values.upfront.length === 0) {
    errors.monthlyPrice = "Informe o preço por mês ou um prazo adiantado.";
  }
  const upfront: Record<string, string> = {};
  const seen = new Set<number>();
  for (const option of values.upfront) {
    const { min, max } = UPFRONT_MONTHS;
    if (!isWhole(option.months, min, max)) {
      upfront[option.key] = `Informe de ${min} a ${max} meses.`;
    } else if (seen.has(Number(option.months))) {
      upfront[option.key] = `O prazo de ${option.months} meses já existe.`;
    } else if (!Number(option.price)) {
      upfront[option.key] = "Informe o valor por mês.";
    }
    seen.add(Number(option.months));
  }
  if (Object.keys(upfront).length > 0) errors.upfront = upfront;

  return errors;
}

export function hasErrors(errors: object): boolean {
  return Object.values(errors).some((value) => value !== undefined);
}

/** Id do primeiro campo com erro, na ordem da tela, para receber o foco. */
export function firstErrorId(errors: ClubFormErrors): string | undefined {
  if (errors.name) return "club-name";
  if (errors.description) return "club-description";
  if (errors.weekDays) return "club-days";
  if (errors.commissionPercent) return "club-commission";
  if (errors.benefitList) return "club-add-benefit";
  if (errors.benefits) return `benefit-${Object.keys(errors.benefits)[0]}`;
  if (errors.monthlyPrice) return "club-monthly-price";
  if (errors.upfront) {
    return `upfront-${Object.keys(errors.upfront)[0]}-months`;
  }
  return undefined;
}

/** Valores do formulário → corpo da API (centavos viram reais). */
export function toClubInput(values: ClubFormValues): ClubInput {
  return {
    name: values.name.trim(),
    description: values.description.trim() || null,
    weekDays: values.weekDays,
    commissionPercent: parsePercent(values.commissionPercent),
    showInApp: values.showInApp,
    benefits: values.benefits.map((benefit) => ({
      allServices: benefit.allServices,
      serviceIds: benefit.allServices ? [] : benefit.serviceIds,
      quantity: benefit.limit === "FREE" ? null : Number(benefit.quantity),
      // À vontade não tem período, mas a API pede um: vai o mês.
      period: benefit.limit === "WEEK" ? "WEEK" : "MONTH",
    })),
    prices: [
      ...(Number(values.monthlyPrice)
        ? [
            {
              billing: "MONTHLY" as const,
              months: 1,
              monthlyPrice: Number(values.monthlyPrice) / 100,
            },
          ]
        : []),
      ...values.upfront.map((option) => ({
        billing: "UPFRONT" as const,
        months: Number(option.months),
        monthlyPrice: Number(option.price) / 100,
      })),
    ],
  };
}

/** Clube da API → valores do formulário; sem clube, o cadastro em branco. */
export function initialClubValues(club?: Club): ClubFormValues {
  const monthly = club?.prices.find((price) => price.billing === "MONTHLY");
  return {
    name: club?.name ?? "",
    description: club?.description ?? "",
    weekDays: club?.weekDays ?? [
      "MONDAY",
      "TUESDAY",
      "WEDNESDAY",
      "THURSDAY",
      "FRIDAY",
      "SATURDAY",
    ],
    commissionPercent: club
      ? String(Number(club.commissionPercent)).replace(".", ",")
      : "100",
    showInApp: club?.showInApp ?? false,
    benefits: club?.benefits.map((benefit) => ({
      key: benefit.id,
      allServices: benefit.allServices,
      serviceIds: benefit.services.map((service) => service.id),
      limit: benefit.quantity === null ? "FREE" : benefit.period,
      quantity: benefit.quantity === null ? "" : String(benefit.quantity),
    })) ?? [
      {
        key: "first",
        allServices: false,
        serviceIds: [],
        limit: "MONTH",
        quantity: "",
      },
    ],
    monthlyPrice: monthly ? String(toCents(monthly.monthlyPrice)) : "",
    upfront: (club?.prices ?? [])
      .filter((price) => price.billing === "UPFRONT")
      .map((price) => ({
        key: price.id,
        months: String(price.months),
        price: String(toCents(price.monthlyPrice)),
      })),
  };
}

// O que faz parte do combinado com o cliente, numa forma comparável (a ordem
// dos dias, dos serviços e dos preços não importa).
function terms(input: ClubInput): string {
  return JSON.stringify([
    [...input.weekDays].sort(),
    input.commissionPercent,
    input.benefits.map((benefit) => [
      benefit.allServices,
      [...benefit.serviceIds].sort(),
      benefit.quantity,
      benefit.quantity === null ? null : benefit.period,
    ]),
    input.prices
      .map((price) => [price.billing, price.months, price.monthlyPrice].join())
      .sort(),
  ]);
}

/**
 * Mudou algo que vale para quem assina (dias, benefícios, preços ou comissão)?
 * Nome, descrição e "mostrar no aplicativo" não pedem a pergunta.
 */
export function termsChanged(club: Club, values: ClubFormValues): boolean {
  return (
    terms(toClubInput(initialClubValues(club))) !== terms(toClubInput(values))
  );
}
