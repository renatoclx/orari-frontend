import type { Metadata } from "next";
import { NewClientPlanPage } from "@/components/client-plans/NewClientPlanPage";
import { requireFeature } from "@/lib/require-feature";

export const metadata: Metadata = {
  title: "Trocar plano | Orari",
};

// Troca de plano: a mesma tela da nova contratação, com o cliente fixo e a
// data da troca. É uma alteração da contratação (ação "Edita").
export default async function ChangeClientPlanRoute({
  params,
}: PageProps<"/pacotes/contratacoes/[id]/trocar">) {
  await requireFeature("contracts", "edit");
  const { id } = await params;
  return <NewClientPlanPage replacingId={id} />;
}
