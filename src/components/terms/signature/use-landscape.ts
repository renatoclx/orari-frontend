import { useSyncExternalStore } from "react";

const QUERY = "(max-width: 767px) and (orientation: portrait)";

function subscribe(callback: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

/**
 * Verdadeiro em celular (< 768px) em pé: ali a assinatura pede o aparelho
 * deitado. Tablet e computador assinam em qualquer posição.
 */
export function useNeedsRotation(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}
