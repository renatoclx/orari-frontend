import type { Metadata } from "next";
import { ClubOverviewPage } from "@/components/club/overview/ClubOverviewPage";
import { requireClub } from "@/lib/require-club";

export const metadata: Metadata = {
  title: "Visão geral do clube | Orari",
};

export default async function ClubOverviewRoute({
  searchParams,
}: PageProps<"/clube">) {
  await requireClub();
  return <ClubOverviewPage searchParams={await searchParams} />;
}
