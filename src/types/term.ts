// Espelha os modelos de termo do backend (/term-templates). O texto é o JSON do
// editor (ProseMirror), com os mesmos nós que a API aceita.

/** Etiqueta no texto: variável do sistema ou campo do atendimento. */
export type TermPlaceholder = {
  type: "placeholder";
  attrs: { source: "variable" | "field"; key: string };
};

export type TermMark = { type: "bold" | "italic" };

export type TermInline =
  | { type: "text"; text: string; marks?: TermMark[] }
  | { type: "hardBreak" }
  | TermPlaceholder;

export type TermBlock =
  | { type: "paragraph"; content?: TermInline[] }
  | { type: "heading"; attrs: { level: 2 | 3 }; content?: TermInline[] }
  | { type: "bulletList"; content: TermBlock[] }
  | {
      type: "orderedList";
      attrs?: { start?: number; type?: string | null };
      content: TermBlock[];
    }
  | { type: "listItem"; content: TermBlock[] };

export type TermDoc = { type: "doc"; content: TermBlock[] };

export type TermFieldType = "TEXT" | "DATE";

/** Campo que o profissional preenche no envio (ex.: Produto, Nº do lote). */
export type TermField = {
  key: string;
  label: string;
  type: TermFieldType;
  required: boolean;
};

/** Item que o cliente marca ou não ao assinar (ex.: uso de imagem). */
export type TermCheckItem = { key: string; label: string };

/** Versão do modelo: imutável, criada a cada mudança de conteúdo. */
export type TermTemplateVersion = {
  id: string;
  version: number;
  title: string;
  subtitle: string | null;
  body: TermDoc;
  fields: TermField[];
  checkItems: TermCheckItem[];
  createdAt: string;
};

export type TermTemplateItem = {
  id: string;
  companyId: string;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string | null;
  currentVersion: TermTemplateVersion;
};

export type TermTemplateInput = {
  name: string;
  description?: string;
  title: string;
  subtitle?: string;
  body: TermDoc;
  fields: TermField[];
  checkItems: TermCheckItem[];
};

/** Sem o conteúdo, só renomeia/descreve/inativa; com ele, cria nova versão. */
export type TermTemplateUpdateInput = Omit<
  Partial<TermTemplateInput>,
  "description"
> & {
  /** null limpa a descrição. */
  description?: string | null;
  isActive?: boolean;
};
