import "server-only";

import { apiFetch, apiFetchBytes } from "@/services/api";
import type { Paginated } from "@/types/api";
import type {
  AnamnesisClientItem,
  AnamnesisDetail,
  AnamnesisInput,
  AnamnesisListItem,
  EntryInput,
} from "@/types/anamnesis";

type ListAnamnesesParams = {
  /** Obrigatório: a API não tem listagem geral de fichas. */
  clientId: string;
  page: number;
  limit: number;
};

/** Fichas de um cliente (uma por modelo). */
export function listAnamneses(
  params: ListAnamnesesParams,
): Promise<Paginated<AnamnesisListItem>> {
  const query = new URLSearchParams({
    clientId: params.clientId,
    page: String(params.page),
    limit: String(params.limit),
  });
  return apiFetch<Paginated<AnamnesisListItem>>(`/anamnesis?${query}`);
}

/** Ficha completa, com as perguntas da versão em que nasceu e todo o histórico. */
export function getAnamnesis(id: string): Promise<AnamnesisDetail> {
  return apiFetch<AnamnesisDetail>(`/anamnesis/${encodeURIComponent(id)}`);
}

/**
 * Novo acompanhamento da ficha. Cliente inativo responde 409. Devolve a ficha
 * completa já com o registro novo.
 */
export function createEntry(
  id: string,
  input: EntryInput,
): Promise<AnamnesisDetail> {
  return apiFetch<AnamnesisDetail>(
    `/anamnesis/${encodeURIComponent(id)}/entries`,
    {
      method: "POST",
      body: JSON.stringify(input),
    },
  );
}

/**
 * Nova ficha (registro inicial). Cliente inativo, modelo inativo ou ficha já
 * existente do cliente para o modelo respondem 409; pergunta obrigatória sem
 * resposta, 400.
 */
export function createAnamnesis(
  input: AnamnesisInput,
): Promise<AnamnesisDetail> {
  return apiFetch<AnamnesisDetail>("/anamnesis", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

type ListAnamnesisClientsParams = {
  /** Busca parcial pelo nome, sem diferenciar acentos nem maiúsculas. */
  name?: string;
  page: number;
  limit: number;
};

/**
 * Clientes que têm ficha, com a quantidade (só nome e contagem). Uma consulta
 * para a página inteira: listar as fichas cliente a cliente geraria uma
 * auditoria por cliente.
 */
export function listAnamnesisClients(
  params: ListAnamnesisClientsParams,
): Promise<Paginated<AnamnesisClientItem>> {
  const query = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  });
  const name = params.name?.trim();
  if (name) query.set("name", name);
  return apiFetch<Paginated<AnamnesisClientItem>>(
    `/anamnesis/clients?${query}`,
  );
}

/**
 * PDF da ficha, gerado no backend. Com `includeHistory`, traz também o histórico
 * de acompanhamento (página própria, sem assinatura); sem ele, só a ficha, para
 * a via do cliente.
 */
export function getAnamnesisPdf(id: string, includeHistory: boolean) {
  const query = new URLSearchParams({ includeHistory: String(includeHistory) });
  return apiFetchBytes(`/anamnesis/${encodeURIComponent(id)}/pdf?${query}`);
}

/**
 * Envia uma foto de resposta do tipo Imagem antes de gravar a ficha: a imagem
 * reduzida e a miniatura quadrada (preparadas no navegador). A foto só passa a
 * valer quando o registro que a cita é gravado.
 */
export function uploadAnamnesisImage(
  clientId: string,
  image: Blob,
  thumb: Blob,
): Promise<{ id: string }> {
  const body = new FormData();
  body.append("clientId", clientId);
  // Nomes genéricos: o nome do arquivo do celular não vai adiante.
  body.append("image", image, "foto.jpg");
  body.append("thumb", thumb, "miniatura.jpg");
  return apiFetch<{ id: string }>("/anamnesis/images", {
    method: "POST",
    body,
  });
}

/** Bytes da foto (inteira ou miniatura), lidos com a sessão. */
export function getAnamnesisImage(id: string, variant: "full" | "thumb") {
  return apiFetchBytes(
    `/anamnesis/images/${encodeURIComponent(id)}?variant=${variant}`,
  );
}

/** Remove a foto da ficha (só o ADMIN), com o motivo que vai para a auditoria. */
export async function removeAnamnesisImage(
  id: string,
  reason: string,
): Promise<void> {
  await apiFetch(`/anamnesis/images/${encodeURIComponent(id)}`, {
    method: "DELETE",
    body: JSON.stringify({ reason }),
  });
}
