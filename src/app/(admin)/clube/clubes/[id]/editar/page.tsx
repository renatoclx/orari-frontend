import type { Metadata } from "next";
import { ClubFormPage } from "@/components/club/ClubFormPage";
import { requireClub } from "@/lib/require-club";

export const metadata: Metadata = {
  title: "Alterar clube | Orari",
};

export default async function EditClubRoute({
  params,
}: PageProps<"/clube/clubes/[id]/editar">) {
  await requireClub("edit");
  const { id } = await params;
  return <ClubFormPage id={id} />;
}
