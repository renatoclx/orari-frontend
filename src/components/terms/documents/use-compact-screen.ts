import { useSyncExternalStore } from "react";

// Celular em pé (estreito) ou deitado (baixo): ali a assinatura usa a tela toda.
// Tablet e computador têm largura e altura para o diálogo normal.
const QUERY = "(max-width: 639px), (max-height: 599px)";

function subscribe(callback: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

/** Verdadeiro em celular (em pé ou deitado): o diálogo vira tela cheia. */
export function useCompactScreen(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}
