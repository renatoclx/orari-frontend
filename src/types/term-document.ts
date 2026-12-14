// Espelha os termos enviados do backend (/terms). O texto já vem preenchido e
// congelado no envio: nada é relido do modelo nem do cadastro depois.
import type { TermCheckItem, TermDoc, TermFieldType } from "@/types/term";

export type TermStatus =
  | "AWAITING_BOTH"
  | "AWAITING_PROFESSIONAL"
  | "AWAITING_CLIENT"
  | "SIGNED"
  | "REVOKED"
  | "CANCELLED";

export type TermSignerRole = "PROFESSIONAL" | "CLIENT";

/** Na plataforma (profissional), presencialmente (cliente) ou pelo app. */
export type TermSignMethod = "PANEL" | "IN_PERSON" | "APP";

/** Campo do atendimento já unido entre os modelos escolhidos. */
export type MergedField = {
  mergeKey: string;
  label: string;
  type: TermFieldType;
  required: boolean;
};

export type TermListItem = {
  id: string;
  batchId: string;
  title: string;
  status: TermStatus;
  client: { id: string; name: string };
  professional: { id: string; name: string };
  sentAt: string;
  signedAt: { professional: string | null; client: string | null };
  pdfReady: boolean;
};

/** Forma da assinatura: desenhada na tela ou digitada em fonte cursiva. */
export type TermSignatureStyle = "DRAWN" | "TYPED";

export type TermSignature = {
  role: TermSignerRole;
  method: TermSignMethod;
  signedAt: string;
  panelUserName: string | null;
  style: TermSignatureStyle;
};

/** Campo preenchido do termo; data vem como "aaaa-mm-dd". */
export type TermDetailField = {
  label: string;
  type: "TEXT" | "DATE";
  value: string;
};

export type TermDetail = TermListItem & {
  subtitle: string | null;
  body: TermDoc;
  checkItems: TermCheckItem[];
  /** Campos preenchidos, já com o rótulo, na ordem do termo. */
  fields: TermDetailField[];
  /** Chaves marcadas pelo cliente; null enquanto ele não assinou. */
  clientChecked: string[] | null;
  signatures: TermSignature[];
  cancelReason: string | null;
  revokeReason: string | null;
  cancelledAt: string | null;
  revokedAt: string | null;
  /** O próprio cliente revogou pelo app (sem motivo nem usuário do painel). */
  revokedByClient: boolean;
  /** O logado é o profissional do termo e ainda falta a assinatura dele. */
  canSignAsProfessional: boolean;
  /** A geração do PDF falhou de vez: só gerar de novo resolve. */
  pdfFailed: boolean;
};

/** Prévia do envio: nada é gravado. */
export type TermPreviewItem = {
  templateId: string;
  title: string;
  subtitle: string | null;
  body: TermDoc;
  checkItems: TermCheckItem[];
};

/** Resposta da prévia: `clientHasApp` diz se o cliente tem conta no app (aviso do envio). */
export type TermPreviewResult = {
  items: TermPreviewItem[];
  clientHasApp: boolean;
};

/** Prévia: o mesmo do envio, sem `signNow`. */
export type PreviewTermsInput = {
  clientId: string;
  professionalId: string;
  templateIds: string[];
  /** Valores por `mergeKey`. */
  fieldValues: Record<string, string>;
};

export type SendTermsInput = PreviewTermsInput & {
  /** Assina como profissional já no envio. */
  signNow?: boolean;
};

export type SendTermsResult = {
  batchId: string;
  documents: { id: string; title: string; status: TermStatus }[];
};

export type VerifyIdentityInput = { document: string; birthDate: string };

export type SignInPersonInput = {
  /** CPF, só dígitos. */
  document: string;
  /** aaaa-mm-dd */
  birthDate: string;
  /** PNG em data URL. */
  image: string;
  /** Forma da assinatura; a API assume DRAWN quando ausente. */
  style?: TermSignatureStyle;
  checkedItems: string[];
};

export type ListTermsParams = {
  clientId?: string;
  status?: TermStatus;
  from?: string;
  to?: string;
  /** Só os termos do mesmo envio. */
  batchId?: string;
  page: number;
  limit: number;
};
