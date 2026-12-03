# Fluxo de caixa — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tela "Fluxo de caixa" (Financeiro) com a planilha de entradas por origem e saídas por categoria, por dia ou por mês, realizado e previsto, saldo a partir de um saldo inicial e um cartão de pendências.

**Architecture:** O backend calcula na hora, a partir de `payments` e `payables` (nenhum livro-caixa novo); só o saldo inicial é tabela nova. Como no Relatório financeiro, o serviço busca as linhas do intervalo e uma **função pura** monta a resposta (testável sem banco); o saldo de antes do intervalo vem de somas agregadas. O frontend é uma página Server Component que lê `?visao=` e `?mes=`, com componentes de cliente só onde há interação.

**Tech Stack:** Backend NestJS + Prisma 7 (Postgres), vitest. Frontend Next.js 16 (App Router, Server Actions), Tailwind + shadcn/ui, recharts (`components/ui/chart.tsx`), vitest.

**Spec:** `docs/superpowers/specs/2026-12-03-fluxo-de-caixa-design.md` (frontend). Backend em `../backend`.

## Global Constraints

- Funcionalidade `cash-flow`, ações **Visualiza** e **Edita** (Edita = saldo inicial), exige ver `payments` e `payables`. Só **ADMIN**.
- Entradas realizadas: pagamentos `PAID`, `deletedAt` nulo, pela data de `paidAt` no fuso da empresa. Saídas realizadas: contas `PAID`, por `paidAt` (já é data).
- Previsto: pagamentos (não excluídos) e contas `PENDING` com vencimento **de hoje em diante**, pelo vencimento. Cancelados nunca entram.
- Origem do pagamento: `clientPlanId` → pacote; `productSaleId` → produto; senão atendimento (mesma regra de `financial-report.service.ts:211`).
- Saldo só a partir de `startDate`; saldo inicial = dinheiro **no começo** desse dia; pode ser negativo; `startDate` futura → 400.
- Visão `day` = dias do mês do calendário; `month` = 12 meses terminando no mês pedido; padrão = mês atual no fuso da empresa.
- Valores da API em texto com 2 casas (`Decimal.toFixed(2)`).
- Textos da tela sem jargão: "Entradas", "Saídas", "Resultado", "Saldo inicial", "Saldo final", "Previsto", "Pendências".
- Comentários curtos em pt-BR explicando o porquê em todo código novo.
- Commits só com o OK do usuário, nunca na `main`; cada mensagem termina com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Branch `feature/fluxo-de-caixa` nos dois repositórios.
- Não subir um segundo backend nem rodar a suíte e2e inteira (os jobs rodariam em dobro); `test/http-routes.e2e-spec.ts` sozinho pode.
- Documentação (regras, tela, manual) só depois do OK do usuário (Tarefa 8).

## Review Focus

1. **Data de início no meio do intervalo** (ex.: saldo desde 15/12, vendo dezembro por dia): dias antes de 15 sem saldo; 15/12 com saldo inicial = o informado. → teste na Tarefa 2.
2. **Mês futuro** (ver janeiro estando em dezembro): o saldo inicial de janeiro precisa somar o previsto de hoje até 31/12, não só o realizado. → teste na Tarefa 3.
3. **Pagamento à noite no fuso da empresa** (`paidAt` 2026-12-01T01:30Z em São Paulo = 30/11): entra em 30/11. → teste na Tarefa 2 (datas já convertidas) e na Tarefa 3 (conversão).
4. **Pendente vencido** não entra no previsto nem no saldo; vai para Pendências. Pendente **sem vencimento** vai para "a receber sem vencimento". → testes na Tarefa 3.
5. **Categoria inativa** com conta paga no intervalo continua como linha da planilha. → teste na Tarefa 3.

---

### Task 1: Funcionalidade `cash-flow`, tabela do saldo inicial e liberação automática (backend)

**Files:**
- Modify: `../backend/prisma/schema.prisma` (model novo + relação em `Company` e `User`)
- Create: `../backend/prisma/migrations/20261203120000_cash_flow/migration.sql`
- Modify: `../backend/src/modules/company-access/access-catalog.ts` (`FEATURE_KEYS` e `FEATURE_CATALOG`)
- Test: `../backend/src/modules/company-access/plan-templates.spec.ts`

**Interfaces:**
- Produces: model Prisma `CashOpeningBalance` (`@@map("cash_opening_balances")`): `companyId String @id`, `amount Decimal @db.Decimal(12, 2)`, `startDate DateTime @db.Date`, `updatedById String` (→ `User`), `createdAt DateTime @default(now())`, `updatedAt DateTime?`. Chave de funcionalidade `"cash-flow"`.

- [ ] **Step 1: Teste dos planos** — em `plan-templates.spec.ts`, no caso "Plus: tudo menos anamnese e turmas; Clinical: tudo", acrescentar `expect(plus).toContain("cash-flow")` e, no do Essencial, `expect(keys).not.toContain("cash-flow")`.
- [ ] **Step 2:** `cd ../backend && npx vitest run src/modules/company-access/plan-templates.spec.ts` → FAIL (chave desconhecida).
- [ ] **Step 3:** Em `access-catalog.ts`, `"cash-flow"` em `FEATURE_KEYS` (depois de `"payables"`) e no catálogo `{ key: "cash-flow", actions: ["view", "edit"], requiresView: ["payments", "payables"] }`, com o comentário "Fluxo de caixa: só o ADMIN; Edita = informar o saldo inicial". Os modelos Plus e Clinical a incluem sozinhos (`plan-templates.ts` não muda).
- [ ] **Step 4:** Model no `schema.prisma`; migration escrita à mão com `npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script` e, no fim do arquivo, a liberação automática:
  ```sql
  -- Liberação automática: quem vê Contas a pagar ganha o Fluxo de caixa (Visualiza e Edita).
  INSERT INTO company_feature_access (id, "companyId", feature, "canView", "canEdit", "canCreate", "canRemove")
  SELECT gen_random_uuid(), "companyId", 'cash-flow', true, true, false, false
  FROM company_feature_access
  WHERE feature = 'payables' AND "canView" = true;
  ```
  Conferir os nomes reais das colunas de `company_feature_access` no banco antes (`\d company_feature_access`). Aplicar com `npx prisma migrate deploy` e `npx prisma generate`.
- [ ] **Step 5:** `npx vitest run src/modules/company-access` → PASS. No banco local: `SELECT count(*) FROM company_feature_access WHERE feature='cash-flow'` igual ao número de empresas com `payables` visível.
- [ ] **Step 6: Commit** `feat(fluxo-de-caixa): funcionalidade e saldo inicial` (schema, migration, catálogo, spec).

### Task 2: Função pura que monta o fluxo (backend)

**Files:**
- Create: `../backend/src/modules/cash-flow/cash-flow-summary.ts`
- Test: `../backend/src/modules/cash-flow/cash-flow-summary.spec.ts`

**Interfaces:**
- Produces:
  ```ts
  export type CashFlowView = "day" | "month";
  export type InflowOrigin = "appointments" | "packages" | "products";
  /** Lançamento já no dia do calendário da empresa ("aaaa-mm-dd"). */
  export interface DatedAmount { date: string; amount: Decimal }
  export interface SummaryInput {
    view: CashFlowView;
    /** Chaves dos períodos, em ordem: "aaaa-mm-dd" (day) ou "aaaa-mm" (month). */
    periods: string[];
    today: string;
    /** Saldo inicial; `carried` = saldo no começo do 1º dia do intervalo
     *  (quando startDate é antes do intervalo), já com tudo de antes. */
    opening: { amount: Decimal; startDate: string; carried: Decimal } | null;
    received: (DatedAmount & { origin: InflowOrigin })[];   // realizado
    receivable: (DatedAmount & { origin: InflowOrigin })[]; // previsto (vencimento >= hoje)
    paid: (DatedAmount & { categoryId: string })[];         // realizado
    payable: (DatedAmount & { categoryId: string })[];      // previsto
  }
  export interface Split { realized: string; forecast: string }
  export interface CashFlowPeriod {
    period: string;
    /** Inteiro no futuro (começa depois de hoje). */
    forecast: boolean;
    inflow: string; outflow: string; net: string;       // realizado + previsto
    openingBalance: string | null; closingBalance: string | null;
    inflows: Record<InflowOrigin, Split>;
    outflows: Record<string, Split>;                     // por categoryId
  }
  export function summarizeCashFlow(input: SummaryInput): {
    periods: CashFlowPeriod[];
    totals: { inflow: string; outflow: string; net: string;
              openingBalance: string | null; closingBalance: string | null };
  }
  ```
  `outflows` só traz as categorias com valor no período. Um período `day` contém o dia; um `month` contém os dias cujo prefixo "aaaa-mm" é a chave.

- [ ] **Step 1: Testes** (em `cash-flow-summary.spec.ts`, valores em `Decimal`, comparações nas strings):
  - `"soma entradas por origem e saídas por categoria no dia certo"`: `received` 100 (appointments, 2026-12-02) e 50 (packages, 02); `paid` 30 (cat-a, 02) → período "2026-12-02": `inflow "150.00"`, `outflow "30.00"`, `net "120.00"`, `inflows.appointments.realized "100.00"`, `outflows["cat-a"].realized "30.00"`.
  - `"previsto conta no período e no saldo, separado do realizado"`: `today "2026-12-03"`, `receivable` 200 em 05 → período 05 `forecast true`, `inflows.*.forecast "200.00"`, `inflow "200.00"`.
  - `"saldo corre a partir do saldo carregado"`: opening `startDate "2026-11-01"`, `carried 1000`; dia 01 net +100, dia 02 net −40 → 01: opening `"1000.00"` closing `"1100.00"`; 02: opening `"1100.00"` closing `"1060.00"`; `totals.closingBalance "1060.00"`.
  - `"data de início no meio do intervalo"` (Review Focus 1): opening `amount 500`, `startDate "2026-12-15"`, `carried` ignorado; dia 14 com entrada 70 → 14: `openingBalance null`, `closingBalance null`, `inflow "70.00"`; 15 com entrada 10 → opening `"500.00"`, closing `"510.00"`.
  - `"sem saldo inicial, sem saldo"`: `opening null` → todos os `openingBalance`/`closingBalance` `null`.
  - `"visão mensal soma os dias do mês"`: `view "month"`, `periods ["2026-11","2026-12"]`, entradas em 2026-11-30 e 2026-12-01 caem cada uma no seu mês; closing de novembro = opening de dezembro.
  - `"saldo inicial negativo"`: `carried −200`, net +50 → closing `"-150.00"`.
- [ ] **Step 2:** `npx vitest run src/modules/cash-flow/cash-flow-summary.spec.ts` → FAIL (módulo inexistente).
- [ ] **Step 3:** Implementar `summarizeCashFlow`. Abordagem: um mapa por período; o saldo corre dia a dia na ordem dos períodos, começando em `carried` quando `startDate` <= início do intervalo, ou em `amount` no período que contém `startDate` (os períodos inteiramente antes ficam `null`; o que contém `startDate` tem `openingBalance` = `amount` só se começa exatamente nele — num mês que contém a data no meio, `openingBalance null` e `closingBalance` = `amount` + o líquido de `startDate` até o fim do mês).
- [ ] **Step 4:** Mesmo comando → PASS.
- [ ] **Step 5: Commit** `feat(fluxo-de-caixa): cálculo do fluxo (função pura)`.

### Task 3: Serviço, rotas e módulo (backend)

**Files:**
- Create: `../backend/src/modules/cash-flow/dto/cash-flow-query.dto.ts`, `../backend/src/modules/cash-flow/dto/opening-balance.dto.ts`, `../backend/src/modules/cash-flow/cash-flow.service.ts`, `../backend/src/modules/cash-flow/cash-flow.controller.ts`, `../backend/src/modules/cash-flow/cash-flow.module.ts`
- Modify: `../backend/src/app.module.ts` (importar `CashFlowModule`), `../backend/src/modules/company-access/feature-coverage.spec.ts` (incluir `CashFlowController`), `../backend/test/http-routes.e2e-spec.ts` (as duas rotas, como as demais do ADMIN)
- Test: `../backend/src/modules/cash-flow/cash-flow.service.spec.ts`

**Interfaces:**
- Consumes: `summarizeCashFlow`, `SummaryInput` (Task 2); `CompanyService.getTimeZone(companyId)`; `toZonedParts`/`localDateOf` (`common/time/time-zone.ts`); `dayString` (`common/time/report-period.ts`).
- Produces (HTTP, consumido pelo frontend na Task 5):
  - `GET /cash-flow?view=day|month&month=AAAA-MM` → `CashFlowResponse`:
    ```ts
    { view; month: string; today: string;
      opening: { amount: string; startDate: string } | null;
      periods: CashFlowPeriod[]; totals: ...;           // de summarizeCashFlow
      categories: { id: string; name: string }[];       // as de `outflows` do intervalo, pelo nome
      pending: { overdueReceivable: { count: number; amount: string };
                 undatedReceivable: { count: number; amount: string };
                 overduePayable: { count: number; amount: string } } }
    ```
  - `PUT /cash-flow/opening-balance` body `{ amount: string; startDate: "AAAA-MM-DD" }` → `{ amount, startDate }`.
- Decorators: `@Roles(UserType.ADMIN)`, `@Feature("cash-flow")` na classe; `@FeatureAction("edit")` no PUT (como `payable.controller.ts:100`).

- [ ] **Step 1: Testes do serviço** (mocks de `PrismaService` e `CompanyService` como em `financial-report.service.spec.ts`; `now` injetado; TZ `America/Sao_Paulo`):
  - `"busca só PAID não excluídos pela data do pagamento e PENDING com vencimento de hoje em diante"`: conferir os `where` passados a `payment.findMany` e `payable.findMany`.
  - `"converte paidAt para o dia da empresa"` (Review Focus 3): pagamento `paidAt 2026-12-01T01:30:00Z` → aparece no período "2026-11-30".
  - `"mês futuro carrega o previsto até o início do intervalo"` (Review Focus 2): `now` 2026-12-03, `month "2027-01"`, opening desde 2026-11-01; agregados de realizado até hoje e previsto de hoje a 31/12 → `periods[0].openingBalance` = soma esperada.
  - `"pendências: atrasado, sem vencimento e a pagar atrasado"` (Review Focus 4): conferir `pending` com contagens e valores; o atrasado não aparece em nenhum período.
  - `"categoria inativa com conta paga continua como linha"` (Review Focus 5): `categories` inclui a categoria com `deletedAt` preenchido.
  - `"saldo inicial com data futura é recusado"`: `saveOpening({ amount: "10.00", startDate: "2026-12-04" })` com `now` 2026-12-03 → `BadRequestException`.
  - `"saldo inicial grava ou substitui pela empresa"`: `cashOpeningBalance.upsert` com `where: { companyId }` e `updatedById`.
- [ ] **Step 2:** `npx vitest run src/modules/cash-flow` → FAIL.
- [ ] **Step 3:** DTOs: `CashFlowQueryDto` (`view` `@IsIn(["day","month"])` opcional, padrão `"day"`; `month` `@Matches(/^\d{4}-\d{2}$/)` opcional, mensagens em pt-BR como em `financial-report-query.dto.ts`); `OpeningBalanceDto` (`amount` decimal em texto, até 2 casas, aceita negativo; `startDate` `@Matches(/^\d{4}-\d{2}-\d{2}$/)`).
- [ ] **Step 4:** `CashFlowService`:
  - `report(query, companyId, now = new Date()): Promise<CashFlowResponse>` — monta os períodos e o intervalo em instantes (`zonedToUtc`), busca com `select` mínimo (`paidAt`/`dueDate`, `amount`, `clientPlanId`, `productSaleId`, `categoryId`), converte cada data para "aaaa-mm-dd" no fuso, calcula `carried` com `aggregate({ _sum: { amount } })` (realizado de `startDate` até a véspera do intervalo, limitado a hoje; previsto de hoje até a véspera do intervalo), chama `summarizeCashFlow`, monta `categories` (`expenseCategory.findMany` pelos ids, sem filtrar inativas) e `pending` (três `aggregate` com `_count` e `_sum`).
  - `saveOpening(dto, companyId, userId, now = new Date())` — 400 "A data do saldo inicial não pode ser no futuro." se `startDate` > hoje da empresa; `upsert`.
  - Controller com `@ApiOperation` em pt-BR descrevendo as regras (como o do Relatório financeiro); `PUT` responde 200.
- [ ] **Step 5:** `npx vitest run src/modules/cash-flow src/modules/company-access` → PASS; `npx tsc --noEmit -p tsconfig.json` e `npx eslint src/modules/cash-flow` limpos; `npx vitest run --config vitest.e2e.config.ts test/http-routes.e2e-spec.ts` (ou o comando que o projeto usa para esse arquivo) → PASS.
- [ ] **Step 6: Commit** `feat(fluxo-de-caixa): rotas do fluxo de caixa e do saldo inicial`.

### Task 4: Acesso no frontend, menu e rota vazia

**Files:**
- Modify: `src/components/companies/company-access.ts` (catálogo, grupo Financeiro, depois de Contas a pagar: `{ key: "cash-flow", label: "Fluxo de caixa", actions: ["view", "edit"] }`, comentário "Só o ADMIN; Edita = saldo inicial. A API exige ver Contas a receber e Contas a pagar.")
- Modify: `src/components/layout/Sidebar.tsx` (item `{ href: "/financeiro/fluxo-de-caixa", label: "Fluxo de caixa", feature: "cash-flow" }` logo depois de Contas a pagar)
- Create: `src/app/(admin)/financeiro/fluxo-de-caixa/page.tsx`, `src/app/(admin)/financeiro/fluxo-de-caixa/loading.tsx`
- Test: `src/components/companies/company-access.spec.ts`

**Interfaces:**
- Produces: rota `/financeiro/fluxo-de-caixa` que faz `requireFeature("cash-flow")` e `notFound()` para não-ADMIN (como `relatorios/financeiro/page.tsx`) e renderiza `<CashFlowPage searchParams={...} />` (Task 6; até lá, um título).

- [ ] **Step 1: Teste** em `company-access.spec.ts`: os modelos Plus e Clinical têm `cash-flow` com `view` e `edit`; o Essencial não tem.
- [ ] **Step 2:** `npx vitest run src/components/companies` → FAIL.
- [ ] **Step 3:** Catálogo, menu, rota e `loading.tsx` com `Skeleton` (padrão dos relatórios).
- [ ] **Step 4:** Mesmo comando → PASS; `npx tsc --noEmit` limpo.
- [ ] **Step 5: Commit** `feat(fluxo-de-caixa): acesso, menu e rota`.

### Task 5: Tipos, service, Server Action e montagem da planilha (frontend)

**Files:**
- Create: `src/types/cash-flow.ts`, `src/services/cash-flow.service.ts`, `src/app/(admin)/cash-flow-actions.ts`, `src/components/cash-flow/cash-flow-sheet.ts`, `src/components/cash-flow/cash-flow-filters.ts`
- Test: `src/components/cash-flow/cash-flow-sheet.spec.ts`, `src/components/cash-flow/cash-flow-filters.spec.ts`

**Interfaces:**
- Consumes: `GET /cash-flow`, `PUT /cash-flow/opening-balance` (Task 3).
- Produces:
  - `src/types/cash-flow.ts`: `CashFlowView`, `CashFlowPeriod`, `CashFlowResponse` (espelho da API).
  - `getCashFlow(params: { view: CashFlowView; month: string }): Promise<CashFlowResponse>` (`import "server-only"`, `apiFetch`).
  - `saveOpeningBalanceAction(input: { amount: string; startDate: string }): Promise<{ ok: true } | ActionFailure>` — valida o básico, chama o PUT, `revalidatePath("/financeiro/fluxo-de-caixa")`.
  - `cash-flow-filters.ts`: `parseCashFlowFilters(searchParams): { view: CashFlowView; month: string | undefined }` (`?visao=diario|mensal`, `?mes=aaaa-mm`; valor inválido é ignorado) e `cashFlowHref(view, month): string`; `shiftMonth(month: string, delta: number): string`.
  - `cash-flow-sheet.ts`: `buildSheet(data: CashFlowResponse): SheetRow[]` com
    ```ts
    type SheetRow = { key: string; label: string;
      kind: "section" | "line" | "total" | "result" | "balance";
      values: (string | null)[] };   // um valor por período, na ordem de data.periods
    ```
    Ordem: seção "Entradas"; "Atendimentos", "Pacotes", "Produtos" (só as origens com valor no intervalo); "Total de entradas"; seção "Saídas"; uma linha por `categories` (pelo nome); "Total de saídas"; "Resultado"; "Saldo inicial"; "Saldo final". Valor de cada célula = realizado + previsto.

- [ ] **Step 1: Testes**:
  - `buildSheet`: `"monta seções, linhas e totais na ordem"` (labels na ordem acima); `"omite origem sem valor no intervalo"` (sem produtos → sem a linha "Produtos"); `"célula soma realizado e previsto"` (`realized "10.00"`, `forecast "5.00"` → `"15.00"`); `"saldo nulo vira null"`.
  - `parseCashFlowFilters`: `"padrão diário e mês atual"`; `"mensal pelo ?visao=mensal"`; `"ignora mês inválido"` (`?mes=2026-13` → `month undefined`). `shiftMonth("2026-12", 1) === "2027-01"`, `shiftMonth("2026-01", -1) === "2025-12"`.
- [ ] **Step 2:** `npx vitest run src/components/cash-flow` → FAIL.
- [ ] **Step 3:** Implementar os arquivos.
- [ ] **Step 4:** Mesmo comando → PASS; `npx tsc --noEmit` limpo.
- [ ] **Step 5: Commit** `feat(fluxo-de-caixa): dados e montagem da planilha`.

### Task 6: Tela do fluxo de caixa (frontend)

**Files:**
- Create em `src/components/cash-flow/`: `CashFlowPage.tsx` (Server Component), `CashFlowToolbar.tsx` (cliente: Diário/Mensal e setas de mês), `CashFlowCards.tsx`, `CashFlowPending.tsx`, `CashFlowChart.tsx` (cliente), `CashFlowSheet.tsx`, `CashFlowMobileList.tsx`, `OpeningBalanceDialog.tsx` (cliente), `CashFlowLoading.tsx`
- Modify: `src/app/(admin)/financeiro/fluxo-de-caixa/page.tsx` (renderizar `CashFlowPage`)

**Interfaces:**
- Consumes: Task 5 inteira; `SummaryCard` (`components/shared/SummaryCard.tsx`: `icon`, `label`, `value`, `detail`, `tone`); `ChartContainer` (`components/ui/chart.tsx`); `MaskedInput` + `maskCurrency`; `DatePicker`; `EmptyValue`; `useCan("cash-flow", "edit")`.

- [ ] **Step 1:** `CashFlowPage`: lê os filtros (`parseCashFlowFilters`), busca `getCashFlow`, monta título "Fluxo de caixa" e subtítulo "Entradas, saídas e saldo da clínica, dia a dia ou mês a mês.", a barra, a faixa do saldo inicial, os cartões, Pendências, o gráfico e a planilha (computador) / lista (celular).
- [ ] **Step 2:** Cartões (`SummaryCard`, grade como `FinancialReportCards`): **Entradas** (`positive`), **Saídas** (`negative`), **Resultado** (tom pelo sinal) e **Saldo final** (com "previsto" no detalhe quando o último período é futuro; "--" sem saldo inicial). Pendências: três itens com valor e quantidade, cada um link para `/financeiro` (Contas a receber, filtro de atrasados) e `/financeiro/contas-a-pagar` (atrasadas), com os parâmetros que essas telas já aceitam.
- [ ] **Step 3:** Faixa do saldo inicial: sem `opening`, faixa `bg-muted` com "Informe quanto a clínica tinha em caixa e no banco para acompanhar o saldo." e o botão **Informar saldo inicial** (`Wallet`); com `opening`, linha discreta "Saldo inicial: R$ X em dd/mm/aaaa" com **Alterar** (`Pencil`). Os botões só com `useCan("cash-flow","edit")`. `OpeningBalanceDialog` (`sm:max-w-lg`, `FormField`, valor com `maskCurrency` aceitando sinal de menos, data com `DatePicker` até hoje; Salvar → `saveOpeningBalanceAction`, toast de sucesso, "Salvando…").
- [ ] **Step 4:** `CashFlowChart`: barras de Entradas e Saídas e a linha do Saldo final no mesmo eixo, em reais; períodos previstos com opacidade menor. Seguir a skill `dataviz` (validar a paleta com `scripts/validate_palette.js`, legenda, dica ao passar o mouse) e as cores dos relatórios.
- [ ] **Step 5:** `CashFlowSheet` (a partir de `md`): `buildSheet`; cabeçalho com os períodos ("01/12" no diário, "dez/26" no mensal), coluna de hoje marcada "hoje" e futuras com o selo "Previsto" e texto `text-muted-foreground`; linhas `total`/`result`/`balance` em negrito; valores `tabular-nums` à direita, `null` ou zero como `EmptyValue`; tabela com rolagem horizontal dentro do card e a primeira coluna `sticky left-0 bg-card`. `CashFlowMobileList` (abaixo de `md`): por período, entradas, saídas, resultado e saldo final.
- [ ] **Step 6:** Verificação: `npx tsc --noEmit`, `npx eslint src/components/cash-flow "src/app/(admin)/financeiro/fluxo-de-caixa"`, `npx vitest run` → tudo limpo. Com o backend do usuário no ar, capturas (Playwright, Studio Aurora, 1440×900 e 390×844) da visão diária, da mensal, do diálogo do saldo inicial e do celular, mostradas ao usuário num Artifact.
- [ ] **Step 7: Commit** `feat(fluxo-de-caixa): tela do fluxo de caixa`.

### Task 7: Revisão geral

- [ ] **Step 1:** Rodar no backend `npx vitest run`, `npx tsc --noEmit -p tsconfig.json`, `npx eslint src` e o `http-routes.e2e-spec.ts`; no frontend `npx vitest run`, `npx tsc --noEmit`, `npx eslint src`. Tudo limpo.
- [ ] **Step 2:** Conferir, no banco local, um mês do Aurora: o "Total de entradas" de um dia passado bate com o Relatório financeiro do mesmo dia, e o "Total de saídas" com as contas pagas daquele dia em Contas a pagar (anti-objetivo do spec).

### Task 8: Documentação e manual (só com o OK do usuário)

**Files:**
- Modify: `../backend/docs/business-rules/financeiro.md` (seção "Fluxo de caixa": regras e rotas), `../backend/docs/business-rules/empresa-e-acesso.md` (funcionalidade nova e a exceção da liberação automática)
- Create: `docs/screens/fluxo-de-caixa.md`; Modify: `docs/screens/README.md`
- Modify: `docs/manual-usuario/manual.html` (capítulo novo), script de capturas novo em `docs/manual-usuario/scripts/`, PDF em `public/manuais/manual-administrador.pdf`
- Modify: skill `.claude/skills/orari-ui/SKILL.md` (ícone `Wallet` para o saldo inicial e o padrão da planilha)

- [ ] **Step 1:** Propor os textos ao usuário; aplicar depois do OK.
- [ ] **Step 2: Commit** `docs(fluxo-de-caixa): regras, tela e manual`.
