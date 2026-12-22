import { notFound } from "next/navigation";
import { TermList } from "@/components/terms/documents/TermList";
import { TermsToolbar } from "@/components/terms/documents/TermsToolbar";
import {
  parseTermFilters,
  termPeriod,
  termQuery,
} from "@/components/terms/documents/term-filters";
import { TablePagination } from "@/components/shared/TablePagination";
import { requireFeature } from "@/lib/require-feature";
import { ApiError } from "@/services/api";
import { getPerson, listPeople } from "@/services/people.service";
import { listTerms } from "@/services/term.service";
import { canAccess } from "@/utils/access";

// Itens por página da listagem.
const PAGE_SIZE = 10;
const BASE_PATH = "/termos";

type TermsListPageProps = {
  /** searchParams da rota (?cliente=, ?situacao=, ?de=, ?ate=, ?lote= e ?page=). */
  searchParams: Record<string, string | string[] | undefined>;
};

/** Termos enviados (só ADMIN, com "Visualiza" liberado), com filtros pela URL. */
export async function TermsListPage({ searchParams }: TermsListPageProps) {
  const user = await requireFeature("terms");
  if (user.type !== "ADMIN") notFound();
  const { page, ...filters } = parseTermFilters(searchParams);

  const [result, initialClients, picked] = await Promise.all([
    listTerms({
      clientId: filters.clientId,
      status: filters.status,
      ...termPeriod(filters, user.company.timezone),
      batchId: filters.batchId,
      page,
      limit: PAGE_SIZE,
    }),
    listPeople({ type: "CLIENT", isActive: true, page: 1, limit: 20 }),
    filters.clientId
      ? getPerson(filters.clientId).catch((error: unknown) => {
          if (error instanceof ApiError && error.status === 404) notFound();
          throw error;
        })
      : undefined,
  ]);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <h1 className="text-2xl font-semibold">Documentos a assinar</h1>
      <TermsToolbar
        filters={filters}
        initialClients={initialClients.items.map((item) => ({
          id: item.id,
          name: item.name,
        }))}
        pickedClient={picked && { id: picked.id, name: picked.name }}
        canCreate={canAccess(user.access, "terms", "create")}
      />
      <TermList
        terms={result.items}
        timeZone={user.company.timezone}
        canRemove={canAccess(user.access, "terms", "remove")}
        filtered={Object.keys(termQuery(filters)).length > 0}
        footer={
          <TablePagination
            page={page}
            limit={PAGE_SIZE}
            total={result.total}
            basePath={BASE_PATH}
            query={termQuery(filters)}
          />
        }
      />
    </div>
  );
}
