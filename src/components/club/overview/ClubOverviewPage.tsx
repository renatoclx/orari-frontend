import { monthOf } from "@/components/client-portfolio/portfolio-filters";
import { ClubAwayList } from "@/components/club/overview/ClubAwayList";
import {
  ClubPeriodCards,
  ClubTodayCards,
} from "@/components/club/overview/ClubOverviewCards";
import { ClubOverviewToolbar } from "@/components/club/overview/ClubOverviewToolbar";
import { ClubUsageTable } from "@/components/club/overview/ClubUsageTable";
import {
  CLUB_OVERVIEW_PATH,
  periodTitle,
} from "@/components/club/overview/overview-filters";
import {
  packagesReportQuery,
  readPackagesReportFilters,
} from "@/components/packages-report/packages-report-filters";
import { TablePagination } from "@/components/shared/TablePagination";
import { getCurrentUser } from "@/services/auth.service";
import { getClubOverview, listClubAway } from "@/services/club.service";
import { canAccess } from "@/utils/access";
import { toDateString } from "@/utils/time";

const PAGE_SIZE = 10;

/** Visão geral do Clube (screens/clube.md): período e página pela URL. */
export async function ClubOverviewPage({
  searchParams,
}: {
  /** ?de=, ?ate= e ?page=. */
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const { company, access } = await getCurrentUser();
  const today = toDateString(new Date(), company.timezone);
  const filters = readPackagesReportFilters(searchParams);
  const query = packagesReportQuery(filters, monthOf(today));
  const page = Math.max(1, Number(searchParams.page) || 1);

  const [overview, away] = await Promise.all([
    getClubOverview({
      from: filters.from || undefined,
      to: filters.to || undefined,
    }),
    listClubAway({ page, limit: PAGE_SIZE }),
  ]);

  // relative: os absolutos de dentro (sr-only) não esticam a página além da
  // rolagem própria.
  return (
    <div className="relative -m-1 flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-1">
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Visão geral</h1>
        <ClubOverviewToolbar filters={filters} today={today} />
      </div>
      <ClubPeriodCards
        title={periodTitle(filters, today)}
        period={overview.period}
      />
      <ClubTodayCards today={overview.today} />
      {/* Fora de um flex, os cartões crescem com o conteúdo: quem rola é a página. */}
      <div>
        <ClubAwayList
          members={away.items}
          timeZone={company.timezone}
          canSeeClients={canAccess(access, "clients")}
          footer={
            <TablePagination
              page={page}
              limit={PAGE_SIZE}
              total={away.total}
              basePath={CLUB_OVERVIEW_PATH}
              query={Object.fromEntries(query)}
            />
          }
        />
      </div>
      <div>
        <ClubUsageTable usage={overview.usage} />
      </div>
    </div>
  );
}
