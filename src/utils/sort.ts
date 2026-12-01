// Ordenação das listagens pelo cabeçalho da coluna, guardada na URL
// (?ordem=<coluna>&dir=desc). Fica num .ts comum: a página (servidor) lê e
// valida; o cabeçalho (cliente) monta o próximo endereço.

export type SortDir = "asc" | "desc";

export type SortState<Key extends string = string> = {
  by: Key;
  dir: SortDir;
};

/** Parâmetros da URL; a ordem padrão (coluna padrão, A→Z) não aparece. */
export const SORT_PARAM = "ordem";
export const DIR_PARAM = "dir";

/**
 * Lê a ordem da URL, aceitando só as colunas da listagem; valor desconhecido
 * volta ao padrão (coluna padrão, crescente), sem quebrar a página.
 */
export function readSort<Key extends string>(
  searchParams: Record<string, string | string[] | undefined>,
  keys: readonly Key[],
  fallback: Key,
): SortState<Key> {
  const by = searchParams[SORT_PARAM];
  const dir = searchParams[DIR_PARAM];
  return {
    by: keys.find((key) => key === by) ?? fallback,
    dir: dir === "desc" ? "desc" : "asc",
  };
}

/** Parâmetros a manter nos links (paginação, busca, filtros); vazio no padrão. */
export function sortQuery(
  sort: SortState,
  fallback: string,
): Record<string, string | undefined> {
  return {
    [SORT_PARAM]:
      sort.by === fallback && sort.dir === "asc" ? undefined : sort.by,
    [DIR_PARAM]: sort.dir === "desc" ? "desc" : undefined,
  };
}

/**
 * Próxima ordem ao clicar numa coluna: a mesma coluna inverte o sentido; outra
 * começa crescente.
 */
export function nextSort(current: SortState, clicked: string): SortState {
  if (current.by !== clicked) return { by: clicked, dir: "asc" };
  return { by: clicked, dir: current.dir === "asc" ? "desc" : "asc" };
}

/** Colunas das listagens só com nome e status (métodos, categorias…). */
export const NAME_STATUS_SORT_KEYS = ["name", "status"] as const;
export type NameStatusSortKey = (typeof NAME_STATUS_SORT_KEYS)[number];

/**
 * Copia a ordem da URL atual para um novo endereço: a busca e os filtros a
 * mantêm ao trocar a URL.
 */
export function keepSort(
  from: Pick<URLSearchParams, "get">,
  to: URLSearchParams,
): URLSearchParams {
  for (const name of [SORT_PARAM, DIR_PARAM]) {
    const value = from.get(name);
    if (value) to.set(name, value);
  }
  return to;
}

/** Ordem pedida à API (sortBy/sortDir), quando a tela informou uma. */
export function appendSort(query: URLSearchParams, sort?: SortState): void {
  if (!sort) return;
  query.set("sortBy", sort.by);
  query.set("sortDir", sort.dir);
}
