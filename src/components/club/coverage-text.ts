import {
  clubTitle,
  periodName,
  shortDate,
  weekDaysText,
} from "@/components/club/club-text";
import { weekDayName } from "@/components/recurrences/recurrence-schedule";
import type { AppointmentClub } from "@/types/appointment";
import type { ClubCoverage } from "@/types/club";

type CoverageContext = {
  coverage: ClubCoverage;
  clientName: string;
  serviceName: string;
  /** Dia do agendamento, "aaaa-mm-dd". */
  date: string;
};

/** O atendimento pelo clube, nos detalhes da agenda. */
export function clubUsageText({
  releasedById,
  returnedAt,
}: AppointmentClub): string {
  if (returnedAt) return "Pelo clube, falta não descontada";
  return releasedById ? "Pelo clube, liberado sem descontar" : "Pelo clube";
}

/** Primeiro nome: no dialog, o nome inteiro alonga o título. */
export const firstName = (name: string) => name.trim().split(/\s+/)[0];

/**
 * O que o dialog diz: a resposta no título e, se ajudar, um detalhe embaixo.
 * Nada se repete entre os dois.
 */
export function coverageMessage({
  coverage,
  clientName,
  serviceName,
  date,
}: CoverageContext): { title: string; detail: string | null } {
  const club = clubTitle(coverage.clubName);
  const client = firstName(clientName);
  const { balance } = coverage;

  if (coverage.covered) {
    if (!balance || balance.remaining === null) {
      return {
        title: `${client} tem ${serviceName} à vontade no ${club}`,
        detail: null,
      };
    }
    const { remaining } = balance;
    return {
      title: `${serviceName}: ${client} ainda tem ${remaining} no ${club}`,
      detail: `${remaining === 1 ? "Vale" : "Valem"} até ${shortDate(balance.periodEnd)}`,
    };
  }

  switch (coverage.reason) {
    case "DAY": {
      const day = weekDayName(date).replace("-feira", "");
      const on = day === "sábado" || day === "domingo" ? "no" : "na";
      return {
        title: `O ${club} não vale ${on} ${day}`,
        detail: `Só ${weekDaysText(coverage.weekDays)}`,
      };
    }
    case "NO_BALANCE":
      return {
        title: `${serviceName}: ${client} já usou tudo${balance ? ` ${periodName(balance)}` : ""}`,
        detail:
          balance &&
          `${balance.period === "WEEK" ? "A semana" : "O mês do clube"} vai até ${shortDate(balance.periodEnd)}`,
      };
    case "SERVICE":
      return { title: `${serviceName} não entra no ${club}`, detail: null };
    case "SUSPENDED":
      return {
        title: `O ${club} de ${client} está suspenso`,
        detail: "Falta pagar a mensalidade",
      };
    case "NOT_STARTED":
      return {
        title: `O ${club} de ${client} ainda não começou nesta data`,
        detail: null,
      };
    case "ENDED":
      return {
        title: `O ${club} de ${client} já terá acabado nesta data`,
        detail: null,
      };
    default:
      return { title: `Este horário não entra no ${club}`, detail: null };
  }
}

/**
 * Outro horário resolve o problema? Com serviço de fora ou assinatura suspensa,
 * não: o botão só volta ao agendamento.
 */
export function otherTimeHelps(reason: ClubCoverage["reason"]): boolean {
  return reason !== "SERVICE" && reason !== "SUSPENDED";
}
