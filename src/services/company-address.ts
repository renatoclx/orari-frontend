import type { CompanyAddress, CompanyAddressResponse } from "@/types/company";

/**
 * Único ponto que conhece o formato do endereço no GET da empresa: se a API
 * mudar, só esta conversão muda.
 */
export function toCompanyAddress(
  address: CompanyAddressResponse | null | undefined,
): CompanyAddress | null {
  if (!address) return null;
  return {
    cep: address.cep,
    street: address.street,
    number: address.number,
    neighborhood: address.neighborhood ?? "",
    complement: address.complement ?? "",
    cityId: address.city.id,
    cityName: address.city.name,
    stateAcronym: address.city.state.acronym,
  };
}
