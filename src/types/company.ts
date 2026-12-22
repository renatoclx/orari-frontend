import type { CompanySegment } from "@/types/company-segment";

// Espelha a resposta de /companies do backend (só o que a tela usa).

export type Company = {
  id: string;
  /** Razão social. */
  corporateReason: string;
  fantasyName: string | null;
  /**
   * CPF (11 dígitos) ou CNPJ (14 caracteres, numérico ou alfanumérico), sem
   * máscara. O tamanho diz qual é.
   */
  document: string;
  /** Data de fundação ("2020-05-10T00:00:00.000Z"); nula para quem usa CPF. */
  foundationDate: string | null;
  subdomain: string;
  /** Fuso IANA (ex.: "America/Sao_Paulo"). */
  timezone: string;
  /** Define o visual e a oferta (acessos, limites e preço). */
  segment: CompanySegment;
  logoUrl: string | null;
  /** Empresa inativa: só o SUPER_ADMIN a vê (para reativá-la). */
  isActive: boolean;
  /** Endereço principal; só vem em GET /companies/:id (nulo se não cadastrado). */
  address?: CompanyAddressResponse | null;
};

/**
 * Endereço da empresa como a API devolve (GET): a cidade vem aninhada, com a
 * UF. Convertido para `CompanyAddress` em services/company-address.ts.
 */
export type CompanyAddressResponse = {
  cep: string;
  street: string;
  number: string;
  neighborhood: string | null;
  complement: string | null;
  // O id da cidade vem só dentro de `city` (formato do endereço de pessoas).
  city: { id: string; name: string; state: { acronym: string } };
};

/** Endereço da empresa como a tela o usa (opcionais vazios são ""). */
export type CompanyAddress = {
  cep: string;
  street: string;
  number: string;
  neighborhood: string;
  complement: string;
  cityId: string;
  cityName: string;
  stateAcronym: string;
};

/** Corpo do `address` no PATCH /companies/me (a cidade vai só pelo código). */
export type CompanyAddressInput = {
  cep: string;
  street: string;
  number: string;
  neighborhood?: string;
  complement?: string;
  cityId: string;
};

/** Corpo do POST /companies (só o SUPER_ADMIN cadastra). */
export type CreateCompanyInput = {
  corporateReason: string;
  fantasyName?: string;
  /** CPF ou CNPJ, sem máscara e em maiúsculas. */
  document: string;
  /** "aaaa-mm-dd"; não se aplica a quem usa CPF. */
  foundationDate?: string;
  subdomain: string;
  timezone: string;
  segment: CompanySegment;
};

/** Corpo do PATCH /companies/:id: só o que mudar; `null` remove o campo opcional. */
export type UpdateCompanyInput = Partial<
  Omit<CreateCompanyInput, "fantasyName" | "foundationDate">
> & {
  fantasyName?: string | null;
  foundationDate?: string | null;
  isActive?: boolean;
};
