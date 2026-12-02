"use client";

import { useRouter } from "next/navigation";
import { CalendarDays } from "lucide-react";

/**
 * Escolhe qualquer dia da agenda. O campo de data do próprio aparelho é o
 * melhor seletor no celular, e a lista do dia é refeita no servidor pela URL.
 */
export function AgendaDatePicker({ day }: { day: string }) {
  const router = useRouter();
  return (
    // overflow-hidden e o campo com size-full: no Safari do iPhone, o campo de
    // data ignora o "inset-0" e fica com a largura natural (bem mais que os
    // 40 px), saindo da tela pela direita e dando rolagem lateral à página.
    <label className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-control border border-border bg-card text-muted-foreground hover:text-foreground">
      <CalendarDays className="size-5" aria-hidden="true" />
      <span className="sr-only">Escolher o dia</span>
      <input
        type="date"
        value={day}
        onChange={(event) => {
          // O campo pode ficar vazio ao limpar: sem data, nada a fazer.
          if (event.target.value) {
            router.push(`/app/agenda?dia=${event.target.value}`);
          }
        }}
        className="absolute inset-0 size-full min-w-0 cursor-pointer appearance-none opacity-0"
      />
    </label>
  );
}
