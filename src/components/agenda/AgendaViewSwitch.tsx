"use client";

import Link from "next/link";
import { CalendarDays, CalendarRange } from "lucide-react";
import {
  rememberAgendaView,
  type AgendaViewMode,
} from "@/components/agenda/agenda-href";
import { Hint } from "@/components/shared/Hint";
import { Button } from "@/components/ui/button";

type AgendaViewSwitchProps = {
  view: AgendaViewMode;
  /** Para onde cada botão leva (com o dia e o profissional de agora). */
  hrefs: Record<AgendaViewMode, string>;
};

const OPTIONS = [
  { value: "dia", label: "Ver o dia", icon: CalendarDays },
  { value: "semana", label: "Ver a semana", icon: CalendarRange },
] as const;

/**
 * Dia ou Semana, na barra da agenda; só no computador (no celular, a agenda é
 * sempre do dia). São links: a visão vai na URL, e o clique guarda a escolha
 * para a próxima vez que a agenda abrir.
 */
export function AgendaViewSwitch({ view, hrefs }: AgendaViewSwitchProps) {
  return (
    <div
      role="group"
      aria-label="Visão da agenda"
      className="hidden shrink-0 gap-0.5 rounded-control border border-border bg-card p-0.5 md:flex"
    >
      {OPTIONS.map(({ value, label, icon: Icon }) => (
        <Hint key={value} label={label}>
          <Button
            variant={view === value ? "secondary" : "ghost"}
            size="icon-sm"
            asChild
          >
            <Link
              href={hrefs[value]}
              aria-label={label}
              aria-current={view === value ? "page" : undefined}
              onClick={() => rememberAgendaView(value)}
            >
              <Icon aria-hidden="true" />
            </Link>
          </Button>
        </Hint>
      ))}
    </div>
  );
}
