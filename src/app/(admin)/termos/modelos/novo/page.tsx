import type { Metadata } from "next";
import { TermTemplateFormPage } from "@/components/terms/templates/TermTemplateFormPage";

export const metadata: Metadata = {
  title: "Novo modelo de documento | Orari",
};

export default function NewTermTemplateRoute() {
  return <TermTemplateFormPage />;
}
