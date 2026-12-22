import Link from "next/link";
import { UserPlus } from "lucide-react";
import {
  ClientClubPayments,
  ClientClubVisits,
} from "@/components/club/client/ClientClubLists";
import {
  ClientClubAttendance,
  ClientClubCard,
} from "@/components/club/client/ClientClubSummary";
import { firstName } from "@/components/club/coverage-text";
import { TablePagination } from "@/components/shared/TablePagination";
import { Button } from "@/components/ui/button";
import {
  getClientClub,
  listClientClubPayments,
  listClientClubVisits,
} from "@/services/club.service";

const PAGE_SIZE = 10;
// Duas listas na mesma aba: cada uma com a sua página na URL.
const VISITS_PARAM = "page";
const PAYMENTS_PARAM = "pagamentos";

type ClientClubTabProps = {
  client: { id: string; name: string };
  /** Cliente ativo e permissão de inscrever. */
  canSubscribe: boolean;
  timeZone: string;
  /** Hoje no fuso da empresa, "aaaa-mm-dd". */
  today: string;
  basePath: string;
  searchParams: Record<string, string | string[] | undefined>;
};

const SubscribeButton = ({ clientId }: { clientId: string }) => (
  <Button asChild className="max-sm:w-full">
    <Link href={`/clube/assinantes/nova?cliente=${clientId}`}>
      <UserPlus aria-hidden="true" />
      Inscrever cliente
    </Link>
  </Button>
);

/** Aba Clube do histórico: o clube, a frequência, as visitas e os pagamentos. */
export async function ClientClubTab({
  client,
  canSubscribe,
  timeZone,
  today,
  basePath,
  searchParams,
}: ClientClubTabProps) {
  const pageOf = (param: string) =>
    Math.max(1, Number(searchParams[param]) || 1);
  const visitsPage = pageOf(VISITS_PARAM);
  const paymentsPage = pageOf(PAYMENTS_PARAM);

  const [club, visits, payments] = await Promise.all([
    getClientClub(client.id),
    listClientClubVisits(client.id, { page: visitsPage, limit: PAGE_SIZE }),
    listClientClubPayments(client.id, {
      page: paymentsPage,
      limit: PAGE_SIZE,
    }),
  ]);

  if (!club.subscription) {
    return (
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 rounded-card border border-border bg-card p-8 text-center">
        <p className="text-sm text-muted-foreground">
          {firstName(client.name)} ainda não tem um clube.
        </p>
        {canSubscribe && <SubscribeButton clientId={client.id} />}
      </div>
    );
  }

  // Trocar a página de uma lista mantém a da outra.
  const pageText = (page: number) => (page > 1 ? String(page) : undefined);

  return (
    // relative: os absolutos de dentro (sr-only) não esticam a página.
    <div className="relative -m-1 min-h-0 flex-1 space-y-4 overflow-y-auto p-1">
      {club.subscription.status === "ENDED" && canSubscribe && (
        <div className="flex sm:justify-end">
          <SubscribeButton clientId={client.id} />
        </div>
      )}
      <div className="grid gap-4 xl:grid-cols-2">
        <ClientClubCard
          subscription={club.subscription}
          clientName={client.name}
        />
        <ClientClubAttendance
          attendance={club.attendance}
          timeZone={timeZone}
        />
      </div>
      <ClientClubVisits
        visits={visits.items}
        timeZone={timeZone}
        footer={
          <TablePagination
            page={visitsPage}
            limit={PAGE_SIZE}
            total={visits.total}
            basePath={basePath}
            pageParam={VISITS_PARAM}
            query={{ aba: "clube", [PAYMENTS_PARAM]: pageText(paymentsPage) }}
          />
        }
      />
      <ClientClubPayments
        payments={payments.items}
        today={today}
        timeZone={timeZone}
        footer={
          <TablePagination
            page={paymentsPage}
            limit={PAGE_SIZE}
            total={payments.total}
            basePath={basePath}
            pageParam={PAYMENTS_PARAM}
            query={{ aba: "clube", [VISITS_PARAM]: pageText(visitsPage) }}
          />
        }
      />
    </div>
  );
}
