// Funções puras sobre o texto do termo (JSON do editor). Nenhuma muda a
// entrada: o formulário guarda o texto no estado do React.
import { TERM_VARIABLES_BY_KEY } from "@/components/terms/term-variables";
import type {
  TermBlock,
  TermCheckItem,
  TermDoc,
  TermField,
  TermInline,
} from "@/types/term";

/** Conteúdo que forma uma versão do modelo (o que muda cria versão nova). */
export type TermVersionDraft = {
  title: string;
  subtitle: string;
  body: TermDoc;
  fields: TermField[];
  checkItems: TermCheckItem[];
};

export function emptyTermDoc(): TermDoc {
  return { type: "doc", content: [{ type: "paragraph" }] };
}

/** Aplica `mapInline` a cada trecho do texto, em todos os níveis. */
function mapInlines(
  doc: TermDoc,
  mapInline: (inline: TermInline) => TermInline[],
): TermDoc {
  const mapBlock = (block: TermBlock): TermBlock => {
    if (block.type === "paragraph" || block.type === "heading") {
      return block.content
        ? { ...block, content: block.content.flatMap(mapInline) }
        : { ...block };
    }
    return { ...block, content: block.content.map(mapBlock) };
  };
  return { ...doc, content: doc.content.map(mapBlock) };
}

/**
 * Texto de exemplo: cada variável vira o seu exemplo e cada campo vira
 * "[Rótulo]", ambos em negrito para o leitor ver onde entram os dados.
 */
export function fillForPreview(doc: TermDoc, fields: TermField[]): TermDoc {
  const labels = new Map(fields.map((field) => [field.key, field.label]));
  return mapInlines(doc, (inline) => {
    if (inline.type !== "placeholder") return [inline];
    const { source, key } = inline.attrs;
    const text =
      source === "variable"
        ? (TERM_VARIABLES_BY_KEY.get(key)?.sample ?? key)
        : `[${labels.get(key) || "Campo sem nome"}]`;
    return [{ type: "text", text, marks: [{ type: "bold" }] }];
  });
}

/** Quantas vezes o campo aparece no texto (para avisar antes de excluí-lo). */
export function countFieldUses(doc: TermDoc, key: string): number {
  let count = 0;
  mapInlines(doc, (inline) => {
    if (
      inline.type === "placeholder" &&
      inline.attrs.source === "field" &&
      inline.attrs.key === key
    ) {
      count += 1;
    }
    return [inline];
  });
  return count;
}

/** Chaves dos campos que têm etiqueta no texto (sem repetir). */
export function collectFieldKeys(doc: TermDoc): Set<string> {
  const keys = new Set<string>();
  mapInlines(doc, (inline) => {
    if (inline.type === "placeholder" && inline.attrs.source === "field") {
      keys.add(inline.attrs.key);
    }
    return [inline];
  });
  return keys;
}

/** Tira do texto as etiquetas de um campo excluído. */
export function removeFieldPlaceholders(doc: TermDoc, key: string): TermDoc {
  return mapInlines(doc, (inline) =>
    inline.type === "placeholder" &&
    inline.attrs.source === "field" &&
    inline.attrs.key === key
      ? []
      : [inline],
  );
}

/** JSON com as chaves em ordem: o editor pode reordenar atributos. */
export function stableJson(value: unknown): string {
  return JSON.stringify(value, (_key, inner: unknown) =>
    inner && typeof inner === "object" && !Array.isArray(inner)
      ? Object.fromEntries(
          Object.entries(inner as Record<string, unknown>).sort(([a], [b]) =>
            a.localeCompare(b),
          ),
        )
      : inner,
  );
}

/** Se o conteúdo da versão mudou (só então o salvamento cria versão nova). */
export function termContentChanged(
  a: TermVersionDraft,
  b: TermVersionDraft,
): boolean {
  return stableJson(a) !== stableJson(b);
}
