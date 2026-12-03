/** Visão da agenda no computador: um dia (todos os profissionais) ou a semana (um só). */
export type AgendaViewMode = "dia" | "semana";

/** Cookie com a última visão escolhida: o servidor já monta a certa, sem piscar. */
export const AGENDA_VIEW_COOKIE = "orari-agenda-view";

/** Valor da URL (?visao=) ou do cookie → visão; qualquer outra coisa é nula. */
export function parseAgendaView(value: unknown): AgendaViewMode | null {
  return value === "dia" || value === "semana" ? value : null;
}

/**
 * Link da agenda. O dia (?date=), o profissional (?professional=) e a visão
 * (?visao=) ficam na URL: a navegação funciona sem estado no navegador, o
 * filtro acompanha a troca de dia e a tela pode ser recarregada ou
 * compartilhada. A visão vai sempre explícita, para o cookie não trocá-la no
 * meio da navegação (ex.: abrir um dia a partir da semana).
 */
export function agendaHref(
  date: string | null,
  professionalId: string | null,
  view: AgendaViewMode | null = null,
  /** Agendamento a abrir em detalhes ao chegar (?agendamento=; só no dia). */
  appointmentId: string | null = null,
) {
  const params = new URLSearchParams();
  if (date) params.set("date", date);
  if (professionalId) params.set("professional", professionalId);
  if (view) params.set("visao", view);
  if (appointmentId) params.set("agendamento", appointmentId);
  const query = params.toString();
  return query ? `/?${query}` : "/";
}

/** Guarda a visão escolhida por um ano (só uma comodidade deste navegador). */
export function rememberAgendaView(view: AgendaViewMode) {
  document.cookie = `${AGENDA_VIEW_COOKIE}=${view}; path=/; max-age=31536000; samesite=lax`;
}
