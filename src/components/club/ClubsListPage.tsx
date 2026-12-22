import { ClubList } from "@/components/club/ClubList";
import { ClubsToolbar } from "@/components/club/ClubsToolbar";
import { TablePagination } from "@/components/shared/TablePagination";
import { listClubs } from "@/services/club.service";

const PAGE_SIZE = 10;
const BASE_PATH = "/clube/clubes";

type ClubsListPageProps = {
  /** searchParams da rota (?q=, ?status= e ?page=). */
  searchParams: Record<string, string | string[] | undefined>;
};

// Listagem de clubes: renderizada no servidor, com busca, status e página pela URL.
export async function ClubsListPage({ searchParams }: ClubsListPageProps) {
  const search =
    typeof searchParams.q === "string" ? searchParams.q.trim() : "";
  const status =
    searchParams.status === "active" || searchParams.status === "inactive"
      ? searchParams.status
      : undefined;
  const page = Math.max(1, Number(searchParams.page) || 1);

  const result = await listClubs({
    search,
    isActive: status && status === "active",
    page,
    limit: PAGE_SIZE,
  });

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <h1 className="text-2xl font-semibold">Clubes</h1>
      <ClubsToolbar search={search} status={status ?? "all"} />
      <ClubList
        clubs={result.items}
        filtered={Boolean(search || status)}
        footer={
          <TablePagination
            page={page}
            limit={PAGE_SIZE}
            total={result.total}
            basePath={BASE_PATH}
            query={{ q: search || undefined, status }}
          />
        }
      />
    </div>
  );
}
