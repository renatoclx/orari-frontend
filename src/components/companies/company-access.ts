import type {
  AccessAction,
  AccessMatrix,
  CompanyAccess,
  CompanyLimits,
  FeatureAccess,
  FeatureAccessEntry,
} from "@/types/company-access";

export const ACCESS_ACTIONS: { key: AccessAction; label: string }[] = [
  { key: "view", label: "Visualiza" },
  { key: "edit", label: "Edita" },
  { key: "create", label: "Cria" },
  { key: "remove", label: "Exclui/Inativa" },
];

const ALL_ACTIONS = ACCESS_ACTIONS.map((action) => action.key);

export type AccessFeature = {
  key: string;
  label: string;
  /** Colunas que fazem sentido para a funcionalidade (as demais ficam em "–"). */
  actions: AccessAction[];
};

// Uma linha por funcionalidade do menu. A Ajuda não entra: é sempre visível.
// Funcionalidade nova entra aqui e nasce desmarcada (`emptyMatrix`).
export const ACCESS_GROUPS: { label: string; features: AccessFeature[] }[] = [
  {
    label: "Agenda",
    features: [
      { key: "appointments", label: "Agendamentos", actions: ALL_ACTIONS },
      { key: "recurrences", label: "Recorrências", actions: ALL_ACTIONS },
    ],
  },
  {
    label: "Cadastros",
    features: [
      { key: "clients", label: "Clientes", actions: ALL_ACTIONS },
      { key: "employees", label: "Funcionários", actions: ALL_ACTIONS },
      { key: "professionals", label: "Profissionais", actions: ALL_ACTIONS },
      { key: "suppliers", label: "Fornecedores", actions: ALL_ACTIONS },
      { key: "users", label: "Usuários", actions: ALL_ACTIONS },
      { key: "services", label: "Serviços", actions: ALL_ACTIONS },
    ],
  },
  {
    label: "Pacotes",
    features: [
      { key: "plans", label: "Planos", actions: ALL_ACTIONS },
      { key: "contracts", label: "Contratações", actions: ALL_ACTIONS },
    ],
  },
  {
    // Clube de assinaturas (só o ADMIN): Exclui/Inativa = inativar o clube e
    // cancelar a assinatura. A API exige ver Clientes, Serviços e Agendamentos.
    label: "Clube",
    features: [
      { key: "club", label: "Clube de assinaturas", actions: ALL_ACTIONS },
    ],
  },
  {
    label: "Financeiro",
    features: [
      { key: "tabs", label: "Comandas", actions: ALL_ACTIONS },
      { key: "payments", label: "Contas a receber", actions: ALL_ACTIONS },
      {
        key: "payment-methods",
        label: "Métodos de pagamento",
        actions: ALL_ACTIONS,
      },
      // Só o ADMIN. Pagar = Edita; cancelar e excluir = Exclui.
      { key: "payables", label: "Contas a pagar", actions: ALL_ACTIONS },
      // Só o ADMIN; Edita = informar o saldo inicial. A API exige ver Contas a
      // receber e Contas a pagar.
      {
        key: "cash-flow",
        label: "Fluxo de caixa",
        actions: ["view", "edit"],
      },
      // Só o ADMIN usa (contas a pagar).
      {
        key: "expense-categories",
        label: "Categorias de despesa",
        actions: ALL_ACTIONS,
      },
      // Só o ADMIN. Edita = fechar; Cria = lançar adiantamento; Exclui =
      // excluir adiantamento ou desfazer fechamento. A API exige ver
      // Profissionais e Pagamentos.
      { key: "commissions", label: "Comissões", actions: ALL_ACTIONS },
    ],
  },
  {
    label: "Produtos",
    features: [
      // Só o ADMIN. Exclui/Inativa = inativar (não há exclusão de categoria).
      {
        key: "product-categories",
        label: "Categorias de produto",
        actions: ALL_ACTIONS,
      },
      // Só o ADMIN. A API exige ver Categorias de produto.
      { key: "products", label: "Produtos", actions: ALL_ACTIONS },
      // Venda na comanda (só o ADMIN vende): Cria = vender; Exclui = cancelar
      // a venda pendente; não há alteração. A API exige Comandas e Produtos.
      {
        key: "product-sales",
        label: "Venda de produtos",
        actions: ["view", "create", "remove"],
      },
    ],
  },
  {
    label: "Fichas de atendimento",
    features: [
      { key: "anamnesis", label: "Fichas", actions: ALL_ACTIONS },
      {
        key: "anamnesis-templates",
        label: "Modelos de ficha",
        actions: ALL_ACTIONS,
      },
      { key: "anamnesis-audit", label: "Auditoria", actions: ["view"] },
    ],
  },
  {
    label: "Documentos",
    features: [
      {
        key: "term-templates",
        label: "Modelos de documento",
        actions: ALL_ACTIONS,
      },
      // Só o ADMIN. Visualiza = listar, ver e baixar; Cria = enviar; Edita =
      // assinar; Exclui/Inativa = cancelar e registrar revogação.
      { key: "terms", label: "Documentos a assinar", actions: ALL_ACTIONS },
    ],
  },
  {
    label: "Turmas",
    features: [{ key: "class-groups", label: "Turmas", actions: ALL_ACTIONS }],
  },
  {
    label: "Empresa",
    features: [
      {
        key: "settings",
        label: "Configurações",
        actions: ["view", "edit"],
      },
      // Visualiza = portal disponível à clínica; Edita = mudar as regras dele.
      {
        key: "client-portal",
        label: "Portal do cliente",
        actions: ["view", "edit"],
      },
      // Mensagens automáticas ao cliente do app; a API exige o Portal do cliente.
      { key: "messages", label: "Mensagens", actions: ["view", "edit"] },
      // App do profissional (PWA, só leitura): a agenda, os clientes e as
      // comissões dele. Vem em todos os planos; a API exige ver Agendamentos.
      {
        key: "professional-app",
        label: "App do profissional",
        actions: ["view"],
      },
    ],
  },
  {
    label: "Relatórios",
    features: [
      // Só leitura; a API exige ver Clientes e Profissionais.
      {
        key: "client-portfolio",
        label: "Carteira de clientes",
        actions: ["view"],
      },
      // Só leitura; a API exige ver Pagamentos e Clientes.
      {
        key: "receivables",
        label: "Análise de recebíveis",
        actions: ["view"],
      },
      // Só leitura; a API exige ver Agendamentos.
      {
        key: "appointments-report",
        label: "Agendamentos",
        actions: ["view"],
      },
      // Só leitura; a API exige ver Agendamentos e Pagamentos.
      {
        key: "rankings",
        label: "Rankings",
        actions: ["view"],
      },
      // Só leitura; a API exige ver Pagamentos.
      {
        key: "financial-report",
        label: "Financeiro",
        actions: ["view"],
      },
      // Só leitura; a API exige ver Contratações.
      {
        key: "packages-report",
        label: "Pacotes",
        actions: ["view"],
      },
      // Só leitura; a API exige ver Clientes e Agendamentos.
      {
        key: "clients-report",
        label: "Perfil do cliente",
        actions: ["view"],
      },
      // Só a tela; cada bloco segue o relatório de origem.
      {
        key: "dashboard",
        label: "Dashboard",
        actions: ["view"],
      },
    ],
  },
];

const FEATURES = ACCESS_GROUPS.flatMap((group) => group.features);

const NONE: FeatureAccess = {
  view: false,
  edit: false,
  create: false,
  remove: false,
};

/** Tudo desmarcado: assim nasce uma funcionalidade nova. */
export function emptyMatrix(): AccessMatrix {
  return Object.fromEntries(
    FEATURES.map((feature) => [feature.key, { ...NONE }]),
  );
}

// Liga todas as colunas que existem nas funcionalidades pedidas.
function matrixWith(enabled: (featureKey: string) => boolean): AccessMatrix {
  return Object.fromEntries(
    FEATURES.map((feature) => [
      feature.key,
      Object.fromEntries(
        ALL_ACTIONS.map((action) => [
          action,
          enabled(feature.key) && feature.actions.includes(action),
        ]),
      ) as FeatureAccess,
    ]),
  );
}

export function isActionApplicable(
  featureKey: string,
  action: AccessAction,
): boolean {
  return (
    FEATURES.find((feature) => feature.key === featureKey)?.actions.includes(
      action,
    ) ?? false
  );
}

/**
 * Marca ou desmarca uma célula. Edita, Cria e Exclui/Inativa exigem
 * Visualiza: desmarcar Visualiza limpa a linha, e marcar qualquer outra
 * garante o Visualiza.
 */
export function toggleAccess(
  matrix: AccessMatrix,
  featureKey: string,
  action: AccessAction,
  checked: boolean,
): AccessMatrix {
  const current = matrix[featureKey];
  if (!current || !isActionApplicable(featureKey, action)) return matrix;
  let next: FeatureAccess;
  if (action === "view") {
    next = checked ? { ...current, view: true } : { ...NONE };
  } else {
    next = { ...current, [action]: checked, view: checked || current.view };
  }
  return { ...matrix, [featureKey]: next };
}

export type GroupState = "all" | "some" | "none";

/** Situação da caixa da seção: todas as colunas aplicáveis marcadas, algumas ou nenhuma. */
export function groupState(
  matrix: AccessMatrix,
  features: AccessFeature[],
): GroupState {
  const cells = features.flatMap((feature) =>
    feature.actions.map((action) => matrix[feature.key]?.[action] ?? false),
  );
  if (cells.every(Boolean)) return "all";
  return cells.some(Boolean) ? "some" : "none";
}

/**
 * Marca ou desmarca todas as colunas aplicáveis da seção de uma vez. As
 * dependências entre seções (ex.: Agenda exige ver Clientes) continuam sendo
 * conferidas pela API ao salvar.
 */
export function toggleGroup(
  matrix: AccessMatrix,
  features: AccessFeature[],
  checked: boolean,
): AccessMatrix {
  const next = { ...matrix };
  for (const feature of features) {
    next[feature.key] = Object.fromEntries(
      ALL_ACTIONS.map((action) => [
        action,
        checked && feature.actions.includes(action),
      ]),
    ) as FeatureAccess;
  }
  return next;
}

// Modelos de acesso dos segmentos (docs/decisions.md, "Planos"): Essential (1
// profissional incluído), Barber e Salon (5, o mesmo modelo) e Clinical (7), com
// 1, 2 e 3 administradores; profissional a mais é cobrado à parte. As fichas de
// atendimento podem ser contratadas como adicional fora do Clinical: o
// SUPER_ADMIN marca as três linhas delas na empresa. Os modelos só preenchem a
// tela; depois de aplicados, tudo continua editável. O app do cliente (portal) e
// as mensagens entram em todos; o WhatsApp, quando vier, será adicional pago.

// Essential (nail designer, designer de sobrancelhas): a agenda, os cadastros,
// o app do cliente e do profissional, os pacotes, o clube, e receber o cliente (comanda,
// que também baixa as parcelas de pacote, e métodos de pagamento), com o
// Dashboard e os relatórios da agenda.
const ESSENTIAL_KEYS = [
  "appointments",
  "recurrences",
  "clients",
  "employees",
  "professionals",
  "users",
  "services",
  "settings",
  "client-portal",
  "messages",
  "professional-app",
  "plans",
  "contracts",
  "club",
  "tabs",
  "payment-methods",
  "payments",
  "financial-report",
  "appointments-report",
  "clients-report",
  "client-portfolio",
  "dashboard",
];
// Barber e Salon: tudo, menos anamnese, termos e turmas.
const CLINICAL_ONLY_KEYS = [
  "anamnesis",
  "anamnesis-templates",
  "anamnesis-audit",
  "term-templates",
  "terms",
  "class-groups",
];

export type AccessTemplate = {
  key: string;
  label: string;
  matrix: AccessMatrix;
  admins: number;
  professionals: number;
};

// No Essential, Contas a receber fica só para ver: o "Recebido" do Dashboard e
// o relatório Financeiro exigem ver os pagamentos, mas a gestão (lançar, alterar
// e excluir contas) é dos outros segmentos. A comanda dá baixa pela própria
// funcionalidade (Comandas).
function essentialMatrix(): AccessMatrix {
  const matrix = matrixWith((key) => ESSENTIAL_KEYS.includes(key));
  return {
    ...matrix,
    payments: { view: true, edit: false, create: false, remove: false },
  };
}

export const ACCESS_TEMPLATES: AccessTemplate[] = [
  {
    key: "essential",
    label: "Essential",
    matrix: essentialMatrix(),
    admins: 1,
    professionals: 1,
  },
  {
    key: "plus",
    label: "Barber e Salon",
    matrix: matrixWith((key) => !CLINICAL_ONLY_KEYS.includes(key)),
    admins: 2,
    professionals: 5,
  },
  {
    key: "clinical",
    label: "Clinical",
    matrix: matrixWith(() => true),
    admins: 3,
    professionals: 7,
  },
];

/** O modelo define a matriz e os dois limites (profissionais e administradores). */
export function applyTemplate(template: AccessTemplate): CompanyAccess {
  return {
    matrix: template.matrix,
    limits: {
      professionals: template.professionals,
      admins: template.admins,
    },
  };
}

export const MAX_LIMIT = 999;

export type LimitValues = Record<keyof CompanyLimits, string>;
export type LimitErrors = Partial<Record<keyof CompanyLimits, string>>;

/** Inteiro de 1 a 999; qualquer outra coisa (vazio, 0, decimal) vira `undefined`. */
export function parseLimit(value: string): number | undefined {
  if (!/^\d+$/.test(value.trim())) return undefined;
  const number = Number(value);
  return number >= 1 && number <= MAX_LIMIT ? number : undefined;
}

export function validateLimits(values: LimitValues): LimitErrors {
  const errors: LimitErrors = {};
  for (const field of ["professionals", "admins"] as const) {
    if (parseLimit(values[field]) === undefined) {
      errors[field] = `Informe um número inteiro de 1 a ${MAX_LIMIT}.`;
    }
  }
  return errors;
}

/**
 * Aviso (não erro) quando o limite fica abaixo do uso: a empresa continua
 * funcionando e só não cadastra novos.
 */
export function limitWarning(value: string, used: number): string | undefined {
  const limit = parseLimit(value);
  if (limit === undefined || limit >= used) return undefined;
  return "Abaixo do que a empresa já usa: ela continua funcionando e só não cadastra novos.";
}

/** Lista da API (uma entrada por funcionalidade) para a matriz da tela. */
export function matrixFromEntries(entries: FeatureAccessEntry[]): AccessMatrix {
  const matrix = emptyMatrix();
  for (const { feature, ...flags } of entries) {
    // Funcionalidade que a tela não conhece (API mais nova) é ignorada.
    if (feature in matrix) matrix[feature] = flags;
  }
  return matrix;
}

/** Matriz da tela para a lista que a API recebe (todas as funcionalidades). */
export function entriesFromMatrix(matrix: AccessMatrix): FeatureAccessEntry[] {
  return Object.entries(matrix).map(([feature, flags]) => ({
    feature,
    ...flags,
  }));
}
