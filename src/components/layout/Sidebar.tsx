"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  CreditCard,
  Crown,
  HandCoins,
  CalendarDays,
  ChartColumn,
  ChevronDown,
  CircleHelp,
  ClipboardList,
  FileHeart,
  MessageSquareText,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Repeat,
  ShoppingBag,
  Smartphone,
  Users,
  UsersRound,
  Wallet,
  X,
  type LucideIcon,
  LayoutDashboard,
} from "lucide-react";
import { isClubNew } from "@/components/club/club-launch";
import { Logo } from "@/components/layout/Logo";
import { SegmentLogo } from "@/components/layout/SegmentLogo";
import { filterMenuByAccess } from "@/components/layout/menu-access";
import { Hint } from "@/components/shared/Hint";
import { APP_VERSION } from "@/lib/app-version";
import type { CurrentUser } from "@/types/auth";
import type { CompanySegment } from "@/types/company-segment";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

// Itens do menu: link simples ou grupo com subitens.
// `feature` liga o item ao que a empresa tem liberado (menu-access.ts); sem ele, sempre aparece.
type NavLink = {
  href: string;
  label: string;
  icon: LucideIcon;
  feature?: string;
};
type NavGroup = {
  label: string;
  icon: LucideIcon;
  /** Mostra o selo "NOVO" ao lado do nome. */
  isNew?: () => boolean;
  children: { href: string; label: string; feature?: string }[];
};

// Itens do menu, montados por bloco em SidebarNav (dia a dia, cadastros,
// dinheiro, acompanhamento e comunicação). Os grupos e itens só do ADMIN ficam
// mais abaixo.
const appointmentsLink: NavLink = {
  href: "/",
  label: "Agendamentos",
  icon: CalendarDays,
  feature: "appointments",
};
const recurrencesLink: NavLink = {
  href: "/recorrencias",
  label: "Recorrências",
  icon: Repeat,
  feature: "recurrences",
};

// "Pessoas" agrupa os tipos de pessoa (cada um referencia um PeopleType no
// backend); "Usuários" é outra entidade (UserType), listada junto por
// facilidade de acesso.
const peopleGroup: NavGroup = {
  label: "Pessoas",
  icon: Users,
  children: [
    { href: "/clientes", label: "Clientes", feature: "clients" },
    { href: "/funcionarios", label: "Funcionários", feature: "employees" },
    {
      href: "/profissionais",
      label: "Profissionais",
      feature: "professionals",
    },
    {
      href: "/fornecedores",
      label: "Fornecedores",
      feature: "suppliers",
    },
    { href: "/usuarios", label: "Usuários", feature: "users" },
  ],
};
const servicesLink: NavLink = {
  href: "/servicos",
  label: "Serviços",
  icon: ClipboardList,
  feature: "services",
};
const packagesGroup: NavGroup = {
  label: "Pacotes",
  icon: Package,
  children: [
    { href: "/pacotes/planos", label: "Planos", feature: "plans" },
    {
      href: "/pacotes/contratacoes",
      label: "Contratações",
      feature: "contracts",
    },
  ],
};
// Clube (screens/clube.md): só o ADMIN; fica depois de Pacotes, o outro jeito de
// vender atendimentos com desconto.
const clubGroup: NavGroup = {
  label: "Clube",
  icon: Crown,
  isNew: isClubNew,
  children: [
    { href: "/clube", label: "Visão geral", feature: "club" },
    { href: "/clube/assinantes", label: "Assinantes", feature: "club" },
    { href: "/clube/clubes", label: "Clubes", feature: "club" },
  ],
};
const financeGroup: NavGroup = {
  label: "Financeiro",
  icon: Wallet,
  children: [
    { href: "/financeiro/comandas", label: "Comandas", feature: "tabs" },
    { href: "/financeiro", label: "Contas a receber", feature: "payments" },
    {
      href: "/financeiro/metodos-de-pagamento",
      label: "Métodos de pagamento",
      feature: "payment-methods",
    },
  ],
};

// Anamnese (screens/anamnese.md): modelos de ficha são só do ADMIN (a
// auditoria fica na Área do cliente).
// "Fichas preenchidas" é de quem acessa as fichas (ADMIN e profissional
// vinculado): o ADMIN a vê no grupo; o profissional, que só tem ela, como item
// direto. A criação de ficha ("Nova ficha") parte dessa tela.
const clientRecordsChild = {
  href: "/anamnese/fichas",
  label: "Fichas por cliente",
  feature: "anamnesis",
};
// Nome no menu genérico, para qualquer segmento (clínica, estética, salão,
// academia); as telas continuam chamando a ficha de anamnese.
const anamnesisGroup: NavGroup = {
  label: "Fichas de atendimento",
  icon: FileHeart,
  children: [
    clientRecordsChild,
    {
      href: "/anamnese/modelos",
      label: "Criar fichas",
      feature: "anamnesis-templates",
    },
  ],
};
const clientRecordsLink: NavLink = { ...clientRecordsChild, icon: FileHeart };

// Turmas (screens/turmas.md): só o ADMIN cadastra; fica nos cadastros, depois
// de Pacotes.
const classGroupsLink: NavLink = {
  href: "/turmas",
  label: "Turmas",
  icon: UsersRound,
  feature: "class-groups",
};

// Produtos (screens/produtos.md): só o ADMIN; fica depois da Anamnese, antes
// da Área do cliente.
const productsGroup: NavGroup = {
  label: "Produtos",
  icon: ShoppingBag,
  children: [
    { href: "/produtos", label: "Produtos", feature: "products" },
    {
      href: "/produtos/categorias",
      label: "Categorias",
      feature: "product-categories",
    },
  ],
};

// Área do cliente (screens/portal-do-cliente.md): só o ADMIN; fica depois de
// Produtos, antes do Financeiro. Os nomes do menu são
// os da linguagem do usuário; os títulos das páginas continuam os de antes
// (como em Anamnese). "Permissões do aplicativo" é a tela das regras do app do
// cliente; "Avisos" (screens/notificacoes.md) não depende de plano.
const clientPortalGroup: NavGroup = {
  label: "Área do cliente",
  icon: Smartphone,
  children: [
    {
      href: "/portal-do-cliente",
      label: "Permissões do aplicativo",
      feature: "client-portal",
    },
    { href: "/avisos-no-celular", label: "Avisos" },
    // Modelos e termos enviados (screens/termos.md): só no Clinical. Criar
    // vem antes de assinar, na ordem do uso.
    {
      href: "/termos/modelos",
      label: "Criar documentos",
      feature: "term-templates",
    },
    { href: "/termos", label: "Documentos a assinar", feature: "terms" },
    // A auditoria registra fichas, termos e usuários: mais perto da Área do
    // cliente do que só das fichas. Endereço e permissão continuam os mesmos.
    {
      href: "/anamnese/auditoria",
      label: "Auditoria",
      feature: "anamnesis-audit",
    },
  ],
};

// Mensagens (screens/mensagens.md): só o ADMIN, com Mensagens no plano; fica
// depois dos Relatórios, antes da Ajuda.
const messagesGroup: NavGroup = {
  label: "Mensagens",
  icon: MessageSquareText,
  children: [
    { href: "/mensagens/clientes", label: "Ao cliente", feature: "messages" },
    {
      href: "/mensagens/profissionais",
      label: "Ao profissional",
      feature: "messages",
    },
    {
      href: "/mensagens/administradores",
      label: "Ao administrador",
      feature: "messages",
    },
    { href: "/mensagens/enviar", label: "Enviar", feature: "messages" },
  ],
};

// Relatórios (screens/carteira-clientes.md): só o ADMIN; o grupo recebe os
// próximos relatórios. Fica no acompanhamento, logo depois do Dashboard.
const reportsGroup: NavGroup = {
  label: "Relatórios",
  icon: ChartColumn,
  children: [
    {
      href: "/relatorios/carteira-clientes",
      label: "Carteira de clientes",
      feature: "client-portfolio",
    },
    {
      href: "/relatorios/analise-de-recebiveis",
      label: "Análise de recebíveis",
      feature: "receivables",
    },
    {
      href: "/relatorios/agendamentos",
      label: "Agendamentos",
      feature: "appointments-report",
    },
    {
      href: "/relatorios/rankings",
      label: "Rankings",
      feature: "rankings",
    },
    {
      href: "/relatorios/financeiro",
      label: "Financeiro",
      feature: "financial-report",
    },
    {
      href: "/relatorios/pacotes",
      label: "Pacotes",
      feature: "packages-report",
    },
    {
      href: "/relatorios/perfil-do-cliente",
      label: "Perfil do cliente",
      feature: "clients-report",
    },
  ],
};

// Comissões (screens/comissoes.md) e Categorias de despesa (contas a pagar):
// só o ADMIN, no fim do grupo Financeiro.
const payablesItem = {
  href: "/financeiro/contas-a-pagar",
  label: "Contas a pagar",
  feature: "payables",
};
// Fluxo de caixa (screens/fluxo-de-caixa.md): logo depois de Contas a pagar.
const cashFlowItem = {
  href: "/financeiro/fluxo-de-caixa",
  label: "Fluxo de caixa",
  feature: "cash-flow",
};
const adminFinanceItems = [
  { href: "/financeiro/comissoes", label: "Comissões", feature: "commissions" },
  {
    href: "/financeiro/categorias-de-despesa",
    label: "Categorias de despesa",
    feature: "expense-categories",
  },
];

// Dashboard (screens/dashboard.md): só o ADMIN, junto dos Relatórios (usa os
// mesmos números). A página inicial continua sendo a agenda.
const dashboardLink: NavLink = {
  href: "/dashboard",
  label: "Dashboard",
  icon: LayoutDashboard,
  feature: "dashboard",
};

// Ajuda (screens/ajuda.md): os manuais em PDF. Por enquanto só para o ADMIN;
// o item fica no fim do menu.
const helpLink: NavLink = {
  href: "/ajuda",
  label: "Ajuda",
  icon: CircleHelp,
};

// Só o SUPER_ADMIN gerencia empresas (screens/empresas.md): o item entra no fim do
// menu e some para os demais perfis.
const superAdminItems: NavLink[] = [
  { href: "/painel", label: "Painel", icon: LayoutDashboard },
  { href: "/empresas", label: "Empresas", icon: Building2 },
  { href: "/assinaturas", label: "Assinaturas", icon: CreditCard },
  { href: "/cobrancas", label: "Cobranças", icon: HandCoins },
  // Ajuda com o manual da plataforma (screens/ajuda.md).
  helpLink,
];

// Botões de ícone da sidebar (recolher, fechar no celular).
const iconButtonClass =
  "rounded-control p-1.5 text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-foreground";

/**
 * Logo da barra aberta, com o nome do segmento. O SUPER_ADMIN cuida da
 * plataforma toda, não de um segmento: vê só "orari".
 */
function OpenLogo({
  isSuperAdmin,
  segment,
}: Pick<SidebarProps, "isSuperAdmin" | "segment">) {
  return isSuperAdmin ? (
    <Logo variant="full" />
  ) : (
    <SegmentLogo segment={segment} />
  );
}

type SidebarProps = {
  /** Perfil de quem está logado: o SUPER_ADMIN vê o item Empresas. */
  isSuperAdmin: boolean;
  /** O ADMIN vê o grupo Anamnese (fichas dos clientes, modelos de ficha e auditoria). */
  isAdmin: boolean;
  /** Quem acessa as fichas (ADMIN ou profissional vinculado) vê "Fichas preenchidas". */
  canAccessAnamnesis: boolean;
  /** O que a empresa tem liberado: some do menu o que ela não pode usar. */
  access: CurrentUser["access"];
  /** Segmento da empresa: a cor da logo. */
  segment: CompanySegment;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
};

/** Menu lateral: fixo e recolhível no computador, gaveta no celular. */
export function Sidebar({
  isSuperAdmin,
  isAdmin,
  canAccessAnamnesis,
  access,
  segment,
  collapsed,
  onToggleCollapsed,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  return (
    <>
      <aside
        className={`hidden h-dvh shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground motion-safe:transition-[width] md:flex ${
          // 256 px, como no celular: "Fichas de atendimento" cabe numa linha.
          collapsed ? "w-16" : "w-64"
        }`}
      >
        {collapsed ? (
          <div className="flex h-16 items-center justify-center">
            {/* Recolhida, a logo vira o botão de expandir ao passar o mouse. */}
            <Hint label="Expandir o menu lateral" side="right">
              <button
                type="button"
                onClick={onToggleCollapsed}
                aria-label="Expandir menu"
                className="group grid size-9 place-items-center rounded-control hover:bg-sidebar-accent"
              >
                <span className="col-start-1 row-start-1 group-hover:invisible group-focus-visible:invisible">
                  <Logo variant="icon" segment={segment} />
                </span>
                <PanelLeftOpen
                  className="invisible col-start-1 row-start-1 size-5 text-sidebar-foreground group-hover:visible group-focus-visible:visible"
                  aria-hidden="true"
                />
              </button>
            </Hint>
          </div>
        ) : (
          <div className="flex h-16 items-center justify-between px-4">
            <OpenLogo isSuperAdmin={isSuperAdmin} segment={segment} />
            <Hint label="Recolher o menu lateral" side="bottom">
              <button
                type="button"
                onClick={onToggleCollapsed}
                aria-label="Recolher menu"
                className={iconButtonClass}
              >
                <PanelLeftClose className="size-5" aria-hidden="true" />
              </button>
            </Hint>
          </div>
        )}

        <SidebarNav
          collapsed={collapsed}
          isSuperAdmin={isSuperAdmin}
          isAdmin={isAdmin}
          canAccessAnamnesis={canAccessAnamnesis}
          access={access}
        />
        {!collapsed && <SidebarVersion />}
      </aside>

      {/* Gaveta do celular: o Sheet cuida do fundo escuro, do Esc e do foco. */}
      <Sheet
        open={mobileOpen}
        onOpenChange={(open) => !open && onCloseMobile()}
      >
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-64 gap-0 border-sidebar-border bg-sidebar p-0 text-sidebar-foreground data-[side=left]:sm:max-w-64 md:hidden"
        >
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <div className="flex h-16 items-center justify-between px-4">
            <OpenLogo isSuperAdmin={isSuperAdmin} segment={segment} />
            <Hint label="Fechar o menu" side="bottom">
              <SheetClose aria-label="Fechar menu" className={iconButtonClass}>
                <X className="size-5" aria-hidden="true" />
              </SheetClose>
            </Hint>
          </div>
          <SidebarNav
            collapsed={false}
            isSuperAdmin={isSuperAdmin}
            isAdmin={isAdmin}
            canAccessAnamnesis={canAccessAnamnesis}
            access={access}
            onNavigate={onCloseMobile}
          />
          <SidebarVersion />
        </SheetContent>
      </Sheet>
    </>
  );
}

// Versão no pé do menu, discreta: serve ao suporte ("qual versão aparece aí?").
// Na sidebar recolhida não aparece, para não apertar o ícone.
function SidebarVersion() {
  if (!APP_VERSION) return null;
  return (
    <p className="shrink-0 px-4 py-3 text-center text-xs text-sidebar-muted/60">
      Orari v{APP_VERSION}
    </p>
  );
}

type SidebarNavProps = {
  collapsed: boolean;
  isSuperAdmin: boolean;
  isAdmin: boolean;
  canAccessAnamnesis: boolean;
  access: CurrentUser["access"];
  onNavigate?: () => void;
};

// Subpáginas (ex.: /clientes/novo) mantêm o item do menu ativo.
function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
}

// Subitem ativo de um grupo: o de caminho mais específico (em
// /financeiro/metodos-de-pagamento, "Métodos de pagamento", não "Contas a receber").
function activeChildHref(
  pathname: string,
  children: { href: string }[],
): string | undefined {
  return children
    .filter((child) => isActivePath(pathname, child.href))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
}

// Estilo comum dos itens do menu, com destaque para o ativo.
const itemClass = (active: boolean) =>
  `flex w-full items-center gap-3 rounded-control px-3 py-2 text-sm ${
    active
      ? "bg-sidebar-accent font-medium text-sidebar-foreground"
      : "text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-foreground"
  }`;

function SidebarNav({
  collapsed,
  isSuperAdmin,
  isAdmin,
  canAccessAnamnesis,
  access,
  onNavigate,
}: SidebarNavProps) {
  const pathname = usePathname();
  // Comissões (remuneração) e o que é das contas a pagar entram no grupo
  // Financeiro só para o ADMIN: Contas a pagar e Fluxo de caixa logo abaixo de
  // Contas a receber; o resto no fim.
  const finance: NavGroup = isAdmin
    ? {
        ...financeGroup,
        children: [
          ...financeGroup.children.flatMap((child) =>
            child.href === "/financeiro"
              ? [child, payablesItem, cashFlowItem]
              : [child],
          ),
          ...adminFinanceItems,
        ],
      }
    : financeGroup;

  // Ordem definida pelo usuário: agenda, cadastros e o atendimento ao cliente
  // (Anamnese, Produtos, Área do cliente), depois dinheiro, acompanhamento e
  // comunicação; Ajuda por último.
  const items = filterMenuByAccess(
    [
      // Agenda
      appointmentsLink,
      recurrencesLink,
      // Cadastros
      peopleGroup,
      servicesLink,
      packagesGroup,
      ...(isAdmin ? [clubGroup, classGroupsLink] : []),
      // Atendimento ao cliente
      ...(isAdmin
        ? [anamnesisGroup]
        : canAccessAnamnesis
          ? [clientRecordsLink]
          : []),
      ...(isAdmin ? [productsGroup, clientPortalGroup] : []),
      // Dinheiro
      finance,
      // Acompanhamento
      ...(isAdmin ? [dashboardLink, reportsGroup] : []),
      // Comunicação
      ...(isAdmin ? [messagesGroup, helpLink] : []),
      ...(isSuperAdmin ? superAdminItems : []),
    ],
    access,
  );

  return (
    <nav aria-label="Menu principal" className="flex-1 p-2">
      <ul className="space-y-1">
        {items.map((entry) =>
          "children" in entry ? (
            <li key={entry.label}>
              <SidebarGroup
                group={entry}
                collapsed={collapsed}
                pathname={pathname}
                onNavigate={onNavigate}
              />
            </li>
          ) : (
            <li key={entry.href}>
              <SidebarLink
                link={entry}
                collapsed={collapsed}
                active={isActivePath(pathname, entry.href)}
                onNavigate={onNavigate}
              />
            </li>
          ),
        )}
      </ul>
    </nav>
  );
}

type SidebarLinkProps = {
  link: NavLink;
  collapsed: boolean;
  active: boolean;
  onNavigate?: () => void;
};

function SidebarLink({
  link,
  collapsed,
  active,
  onNavigate,
}: SidebarLinkProps) {
  const { href, label, icon: Icon } = link;
  const anchor = (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={itemClass(active)}
    >
      <Icon
        className={`size-5 shrink-0 ${active ? "text-sidebar-brand" : ""}`}
        aria-hidden="true"
      />
      <span className={collapsed ? "sr-only" : "truncate"}>{label}</span>
    </Link>
  );

  if (!collapsed) return anchor;

  // Recolhida, o nome aparece numa dica ao lado do ícone.
  return (
    <Tooltip>
      <TooltipTrigger asChild>{anchor}</TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}

type SidebarGroupProps = {
  group: NavGroup;
  collapsed: boolean;
  pathname: string;
  onNavigate?: () => void;
};

// Grupo com subitens: aberto, é uma seção que expande; recolhida a sidebar,
// vira um menu que abre ao lado do ícone.
function SidebarGroup({
  group,
  collapsed,
  pathname,
  onNavigate,
}: SidebarGroupProps) {
  const { label, icon: Icon, isNew, children } = group;
  const current = activeChildHref(pathname, children);
  const active = current !== undefined;
  const icon = (
    <Icon
      className={`size-5 shrink-0 ${active ? "text-sidebar-brand" : ""}`}
      aria-hidden="true"
    />
  );

  if (collapsed) {
    return (
      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger
              aria-label={label}
              className={itemClass(active)}
            >
              {icon}
              <span className="sr-only">{label}</span>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent side="right">
            {isNew?.() ? `${label} (novo)` : label}
          </TooltipContent>
        </Tooltip>
        <DropdownMenuContent side="right" align="start" className="w-48">
          <DropdownMenuLabel>{label}</DropdownMenuLabel>
          {children.map((child) => (
            <DropdownMenuItem key={child.href} asChild>
              <Link
                href={child.href}
                aria-current={child.href === current ? "page" : undefined}
              >
                {child.label}
              </Link>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <Collapsible defaultOpen={active}>
      <CollapsibleTrigger className={`group ${itemClass(active)}`}>
        {icon}
        {/* Nome do menu nunca quebra linha: se não couber, termina em "…". */}
        <span className="truncate">{label}</span>
        {isNew?.() && (
          <span className="shrink-0 rounded-full border border-sidebar-brand px-1.5 text-[0.625rem] font-bold tracking-wide text-sidebar-brand">
            NOVO
          </span>
        )}
        <ChevronDown
          className="ml-auto size-4 shrink-0 group-data-[state=open]:rotate-180 motion-safe:transition-transform"
          aria-hidden="true"
        />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ul className="mt-1 space-y-1 pl-5">
          {children.map((child) => {
            const childActive = child.href === current;
            return (
              <li key={child.href}>
                <Link
                  href={child.href}
                  onClick={onNavigate}
                  aria-current={childActive ? "page" : undefined}
                  className={`block truncate rounded-control px-3 py-2 text-sm ${
                    childActive
                      ? "bg-sidebar-accent font-medium text-sidebar-foreground"
                      : "text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-foreground"
                  }`}
                >
                  {child.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  );
}
