import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CashFlowPage } from "@/components/cash-flow/CashFlowPage";
import { requireFeature } from "@/lib/require-feature";

export const metadata: Metadata = {
  title: "Fluxo de caixa | Orari",
};

// Financeiro → Fluxo de caixa: só o ADMIN, com a funcionalidade no plano.
export default async function CashFlowRoute({
  searchParams,
}: PageProps<"/financeiro/fluxo-de-caixa">) {
  const user = await requireFeature("cash-flow");
  if (user.type !== "ADMIN") notFound();
  return <CashFlowPage searchParams={await searchParams} />;
}
