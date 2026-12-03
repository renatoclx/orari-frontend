"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Eye, RotateCcw, Search, X } from "lucide-react";
import {
  listClientAgendaAction,
  type ClientAgendaItem,
} from "@/app/(admin)/appointment-actions";
import { agendaHref } from "@/components/agenda/agenda-href";
import { APPOINTMENT_STATUS } from "@/components/agenda/appointment-status";
import { Can } from "@/components/layout/Access";
import { useClientSearch } from "@/components/recurrences/useClientSearch";
import { Combobox } from "@/components/shared/Combobox";
import { FormField } from "@/components/shared/FormField";
import { Hint } from "@/components/shared/Hint";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateOnly } from "@/utils/format";

type Found = {
  clientId: string;
  upcoming: ClientAgendaItem[];
  upcomingTotal: number;
  recent: ClientAgendaItem[];
};

/**
 * "Buscar cliente" da agenda: o botão e o diálogo que lista os próximos
 * agendamentos do cliente e os dos últimos 30 dias. Escolher um leva ao dia
 * dele, com os detalhes abertos.
 */
export function ClientAppointmentsSearch() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Hint label="Encontrar os agendamentos de um cliente">
        <Button
          variant="outline"
          onClick={() => setOpen(true)}
          className="max-sm:size-10 max-sm:shrink-0 max-sm:p-0"
        >
          <Search aria-hidden="true" />
          <span className="max-sm:sr-only">Buscar cliente</span>
        </Button>
      </Hint>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          {/* Só existe aberto: cada abertura começa limpa. */}
          {open && <SearchContent onClose={() => setOpen(false)} />}
        </DialogContent>
      </Dialog>
    </>
  );
}

function SearchContent({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [clientId, setClientId] = useState("");
  const [found, setFound] = useState<Found>();
  const [error, setError] = useState<string>();
  const [loading, startLoading] = useTransition();
  const clientSearch = useClientSearch([], clientId);

  function load(id: string) {
    setError(undefined);
    startLoading(async () => {
      const result = await listClientAgendaAction(id);
      if (result.ok) setFound({ clientId: id, ...result });
      else setError(result.message);
    });
  }

  // Vai ao dia do agendamento, na visão do dia, com os detalhes abertos.
  function openAppointment(item: ClientAgendaItem) {
    onClose();
    router.push(agendaHref(item.date, null, "dia", item.id));
  }

  const current = found?.clientId === clientId ? found : undefined;

  return (
    <>
      <DialogHeader>
        <DialogTitle>Buscar agendamentos do cliente</DialogTitle>
        <DialogDescription>
          Próximos agendamentos e os dos últimos 30 dias. Escolha um para
          abrir na agenda.
        </DialogDescription>
      </DialogHeader>

      <div className="min-w-0 space-y-4">
        <FormField id="client-appointments-client" label="Cliente">
          <Combobox
            id="client-appointments-client"
            options={clientSearch.options.map((client) => ({
              value: client.id,
              label: client.name,
            }))}
            value={clientId}
            onValueChange={(next) => {
              clientSearch.pick(next);
              setClientId(next);
              if (next) load(next);
            }}
            placeholder="Digite o nome do cliente"
            searchPlaceholder="Buscar cliente…"
            emptyMessage="Nenhum cliente encontrado."
            loading={clientSearch.loading}
            onSearchChange={clientSearch.search}
          />
        </FormField>

        {error && (
          <div role="alert" className="space-y-2 text-sm text-destructive">
            <p>{error}</p>
            <Button variant="outline" size="sm" onClick={() => load(clientId)}>
              <RotateCcw aria-hidden="true" />
              Tentar de novo
            </Button>
          </div>
        )}

        {clientId && loading && (
          <div className="space-y-2" aria-label="Buscando…">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        )}

        {current && !loading && (
          <div className="max-h-[50vh] space-y-4 overflow-y-auto">
            <Section
              title="Próximos"
              items={current.upcoming}
              empty="Nenhum agendamento futuro."
              note={
                current.upcomingTotal > current.upcoming.length
                  ? `Mostrando os ${current.upcoming.length} mais próximos de ${current.upcomingTotal}.`
                  : undefined
              }
              onSelect={openAppointment}
            />
            <Section
              title="Últimos 30 dias"
              items={current.recent}
              empty="Nenhum agendamento nos últimos 30 dias."
              onSelect={openAppointment}
            />
          </div>
        )}
      </div>

      <DialogFooter>
        {clientId && (
          <Can feature="clients">
            <Button variant="outline" asChild>
              <Link href={`/clientes/${clientId}`} onClick={onClose}>
                <Eye aria-hidden="true" />
                Ver histórico completo
              </Link>
            </Button>
          </Can>
        )}
        <Button variant="outline" onClick={onClose}>
          <X aria-hidden="true" />
          Fechar
        </Button>
      </DialogFooter>
    </>
  );
}

function Section({
  title,
  items,
  empty,
  note,
  onSelect,
}: {
  title: string;
  items: ClientAgendaItem[];
  empty: string;
  note?: string;
  onSelect: (item: ClientAgendaItem) => void;
}) {
  return (
    <section className="space-y-2">
      <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        {title}
      </h3>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="divide-y divide-border rounded-control border border-border">
          {items.map((item) => {
            const status = APPOINTMENT_STATUS[item.status];
            const StatusIcon = status.icon;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onSelect(item)}
                  className="flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-2 text-left text-sm transition-colors hover:bg-muted"
                >
                  <span className="min-w-0">
                    <span className="block font-medium tabular-nums">
                      {formatDateOnly(item.date)} · {item.start}–{item.end}
                    </span>
                    <span className="block truncate text-muted-foreground">
                      {item.serviceName} · {item.professionalName}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1 text-muted-foreground">
                    <StatusIcon className="size-4" aria-hidden="true" />
                    {status.label}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
    </section>
  );
}
