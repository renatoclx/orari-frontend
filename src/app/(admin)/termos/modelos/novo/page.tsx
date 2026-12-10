import type { Metadata } from "next";
import { TermTemplateFormPage } from "@/components/terms/templates/TermTemplateFormPage";

export const metadata: Metadata = {
  title: "Novo modelo de termo | Orari",
};

export default function NewTermTemplateRoute() {
  return <TermTemplateFormPage />;
}
