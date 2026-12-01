"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { keepSort } from "@/utils/sort";

type ListSearchProps = {
  /** Caminho da listagem (a busca vai para `?q=` dele). */
  basePath: string;
  /** Termo da busca que está na URL. */
  search: string;
  /** Texto para leitores de tela (ex.: "Buscar cliente por nome"). */
  label: string;
  /** Outros parâmetros da URL a manter na busca (ex.: filtro de status). */
  query?: Record<string, string | undefined>;
  /** Texto de exemplo do campo ("Buscar por nome" por padrão). */
  placeholder?: string;
  /** Campo maior, para o app do cliente no celular. */
  size?: "default" | "lg";
};

// A busca atualiza a listagem durante a digitação (screen-patterns.md): depois
// de uma pequena pausa, o termo vai para a URL e a página é renderizada de novo
// no servidor, a partir da primeira página.
export function ListSearch({
  basePath,
  search,
  label,
  query = {},
  placeholder = "Buscar por nome...",
  size = "default",
}: ListSearchProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(search);

  // Parâmetros mantidos, como texto: serve de dependência estável do efeito.
  const kept = new URLSearchParams(
    Object.entries(query).filter((entry): entry is [string, string] =>
      Boolean(entry[1]),
    ),
  ).toString();

  useEffect(() => {
    const term = value.trim();
    if (term === search) return;

    const timer = setTimeout(() => {
      // A ordem escolhida no cabeçalho continua ao buscar.
      const params = keepSort(searchParams, new URLSearchParams(kept));
      if (term) params.set("q", term);
      const next = params.toString();
      router.replace(next ? `${basePath}?${next}` : basePath);
    }, 350);

    return () => clearTimeout(timer);
  }, [value, search, router, basePath, kept, searchParams]);

  return (
    <div className={`relative w-full ${size === "lg" ? "" : "sm:w-72"}`}>
      <Search
        className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-muted-foreground ${
          size === "lg" ? "left-3.5 size-5" : "left-2.5 size-4"
        }`}
        aria-hidden="true"
      />
      <Input
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        aria-label={label}
        placeholder={placeholder}
        className={
          size === "lg"
            ? "h-12 bg-card pl-11 text-base md:text-base"
            : "bg-card pl-8"
        }
      />
    </div>
  );
}
