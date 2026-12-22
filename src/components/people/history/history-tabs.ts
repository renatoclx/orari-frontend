// Abas do histórico do cliente. Ficam fora do componente para a página (servidor)
// e o teste usarem a mesma montagem.

export const HISTORY_TABS = [
  { id: "agendamentos", label: "Agendamentos" },
  { id: "recorrencias", label: "Recorrências" },
  { id: "pacotes", label: "Pacotes" },
  { id: "clube", label: "Clube" },
  { id: "pagamentos", label: "Pagamentos" },
  { id: "anamnese", label: "Fichas de atendimento" },
  { id: "termos", label: "Documentos" },
] as const;

export type HistoryTab = (typeof HISTORY_TABS)[number]["id"];

/** O que o usuário pode ver: estas abas dependem da funcionalidade liberada. */
export type HistoryTabAccess = {
  anamnesis: boolean;
  terms: boolean;
  club: boolean;
};

/** Abas que o usuário enxerga, na ordem de exibição. */
export function visibleHistoryTabs(access: HistoryTabAccess) {
  return HISTORY_TABS.filter(
    (tab) =>
      (tab.id !== "anamnese" || access.anamnesis) &&
      (tab.id !== "termos" || access.terms) &&
      (tab.id !== "clube" || access.club),
  );
}

/** Aba pedida na URL (?aba=); inexistente ou sem acesso cai na primeira. */
export function parseHistoryTab(
  value: string | string[] | undefined,
  access: HistoryTabAccess,
): HistoryTab {
  return (
    visibleHistoryTabs(access).find((tab) => tab.id === value)?.id ??
    "agendamentos"
  );
}
