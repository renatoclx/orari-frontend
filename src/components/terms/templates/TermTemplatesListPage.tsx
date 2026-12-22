import { TermTemplateList } from "@/components/terms/templates/TermTemplateList";
import { TermTemplatesToolbar } from "@/components/terms/templates/TermTemplatesToolbar";
import { TablePagination } from "@/components/shared/TablePagination";
import { requireTermTemplatesAdmin } from "@/lib/terms-guard";
import { listTermTemplates } from "@/services/term-template.service";
import { NAME_STATUS_SORT_KEYS, readSort, sortQuery } from "@/utils/sort";

// Itens por página da listagem.
const PAGE_SIZE = 10;
const BASE_PATH = "/termos/modelos";

type TermTemplatesListPageProps = {
  /** searchParams da rota (?q=, ?status=, ?ordem=, ?dir= e ?page=). */
  searchParams: Record<string, string | string[] | undefined>;
};

// Listagem de modelos de termo (só ADMIN): renderizada no servidor, com busca,
// status e página pela URL.
export async function TermTemplatesListPage({
  searchParams,
}: TermTemplatesListPageProps) {
  await requireTermTemplatesAdmin();

  const search =
    typeof searchParams.q === "string" ? searchParams.q.trim() : "";
  const status =
    searchParams.status === "active" || searchParams.status === "inactive"
      ? searchParams.status
      : undefined;
  const page = Math.max(1, Number(searchParams.page) || 1);
  // Ordem pelo cabeçalho da coluna; padrão: nome A→Z.
  const sort = readSort(searchParams, NAME_STATUS_SORT_KEYS, "name");

  const result = await listTermTemplates({
    name: search || undefined,
    sort,
    isActive: status && status === "active",
    page,
    limit: PAGE_SIZE,
  });

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <h1 className="text-2xl font-semibold">Modelos de documento</h1>
      <TermTemplatesToolbar search={search} status={status ?? "all"} />
      <TermTemplateList
        templates={result.items}
        filtered={Boolean(search || status)}
        footer={
          <TablePagination
            page={page}
            limit={PAGE_SIZE}
            total={result.total}
            basePath={BASE_PATH}
            query={{
              q: search || undefined,
              status,
              ...sortQuery(sort, "name"),
            }}
          />
        }
      />
    </div>
  );
}
