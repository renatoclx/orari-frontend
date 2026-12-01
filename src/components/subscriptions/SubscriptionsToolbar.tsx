"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { SUBSCRIPTION_FILTERS } from "@/components/subscriptions/subscription-filters";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { keepSort } from "@/utils/sort";

const BASE_PATH = "/assinaturas";

/** Filtro de situação, na URL (o servidor filtra a lista). */
export function SubscriptionsToolbar({ filter }: { filter: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Troca a situação mantendo a ordem escolhida no cabeçalho.
  function change(next: string) {
    const params = keepSort(searchParams, new URLSearchParams());
    if (next !== SUBSCRIPTION_FILTERS[0].id) params.set("situacao", next);
    const query = params.toString();
    router.push(query ? `${BASE_PATH}?${query}` : BASE_PATH);
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Select value={filter} onValueChange={change}>
        <SelectTrigger
          className="w-full sm:w-56"
          aria-label="Filtrar por situação"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {SUBSCRIPTION_FILTERS.map((option) => (
            <SelectItem key={option.id} value={option.id}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
