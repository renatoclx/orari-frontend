"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Send, X } from "lucide-react";
import type { ClientOption } from "@/app/(admin)/appointment-actions";
import { useClientSearch } from "@/components/recurrences/useClientSearch";
import { Combobox } from "@/components/shared/Combobox";
import { DatePicker } from "@/components/shared/DatePicker";
import { TERM_STATUS_LABELS } from "@/components/terms/documents/term-status";
import {
  termQuery,
  type TermFilters,
} from "@/components/terms/documents/term-filters";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { TermStatus } from "@/types/term-document";

const BASE_PATH = "/termos";
// O Radix Select não aceita valor vazio: "ALL" é "sem filtro".
const ALL = "ALL";

type TermsToolbarProps = {
  filters: Omit<TermFilters, "page">;
  /** Primeiros clientes ativos; a busca no servidor cobre os demais. */
  initialClients: ClientOption[];
  /** Cliente do filtro (pode estar fora dos primeiros ou inativo). */
  pickedClient?: ClientOption;
  /** "Cria" liberado: mostra o botão de enviar. */
  canCreate: boolean;
};

/** Filtros (situação, cliente, período) e botão "Enviar termos"; cada escolha vai para a URL. */
export function TermsToolbar({
  filters,
  initialClients,
  pickedClient,
  canCreate,
}: TermsToolbarProps) {
  const router = useRouter();
  const clients = useClientSearch(
    initialClients,
    filters.clientId ?? "",
    pickedClient,
  );
  const hasFilters = Object.keys(termQuery(filters)).length > 0;

  function apply(next: Partial<Omit<TermFilters, "page">>) {
    const text = new URLSearchParams(
      termQuery({ ...filters, ...next }),
    ).toString();
    router.push(text ? `${BASE_PATH}?${text}` : BASE_PATH);
  }

  // Um valor novo no DatePicker troca o `key`: ele recomeça do valor da URL.
  const dateKey = `${filters.from ?? ""}|${filters.to ?? ""}`;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="grid flex-1 gap-3 sm:grid-cols-2 xl:grid-cols-[1.4fr_1.2fr_1fr_1fr_auto]">
        <Combobox
          id="terms-client"
          ariaLabel="Filtrar por cliente"
          options={clients.options.map((item) => ({
            value: item.id,
            label: item.name,
          }))}
          value={filters.clientId ?? ""}
          onValueChange={(next) => {
            clients.pick(next);
            apply({ clientId: next || undefined });
          }}
          placeholder="Cliente"
          searchPlaceholder="Buscar cliente…"
          emptyMessage="Nenhum cliente encontrado."
          loading={clients.loading}
          onSearchChange={clients.search}
        />

        <Select
          value={filters.status ?? ALL}
          onValueChange={(next) =>
            apply({ status: next === ALL ? undefined : (next as TermStatus) })
          }
        >
          <SelectTrigger className="w-full" aria-label="Filtrar por situação">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todas as situações</SelectItem>
            {(Object.keys(TERM_STATUS_LABELS) as TermStatus[]).map((status) => (
              <SelectItem key={status} value={status}>
                {TERM_STATUS_LABELS[status]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <DatePicker
          key={`from-${dateKey}`}
          id="terms-from"
          name="from"
          placeholder="Enviado de"
          initialValue={filters.from}
          onValueChange={(next) => apply({ from: next || undefined })}
        />
        <DatePicker
          key={`to-${dateKey}`}
          id="terms-to"
          name="to"
          placeholder="Enviado até"
          initialValue={filters.to}
          onValueChange={(next) => apply({ to: next || undefined })}
        />

        {hasFilters && (
          <Button variant="ghost" onClick={() => router.push(BASE_PATH)}>
            <X aria-hidden="true" />
            Limpar
          </Button>
        )}
      </div>

      {filters.batchId && (
        // Chip do filtro de lote (vem do fim do envio): tira só ele, sem mexer nos outros filtros.
        <Button
          variant="outline"
          size="sm"
          className="w-full sm:w-auto"
          onClick={() => apply({ batchId: undefined })}
        >
          <X aria-hidden="true" />
          Só deste envio
          <span className="sr-only"> (remover filtro)</span>
        </Button>
      )}

      {canCreate && (
        <Button asChild className="w-full sm:ml-auto sm:w-auto">
          <Link href={`${BASE_PATH}/enviar`}>
            <Send aria-hidden="true" />
            Enviar documentos
          </Link>
        </Button>
      )}
    </div>
  );
}
