"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus } from "lucide-react";
import type { ClientOption } from "@/app/(admin)/appointment-actions";
import { useClientSearch } from "@/components/recurrences/useClientSearch";
import { Combobox } from "@/components/shared/Combobox";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Can } from "@/components/layout/Access";
import {
  DEFAULT_RECURRENCE_STATUS,
  type RecurrenceStatusFilter,
} from "@/components/recurrences/recurrence-filters";
import { keepSort } from "@/utils/sort";

type RecurrencesToolbarProps = {
  /** Primeiros clientes e o filtrado (para o nome aparecer no campo). */
  clients: ClientOption[];
  /** Cliente filtrado; "all" = todos. */
  clientId: string;
  professionals: { id: string; name: string }[];
  /** Profissional filtrado; "all" = todos. */
  professionalId: string;
  /** Status filtrado (padrão: ativas). */
  status: RecurrenceStatusFilter;
};

/** Filtros por cliente, profissional e status (na URL) e o botão de nova recorrência. */
export function RecurrencesToolbar({
  clients,
  clientId,
  professionals,
  professionalId,
  status,
}: RecurrencesToolbarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Busca de clientes no servidor, como nas contratações.
  const clientSearch = useClientSearch(
    clients,
    clientId === "all" ? "" : clientId,
  );

  // Troca um filtro e volta para a primeira página, mantendo a ordem escolhida.
  function change(key: "client" | "professional" | "status", value: string) {
    const params = keepSort(searchParams, new URLSearchParams());
    const next = {
      client: clientId,
      professional: professionalId,
      status,
      [key]: value,
    };
    if (next.client && next.client !== "all") {
      params.set("client", next.client);
    }
    if (next.professional !== "all") {
      params.set("professional", next.professional);
    }
    // O status padrão (ativas) não vai para a URL; "Todos" vai.
    if (next.status !== DEFAULT_RECURRENCE_STATUS) {
      params.set("status", next.status);
    }
    const query = params.toString();
    router.push(query ? `/recorrencias?${query}` : "/recorrencias");
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="w-full sm:w-60">
        <Combobox
          id="filter-client"
          ariaLabel="Filtrar por cliente"
          options={[
            { value: "all", label: "Todos os clientes" },
            ...clientSearch.options.map((client) => ({
              value: client.id,
              label: client.name,
            })),
          ]}
          value={clientId}
          onValueChange={(next) => {
            clientSearch.pick(next);
            change("client", next);
          }}
          placeholder="Todos os clientes"
          searchPlaceholder="Buscar cliente…"
          emptyMessage="Nenhum cliente encontrado."
          loading={clientSearch.loading}
          onSearchChange={clientSearch.search}
        />
      </div>

      <Select
        value={professionalId}
        onValueChange={(value) => change("professional", value)}
      >
        <SelectTrigger
          className="w-full sm:w-56"
          aria-label="Filtrar por profissional"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todos os profissionais</SelectItem>
          {professionals.map((item) => (
            <SelectItem key={item.id} value={item.id}>
              {item.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={status} onValueChange={(value) => change("status", value)}>
        <SelectTrigger
          className="w-full sm:w-44"
          aria-label="Filtrar por status"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todos os status</SelectItem>
          <SelectItem value="active">Ativas</SelectItem>
          <SelectItem value="inactive">Canceladas</SelectItem>
        </SelectContent>
      </Select>

      <Can feature="recurrences" action="create">
        <Button asChild className="w-full sm:ml-auto sm:w-auto">
          <Link href="/recorrencias/nova">
            <Plus aria-hidden="true" />
            Nova recorrência
          </Link>
        </Button>
      </Can>
    </div>
  );
}
