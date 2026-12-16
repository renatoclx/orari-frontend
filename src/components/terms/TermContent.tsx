import { Fragment, type ReactNode } from "react";
import type { TermBlock, TermDoc, TermInline } from "@/types/term";

// Texto do termo em leitura, sem o editor: serve à pré-visualização e, depois,
// à leitura do termo pelo cliente. Etiquetas que sobrarem aparecem como texto.

function renderInline(inline: TermInline, index: number): ReactNode {
  if (inline.type === "hardBreak") return <br key={index} />;
  if (inline.type === "placeholder") {
    return <Fragment key={index}>{`[${inline.attrs.key}]`}</Fragment>;
  }
  let node: ReactNode = inline.text;
  for (const mark of inline.marks ?? []) {
    node = mark.type === "bold" ? <strong>{node}</strong> : <em>{node}</em>;
  }
  return <Fragment key={index}>{node}</Fragment>;
}

function renderBlock(block: TermBlock, index: number): ReactNode {
  switch (block.type) {
    case "paragraph":
      return (
        <p key={index} className="my-2 min-h-[1lh]">
          {block.content?.map(renderInline)}
        </p>
      );
    case "heading":
      return block.attrs.level === 2 ? (
        <h2 key={index} className="mt-4 mb-2 text-lg font-semibold">
          {block.content?.map(renderInline)}
        </h2>
      ) : (
        <h3 key={index} className="mt-3 mb-1.5 font-semibold">
          {block.content?.map(renderInline)}
        </h3>
      );
    case "bulletList":
      return (
        <ul key={index} className="my-2 list-disc pl-6">
          {block.content.map(renderBlock)}
        </ul>
      );
    case "orderedList":
      return (
        <ol
          key={index}
          className="my-2 list-decimal pl-6"
          start={block.attrs?.start}
          type={
            (block.attrs?.type ?? undefined) as
              "1" | "a" | "A" | "i" | "I" | undefined
          }
        >
          {block.content.map(renderBlock)}
        </ol>
      );
    case "listItem":
      return <li key={index}>{block.content.map(renderBlock)}</li>;
  }
}

export function TermContent({ doc }: { doc: TermDoc }) {
  return (
    <div className="text-sm leading-relaxed">
      {doc.content.map(renderBlock)}
    </div>
  );
}
