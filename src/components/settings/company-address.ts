import type { NewAddressFields } from "@/components/people/AddressDraftForm";
import type { CompanyAddress, CompanyAddressInput } from "@/types/company";

/** Endereço da empresa não tem tipo: o formulário de pessoas o traz, ignoramos. */
export function fromDraft(fields: NewAddressFields): CompanyAddress {
  return {
    cep: fields.cep,
    street: fields.street,
    number: fields.number,
    neighborhood: fields.neighborhood,
    complement: fields.complement,
    cityId: fields.cityId,
    cityName: fields.cityName,
    stateAcronym: fields.stateAcronym,
  };
}

/** Corpo do `address` da API; `null` limpa. Opcionais vazios nem são enviados. */
export function addressPayload(
  address: CompanyAddress | null,
): CompanyAddressInput | null {
  if (!address) return null;
  return {
    cep: address.cep,
    street: address.street,
    number: address.number,
    ...(address.neighborhood && { neighborhood: address.neighborhood }),
    ...(address.complement && { complement: address.complement }),
    cityId: address.cityId,
  };
}

/** Duas linhas para exibir o endereço salvo ou o recém-preenchido. */
export function describeAddress(address: CompanyAddress) {
  const complement = address.complement ? ` – ${address.complement}` : "";
  const neighborhood = address.neighborhood ? `${address.neighborhood}, ` : "";
  return {
    line1: `${address.street}, ${address.number}${complement}`,
    line2: `${neighborhood}${address.cityName}/${address.stateAcronym}`,
  };
}

/** Aviso se há um endereço aberto e não confirmado ao salvar; senão, null. */
export function unconfirmedAddressMessage(editing: boolean): string | null {
  return editing
    ? "Confirme o endereço em “Usar este endereço” ou cancele a edição."
    : null;
}
