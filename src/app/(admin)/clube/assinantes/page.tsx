import type { Metadata } from "next";
import { SubscriptionsListPage } from "@/components/club/SubscriptionsListPage";
import { requireClub } from "@/lib/require-club";

export const metadata: Metadata = {
  title: "Assinantes do clube | Orari",
};

export default async function ClubSubscriptionsPage({
  searchParams,
}: PageProps<"/clube/assinantes">) {
  await requireClub();
  return <SubscriptionsListPage searchParams={await searchParams} />;
}
