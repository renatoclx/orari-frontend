import { CashFlowCards } from "@/components/cash-flow/CashFlowCards";
import { CashFlowChart } from "@/components/cash-flow/CashFlowChart";
import { parseCashFlowFilters } from "@/components/cash-flow/cash-flow-filters";
import { CashFlowMobileList } from "@/components/cash-flow/CashFlowMobileList";
import { CashFlowPending } from "@/components/cash-flow/CashFlowPending";
import { CashFlowSheet } from "@/components/cash-flow/CashFlowSheet";
import { CashFlowToolbar } from "@/components/cash-flow/CashFlowToolbar";
import { OpeningBalanceBar } from "@/components/cash-flow/OpeningBalanceDialog";
import { getCashFlow } from "@/services/cash-flow.service";

/**
 * Fluxo de caixa (screens/fluxo-de-caixa.md): renderizado no servidor, com a
 * visão e o mês pela URL.
 */
export async function CashFlowPage({
  searchParams,
}: {
  /** ?visao=diario|mensal e ?mes=aaaa-mm. */
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const filters = parseCashFlowFilters(searchParams);
  const data = await getCashFlow(filters);

  return (
    <div className="relative -m-1 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-1">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Fluxo de caixa</h1>
        <p className="text-sm text-muted-foreground">
          Saiba quanto sobrou no fim de cada dia e se o dinheiro vai dar
          para pagar as contas que estão chegando.
        </p>
      </div>
      <CashFlowToolbar
        view={data.view}
        month={data.month}
        currentMonth={data.today.slice(0, 7)}
      />
      <OpeningBalanceBar opening={data.opening} today={data.today} />
      <CashFlowCards data={data} />
      <CashFlowPending pending={data.pending} />
      <CashFlowChart data={data} />
      <CashFlowSheet data={data} />
      <CashFlowMobileList data={data} />
    </div>
  );
}
