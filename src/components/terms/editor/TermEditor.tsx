"use client";

import { EditorContent, useEditor } from "@tiptap/react";
import { ListItem } from "@tiptap/extension-list";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useMemo } from "react";
import { PlaceholderLabelsContext } from "@/components/terms/editor/PlaceholderChip";
import { PlaceholderNode } from "@/components/terms/editor/placeholder-node";
import { stableJson } from "@/components/terms/term-content";
import { TermEditorToolbar } from "@/components/terms/editor/TermEditorToolbar";
import { cn } from "@/lib/utils";
import type { TermDoc, TermField } from "@/types/term";

type TermEditorProps = {
  value: TermDoc;
  onChange: (doc: TermDoc) => void;
  fields: TermField[];
  invalid?: boolean;
  /** id do rótulo, para o leitor de tela anunciar o editor. */
  labelledBy?: string;
  className?: string;
};

// Só o que a API aceita: o resto do StarterKit fica desligado, e o que vier
// colado de outro programa (link, tabela, cor) some na colagem.
const extensions = [
  StarterKit.configure({
    heading: { levels: [2, 3] },
    blockquote: false,
    code: false,
    codeBlock: false,
    horizontalRule: false,
    strike: false,
    underline: false,
    link: false,
    listItem: false,
  }),
  // O item de lista padrão aceita qualquer bloco depois do parágrafo (ex.: título
  // colado); a API só aceita parágrafo e listas dentro do item.
  ListItem.extend({
    content: "paragraph (paragraph | bulletList | orderedList)*",
  }),
  PlaceholderNode,
];

/**
 * Editor do texto do termo. O valor é o JSON do editor (o mesmo que a API
 * guarda); `immediatelyRender: false` evita diferença entre servidor e
 * navegador na hidratação.
 */
export function TermEditor({
  value,
  onChange,
  fields,
  invalid,
  labelledBy,
  className,
}: TermEditorProps) {
  const editor = useEditor({
    extensions,
    content: value,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class:
          "min-h-64 px-3 py-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:font-semibold [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-1.5 [&_ul]:list-disc [&_ul]:pl-6",
        ...(labelledBy && { "aria-labelledby": labelledBy }),
        "aria-multiline": "true",
        role: "textbox",
      },
    },
    // O ProseMirror cria os atributos sem protótipo (Object.create(null)); a
    // Server Action só aceita objetos comuns, então o texto sai como JSON puro.
    onUpdate: ({ editor: current }) =>
      onChange(JSON.parse(JSON.stringify(current.getJSON())) as TermDoc),
  });

  // Mudança de fora (ex.: excluir um campo tira as etiquetas dele): o editor
  // recebe o texto novo sem perder o histórico de desfazer.
  useEffect(() => {
    if (!editor) return;
    // stableJson: o banco reordena as chaves, e a ordem não é diferença real.
    if (stableJson(editor.getJSON()) !== stableJson(value)) {
      editor.commands.setContent(value, { emitUpdate: false });
    }
  }, [editor, value]);

  const fieldLabels = useMemo(
    () => new Map(fields.map((field) => [field.key, field.label])),
    [fields],
  );

  return (
    <div
      className={cn(
        "flex flex-col rounded-md border border-input bg-background",
        invalid && "border-destructive",
        className,
      )}
      aria-invalid={invalid || undefined}
    >
      {editor && <TermEditorToolbar editor={editor} fields={fields} />}
      <PlaceholderLabelsContext.Provider value={fieldLabels}>
        {/* Ocupa o resto da caixa: clicar em qualquer ponto dela escreve no texto. */}
        <EditorContent editor={editor} className="flex-1" />
      </PlaceholderLabelsContext.Provider>
    </div>
  );
}
