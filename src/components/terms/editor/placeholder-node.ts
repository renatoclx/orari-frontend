import { mergeAttributes, Node, ReactNodeViewRenderer } from "@tiptap/react";
import { PlaceholderChip } from "@/components/terms/editor/PlaceholderChip";

/**
 * Etiqueta de variável ou campo dentro do texto. É um nó "atômico": apaga e
 * move inteiro, e ninguém digita a chave à mão (evita campo escrito errado).
 * O nome "placeholder" e os atributos são os que a API aceita.
 */
export const PlaceholderNode = Node.create({
  name: "placeholder",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      source: { default: "variable" },
      key: { default: "" },
    };
  },

  // Colar do próprio editor preserva a etiqueta; HTML de fora não a cria.
  parseHTML() {
    return [{ tag: "span[data-term-placeholder]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "span",
      mergeAttributes(HTMLAttributes, { "data-term-placeholder": "" }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(PlaceholderChip);
  },
});
