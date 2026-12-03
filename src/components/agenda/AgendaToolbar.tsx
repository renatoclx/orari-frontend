import Link from "next/link";
import {
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Plus,
  RotateCcw,
  CalendarCheck,
} from "lucide-react";
import { Hint } from "@/components/shared/Hint";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AgendaProfessional } from "@/types/agenda";
import { formatLongDate, shiftDateString } from "@/utils/time";
import { Can } from "@/components/layout/Access";
import { ClientAppointmentsSearch } from "@/components/agenda/ClientAppointmentsSearch";
import {
  agendaHref,
  type AgendaViewMode,
} from "@/components/agenda/agenda-href";
import { weekDays, weekLabel } from "@/components/agenda/agenda-week";

type AgendaToolbarProps = {
  /** Visão: as setas andam um dia ou uma semana. */
  mode?: AgendaViewMode;
  /** Dia exibido (na semana, um dia dela), "aaaa-mm-dd". */
  date: string;
  dateLabel: string;
  /** Clique em "Novo Agendamento". */
  onNewAppointment?: () => void;
  /** Clique em "Encaixar horário" (agendar fora do horário de funcionamento). */
  onOverbooking?: () => void;
  /** Profissionais do filtro (só no computador; o celular tem o seu menu). */
  professionals?: AgendaProfessional[];
  /** Profissional filtrado; nulo = exibição padrão. */
  filterId?: string | null;
  onFilterChange?: (professionalId: string) => void;
  /** Nome do filtro para leitor de tela (na semana, é a escolha do profissional). */
  filterLabel?: string;
  /** "Mostrar Todos": só no dia (a semana é de um profissional). */
  onShowAll?: () => void;
  /** Escolha entre Dia e Semana (só no computador). */
  viewSwitch?: React.ReactNode;
  /** Escolha entre Lista e Grade, ao lado da data (só no celular). */
  viewToggle?: React.ReactNode;
};

// "terça-feira, 13 de outubro" ou "a semana de 7 a 13 de dezembro de 2026":
// diz para onde o botão leva.
const targetName = (date: string, mode: AgendaViewMode) =>
  mode === "semana"
    ? `a semana de ${weekLabel(weekDays(date))}`
    : formatLongDate(new Date(`${date}T12:00:00Z`)).toLowerCase();

/** Navegação entre dias, filtro de profissional e as ações de agendamento. */
export function AgendaToolbar({
  mode = "dia",
  date,
  dateLabel,
  onNewAppointment,
  onOverbooking,
  professionals = [],
  filterId = null,
  onFilterChange,
  filterLabel = "Filtrar por profissional",
  onShowAll,
  viewSwitch,
  viewToggle,
}: AgendaToolbarProps) {
  // As setas andam um dia ou uma semana; os links levam a visão junto.
  const step = mode === "semana" ? 7 : 1;
  const previous = shiftDateString(date, -step);
  const next = shiftDateString(date, step);
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      {/* Só no computador (a partir de md): no celular, a faixa de dias acima da
          agenda troca o dia. */}
      <div className="hidden items-center gap-1 md:flex">
        <Hint label={`Ir para ${targetName(previous, mode)}`}>
          <Button variant="outline" size="icon" asChild>
            <Link
              href={agendaHref(previous, filterId, mode)}
              aria-label={
                mode === "semana" ? "Semana anterior" : "Dia anterior"
              }
            >
              <ChevronLeft aria-hidden="true" />
            </Link>
          </Button>
        </Hint>
        <Hint label={`Ir para ${targetName(next, mode)}`}>
          <Button variant="outline" size="icon" asChild>
            <Link
              href={agendaHref(next, filterId, mode)}
              aria-label={mode === "semana" ? "Próxima semana" : "Próximo dia"}
            >
              <ChevronRight aria-hidden="true" />
            </Link>
          </Button>
        </Hint>
        <Hint
          label={
            mode === "semana"
              ? "Voltar para a semana atual"
              : "Voltar para a agenda de hoje"
          }
        >
          <Button variant="outline" asChild>
            <Link href={agendaHref(null, filterId, mode)}>
              <CalendarCheck aria-hidden="true" />
              Hoje
            </Link>
          </Button>
        </Hint>
      </div>

      {/* No celular, a data (com a escolha Lista/Grade) ocupa a primeira linha
          e os botões descem. */}
      <div className="flex min-w-0 items-center justify-between gap-2 max-sm:order-first max-sm:w-full">
        <h2 className="truncate text-lg font-semibold">{dateLabel}</h2>
        {viewToggle}
      </div>

      {/* No celular, as ações ficam numa linha só: "Novo Agendamento" ocupa o
          espaço e o encaixe vira só o ícone, ao lado (row-reverse: no código o
          encaixe vem antes). */}
      <div className="ml-auto flex flex-wrap items-center gap-2 max-sm:w-full max-sm:flex-row-reverse max-sm:flex-nowrap">
        {viewSwitch}
        {/* Filtro por profissional: só no computador (no celular, a troca é no
            cabeçalho da coluna). */}
        {onFilterChange && professionals.length > 0 && (
          <div className="hidden items-center gap-2 md:flex">
            <Select value={filterId ?? ""} onValueChange={onFilterChange}>
              <SelectTrigger aria-label={filterLabel} className="w-52 bg-card">
                <SelectValue placeholder={filterLabel} />
              </SelectTrigger>
              <SelectContent>
                {professionals.map((professional) => (
                  <SelectItem key={professional.id} value={professional.id}>
                    {professional.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* No dia, sempre visível; sem filtro, não há o que desfazer. */}
            {onShowAll && (
              <Hint
                label={
                  filterId === null
                    ? "Já exibindo todos os profissionais"
                    : "Voltar a exibir todos os profissionais"
                }
              >
                <span
                  className="inline-flex"
                  tabIndex={filterId === null ? 0 : -1}
                >
                  <Button
                    variant="ghost"
                    onClick={onShowAll}
                    disabled={filterId === null}
                  >
                    <RotateCcw aria-hidden="true" />
                    Mostrar Todos
                  </Button>
                </span>
              </Hint>
            )}
          </div>
        )}

        <ClientAppointmentsSearch />

        <Can feature="appointments" action="create">
          <Hint label="Agendar fora do horário de funcionamento (encaixe)">
            <Button
              variant="outline"
              onClick={onOverbooking}
              className="max-sm:size-10 max-sm:shrink-0 max-sm:p-0"
            >
              <CalendarClock aria-hidden="true" />
              <span className="max-sm:sr-only">Encaixar horário</span>
            </Button>
          </Hint>

          <Button onClick={onNewAppointment} className="max-sm:flex-1">
            <Plus aria-hidden="true" />
            Novo Agendamento
          </Button>
        </Can>
      </div>
    </div>
  );
}
