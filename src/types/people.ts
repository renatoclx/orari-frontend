// Espelham os enums de pessoas, contatos e endereços do backend (schema.prisma).

export type ContactType = "MAIN" | "MESSAGE" | "BRANCH";

/** Mesmos valores do enum do backend; no endereço, "MAIN" é exibido como "Residencial". */
export type AddressType = "MAIN" | "MESSAGE" | "BRANCH";

/** Espelha o enum PeopleType do backend. */
export type PeopleType = "CLIENT" | "EMPLOYEE" | "PROFESSIONAL" | "SUPPLIER";

/** Contato principal que a listagem de pessoas traz junto de cada item. */
export type PrincipalContact = {
  id: string;
  type: ContactType;
  phone: string | null;
  email: string | null;
};

/** Item de GET /people. Datas chegam como texto ISO. */
export type PersonListItem = {
  id: string;
  name: string;
  /** CPF sem máscara (no fornecedor, CPF ou CNPJ). */
  document: string | null;
  /** Só no fornecedor: categoria de despesa principal. */
  expenseCategoryId?: string | null;
  expenseCategory?: { id: string; name: string } | null;
  birthDate: string | null;
  profession: string | null;
  /** Conselho e número (ex.: Coren 228.054); só profissional e funcionário. */
  professionalRegistration?: string | null;
  type: PeopleType;
  note: string | null;
  photoUrl: string | null;
  createdAt: string;
  updatedAt: string | null;
  /** Preenchido quando a pessoa foi excluída (o status é derivado disso). */
  deletedAt: string | null;
  /**
   * false: o cliente entrou sozinho pelo app e a clínica ainda não confirmou
   * (no máximo 2 agendamentos futuros pelo app até confirmar).
   */
  portalConfirmed?: boolean;
  /** Conta do cliente no app; nulo = ainda não usa o app. */
  clientAccountId?: string | null;
  /** Só profissional: recebe comissão (o vinculado a um usuário ADMIN nasce sem). */
  receivesCommission?: boolean;
  principalContact: PrincipalContact | null;
  /** Cliente inativo e sem nenhum vínculo: pode ser excluído de vez. */
  deletable?: boolean;
};

/** Contato enviado junto com a pessoa (POST /people). */
export type NewContactInput = {
  type: ContactType;
  phone?: string;
  email?: string;
  isPrincipal?: boolean;
};

/** Endereço enviado junto com a pessoa (POST /people). */
export type NewAddressInput = {
  type: AddressType;
  cep: string;
  street: string;
  number: string;
  neighborhood?: string;
  complement?: string;
  cityId: string;
  isPrincipal?: boolean;
};

/**
 * Corpo de POST /people. `phone` cria só o contato principal (tipo fixo MAIN,
 * sem e-mail); para escolher tipo e e-mail, o principal vai em `contacts`.
 */
export type CreatePersonInput = {
  name: string;
  type: PeopleType;
  /** CPF sem máscara. */
  document?: string;
  /** "aaaa-mm-dd". */
  birthDate?: string;
  profession?: string;
  professionalRegistration?: string;
  note?: string;
  /** Só o ADMIN envia, e só para profissional. */
  receivesCommission?: boolean;
  phone?: string;
  contacts?: NewContactInput[];
  addresses?: NewAddressInput[];
  /** Só no fornecedor (ADMIN); `null` tira. */
  expenseCategoryId?: string | null;
};

/** Contato cadastrado (GET /contacts). */
export type ContactRecord = {
  id: string;
  type: ContactType;
  phone: string | null;
  email: string | null;
  isPrincipal: boolean;
};

/** Endereço cadastrado (GET /addresses); a cidade vem só como código. */
export type AddressRecord = {
  id: string;
  type: AddressType;
  cep: string;
  street: string;
  number: string;
  neighborhood: string | null;
  complement: string | null;
  cityId: string;
  isPrincipal: boolean;
};

/** Corpo de PATCH /people/:id. `null` limpa um campo opcional. */
export type UpdatePersonInput = {
  name: string;
  document: string | null;
  // Opcionais: o fornecedor não tem esses campos na tela e não os envia.
  birthDate?: string | null;
  profession?: string | null;
  /** Só profissional e funcionário; ausente, não muda. */
  professionalRegistration?: string | null;
  note: string | null;
  /** Só o ADMIN envia, e só para profissional; ausente, não muda. */
  receivesCommission?: boolean;
  /** Só no fornecedor (ADMIN); `null` tira. */
  expenseCategoryId?: string | null;
};
