import type { Metadata } from "next";
import { TermTemplatesListPage } from "@/components/terms/templates/TermTemplatesListPage";

export const metadata: Metadata = {
  title: "Modelos de documento | Orari",
};

export default async function TermTemplatesPage({
  searchParams,
}: PageProps<"/termos/modelos">) {
  return <TermTemplatesListPage searchParams={await searchParams} />;
}
