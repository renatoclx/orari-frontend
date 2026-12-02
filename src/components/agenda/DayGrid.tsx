import { useEffect, useRef } from "react";
import { ChevronsUpDown } from "lucide-react";
import { Hint } from "@/components/shared/Hint";
import {
  AgendaColumn,
  AgendaTimeLabels,
  DAY_SLOT_HEIGHT,
  SLOT_MINUTES,
} from "@/components/agenda/AgendaColumn";
import type { AgendaClassSession } from "@/components/agenda/class-session-blocks";
import type { GridRange } from "@/components/agenda/agenda-range";
import type {
  AgendaAppointment,
  AgendaProfessional,
  TimeRange,
} from "@/types/agenda";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const PX_PER_MINUTE = DAY_SLOT_HEIGHT / SLOT_MINUTES;

type DayGridProps = {
  professionals: AgendaProfessional[];
  appointments: AgendaAppointment[];
  /** Janela visível, em minutos desde a meia-noite. */
  range: GridRange;
  /** Trechos fora do expediente, hachurados. */
  unavailable: TimeRange[];
  /** Intervalos entre janelas de atendimento (almoço), em cinza. */
  breaks: TimeRange[];
  /** Horários bloqueados na agenda: hachurados, com "Agenda bloqueada"; só encaixe. */
  blocked: TimeRange[];
  /** "HH:mm" do momento atual; nulo quando o dia exibido não é hoje. */
  now: string | null;
  /**
   * No celular, só a coluna deste profissional aparece (as demais ficam
   * ocultas por CSS). Sem isso, todas aparecem em qualquer tela.
   */
  mobileProfessionalId?: string;
  /** Troca do profissional exibido no celular (menu ao lado do nome). */
  onMobileProfessionalChange?: (professionalId: string) => void;
  /**
   * Minutos do dia antes dos quais já passou (o dia todo para dias passados,
   * o horário atual para hoje, 0 para dias futuros). Não se agenda no passado.
   */
  pastMinutes: number;
  /**
   * Profissionais exibidos no computador (padrão ou filtro). As demais colunas
   * ficam ocultas só ali: o celular continua com um profissional por vez.
   */
  desktopVisibleIds: string[];
  /** Clique em um intervalo livre. */
  onSlotSelect?: (professionalId: string, time: string) => void;
  /** Clique em um intervalo que já passou: não aceita agendamento. */
  onSlotPast?: () => void;
  /** Clique em um intervalo fora do funcionamento: abre o encaixe. */
  onSlotOverbooking?: (professionalId: string, time: string) => void;
  /** Clique em um agendamento. */
  onAppointmentSelect?: (appointment: AgendaAppointment) => void;
  /** Sessões de turma: um bloco cada (os alunos não aparecem um a um). */
  classSessions: AgendaClassSession[];
  /** Clique em uma sessão de turma (o bloco que junta os alunos). */
  onClassSessionSelect?: (session: AgendaClassSession) => void;
  /** Minuto do dia em que a grade abre (agenda-day-position.ts). */
  initialMinute?: number;
  /**
   * Muda quando a grade deve se posicionar de novo (outro dia, ou a grade
   * voltando a aparecer no celular); a atualização automática não o muda.
   */
  scrollKey?: string;
  className?: string;
};

/** Grade do dia: uma coluna por profissional, com expediente e agendamentos. */
export function DayGrid({
  professionals,
  appointments,
  range,
  unavailable,
  breaks,
  blocked,
  now,
  mobileProfessionalId,
  onMobileProfessionalChange,
  pastMinutes,
  desktopVisibleIds,
  onSlotSelect,
  onSlotPast,
  onSlotOverbooking,
  onAppointmentSelect,
  classSessions: sessions,
  onClassSessionSelect,
  initialMinute,
  scrollKey,
  className,
}: DayGridProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Abre no horário certo (hoje, perto de agora; nos outros dias, no primeiro
  // atendimento). O cabeçalho fica preso no topo, então a posição é a do
  // horário na grade. Só ao trocar de dia: os 60 s de atualização não rolam.
  useEffect(() => {
    if (initialMinute === undefined || !scrollRef.current) return;
    scrollRef.current.scrollTop = (initialMinute - range.start) * PX_PER_MINUTE;
    // Só pelo scrollKey: rolar a cada renderização tiraria o usuário do lugar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrollKey]);

  // Colunas dos outros profissionais somem no celular, quando há um escolhido.
  const mobileHidden = (professionalId: string) =>
    mobileProfessionalId !== undefined &&
    professionalId !== mobileProfessionalId
      ? "max-md:hidden"
      : "";
  // Fora do padrão ou do filtro: a coluna some do computador.
  const desktopHidden = (professionalId: string) =>
    desktopVisibleIds.includes(professionalId) ? "" : "md:hidden";
  const firstVisibleId = professionals.find((item) =>
    desktopVisibleIds.includes(item.id),
  )?.id;
  return (
    <div
      ref={scrollRef}
      className={cn(
        "min-h-0 flex-1 overflow-auto rounded-card border border-border bg-card",
        className,
      )}
    >
      <div
        // Celular: horários + uma coluna. A partir do md: uma coluna por
        // profissional, cada uma com largura mínima (a grade rola na horizontal).
        className="grid grid-cols-[4rem_1fr] md:min-w-max md:grid-cols-(--agenda-columns)"
        style={
          {
            "--agenda-columns": `4rem repeat(${Math.max(1, desktopVisibleIds.length)}, minmax(11rem, 1fr))`,
          } as React.CSSProperties
        }
      >
        <div className="sticky top-0 left-0 z-30 border-b border-border bg-card" />
        {professionals.map((professional) => {
          const count = appointments.filter(
            (appointment) =>
              appointment.professionalId === professional.id &&
              appointment.status !== "CANCELLED",
          ).length;

          return (
            <div
              key={professional.id}
              className={`sticky top-0 z-20 border-b border-l border-border bg-card px-3 py-2 ${mobileHidden(professional.id)} ${desktopHidden(professional.id)}`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">
                    {professional.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {count} {count === 1 ? "agendamento" : "agendamentos"}
                  </p>
                </div>

                {/* Só no celular, na coluna exibida: troca o profissional. */}
                {onMobileProfessionalChange &&
                  professional.id === mobileProfessionalId &&
                  professionals.length > 1 && (
                    <DropdownMenu modal={false}>
                      <DropdownMenuTrigger asChild>
                        <Hint
                          label="Ver a agenda de outro profissional"
                          side="bottom"
                        >
                          <Button
                            variant="ghost"
                            size="icon"
                            className="shrink-0 md:hidden"
                            aria-label="Trocar profissional"
                          >
                            <ChevronsUpDown aria-hidden="true" />
                          </Button>
                        </Hint>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="end"
                        className="max-w-[calc(100vw-2rem)] min-w-72"
                      >
                        <DropdownMenuRadioGroup
                          value={mobileProfessionalId}
                          onValueChange={onMobileProfessionalChange}
                        >
                          {professionals.map((option) => (
                            <DropdownMenuRadioItem
                              key={option.id}
                              value={option.id}
                            >
                              {option.name}
                            </DropdownMenuRadioItem>
                          ))}
                        </DropdownMenuRadioGroup>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
              </div>
            </div>
          );
        })}

        <AgendaTimeLabels range={range} slotHeight={DAY_SLOT_HEIGHT} />

        {/* O corpo de cada coluna é o mesmo da semana (AgendaColumn). */}
        {professionals.map((professional) => (
          <AgendaColumn
            key={professional.id}
            professionalId={professional.id}
            appointments={appointments}
            classSessions={sessions}
            range={range}
            slotHeight={DAY_SLOT_HEIGHT}
            unavailable={unavailable}
            breaks={breaks}
            blocked={blocked}
            pastMinutes={pastMinutes}
            now={now}
            nowDot={professional.id === firstVisibleId}
            slotContext={{
              with: `com ${professional.name}`,
              for: `para ${professional.name}`,
            }}
            onSlotSelect={
              onSlotSelect && ((time) => onSlotSelect(professional.id, time))
            }
            onSlotPast={onSlotPast}
            onSlotOverbooking={
              onSlotOverbooking &&
              ((time) => onSlotOverbooking(professional.id, time))
            }
            onAppointmentSelect={onAppointmentSelect}
            onClassSessionSelect={onClassSessionSelect}
            className={`${mobileHidden(professional.id)} ${desktopHidden(professional.id)}`}
          />
        ))}
      </div>
    </div>
  );
}
