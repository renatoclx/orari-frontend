# Termos — Plano 1: Modelos de termo — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A empresa (ADMIN, plano Clinical) cria, versiona, pré-visualiza e inativa modelos de termo com texto formatado, variáveis, campos do atendimento e itens de marcar.

**Architecture:** Módulo novo `term` no backend, no molde de `anamnesis-template` (modelo + versões imutáveis, auditoria, `@Feature`); o texto é o JSON do editor (ProseMirror), validado por regras puras no backend. No frontend, telas novas em `/termos/modelos` no molde de `/anamnese/modelos`, com editor Tiptap e uma etiqueta própria para variáveis e campos; a pré-visualização é feita na tela a partir do mesmo JSON (o PDF vem no Plano 2).

**Tech Stack:** NestJS + Prisma 7 + vitest (backend); Next.js 16 + shadcn/ui + Tailwind 4 + Tiptap 3 + vitest (frontend).

**Spec:** `docs/superpowers/specs/2026-12-08-termos-e-assinatura-design.md` (seções "Modelo de termo", "Acessos e plano", "Telas"). Este é o 1º de 3 planos (2: envio, assinatura e documento; 3: termos nos apps).

**Worktrees:** backend em `../backend-termos`, frontend em `../frontend-termos`, branch `feature/termos` nos dois. Todo caminho abaixo é relativo à raiz do projeto indicado em cada tarefa.

## Global Constraints

- Funcionalidade `term-templates`: só no plano **Clinical** (`CLINICAL_ONLY_KEYS`, backend e frontend); nasce desmarcada nas empresas existentes (regra do catálogo) — o SUPER_ADMIN libera em "Acessos e limites".
- Modelos são do **ADMIN**: todas as rotas com `@Roles(UserType.ADMIN)` e `@Feature("term-templates")`.
- Versões imutáveis: título, subtítulo, texto, campos e itens de marcar formam a versão; mudar qualquer um cria a versão seguinte; renomear, descrever e inativar não criam versão. Sem exclusão: o modelo é inativado.
- Nós permitidos no texto: `doc`, `paragraph`, `heading` (níveis 2 e 3), `bulletList`, `orderedList`, `listItem`, `text` (marcas `bold` e `italic`), `hardBreak`, `placeholder`.
- Variáveis (lista fixa, chaves idênticas nos dois projetos): `client.name`, `client.document`, `client.birthDate`, `client.phone`, `client.email`, `client.address`, `company.name`, `company.document`, `company.phone`, `company.address`, `company.city`, `professional.name`, `professional.registration`, `date.today`, `date.todayLong`.
- Limites: nome 100; descrição 1000; título 200; subtítulo 200; texto até 100 000 caracteres de JSON e profundidade 8; até 30 campos (rótulo até 60, tipo `TEXT` ou `DATE`); até 20 itens de marcar (texto até 500); chave de campo/item `^[a-z0-9_-]{1,40}$`.
- Textos da interface em português simples, sem jargão; comentários curtos em pt-BR explicando o porquê (regra do projeto).
- Frontend: antes de escrever rotas/páginas, ler o guia correspondente em `node_modules/next/dist/docs/` (Next 16 tem mudanças); seguir a skill `orari-ui` (botões com ícone à esquerda, `h-10`, card que ocupa a página).
- Commits só com o OK do usuário, arquivos adicionados pelo nome (nunca `git add -A`), mensagem terminando com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Os passos "Commit" abaixo pedem esse OK.

## Review Focus

1. Excluir um campo que já está no texto: as etiquetas dele somem do texto (com confirmação), e o modelo salvo nunca referencia campo inexistente.
2. Colar texto de outro programa (Word, PDF) no editor: entra só o que é permitido (parágrafos, títulos, listas, negrito, itálico); links, tabelas, imagens e cores somem — e a API recusaria se chegassem.
3. Dois campos com o mesmo nome escrito diferente ("Data do retorno" × "data do RETORNO"): recusado, porque no envio (Plano 2) campos de mesmo rótulo se juntam.
4. Salvar sem mudar o conteúdo: não cria versão nova (comparação do conteúdo atual com a versão vigente).
5. Modelo de outra empresa pelo id na URL: 404, nunca os dados.

---

## Backend (`../backend-termos`)

### Task 1: Regras do texto do termo (funções puras)

**Files:**
- Create: `src/modules/term/term-variables.ts`
- Create: `src/modules/term/term-content-rules.ts`
- Test: `src/modules/term/term-content-rules.spec.ts`

**Interfaces:**
- Produces:
  - `TERM_VARIABLE_KEYS` (readonly tuple, valores das Global Constraints) e `type TermVariableKey`.
  - Tipos `TermDoc`, `TermBlock`, `TermInline`, `TermPlaceholder = { type: "placeholder"; attrs: { source: "variable" | "field"; key: string } }`.
  - `validateTermBody(body: unknown): TermDoc` — formato, nós/marcas permitidos, tamanho, profundidade, não vazio, variáveis conhecidas. Lança `BadRequestException`.
  - `collectPlaceholders(doc: TermDoc): { variables: Set<string>; fields: Set<string> }`.
  - `validateTermFields(fields: { key: string; label: string }[], usedFieldKeys: Set<string>): void` — chave repetida, rótulo repetido (sem acento/maiúscula, via `normalizeForSearch`), campo do texto que não existe, campo que não aparece no texto.
  - Mensagens (exatas): `"O texto do termo está em um formato inválido"`, `"O texto do termo está vazio"`, `"O texto do termo é grande demais"`, `` `O texto usa um dado que não existe: ${key}` ``, `` `O texto usa um campo que não existe: ${key}` ``, `` `Já existe um campo chamado "${label}"` ``, `` `O campo "${label}" não aparece no texto` ``.

- [ ] **Step 1: Escrever os testes que falham**

Casos (`describe("validateTermBody")` e `describe("validateTermFields")`), com um `doc` de exemplo montado no próprio spec:
- aceita `heading` nível 2, parágrafo com `bold`/`italic`, `orderedList` com `attrs.start`, `bulletList`, `hardBreak` e `placeholder` de variável e de campo; devolve o mesmo objeto.
- recusa nó desconhecido (`{ type: "image" }`) → formato inválido.
- recusa marca desconhecida (`link`) → formato inválido.
- recusa `heading` nível 1 → formato inválido.
- recusa `doc` só com parágrafos vazios → "está vazio".
- recusa variável fora da lista (`client.salary`) → "O texto usa um dado que não existe: client.salary".
- recusa JSON acima de 100 000 caracteres → "grande demais"; recusa listas aninhadas além da profundidade 8 → formato inválido.
- `collectPlaceholders` separa `variables` e `fields`.
- `validateTermFields`: campo do texto inexistente → "O texto usa um campo que não existe: f_x"; rótulos `"Data do retorno"` e `"data do RETORNO"` → `Já existe um campo chamado "data do RETORNO"`; campo fora do texto → `O campo "Produto" não aparece no texto`.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/modules/term/term-content-rules.spec.ts`
Expected: FAIL (módulo não existe).

- [ ] **Step 3: Implementar `term-variables.ts` e `term-content-rules.ts`**

Validação recursiva por tipo de nó (tabela de filhos permitidos: `doc`→blocos; `paragraph`/`heading`→inline; listas→`listItem`; `listItem`→`paragraph`/listas). `attrs` aceitos: `heading.level` ∈ {2,3}; `orderedList.start` inteiro ≥ 1 e `orderedList.type` opcional ∈ {"1","a","A","i","I"} ou `null`; `placeholder.source/key`. Qualquer outra chave de objeto no nó → formato inválido.

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run src/modules/term/term-content-rules.spec.ts`
Expected: PASS.

- [ ] **Step 5: Commit** (com OK do usuário)

```bash
git add src/modules/term/term-variables.ts src/modules/term/term-content-rules.ts src/modules/term/term-content-rules.spec.ts
git commit -m "feat(termos): regras do texto do termo"
```

### Task 2: Tabelas, serviço e rotas dos modelos

**Files:**
- Modify: `prisma/schema.prisma` (modelos novos; `AuditAction` += `TERM_TEMPLATE_CREATED`, `TERM_TEMPLATE_UPDATED`; relações em `Company` e `User`)
- Create: `prisma/migrations/20261209150000_term_templates/migration.sql` (gerada com `npx prisma migrate dev --name term_templates --create-only`, renomeando a pasta para esse carimbo)
- Create: `src/modules/term/dto/term-field.dto.ts`, `term-check-item.dto.ts`, `create-term-template.dto.ts`, `update-term-template.dto.ts`, `find-term-templates-query.dto.ts`
- Create: `src/modules/term/term-template.service.ts`, `term-template.controller.ts`, `term.module.ts`
- Modify: `src/app.module.ts` (importa `TermModule`)
- Test: `src/modules/term/term-template.service.spec.ts`, `src/modules/term/dto/create-term-template.dto.spec.ts`

**Interfaces:**
- Consumes: Task 1 (`validateTermBody`, `collectPlaceholders`, `validateTermFields`).
- Produces:
  - Prisma: `TermTemplate { id, companyId, name, normalizedName, description?, isActive @default(true), createdAt, updatedAt? }` (`@@unique([companyId, normalizedName])`, `@@map("term_templates")`) e `TermTemplateVersion { id, templateId, version Int, title, subtitle?, body Json, fields Json, checkItems Json, createdById, createdAt }` (`@@unique([templateId, version])`, `@@map("term_template_versions")`).
  - DTO `TermFieldDto { key; label; type: "TEXT" | "DATE"; required: boolean }`, `TermCheckItemDto { key; label }`.
  - `CreateTermTemplateDto { name; description?; title; subtitle?; body: object; fields: TermFieldDto[]; checkItems: TermCheckItemDto[] }`; `UpdateTermTemplateDto = PartialType(Create) & { isActive?: boolean }`.
  - `TermTemplateResponse = { id, companyId, name, description, isActive, createdAt, updatedAt, currentVersion: { id, version, title, subtitle, body, fields, checkItems, createdAt } }`.
  - Rotas (todas ADMIN, `@Feature("term-templates")`): `POST /term-templates`, `GET /term-templates?name&isActive&page&limit&sortBy&sortDir`, `GET /term-templates/:id`, `PATCH /term-templates/:id`.

- [ ] **Step 1: Escrever os testes que falham**

`term-template.service.spec.ts` (mesmo molde de `anamnesis-template.service.spec.ts`, Prisma e Audit simulados):
- `create`: grava versão 1 com título, texto, campos e itens; nome normalizado; audita `TERM_TEMPLATE_CREATED` na transação.
- `create`: texto inválido → 400 sem tocar no banco (`create` não chamado).
- `create`: nome duplicado (violação de unicidade) → 409 "Já existe um modelo com este nome na empresa".
- `findAll`: filtra por `companyId` do usuário, busca sem acento, devolve `currentVersion`.
- `findOne` de outra empresa → 404 "Modelo de termo não encontrado".
- `update` com conteúdo completo → versão vigente + 1, audita `TERM_TEMPLATE_UPDATED`.
- `update` só com `name`/`isActive` → nenhuma versão criada.
- `update` com parte do conteúdo (só `title`) → 400 "O conteúdo do termo é enviado completo (título, texto, campos e itens)".

`create-term-template.dto.spec.ts`: chave de campo `"Campo 1"` recusada; tipo `"NUMBER"` recusado; 31 campos recusados.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/modules/term`
Expected: FAIL (serviço e DTOs não existem).

- [ ] **Step 3: Esquema e migração**

Editar o `schema.prisma`, gerar a migração com `--create-only`, conferir o SQL, aplicar com `npx prisma migrate dev` e `npx prisma generate`.
Expected: migração aplicada no banco local; `npx tsc --noEmit` sem erros.

- [ ] **Step 4: Implementar DTOs, serviço, controller e módulo**

Serviço no molde de `AnamnesisTemplateService` (sem `AnamnesisAccessService`: o acesso é só por `@Roles` + `@Feature`). Antes de gravar uma versão: `validateTermBody` → `collectPlaceholders` → `validateTermFields(fields, usados.fields)`. Conteúdo da versão = `title`, `subtitle`, `body`, `fields`, `checkItems`: no `update`, ou vêm todos (exceto `subtitle`, opcional) ou nenhum.

- [ ] **Step 5: Rodar e ver passar**

Run: `npx vitest run src/modules/term && npx tsc --noEmit`
Expected: PASS, sem erros de tipo.

- [ ] **Step 6: Commit** (com OK do usuário)

```bash
git add prisma/schema.prisma prisma/migrations/20261209150000_term_templates src/modules/term src/app.module.ts
git commit -m "feat(termos): modelos de termo com versões"
```

### Task 3: Funcionalidade no catálogo e no plano Clinical

**Files:**
- Modify: `src/modules/company-access/access-catalog.ts` (`FEATURE_KEYS` += `"term-templates"`; definição `{ key: "term-templates", actions: ALL }`)
- Modify: `src/modules/company-access/plan-templates.ts` (`CLINICAL_ONLY_KEYS` += `"term-templates"`)
- Modify: `src/modules/company-access/feature-coverage.spec.ts` (lista de controllers += `TermTemplateController`)
- Test: `src/modules/company-access/plan-templates.spec.ts`

**Interfaces:**
- Consumes: Task 2 (`TermTemplateController`).
- Produces: chave `"term-templates"` aceita por `@Feature` e pelos modelos de plano.

- [ ] **Step 1: Escrever o teste que falha**

Em `plan-templates.spec.ts`: `planFeatureAccessRows("CLINICAL")` contém `term-templates` com as quatro ações; `PLUS` e `ESSENTIAL` não contêm.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/modules/company-access`
Expected: FAIL no novo caso (e o `feature-coverage` falha até o controller entrar na lista).

- [ ] **Step 3: Incluir a chave no catálogo, no plano e na cobertura**

- [ ] **Step 4: Rodar a suíte inteira do backend**

Run: `npx vitest run`
Expected: PASS (todas).

- [ ] **Step 5: Commit** (com OK do usuário)

```bash
git add src/modules/company-access/access-catalog.ts src/modules/company-access/plan-templates.ts src/modules/company-access/plan-templates.spec.ts src/modules/company-access/feature-coverage.spec.ts
git commit -m "feat(termos): modelos de termo no plano Clinical"
```

### Task 4: Registro profissional no cadastro de pessoas

**Files:**
- Modify: `prisma/schema.prisma` (`People.professionalRegistration String?`, comentário: "Conselho e número, ex.: Coren 228.054; vai sob a assinatura nos termos")
- Create: `prisma/migrations/20261209160000_people_professional_registration/migration.sql`
- Modify: `src/modules/people/dto/create-people.dto.ts` (`professionalRegistration?: string`, `@IsOptional() @IsString() @IsNotEmpty() @MaxLength(60)`); o `update` aceita `null` como `profession` já aceita.
- Test: `src/modules/people/dto/create-people.dto.spec.ts`, `src/modules/people/people.service.spec.ts`

**Interfaces:**
- Produces: `professionalRegistration: string | null` nas respostas de pessoa (lido pelo Plano 2 para a variável `professional.registration`).

- [ ] **Step 1: Escrever os testes que falham**

DTO: aceita `"Coren 228.054"`; recusa 61 caracteres. Serviço: `create` repassa `professionalRegistration` ao Prisma; `update` com `null` limpa o campo.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/modules/people`
Expected: FAIL nos casos novos.

- [ ] **Step 3: Esquema, migração e DTO** (mesmo procedimento da Task 2, Step 3)

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run && npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 5: Commit** (com OK do usuário)

```bash
git add prisma/schema.prisma prisma/migrations/20261209160000_people_professional_registration src/modules/people/dto/create-people.dto.ts src/modules/people/dto/create-people.dto.spec.ts src/modules/people/people.service.spec.ts
git commit -m "feat(pessoas): registro profissional"
```

---

## Frontend (`../frontend-termos`)

### Task 5: Tipos, variáveis e funções do texto

**Files:**
- Modify: `package.json` (instalar `@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit`, mesma versão exata nos três)
- Create: `src/types/term.ts`
- Create: `src/components/terms/term-variables.ts`
- Create: `src/components/terms/term-content.ts`
- Test: `src/components/terms/term-content.spec.ts`

**Interfaces:**
- Produces:
  - `src/types/term.ts`: `TermDoc` e nós (espelho da Task 1), `TermFieldType = "TEXT" | "DATE"`, `TermField { key; label; type; required }`, `TermCheckItem { key; label }`, `TermTemplateVersion`, `TermTemplateItem` (espelho de `TermTemplateResponse`), `TermTemplateInput`, `TermTemplateUpdateInput`.
  - `term-variables.ts`: `TERM_VARIABLES: { key: TermVariableKey; label: string; group: "Cliente" | "Empresa" | "Profissional" | "Data"; sample: string }[]` — mesmas chaves e ordem das Global Constraints. Rótulos: Nome do cliente, CPF do cliente, Data de nascimento, Telefone do cliente, E-mail do cliente, Endereço do cliente, Nome da empresa, CPF/CNPJ da empresa, Telefone da empresa, Endereço da empresa, Cidade/UF da empresa, Nome do profissional, Registro profissional, Data de hoje, Data de hoje por extenso. Exemplos: "Maria da Silva", "123.456.789-09", "15/03/1990", "(17) 99999-0000", "maria@email.com", "Rua das Flores, 100 – Centro", "Clínica Exemplo", "12.345.678/0001-90", "(17) 3333-0000", "Rua João Ferreira, 828 – São José", "José Bonifácio/SP", "Ana Souza", "Coren 228.054", "09/12/2026", "9 de dezembro de 2026".
  - `term-content.ts`:
    - `emptyTermDoc(): TermDoc`
    - `fillForPreview(doc: TermDoc, fields: TermField[]): TermDoc` — troca cada `placeholder` por `text` com a marca `bold`: variável → `sample`; campo → `` `[${label}]` ``.
    - `countFieldUses(doc: TermDoc, key: string): number`
    - `removeFieldPlaceholders(doc: TermDoc, key: string): TermDoc` (cópia, sem mutar)
    - `termContentChanged(a: TermVersionDraft, b: TermVersionDraft): boolean` — compara título, subtítulo, texto, campos e itens (JSON estável).

- [ ] **Step 1: Instalar o Tiptap**

Run: `npm install --save-exact @tiptap/react @tiptap/pm @tiptap/starter-kit`
Expected: as três dependências na mesma versão; `npm ls react` sem conflito.

- [ ] **Step 2: Escrever os testes que falham** (`term-content.spec.ts`)

- `fillForPreview` troca `client.name` por "Maria da Silva" em negrito e o campo `f_prod` (rótulo "Produto") por "[Produto]"; não muta a entrada.
- `countFieldUses` conta 2 quando o campo aparece em dois parágrafos.
- `removeFieldPlaceholders` tira as duas ocorrências e mantém o resto do parágrafo.
- `termContentChanged` é `false` para cópias idênticas e `true` quando muda só o rótulo de um item de marcar.
- `TERM_VARIABLES.map(v => v.key)` é igual à lista das Global Constraints (mesma ordem).

- [ ] **Step 3: Rodar e ver falhar**

Run: `npx vitest run src/components/terms`
Expected: FAIL.

- [ ] **Step 4: Implementar `types/term.ts`, `term-variables.ts`, `term-content.ts`**

- [ ] **Step 5: Rodar e ver passar**

Run: `npx vitest run src/components/terms`
Expected: PASS.

- [ ] **Step 6: Commit** (com OK do usuário)

```bash
git add package.json package-lock.json src/types/term.ts src/components/terms/term-variables.ts src/components/terms/term-content.ts src/components/terms/term-content.spec.ts
git commit -m "feat(termos): tipos e funções do texto do termo"
```

### Task 6: Validação do formulário, serviço e ações

**Files:**
- Create: `src/components/terms/templates/term-template-validation.ts`
- Test: `src/components/terms/templates/term-template-validation.spec.ts`
- Create: `src/services/term-template.service.ts`
- Create: `src/app/(admin)/term-template-actions.ts`

**Interfaces:**
- Consumes: Task 5.
- Produces:
  - `TermTemplateFormValues { name; description; title; subtitle; body: TermDoc; fields: TermField[]; checkItems: TermCheckItem[] }`
  - `validateTermTemplateForm(values): Partial<Record<"name" | "title" | "body" | "fields" | "checkItems", string>>` e `hasErrors(errors): boolean`. Mensagens: nome vazio "Informe o nome do modelo"; título vazio "Informe o título do termo"; texto vazio "Escreva o texto do termo"; rótulo de campo vazio "Dê um nome a cada campo"; rótulos repetidos (sem acento/maiúscula) `Já existe um campo chamado "${label}"`; campo fora do texto `O campo "${label}" não aparece no texto`; item vazio "Escreva o texto de cada item de marcar".
  - Serviço (`server-only`): `listTermTemplates(params)`, `getTermTemplate(id)`, `createTermTemplate(input)`, `updateTermTemplate(id, input)` — mesmo molde de `anamnesis-template.service.ts`, em `/term-templates`.
  - Ações (`"use server"`): `createTermTemplateAction(values)`, `updateTermTemplateAction(id, values)` (envia o conteúdo só quando `termContentChanged` com a versão vigente relida no servidor), `setTermTemplateActiveAction(id, isActive)`; resultado `{ ok: true } | ActionFailure<"name">`; só ADMIN; id conferido com `isUuid`; `revalidatePath("/termos/modelos")`.

- [ ] **Step 1: Escrever os testes que falham** (cada mensagem acima, um caso; e formulário válido → sem erros)
- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run src/components/terms` → FAIL
- [ ] **Step 3: Implementar validação, serviço e ações**
- [ ] **Step 4: Rodar e ver passar** — `npx vitest run src/components/terms && npx tsc --noEmit` → PASS
- [ ] **Step 5: Commit** (com OK do usuário)

```bash
git add src/components/terms/templates/term-template-validation.ts src/components/terms/templates/term-template-validation.spec.ts src/services/term-template.service.ts "src/app/(admin)/term-template-actions.ts"
git commit -m "feat(termos): validação, serviço e ações dos modelos"
```

### Task 7: Editor do texto (Tiptap)

**Files:**
- Create: `src/components/terms/editor/placeholder-node.ts` (nó inline `placeholder`, `atom`, attrs `source` e `key`, `ReactNodeViewRenderer`)
- Create: `src/components/terms/editor/PlaceholderChip.tsx` (etiqueta: rótulo da variável ou do campo; campo sem rótulo mostra "Campo sem nome")
- Create: `src/components/terms/editor/TermEditor.tsx`
- Create: `src/components/terms/editor/TermEditorToolbar.tsx`
- Create: `src/components/terms/editor/InsertPlaceholderMenu.tsx`
- Create: `src/components/terms/TermContent.tsx` (renderiza um `TermDoc` em leitura, sem Tiptap: títulos, parágrafos, listas, negrito/itálico, quebras — usado na pré-visualização e, depois, nos Planos 2 e 3)

**Interfaces:**
- Consumes: Task 5 (`TermDoc`, `TERM_VARIABLES`, `TermField`).
- Produces:
  - `<TermEditor value={TermDoc} onChange={(doc: TermDoc) => void} fields={TermField[]} invalid?: boolean />` (client component; `useEditor({ immediatelyRender: false })`; `StarterKit` com `heading: { levels: [2, 3] }` e desligados `blockquote`, `code`, `codeBlock`, `horizontalRule`, `strike`, `underline`, `link`).
  - `<TermContent doc={TermDoc} />`.
- Barra: Título (`Heading2`), Subtítulo (`Heading3`), Negrito (`Bold`), Itálico (`Italic`), Lista (`List`), Lista numerada (`ListOrdered`), Desfazer (`Undo2`), Refazer (`Redo2`), e o botão **"Inserir campo"** (`Braces`) que abre um `Popover` com busca: grupos Cliente, Empresa, Profissional, Data e "Campos do atendimento" (os `fields` atuais).
- Os rótulos dos campos chegam às etiquetas por um contexto React (`PlaceholderLabelsContext`, chave → rótulo), para renomear um campo sem reescrever o texto.

Sem testes automatizados (componentes; o projeto testa só funções puras — a lógica está na Task 5). Verificação no navegador na Task 9.

- [ ] **Step 1: Ler `node_modules/next/dist/docs/` sobre Client Components** e a documentação do Tiptap 3 para `ReactNodeViewRenderer` e `StarterKit.configure`.
- [ ] **Step 2: Implementar os componentes**
- [ ] **Step 3: Conferir tipos e lint** — `npx tsc --noEmit && npm run lint` → sem erros
- [ ] **Step 4: Commit** (com OK do usuário)

```bash
git add src/components/terms/editor src/components/terms/TermContent.tsx
git commit -m "feat(termos): editor do texto com campos inseridos por botão"
```

### Task 8: Telas dos modelos, menu e acessos

**Files:**
- Create: `src/app/(admin)/termos/modelos/page.tsx`, `loading.tsx`, `novo/page.tsx`, `[id]/editar/page.tsx`
- Create: `src/lib/terms-guard.ts` (`requireTermTemplatesAdmin()`: ADMIN e `canAccess(user.access, "term-templates")`, senão `notFound()`)
- Create: `src/components/terms/templates/TermTemplatesListPage.tsx`, `TermTemplateList.tsx`, `TermTemplatesToolbar.tsx`, `TermTemplatesListLoading.tsx`, `TermTemplateFormPage.tsx`, `TermTemplateForm.tsx`, `TermFieldsEditor.tsx`, `TermCheckItemsEditor.tsx`, `TermPreviewDialog.tsx`
- Modify: `src/components/layout/Sidebar.tsx` (`clientPortalGroup.children` += `{ href: "/termos/modelos", label: "Modelos de termo", feature: "term-templates" }`)
- Modify: `src/components/companies/company-access.ts` (grupo `{ label: "Termos", features: [{ key: "term-templates", label: "Modelos de termo", actions: ALL_ACTIONS }] }`; `CLINICAL_ONLY_KEYS` += `"term-templates"`)
- Modify: `src/types/audit.ts` e `src/components/anamnesis/audit/audit-filters.ts` (`TERM_TEMPLATE_CREATED`: "Modelo de termo criado"; `TERM_TEMPLATE_UPDATED`: "Modelo de termo alterado")
- Test: `src/components/companies/company-access.spec.ts` (o modelo Clinical tem `term-templates`; Plus e Essencial não)

**Interfaces:**
- Consumes: Tasks 5–7.
- Telas (molde de `/anamnese/modelos`, mesmas regras de listagem e formulário da `orari-ui`):
  - **Listagem** "Modelos de termo": busca, status, colunas Nome / Versão / Status / Ações (Alterar; menu ⋮ com Inativar/Reativar via `ConfirmDialog`); botão "Novo modelo" (`Plus`).
  - **Formulário** (novo e alterar), card de página inteira: coluna esquerda — Nome*, Descrição, Título do termo*, Subtítulo (texto de ajuda: "Aparece no cabeçalho, abaixo do nome da empresa"), Texto* (`TermEditor`); coluna direita — `FormSection` "Campos do atendimento" (lista com rótulo, tipo Texto/Data, Obrigatório, lixeira; "Adicionar campo" `Plus`; excluir campo usado no texto abre `ConfirmDialog` "Este campo aparece N vezes no texto. Excluir o campo tira essas etiquetas do texto.") e `FormSection` "Itens de marcar" (texto do item, lixeira; "Adicionar item" `Plus`; ajuda: "O cliente marca ou não ao assinar, como a autorização de uso de imagem").
  - Rodapé (`FormFooter`): "Pré-visualizar" (`Eye`, abre `TermPreviewDialog` com título, subtítulo e `TermContent` de `fillForPreview`, mais os itens de marcar desmarcados e a nota "Exemplo com dados fictícios"), Cancelar (`X`), Salvar (`Save`, "Salvando…").
  - Nome repetido (409) aparece no campo Nome; outros erros em aviso (toast); sucesso volta à listagem.

- [ ] **Step 1: Escrever o teste que falha** (`company-access.spec.ts`: em `ACCESS_TEMPLATES`, a matriz do Clinical tem `term-templates` com as quatro ações; as do Plus e do Essencial não têm; `ACCESS_GROUPS` tem o grupo "Termos")
- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run src/components/companies` → FAIL
- [ ] **Step 3: Ler `node_modules/next/dist/docs/` sobre páginas dinâmicas (`params`/`searchParams` assíncronos) e implementar rotas, guard, telas, menu, acessos e rótulos de auditoria**
- [ ] **Step 4: Rodar a suíte inteira e os tipos** — `npx vitest run && npx tsc --noEmit && npm run lint` → PASS
- [ ] **Step 5: Commit** (com OK do usuário)

```bash
git add "src/app/(admin)/termos" src/lib/terms-guard.ts src/components/terms/templates src/components/layout/Sidebar.tsx src/components/companies/company-access.ts src/components/companies/company-access.spec.ts src/types/audit.ts src/components/anamnesis/audit/audit-filters.ts
git commit -m "feat(termos): telas dos modelos de termo"
```

### Task 9: Registro profissional no formulário de pessoas e verificação no navegador

**Files:**
- Modify: `src/types/people.ts` (`professionalRegistration` nos tipos de leitura e de envio)
- Modify: `src/app/(admin)/people-actions.ts` (cadastro: envia se preenchido; alteração: `|| null`, como `profession`)
- Modify: `src/components/people/PersonForm.tsx` (campo "Registro profissional", logo após "Profissão", só quando o tipo é Profissional ou Funcionário; ajuda: "Ex.: Coren 228.054. Aparece sob a assinatura nos termos")

**Interfaces:**
- Consumes: Task 4 (`professionalRegistration` na API).

- [ ] **Step 1: Implementar o campo**
- [ ] **Step 2: Tipos, lint e suíte** — `npx tsc --noEmit && npm run lint && npx vitest run` → PASS
- [ ] **Step 3: Verificação no navegador** (backend da worktree rodando; o usuário reinicia, se preciso; liberar `term-templates` para o Studio Aurora em "Acessos e limites")
  - Criar o modelo "TCLE Toxina botulínica" com o texto do termo real (título, listas i-, ii-), as variáveis Nome do cliente e CPF do cliente e os campos Produto, Nº do lote, Validade (Data) e Data do retorno (Data); um item de marcar "Autorizo o uso das minhas imagens…".
  - Pré-visualizar; colar um trecho de um PDF no editor; excluir um campo usado no texto; salvar sem mudanças (versão continua 1); alterar o texto (versão 2); inativar e reativar.
  - Tema escuro e largura de celular (o editor não estoura a tela).
  - Profissional com "Registro profissional" preenchido, salvo e relido.
  - Expected: tudo funciona sem erro no console; o banco tem as versões esperadas.
- [ ] **Step 4: Commit** (com OK do usuário)

```bash
git add src/types/people.ts "src/app/(admin)/people-actions.ts" src/components/people/PersonForm.tsx
git commit -m "feat(pessoas): campo registro profissional"
```

### Task 10: Documentação (proposta, aplicada só com OK)

**Files:**
- Create (frontend): `docs/screens/termos.md` (tela "Modelos de termo": campos, editor, pré-visualização, acesso)
- Create (backend): `docs/business-rules/termos.md` (modelos, versões, variáveis, campos, itens de marcar, limites)
- Modify (frontend): `.claude/skills/orari-ui/SKILL.md` (ícones novos no mapa: Inserir campo → `Braces`; Pré-visualizar → `Eye`; Título → `Heading2`; Subtítulo → `Heading3`; Negrito → `Bold`; Itálico → `Italic`; Lista → `List`; Lista numerada → `ListOrdered`; Desfazer → `Undo2`; Refazer → `Redo2`)

- [ ] **Step 1: Propor o texto ao usuário** (CLAUDE.md: documentação só com confirmação)
- [ ] **Step 2: Aplicar após o OK e fazer o commit nos dois projetos**
