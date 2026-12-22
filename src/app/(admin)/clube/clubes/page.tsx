import type { Metadata } from "next";
import { ClubsListPage } from "@/components/club/ClubsListPage";
import { requireClub } from "@/lib/require-club";

export const metadata: Metadata = {
  title: "Clubes | Orari",
};

export default async function ClubsPage({
  searchParams,
}: PageProps<"/clube/clubes">) {
  await requireClub();
  return <ClubsListPage searchParams={await searchParams} />;
}
