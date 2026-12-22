import { SUBSCRIPTION_STATUSES } from "@/components/club/club-text";
import { SubscriptionList } from "@/components/club/SubscriptionList";
import { SubscriptionsToolbar } from "@/components/club/SubscriptionsToolbar";
import { TablePagination } from "@/components/shared/TablePagination";
import { getCurrentUser } from "@/services/auth.service";
import {
  getClubSettings,
  listClubs,
  listClubSubscriptions,
} from "@/services/club.service";
import { listPaymentMethods } from "@/services/payment-method.service";
import { canAccess } from "@/utils/access";
import { toDateString } from "@/utils/time";

const PAGE_SIZE = 10;
const BASE_PATH = "/clube/assinantes";

type SubscriptionsListPageProps = {
  /** searchParams da rota (?q=, ?status=, ?club= e ?page=). */
  searchParams: Record<string, string | string[] | undefined>;
};

// Listagem de assinantes: renderizada no servidor, com busca, filtros e página pela URL.
export async function SubscriptionsListPage({
  searchParams,
}: SubscriptionsListPageProps) {
  const search =
    typeof searchParams.q === "string" ? searchParams.q.trim() : "";
  const status = SUBSCRIPTION_STATUSES.find(
    (item) => item === searchParams.status,
  );
  const clubId =
    typeof searchParams.club === "string" && searchParams.club
      ? searchParams.club
      : undefined;
  const page = Math.max(1, Number(searchParams.page) || 1);

  const { company, access } = await getCurrentUser();
  const [result, clubs, settings, methods] = await Promise.all([
    listClubSubscriptions({ search, status, clubId, page, limit: PAGE_SIZE }),
    // Também os inativos: podem ter assinantes, e o filtro precisa deles.
    listClubs({ page: 1, limit: 100 }),
    getClubSettings(),
    // Sem ver os métodos de pagamento, a API recusa a lista: fica vazia.
    canAccess(access, "payment-methods")
      ? listPaymentMethods({ isActive: true, page: 1, limit: 100 })
      : null,
  ]);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <h1 className="text-2xl font-semibold">Assinantes</h1>
      <SubscriptionsToolbar
        search={search}
        status={status ?? "all"}
        clubId={clubId ?? "all"}
        clubs={clubs.items.map(({ id, name }) => ({ id, name }))}
        toleranceDays={settings.toleranceDays}
      />
      <SubscriptionList
        items={result.items}
        clubs={clubs.items.filter((club) => club.isActive)}
        methods={methods?.items ?? []}
        toleranceDays={settings.toleranceDays}
        timeZone={company.timezone}
        today={toDateString(new Date(), company.timezone)}
        filtered={Boolean(search || status || clubId)}
        footer={
          <TablePagination
            page={page}
            limit={PAGE_SIZE}
            total={result.total}
            basePath={BASE_PATH}
            query={{ q: search || undefined, status, club: clubId }}
          />
        }
      />
    </div>
  );
}
