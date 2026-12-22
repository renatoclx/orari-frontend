import type { Metadata } from "next";
import { TermsListPage } from "@/components/terms/documents/TermsListPage";

export const metadata: Metadata = {
  title: "Documentos a assinar | Orari",
};

export default async function TermsPage({
  searchParams,
}: PageProps<"/termos">) {
  return <TermsListPage searchParams={await searchParams} />;
}
