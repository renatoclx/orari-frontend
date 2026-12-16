// Dados que o texto do termo pode usar. As chaves são as mesmas que o backend
// aceita (src/modules/term/term-variables.ts); o exemplo só aparece na
// pré-visualização, no lugar do dado real.

export type TermVariableKey =
  | "client.name"
  | "client.document"
  | "client.birthDate"
  | "client.phone"
  | "client.email"
  | "client.address"
  | "company.name"
  | "company.document"
  | "company.phone"
  | "company.address"
  | "company.city"
  | "professional.name"
  | "professional.registration"
  | "date.today"
  | "date.todayLong";

export type TermVariableGroup = "Cliente" | "Empresa" | "Profissional" | "Data";

export type TermVariable = {
  key: TermVariableKey;
  label: string;
  group: TermVariableGroup;
  sample: string;
};

export const TERM_VARIABLES: TermVariable[] = [
  {
    key: "client.name",
    label: "Nome do cliente",
    group: "Cliente",
    sample: "Maria da Silva",
  },
  {
    key: "client.document",
    label: "CPF do cliente",
    group: "Cliente",
    sample: "123.456.789-09",
  },
  {
    key: "client.birthDate",
    label: "Data de nascimento",
    group: "Cliente",
    sample: "15/03/1990",
  },
  {
    key: "client.phone",
    label: "Telefone do cliente",
    group: "Cliente",
    sample: "(17) 99999-0000",
  },
  {
    key: "client.email",
    label: "E-mail do cliente",
    group: "Cliente",
    sample: "maria@email.com",
  },
  {
    key: "client.address",
    label: "Endereço do cliente",
    group: "Cliente",
    sample: "Rua das Flores, 100 – Centro",
  },
  {
    key: "company.name",
    label: "Nome da empresa",
    group: "Empresa",
    sample: "Clínica Exemplo",
  },
  {
    key: "company.document",
    label: "CPF/CNPJ da empresa",
    group: "Empresa",
    sample: "12.345.678/0001-90",
  },
  {
    key: "company.phone",
    label: "Telefone da empresa",
    group: "Empresa",
    sample: "(17) 3333-0000",
  },
  {
    key: "company.address",
    label: "Endereço da empresa",
    group: "Empresa",
    sample: "Rua João Ferreira, 828 – São José",
  },
  {
    key: "company.city",
    label: "Cidade/UF da empresa",
    group: "Empresa",
    sample: "José Bonifácio/SP",
  },
  {
    key: "professional.name",
    label: "Nome do profissional",
    group: "Profissional",
    sample: "Ana Souza",
  },
  {
    key: "professional.registration",
    label: "Registro profissional",
    group: "Profissional",
    sample: "Coren 228.054",
  },
  {
    key: "date.today",
    label: "Data de hoje",
    group: "Data",
    sample: "09/12/2026",
  },
  {
    key: "date.todayLong",
    label: "Data de hoje por extenso",
    group: "Data",
    sample: "9 de dezembro de 2026",
  },
];

/** Rótulo e exemplo por chave, para a etiqueta e a pré-visualização. */
export const TERM_VARIABLES_BY_KEY = new Map(
  TERM_VARIABLES.map((variable) => [variable.key as string, variable]),
);
