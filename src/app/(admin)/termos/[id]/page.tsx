import type { Metadata } from "next";
import { TermDetailPage } from "@/components/terms/documents/TermDetailPage";

export const metadata: Metadata = {
  title: "Documento | Orari",
};

export default async function TermRoute({ params }: PageProps<"/termos/[id]">) {
  const { id } = await params;
  return <TermDetailPage id={id} />;
}
