import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense } from "react";
import {
  AGENDA_VIEW_COOKIE,
  parseAgendaView,
} from "@/components/agenda/agenda-href";
import { AgendaDayPage } from "@/components/agenda/AgendaDayPage";
import { AgendaLoading } from "@/components/agenda/AgendaLoading";
import { AgendaWeekPage } from "@/components/agenda/AgendaWeekPage";
import { requireFeature } from "@/lib/require-feature";

export const metadata: Metadata = {
  title: "Agendamentos | Orari",
};

export default async function AgendaPage({ searchParams }: PageProps<"/">) {
  await requireFeature("appointments");
  const params = await searchParams;
  const date = typeof params.date === "string" ? params.date : "";

  // Visão: a da URL (?visao=); sem ela, a última escolhida neste navegador
  // (cookie); sem nenhuma, o dia.
  const view =
    parseAgendaView(params.visao) ??
    parseAgendaView((await cookies()).get(AGENDA_VIEW_COOKIE)?.value) ??
    "dia";

  // A chave troca com a visão e o dia (e, na semana, com o profissional, que
  // é buscado no servidor): o esqueleto aparece enquanto a nova agenda carrega
  // (um loading.tsx na raiz valeria para todas as telas da área).
  const professional =
    view === "semana" && typeof params.professional === "string"
      ? params.professional
      : "";
  return (
    <Suspense
      key={`${view}-${date}-${professional}`}
      fallback={<AgendaLoading />}
    >
      {view === "semana" ? (
        <AgendaWeekPage searchParams={params} />
      ) : (
        <AgendaDayPage searchParams={params} />
      )}
    </Suspense>
  );
}
