import type { NewAddressFields } from "@/components/people/AddressDraftForm";
import type { State } from "@/types/location";

/** Rascunho do formulário de endereço (o estado é só para habilitar a cidade). */
export type AddressDraft = Omit<NewAddressFields, "stateAcronym"> & {
  stateId: string;
};

export const emptyDraft: AddressDraft = {
  type: "MAIN",
  cep: "",
  street: "",
  number: "",
  neighborhood: "",
  complement: "",
  stateId: "",
  cityId: "",
  cityName: "",
};

/**
 * Rascunho inicial: vazio, ou preenchido com um endereço já existente (o
 * estado vem pela UF, pois o endereço guarda só a cidade).
 */
export function draftFromInitial(
  initial: Omit<NewAddressFields, "type"> | undefined,
  states: State[],
): AddressDraft {
  if (!initial) return emptyDraft;
  const { stateAcronym, ...fields } = initial;
  return {
    ...emptyDraft,
    ...fields,
    stateId: states.find((state) => state.acronym === stateAcronym)?.id ?? "",
  };
}
