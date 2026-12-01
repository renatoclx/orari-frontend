"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { cn } from "cn";
import {
  DIR_PARAM,
  nextSort,
  SORT_PARAM,
  sortQuery,
  type SortState,
} from "@/utils/sort";

type SortableHeaderProps = {
  /** Texto do cabeçalho. */
  label: React.ReactNode;
  /** Coluna que a API entende (vai para ?ordem=). */
  sortKey: string;
  /** Coluna da ordem padrão da listagem (sem ?ordem= na URL). */
  defaultKey: string;
  /** Classes do `th` (ex.: estilo do cabeçalho e `hidden lg:table-cell`). */
  className?: string;
};

/**
 * Cabeçalho de coluna que ordena a listagem ao clicar (screen-patterns.md):
 * troca ?ordem= e ?dir= na URL, mantendo busca e filtros, e volta à primeira
 * página. A seta mostra a coluna e o sentido atuais.
 */
export function SortableHeader({
  label,
  sortKey,
  defaultKey,
  className,
}: SortableHeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // A página já validou a ordem; aqui basta saber qual seta mostrar.
  const current: SortState = {
    by: searchParams.get(SORT_PARAM) ?? defaultKey,
    dir: searchParams.get(DIR_PARAM) === "desc" ? "desc" : "asc",
  };
  const active = current.by === sortKey;
  const Icon = !active
    ? ArrowUpDown
    : current.dir === "asc"
      ? ArrowUp
      : ArrowDown;

  function sort() {
    const params = new URLSearchParams(searchParams);
    params.delete("page");
    for (const [name, value] of Object.entries(
      sortQuery(nextSort(current, sortKey), defaultKey),
    )) {
      if (value) params.set(name, value);
      else params.delete(name);
    }
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  }

  return (
    <th
      scope="col"
      className={className}
      aria-sort={
        active
          ? current.dir === "asc"
            ? "ascending"
            : "descending"
          : undefined
      }
    >
      <button
        type="button"
        onClick={sort}
        className={cn(
          "inline-flex items-center gap-1.5 hover:text-foreground",
          active && "text-foreground",
        )}
      >
        {label}
        <Icon
          aria-hidden="true"
          className={cn("size-3.5", !active && "opacity-50")}
        />
      </button>
    </th>
  );
}
