import type { CommissionType } from "@/types/service";

/** Serviço usado no exemplo do formulário; valores em centavos. */
export type ExampleService = {
  name: string;
  priceCents: number;
  /** Comissão normal do profissional por atendimento, em centavos. */
  commissionCents: number;
};

// Empresa sem comissão cadastrada: números redondos, fáceis de conferir.
const DEFAULT_EXAMPLE: ExampleService = {
  name: "Serviço",
  priceCents: 5000,
  commissionCents: 2000,
};

type CommissionedService = {
  id: string;
  name: string;
  price: string | null;
  commissionType?: CommissionType | null;
  commissionValue?: string | null;
};

/** Comissão normal do serviço em centavos, ou nulo sem preço ou sem comissão. */
export function normalCommissionCents(
  service: Omit<CommissionedService, "id" | "name">,
): number | null {
  if (!service.price || !service.commissionType || !service.commissionValue) {
    return null;
  }
  const value = Number(service.commissionValue);
  return service.commissionType === "FIXED"
    ? Math.round(value * 100)
    : Math.round(Number(service.price) * value);
}

/**
 * Serviço do exemplo: o primeiro do clube com preço e comissão (assim o dono vê
 * um número dele); sem nenhum, um exemplo redondo.
 */
export function pickExample(
  services: CommissionedService[],
  clubServiceIds: string[] | "all",
): ExampleService {
  for (const service of services) {
    if (clubServiceIds !== "all" && !clubServiceIds.includes(service.id)) {
      continue;
    }
    const commissionCents = normalCommissionCents(service);
    if (commissionCents) {
      return {
        name: service.name,
        priceCents: Math.round(Number(service.price) * 100),
        commissionCents,
      };
    }
  }
  return DEFAULT_EXAMPLE;
}

/** Comissão no atendimento do clube: percentual da comissão normal, em centavos. */
export function clubCommissionCents(
  example: ExampleService,
  percent: number,
): number {
  return Math.round((example.commissionCents * percent) / 100);
}
