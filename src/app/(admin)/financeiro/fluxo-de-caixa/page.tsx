import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireFeature } from "@/lib/require-feature";

export const metadata: Metadata = {
  title: "Fluxo de caixa | Orari",
};

// Financeiro → Fluxo de caixa: só o ADMIN, com a funcionalidade no plano.
export default async function CashFlowRoute() {
  const user = await requireFeature("cash-flow");
  if (user.type !== "ADMIN") notFound();
  return <h1 className="text-2xl font-semibold">Fluxo de caixa</h1>;
}
