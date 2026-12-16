"use client";

import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import { createContext, useContext } from "react";
import { TERM_VARIABLES_BY_KEY } from "@/components/terms/term-variables";

/**
 * Rótulo de cada campo do atendimento, pela chave. Vem por contexto para a
 * etiqueta acompanhar a renomeação do campo sem reescrever o texto.
 */
export const PlaceholderLabelsContext = createContext<Map<string, string>>(
  new Map(),
);

// Etiqueta dentro do texto: mostra o nome do dado, nunca a chave técnica.
export function PlaceholderChip({ node, selected }: ReactNodeViewProps) {
  const fieldLabels = useContext(PlaceholderLabelsContext);
  const { source, key } = node.attrs as { source: string; key: string };
  const label =
    source === "variable"
      ? (TERM_VARIABLES_BY_KEY.get(key)?.label ?? key)
      : fieldLabels.get(key) || "Campo sem nome";

  return (
    <NodeViewWrapper
      as="span"
      className={`mx-0.5 inline-block rounded-md px-1.5 align-baseline text-sm font-medium ${
        source === "variable"
          ? "bg-primary/10 text-primary"
          : "bg-brand/15 text-foreground"
      } ${selected ? "ring-2 ring-ring" : ""}`}
      data-placeholder-source={source}
    >
      {label}
    </NodeViewWrapper>
  );
}
