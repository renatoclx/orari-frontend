import { shiftDateString } from "@/utils/time";

/**
 * Dia em que o Clube vai ao ar em produção: AJUSTAR ao publicar. O selo "NOVO"
 * do menu conta os 60 dias a partir daqui e some sozinho.
 */
export const CLUB_LAUNCH_DATE = "2027-01-15";

const NEW_BADGE_DAYS = 60;

/** O selo "NOVO" ainda aparece? (também antes do lançamento, nos testes) */
export function isClubNew(now: Date = new Date()): boolean {
  const today = now.toISOString().slice(0, 10);
  return today < shiftDateString(CLUB_LAUNCH_DATE, NEW_BADGE_DAYS);
}
