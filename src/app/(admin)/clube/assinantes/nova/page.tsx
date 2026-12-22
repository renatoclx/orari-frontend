import type { Metadata } from "next";
import { NewSubscriptionPage } from "@/components/club/NewSubscriptionPage";
import { requireClub } from "@/lib/require-club";

export const metadata: Metadata = {
  title: "Inscrever cliente | Orari",
};

export default async function NewClubSubscriptionRoute() {
  await requireClub("create");
  return <NewSubscriptionPage />;
}
