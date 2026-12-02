import { RecurrenceList } from "@/components/recurrences/RecurrenceList";
import { RecurrencesToolbar } from "@/components/recurrences/RecurrencesToolbar";
import {
  DEFAULT_RECURRENCE_STATUS,
  readRecurrenceStatus,
} from "@/components/recurrences/recurrence-filters";
import { TablePagination } from "@/components/shared/TablePagination";
import { getPerson, listPeople } from "@/services/people.service";
import {
  listRecurrences,
  RECURRENCE_SORT_KEYS,
} from "@/services/recurrence.service";
import { readSort, sortQuery } from "@/utils/sort";

// Itens por página da listagem.
const PAGE_SIZE = 10;
const BASE_PATH = "/recorrencias";

type RecurrencesListPageProps = {
  /** searchParams da rota (?client=, ?professional=, ?status=, ?ordem=, ?dir= e ?page=). */
  searchParams: Record<string, string | string[] | undefined>;
};

// Listagem de recorrências: renderizada no servidor, com filtros e página pela URL.
export async function RecurrencesListPage({
  searchParams,
}: RecurrencesListPageProps) {
  const clientId =
    typeof searchParams.client === "string" && searchParams.client
      ? searchParams.client
      : undefined;
  const professionalId =
    typeof searchParams.professional === "string"
      ? searchParams.professional
      : undefined;
  // Sem filtro na URL, só as ativas: as canceladas ficam a um clique.
  const status = readRecurrenceStatus(searchParams.status);
  const page = Math.max(1, Number(searchParams.page) || 1);
  // Ordem pelo cabeçalho da coluna; padrão: cliente A→Z, como nas contratações.
  const sort = readSort(searchParams, RECURRENCE_SORT_KEYS, "client");

  const [result, people, clients, filteredClient] = await Promise.all([
    listRecurrences({
      clientId,
      professionalId,
      isActive: status === "all" ? undefined : status === "active",
      sort,
      page,
      limit: PAGE_SIZE,
    }),
    listPeople({ type: "PROFESSIONAL", page: 1, limit: 100 }),
    listPeople({ type: "CLIENT", page: 1, limit: 100 }),
    // O cliente filtrado pode não estar entre os primeiros: busca o nome.
    clientId ? getPerson(clientId).catch(() => undefined) : undefined,
  ]);

  const clientOptions = clients.items
    .filter((client) => client.deletedAt === null)
    .map((client) => ({ id: client.id, name: client.name }));
  if (
    filteredClient &&
    !clientOptions.some((c) => c.id === filteredClient.id)
  ) {
    clientOptions.unshift({ id: filteredClient.id, name: filteredClient.name });
  }

  const professionals = people.items
    .filter((person) => person.deletedAt === null)
    .map((person) => ({ id: person.id, name: person.name }))
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <h1 className="text-2xl font-semibold">Recorrências</h1>
      <RecurrencesToolbar
        clients={clientOptions}
        clientId={clientId ?? "all"}
        professionals={professionals}
        professionalId={professionalId ?? "all"}
        status={status}
      />
      <RecurrenceList
        recurrences={result.items}
        filtered={Boolean(
          clientId || professionalId || status !== DEFAULT_RECURRENCE_STATUS,
        )}
        footer={
          <TablePagination
            page={page}
            limit={PAGE_SIZE}
            total={result.total}
            basePath={BASE_PATH}
            query={{
              client: clientId,
              professional: professionalId,
              // O padrão (ativas) não vai para a URL.
              status: status === DEFAULT_RECURRENCE_STATUS ? undefined : status,
              ...sortQuery(sort, "client"),
            }}
          />
        }
      />
    </div>
  );
}
