import { notFound } from "next/navigation";
import { CompaniesToolbar } from "@/components/companies/CompaniesToolbar";
import { CompanyList } from "@/components/companies/CompanyList";
import { TablePagination } from "@/components/shared/TablePagination";
import { getCurrentUser } from "@/services/auth.service";
import { listCompanies, COMPANY_SORT_KEYS } from "@/services/company.service";
import { readSort, sortQuery } from "@/utils/sort";

// Itens por página da listagem.
const PAGE_SIZE = 10;
const BASE_PATH = "/empresas";

/** Filtro de status da URL (?status=): sem ele, ativas e inativas. */
export const COMPANY_STATUS_FILTERS = [
  { id: "todas", label: "Todas as empresas", isActive: undefined },
  { id: "ativas", label: "Ativas", isActive: true },
  { id: "inativas", label: "Inativas", isActive: false },
] as const;

type CompaniesListPageProps = {
  /** searchParams da rota (?status=, ?ordem=, ?dir= e ?page=). */
  searchParams: Record<string, string | string[] | undefined>;
};

// Empresas (screens/empresas.md): só o SUPER_ADMIN. Quem não é recebe 404, como se
// a tela não existisse (a API também recusa). A página é renderizada no servidor,
// com o status e a página pela URL.
export async function CompaniesListPage({
  searchParams,
}: CompaniesListPageProps) {
  const currentUser = await getCurrentUser();
  if (currentUser.type !== "SUPER_ADMIN") notFound();

  const filter =
    COMPANY_STATUS_FILTERS.find((item) => item.id === searchParams.status) ??
    COMPANY_STATUS_FILTERS[0];
  const page = Math.max(1, Number(searchParams.page) || 1);
  // Ordem pelo cabeçalho da coluna; padrão: razão social A→Z.
  const sort = readSort(searchParams, COMPANY_SORT_KEYS, "corporateReason");

  const result = await listCompanies({
    isActive: filter.isActive,
    sort,
    page,
    limit: PAGE_SIZE,
  });

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <h1 className="text-2xl font-semibold">Empresas</h1>
      <CompaniesToolbar status={filter.id} currentUserId={currentUser.id} />
      <CompanyList
        companies={result.items}
        ownCompanyId={currentUser.company.id}
        currentUserId={currentUser.id}
        filtered={filter.isActive !== undefined}
        footer={
          <TablePagination
            page={page}
            limit={PAGE_SIZE}
            total={result.total}
            basePath={BASE_PATH}
            query={{
              status: filter.id === "todas" ? undefined : filter.id,
              ...sortQuery(sort, "corporateReason"),
            }}
          />
        }
      />
    </div>
  );
}
