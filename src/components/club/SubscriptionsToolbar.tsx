"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CalendarClock, UserPlus } from "lucide-react";
import {
  toleranceLabel,
  SUBSCRIPTION_STATUS,
  SUBSCRIPTION_STATUSES,
} from "@/components/club/club-text";
import { ToleranceDialog } from "@/components/club/ToleranceDialog";
import { Can } from "@/components/layout/Access";
import { ListSearch } from "@/components/shared/ListSearch";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const BASE_PATH = "/clube/assinantes";
// Valor das opções "Todos": o filtro sai da URL.
const ALL = "all";

type SubscriptionsToolbarProps = {
  search: string;
  /** Filtros atuais; "all" = sem filtro. */
  status: string;
  clubId: string;
  clubs: { id: string; name: string }[];
  toleranceDays: number;
};

/** Busca, filtros por situação e clube, tolerância de atraso e inscrição. */
export function SubscriptionsToolbar({
  search,
  status,
  clubId,
  clubs,
  toleranceDays,
}: SubscriptionsToolbarProps) {
  const router = useRouter();
  const [toleranceOpen, setToleranceOpen] = useState(false);

  // Troca um filtro mantendo a busca, e volta para a primeira página.
  function change(patch: { status?: string; club?: string }) {
    const params = new URLSearchParams();
    if (search) params.set("q", search);
    const next = { status, club: clubId, ...patch };
    if (next.status !== ALL) params.set("status", next.status);
    if (next.club !== ALL) params.set("club", next.club);
    const query = params.toString();
    router.push(query ? `${BASE_PATH}?${query}` : BASE_PATH);
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <ListSearch
        basePath={BASE_PATH}
        search={search}
        label="Buscar assinante por nome"
        query={{
          status: status === ALL ? undefined : status,
          club: clubId === ALL ? undefined : clubId,
        }}
      />
      {/* Lado a lado no celular: sobra mais tela para a lista. */}
      <div className="grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto">
        <Select
          value={status}
          onValueChange={(next) => change({ status: next })}
        >
          <SelectTrigger
            className="w-full sm:w-52"
            aria-label="Filtrar por situação"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todas as situações</SelectItem>
            {SUBSCRIPTION_STATUSES.map((item) => (
              <SelectItem key={item} value={item}>
                {SUBSCRIPTION_STATUS[item].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={clubId} onValueChange={(next) => change({ club: next })}>
          <SelectTrigger
            className="w-full sm:w-44"
            aria-label="Filtrar por clube"
          >
            <SelectValue placeholder="Todos os clubes" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todos os clubes</SelectItem>
            {clubs.map((club) => (
              <SelectItem key={club.id} value={club.id}>
                {club.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* No celular, a tolerância (rara) fica só no ícone, ao lado da ação
          principal: sobra mais tela para a lista. */}
      <div className="flex w-full gap-2 max-sm:flex-row-reverse sm:ml-auto sm:w-auto">
        <Can feature="club" action="edit">
          <Button
            variant="outline"
            className="max-sm:size-10 max-sm:p-0"
            onClick={() => setToleranceOpen(true)}
          >
            <CalendarClock aria-hidden="true" />
            <span className="max-sm:sr-only">
              {toleranceLabel(toleranceDays)}
            </span>
          </Button>
        </Can>
        <Can feature="club" action="create">
          <Button asChild className="max-sm:flex-1">
            <Link href={`${BASE_PATH}/nova`}>
              <UserPlus aria-hidden="true" />
              Inscrever cliente
            </Link>
          </Button>
        </Can>
      </div>

      <ToleranceDialog
        open={toleranceOpen}
        onOpenChange={setToleranceOpen}
        toleranceDays={toleranceDays}
      />
    </div>
  );
}
