// Espelha os termos dos apps (cliente: /portal-account/terms; profissional:
// /professional-app/terms). O texto vem congelado do envio.
import type { TermCheckItem, TermDoc } from "@/types/term";
import type { TermSignatureStyle, TermStatus } from "@/types/term-document";

export type AppTermItem = {
  id: string;
  title: string;
  status: TermStatus;
  sentAt: string;
  /** Nome do cliente congelado no envio. */
  clientName: string;
  /** Local (nome fantasia ou razão social). */
  placeName: string;
  pdfReady: boolean;
};

export type AppTermDetail = AppTermItem & {
  subtitle: string | null;
  body: TermDoc;
  checkItems: TermCheckItem[];
  /** Chaves marcadas pelo cliente; null até ele assinar. */
  clientChecked: string[] | null;
  /** Falta a assinatura de quem está logado (profissional do termo ou cliente). */
  canSign: boolean;
  cancelled: boolean;
};

/** Detalhe no app do cliente: acrescenta a revogação. */
export type ClientTermDetail = AppTermDetail & {
  /** Só termo assinado pode ser revogado. */
  canRevoke: boolean;
  revokedAt: string | null;
};

/** GET /portal-account/terms. */
export type ClientTermList = {
  toSign: AppTermItem[];
  signed: AppTermItem[];
};

/** GET /professional-app/terms: só os pendentes do profissional. */
export type ProTermList = { items: AppTermItem[] };

/** Assinatura guardada do cliente no app (a última usada; null se não há). */
export type ClientSavedSignature = {
  image: string | null;
  style: TermSignatureStyle | null;
};

/** Assinatura salva do profissional (null até cadastrar). */
export type ProMySignature = {
  image: string | null;
  style: TermSignatureStyle | null;
};

export type AppSignInput = {
  /** CPF, só dígitos. */
  document: string;
  /** aaaa-mm-dd */
  birthDate: string;
  /** PNG em data URL. */
  image: string;
  style?: TermSignatureStyle;
  checkedItems: string[];
};

export type AppVerifyInput = { document: string; birthDate: string };
