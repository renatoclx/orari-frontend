import type { Metadata } from "next";
import { ClubFormPage } from "@/components/club/ClubFormPage";
import { requireClub } from "@/lib/require-club";

export const metadata: Metadata = {
  title: "Novo clube | Orari",
};

export default async function NewClubRoute() {
  await requireClub("create");
  return <ClubFormPage />;
}
