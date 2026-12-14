# Termos — Plano 3: App do cliente, app do profissional e avisos — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** O cliente vê, assina, baixa e revoga os termos no app (PWA `/app`); o profissional vê e assina os termos pendentes dele no app e cadastra "Minha assinatura" lá; cada envio avisa os dois (caixa de avisos + push); o painel avisa quando o cliente ainda não tem acesso ao app.

**Architecture:** Backend: o `TermSignService` passa a aceitar um **ator** (usuário do painel, profissional no app ou conta do cliente) em vez de só `AuthenticatedUser`; rotas novas em `/portal-account/terms` (conta do cliente, todos os locais) e `/professional-app/terms` (profissional); a fila ganha a tarefa `term.notify`, criada no envio, que usa o `ClientNotifierService` (cliente) e o `NotificationDispatcher` (profissional). Frontend: telas `/app/menu/termos` e `/app/menu/termos/[id]` (cliente), `/app/termos` e `/app/termos/[id]` (profissional), aviso no Início dos dois, reaproveitando `SignaturePad`, `TermContent` e `MySignatureDialog`.

**Tech Stack:** NestJS + Prisma 7 + vitest (backend); Next.js 16 + shadcn/ui + Tailwind 4 + sonner + vitest (frontend).

**Spec:** `docs/superpowers/specs/2026-12-08-termos-e-assinatura-design.md` — seções "Envio (painel)" item 4 (acesso ao app) e 5 (notificações), "Assinatura do profissional" (app), "Assinatura do cliente (app)", "Revogação" (pelo cliente), "Área de assinatura", "Fila" (avisar), "Telas" (app do cliente e do profissional), "Auditoria", "Restrições".

**Worktrees:** backend `../backend-termos`, frontend `../frontend-termos`, branch `feature/termos`. Planos 1 e 2 prontos nessa branch, mais os ajustes de 2026-12-14 (assinatura digitada com `style`, `POST /terms/:id/verify-identity` com `reason`/`attemptsLeft`, `missingFields`, endereço da empresa).

## Global Constraints

- Só empresas com a funcionalidade **`terms`** liberada (Clinical): o app do cliente esconde os termos de local sem `terms` (o cliente pode estar em vários locais); o app do profissional usa `@Feature("terms")` + `@FeatureAction("view")` em todas as rotas (incluindo assinar: a ação do plano é ver, quem assina é sempre o próprio profissional).
- **O cliente só vê os próprios termos** (documentos cujo `clientId` é um cadastro `People` ligado à conta, `clientAccountId`), **o profissional só os dele** (`professionalId` = `User.peopleId` do logado, mesma empresa). Termo de outro → 404 "Termo não encontrado" (não 403: não revela que existe).
- **Cancelado** some das listas do cliente e do profissional; aberto por link → tela "Este termo foi cancelado pela empresa." sem ações.
- **Método da assinatura:** novo valor `TermSignMethod.APP`; rótulo "Pelo app" (PDF e painel). Cliente no app e profissional no app gravam `APP`; o profissional no painel continua `PANEL`.
- **Identidade do cliente no app:** mesma conferência e **mesmo contador/trava** do presencial (`clientAttempts`, `clientLockedUntil` no documento; 3 erros → 15 min), mesmas mensagens e corpo de erro (`reason`, `attemptsLeft`) de `verify-identity`.
- **Revogação pelo cliente:** só termo `SIGNED`; confirmação no app; grava `REVOKED`, `revokedAt`, `revokedByClient = true`, `revokedById = null`, `revokeReason = null`; corrida com a revogação do painel → uma só (update guardado por `status: "SIGNED"`; quem perde recebe 409 "Só um termo assinado pode ser revogado").
- **Auditoria** das ações do cliente: `AuditLog.userId` passa a opcional e ganha `clientAccountId String?`; assinar, revogar e baixar pelo app auditam com `userId: null, clientAccountId`. A tela de auditoria mostra "Cliente (pelo app)" quando não há usuário.
- **Avisos** (um por documento, mesmo quando o envio tem vários termos):
  - Cliente (se o cadastro tem `clientAccountId`): `ClientMessageKind.TERM`, **sem interruptor** (documento legal; `PREFERENCE.TERM = null`), título "Novo termo para assinar", corpo `<nome do local> enviou "<título do termo>".`, url `/app/menu/termos/<id>`.
  - Profissional (usuário ativo com `peopleId` = profissional, mesma empresa), **só se a assinatura dele ainda falta** na hora da tarefa: `NotificationCategory.TERM` (para todos os tipos de usuário em `categoriesFor`), título "Termo para assinar", corpo `"<título>" de <nome do cliente>.`, push genérico `{ title: "Termo para assinar", body: "Você tem um termo para assinar." }` (tela bloqueada é pública), url `/app/termos/<id>`, `dedupeKey: "term:<id>"`.
  - Tarefa `term.notify` com payload `{ documentId }`, criada na transação do envio; termo `CANCELLED` na hora da tarefa → não avisa ninguém.
- **Textos do app**: português simples para leigo; botões do app `h-12 w-full` (nunca encolhem ao texto); o desenho segue a "Área de assinatura" (celular deitado, `RotateToSign`); erros do servidor em toast (`toast.error`), validação de campo sob o campo.
- Comentários curtos em pt-BR com o porquê; skill `orari-ui`; ler `node_modules/next/dist/docs/` antes de criar rotas e Route Handlers; commits locais na `feature/termos`, arquivos pelo nome (nunca `git add -A`), sem push, com `Co-Authored-By`. Não mexer nas mudanças não commitadas que não são do plano (Sidebar, turmas, anamnese, cadastro, termos de uso).
- Documentação (`docs/screens/app-cliente.md`, `app-profissional.md`, `termos.md`, regras de negócio do backend): só proposta na Task 9; aplicar com o OK do Renato.

## Review Focus

1. Conta do cliente com cadastro em dois locais, um deles sem `terms`: a lista mostra só os termos do local com a funcionalidade, e abrir pelo id um termo de outra conta dá 404.
2. Termo cancelado depois do aviso: o link do aviso abre "Este termo foi cancelado pela empresa." sem botão de assinar, e a API recusa a assinatura (409).
3. Profissional sem "Minha assinatura" toca "Assinar" no app: a tela leva a cadastrar a assinatura e depois volta ao termo, em vez de mostrar só um erro.
4. Erros de identidade somados entre o presencial e o app (mesmo documento): o terceiro erro, em qualquer dos dois, bloqueia os dois.
5. Envio com "Assinar e enviar" (o profissional já assinou): a tarefa `term.notify` avisa só o cliente; o profissional não recebe "Termo para assinar".

---

## Backend (`../backend-termos`)

### Task 1: Esquema, ator da assinatura e auditoria do cliente

**Files:**
- Modify: `prisma/schema.prisma` + migração nova `prisma/migrations/20261215100000_terms_app/migration.sql`
- Modify: `src/modules/term/term-sign.service.ts`, `src/modules/term/term-document.service.ts` (chamadas), `src/modules/term/term-pdf-document.ts` (`METHOD_LABELS.APP = "Pelo app"`)
- Modify: `src/modules/audit/audit.service.ts` (+ presenter/listagem da auditoria), `src/modules/notification/notification.catalog.ts`, `src/modules/portal/client-notifier.service.ts`
- Test: specs existentes desses arquivos

**Interfaces:**
- Produces:
  - Prisma: `TermSignMethod` + `APP`; `ClientMessageKind` + `TERM`; `NotificationCategory` + `TERM`; `TermDocument.revokedByClient Boolean @default(false)`; `AuditLog.userId String?` (relação opcional) + `clientAccountId String?` (sem relação, como `clientId`).
  - `type TermActor = { companyId: string; userId: string | null; clientAccountId: string | null }` exportado de `term-sign.service.ts`; `actorFromUser(user: AuthenticatedUser): TermActor`.
  - `TermSignService.signAsProfessional(tx, documentId, user, ip?, userAgent?, method: "PANEL" | "APP" = "PANEL")`.
  - `TermSignService.verifyIdentity(documentId, dto, actor: TermActor)` e `signClient(documentId, dto: SignInPersonDto, actor: TermActor, method: "IN_PERSON" | "APP", ip?, userAgent?)` — o atual `signInPerson` vira `signClient(..., "IN_PERSON")`; `TermSignature.panelUserId = actor.userId`.
  - `AuditEntry.userId: string | null` + `clientAccountId?: string`; listagem da auditoria devolve `user: null` e `actorLabel: "Cliente (pelo app)"` quando não há usuário.
  - `ClientNotifierService` `PREFERENCE.TERM = null`; `NOTIFICATION_CATEGORIES` inclui `"TERM"` para todos os tipos.

- [ ] **Step 1: Testes que falham** — `signClient` com ator de conta grava `method APP`, `panelUserId null` e audita `{ userId: null, clientAccountId }`; Review Focus 4 (dois erros por `verifyIdentity` com ator do painel + um por `signClient` com ator da conta → 429 `LOCKED`); `signAsProfessional(..., "APP")` grava `APP`; `categoriesFor("ADMIN")` e `("PROFESSIONAL")` incluem `TERM`; aviso `TERM` é gravado mesmo com `notifyAppointments` e `notifyPromotions` desligados; PDF mostra "Pelo app".
- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run src/modules/term src/modules/audit src/modules/notification src/modules/portal/client-notifier.service.spec.ts`
- [ ] **Step 3: Implementar** — migração escrita à mão como o Prisma geraria, aplicada com `npx prisma migrate deploy` + `npx prisma generate` (nunca `migrate reset`).
- [ ] **Step 4: Suíte, tipos e subida** — `npx vitest run && npx tsc --noEmit`; `PORT=3399 timeout 60 npm run start:dev` mostra "Nest application successfully started" (a 3333 é do Renato).
- [ ] **Step 5: Commit** — `feat(termos): ator da assinatura, método pelo app e auditoria do cliente`

### Task 2: Avisos do envio e acesso do cliente ao app

**Files:**
- Create: `src/modules/term/term-notify.service.ts` (handler `term.notify`, registrado no `JobRunner` em `onModuleInit`, como o do PDF)
- Modify: `src/modules/term/term-send.service.ts` (enfileira; prévia com `clientHasApp`), `src/modules/term/term.module.ts` (importa `NotificationModule` e o módulo que exporta `ClientNotifierService`)
- Test: `term-notify.service.spec.ts`, `term-send.service.spec.ts`

**Interfaces:**
- Consumes: Task 1 (`TERM` nos dois enums), `JOB_QUEUE`, `ClientNotifierService.notify`, `NotificationDispatcher.notify`.
- Produces:
  - `send` cria, na transação, um `jobQueue.enqueue("term.notify", { documentId }, tx)` por documento.
  - Handler conforme Global Constraints ("Avisos"); lê o título congelado (decifra o `content`) e o nome do local/cliente; idempotente pelo `dedupeKey` do profissional; o do cliente só é criado se o documento ainda não tem aviso `TERM` para essa conta com a mesma url.
  - `POST /terms/preview` passa a devolver também `clientHasApp: boolean` (cadastro com `clientAccountId`).

- [ ] **Step 1: Testes que falham** — envio de 2 modelos cria 2 tarefas; handler avisa cliente e profissional com os textos exatos; Review Focus 5 (`AWAITING_CLIENT` → só o cliente); `CANCELLED` → ninguém; cliente sem `clientAccountId` → só o profissional; profissional sem usuário vinculado → só o cliente; rodar duas vezes não duplica; prévia com `clientHasApp` true/false.
- [ ] **Step 2: Rodar e ver falhar**
- [ ] **Step 3: Implementar**
- [ ] **Step 4: Suíte, tipos e subida** — como na Task 1
- [ ] **Step 5: Commit** — `feat(termos): avisos do envio ao cliente e ao profissional`

### Task 3: Rotas do app do profissional

**Files:**
- Create: `src/modules/professional-app/professional-terms.controller.ts`, `src/modules/term/term-app.service.ts` (leitura comum aos dois apps: lista, detalhe, PDF, a partir de um filtro de dono)
- Modify: `src/modules/professional-app/professional-app.module.ts` (importa `TermModule`; `TermModule` exporta o que for preciso), `professional-home.service.ts` (+ `pendingTerms`)
- Test: `professional-terms.controller.spec.ts` ou `term-app.service.spec.ts`

**Interfaces:**
- Consumes: Task 1 (`signAsProfessional(..., "APP")`), `MySignatureService`.
- Produces (todas `@ProfessionalApp()`, `@Roles(PROFESSIONAL, ADMIN)`, `@Feature("terms")`, `@FeatureAction("view")`):
  - `GET /professional-app/terms` → `{ items: AppTermItem[] }` só os pendentes do profissional (`AWAITING_BOTH`, `AWAITING_PROFESSIONAL`), `sentAt desc`. `AppTermItem = { id, title, status, sentAt, clientName: string, placeName: string, pdfReady: boolean }` (nomes congelados).
  - `GET /professional-app/terms/:id` → `AppTermDetail = AppTermItem & { subtitle: string | null; body: TermDoc; checkItems: { key; label }[]; clientChecked: string[] | null; canSign: boolean; cancelled: boolean }`; só do profissional (senão 404).
  - `POST /professional-app/terms/:id/sign` → `AppTermDetail`; sem assinatura salva → 400 "Cadastre sua assinatura antes de assinar"; cancelado/já assinado → 409 (regras de `afterSignature`).
  - `GET /professional-app/my-signature` → `{ image: string | null; style: "DRAWN" | "TYPED" | null }`; `PUT /professional-app/my-signature` `SaveSignatureDto` → mesmo formato.
  - `GET /professional-app/home` ganha `pendingTerms: number` (0 quando a empresa não tem `terms`).

- [ ] **Step 1: Testes que falham** — lista só do profissional logado e só pendentes; detalhe de outro profissional → 404; Review Focus 2 (cancelado → `cancelled: true`, `canSign: false`; `POST sign` → 409); assinar grava `APP`; sem assinatura → 400 com a mensagem; `pendingTerms` conta certo e é 0 sem `terms`.
- [ ] **Step 2: Rodar e ver falhar**
- [ ] **Step 3: Implementar** — a rota fixa `my-signature` antes de `terms/:id` não colide (prefixos distintos); conferir a ordem dos controllers no módulo.
- [ ] **Step 4: Suíte, tipos e subida**
- [ ] **Step 5: Commit** — `feat(termos): termos para assinar no app do profissional`

### Task 4: Rotas do app do cliente

**Files:**
- Create: `src/modules/portal/portal-terms.controller.ts`
- Modify: `src/modules/portal/portal.module.ts` (importa `TermModule`), `src/modules/term/term-app.service.ts` (filtro por conta), `portal-account.controller.ts`/serviço do `me` (+ `pendingTerms`), `src/modules/term/term-document.service.ts` (revogação pelo cliente)
- Test: `portal-terms.controller.spec.ts` ou `term-app.service.spec.ts`, `term-document.service.spec.ts`

**Interfaces:**
- Consumes: Tasks 1 e 3 (`TermActor`, `signClient`, `verifyIdentity`, `AppTermItem`/`AppTermDetail`).
- Produces (todas `@Public()` + `@UseGuards(PortalAuthGuard)` + `@CurrentAccount()`, como `portal-account.controller.ts`; ator `{ companyId: <do documento>, userId: null, clientAccountId: account.accountId }`):
  - `GET /portal-account/terms` → `{ toSign: AppTermItem[]; signed: AppTermItem[] }` de todos os cadastros da conta em empresas com `terms`; `toSign` = `AWAITING_BOTH`, `AWAITING_CLIENT`; `signed` = `AWAITING_PROFESSIONAL`, `SIGNED`, `REVOKED`; sem `CANCELLED`; `sentAt desc`. Aqui `placeName` é o nome do local e `clientName` o nome congelado.
  - `GET /portal-account/terms/:id` → `AppTermDetail` + `{ canRevoke: boolean; revokedAt: string | null }`; de outra conta ou de local sem `terms` → 404.
  - `POST /portal-account/terms/:id/verify-identity` (`VerifyIdentityDto`) → `{ ok: true }` ou os erros de identidade.
  - `POST /portal-account/terms/:id/sign` (`SignInPersonDto`) → `AppTermDetail`; `signClient(..., "APP")`.
  - `POST /portal-account/terms/:id/revoke` (sem corpo) → `AppTermDetail`; regras de Global Constraints ("Revogação pelo cliente"); audita `TERM_REVOKED`.
  - `GET /portal-account/terms/:id/pdf` → PDF como no painel (`inline; filename="termo.pdf"`, `no-store`, 409 se não pronto); audita `TERM_PDF_DOWNLOADED`.
  - `GET /portal-account` (me) ganha `pendingTerms: number`.
  - O detalhe do painel (`GET /terms/:id`) passa a devolver `revokedByClient: boolean`.

- [ ] **Step 1: Testes que falham** — Review Focus 1 (dois locais, um sem `terms`; id de outra conta → 404); divisão `toSign`/`signed` e ausência de cancelados; assinar pelo app grava `APP` e audita com `clientAccountId`; erro de identidade devolve `reason`/`attemptsLeft`; revogar `SIGNED` → `REVOKED` com `revokedByClient`; revogar `AWAITING_PROFESSIONAL` → 409; corrida painel × app → um só `REVOKED`; PDF não pronto → 409; `pendingTerms`.
- [ ] **Step 2: Rodar e ver falhar**
- [ ] **Step 3: Implementar**
- [ ] **Step 4: Suíte, tipos e subida**
- [ ] **Step 5: Commit** — `feat(termos): termos no app do cliente (ler, assinar, baixar, revogar)`

---

## Frontend (`../frontend-termos`)

### Task 5: Tipos, serviços, ações e rotas de PDF dos apps

**Files:**
- Create: `src/types/app-term.ts`, `src/services/app-term.service.ts` (cliente, via `app-api.ts`), `src/services/app-pro-term.service.ts` (profissional, via `app-pro-api.ts`), ações em `src/app/app/term-actions.ts`
- Create: Route Handlers `src/app/app/(conta)/menu/termos/[id]/pdf/route.ts` e `src/app/app/(conta)/termos/[id]/pdf/route.ts` (mesmo padrão de `src/app/(admin)/termos/[id]/pdf/route.ts`, com o token da sessão do app)
- Modify: tipos de `me`/home (`pendingTerms`), `src/types/term-document.ts` (`method` inclui `"APP"`; `revokedByClient`; preview com `clientHasApp`)
- Test: `src/app/app/term-actions.spec.ts`

**Interfaces:**
- Consumes: Tasks 3 e 4 (formatos exatos).
- Produces: `AppTermItem`, `AppTermDetail` (espelho da API); ações `verifyAppTermIdentityAction(id, { document, birthDate })`, `signAppTermAction(id, { document, birthDate, image, style, checkedItems })`, `revokeAppTermAction(id)`, `signProTermAction(id)`, `saveProSignatureAction({ image, style })` → `{ ok: true, … } | ActionFailure` (com `reason`, lido de `ApiError.body`, como `failureFrom`).

- [ ] **Step 1: Testes que falham** — cada ação: sucesso, 400 com `reason`/`attemptsLeft`, 429 `LOCKED`, id inválido (não chama a API).
- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run src/app/app/term-actions.spec.ts`
- [ ] **Step 3: Implementar**
- [ ] **Step 4: Testes, tipos e lint** — `npx vitest run && npx tsc --noEmit && npm run lint`
- [ ] **Step 5: Commit** — `feat(termos): serviços e ações dos termos nos apps`

### Task 6: Termos no app do cliente

**Files:**
- Create: `src/app/app/(conta)/menu/termos/page.tsx`, `src/app/app/(conta)/menu/termos/[id]/page.tsx`, `src/components/client-app/terms/AppTermList.tsx`, `AppTermDetail.tsx`, `AppTermSignFlow.tsx`, `app-terms.ts` (regras puras: rótulos e agrupamento)
- Modify: `src/app/app/(conta)/menu/page.tsx` (item "Termos", com o número de pendentes), `src/app/app/(conta)/page.tsx` (aviso no Início quando `pendingTerms > 0`)
- Test: `src/components/client-app/terms/app-terms.spec.ts`

**Interfaces:**
- Consumes: Task 5; `SignaturePad` (com `fullscreen`, `RotateToSign`), `TermContent`, `MenuSubpageHeader`, `isValidCpf` (`utils/document`), `ConfirmDialog`.
- Produces (textos exatos):
  - Menu: "Termos" — detalhe "Ler e assinar os documentos dos locais"; ponto/numeral quando há pendentes.
  - Início: card "Você tem <n> termo(s) para assinar" + botão "Ver termos".
  - Lista: seções "Para assinar" e "Assinados"; item com título, nome do local, "Enviado em dd/mm/aaaa" e selo (textos e cores das situações do Plano 2); vazio: "Nenhum termo por aqui."
  - Detalhe: título, subtítulo, texto completo, itens de marcar **desmarcados** ao fim, botão "Assinar" (só `canSign`); passos "Confirme seus dados" (CPF + data de nascimento → `verifyAppTermIdentityAction`) e "Assine" (desenhar ou digitar; celular deitado); ao terminar, "Termo assinado. Obrigado!" e volta ao detalhe.
  - Depois do primeiro termo assinado na visita, o passo "Assine" oferece "Usar a mesma assinatura" (desenho guardado só em memória, nunca no armazenamento do navegador).
  - Assinado com PDF: "Baixar documento"; gerando: "Gerando documento…" (desativado); `canRevoke`: "Revogar" → confirmação "Revogar este termo? A empresa será informada e o termo deixa de valer." → toast "Termo revogado."
  - Cancelado: "Este termo foi cancelado pela empresa." sem ações.

- [ ] **Step 1: Testes que falham** — `app-terms.ts`: rótulo/selo por situação; "1 termo" × "2 termos"; texto do card do Início.
- [ ] **Step 2: Rodar e ver falhar**
- [ ] **Step 3: Implementar** — botões `h-12 w-full`; erros em toast; Review Focus 2 (cancelado) e 4 (bloqueio → toast e fica no passo).
- [ ] **Step 4: Testes, tipos e lint**
- [ ] **Step 5: Commit** — `feat(termos): termos no app do cliente`

### Task 7: Termos no app do profissional

**Files:**
- Create: `src/app/app/(conta)/termos/page.tsx`, `src/app/app/(conta)/termos/[id]/page.tsx`, `src/components/professional-app/terms/ProTermList.tsx`, `ProTermDetail.tsx`
- Modify: `src/components/professional-app/ProfessionalMenu.tsx` ("Termos para assinar" e "Minha assinatura"), `ProfessionalHome.tsx` (card quando `pendingTerms > 0`), `src/components/terms/signature/MySignatureDialog.tsx` (recebe a ação de salvar por prop, para servir ao painel e ao app)
- Test: spec da regra pura que surgir (ex.: texto do card)

**Interfaces:**
- Consumes: Task 5; `MySignatureDialog`, `TermContent`.
- Produces (textos exatos):
  - Menu do profissional: "Termos para assinar" (número de pendentes) e "Minha assinatura".
  - Início: card "Você tem <n> termo(s) para assinar" + "Ver termos".
  - Lista: título, nome do cliente, "Enviado em dd/mm/aaaa"; vazio: "Nenhum termo para assinar."
  - Detalhe: texto completo e itens; botão "Assinar" (um toque, usa a assinatura salva) → toast "Termo assinado."; Review Focus 3: sem assinatura salva, abre "Minha assinatura" e, ao salvar, assina em seguida.
  - As páginas `/app/termos*` só para sessão de profissional (mesmo padrão de `/app/clientes`); para o cliente, 404.

- [ ] **Step 1: Testes que falham**
- [ ] **Step 2: Rodar e ver falhar**
- [ ] **Step 3: Implementar**
- [ ] **Step 4: Testes, tipos e lint**
- [ ] **Step 5: Commit** — `feat(termos): termos para assinar no app do profissional`

### Task 8: Painel — acesso ao app no envio e sinais do app

**Files:**
- Modify: `src/components/terms/send/SendTermsForm.tsx` (aviso quando `clientHasApp === false`), `src/components/terms/documents/TermSignatures.tsx` ("Pelo app"), `src/components/terms/documents/TermDetailPage.tsx` (revogação pelo cliente), a tela de auditoria ("Cliente (pelo app)")
- Test: specs puras existentes (`term-status`, auditoria) ampliadas

**Interfaces:**
- Consumes: Tasks 1, 2 e 4 (`clientHasApp`, `method: "APP"`, `revokedByClient`, `actorLabel`).
- Produces (textos exatos):
  - Envio, cliente sem app: aviso (quadro, não toast, porque tem link) "Este cliente ainda não usa o app. O termo fica esperando até ele entrar." + link "Gerar acesso ao app" para a tela onde o painel gera o acesso do cliente (a mesma do "Acesso ao portal" existente); o envio continua permitido.
  - Detalhe: "Revogado pelo cliente no app em <data>." quando `revokedByClient`.

- [ ] **Step 1: Testes que falham**
- [ ] **Step 2: Rodar e ver falhar**
- [ ] **Step 3: Implementar**
- [ ] **Step 4: Testes, tipos e lint**
- [ ] **Step 5: Commit** — `feat(termos): painel avisa cliente sem app e mostra o que veio do app`

### Task 9: Verificação no navegador e documentação

**Files:**
- Docs (só com o OK do Renato): `docs/screens/app-cliente.md`, `docs/screens/app-profissional.md`, `docs/screens/termos.md`, `../backend-termos/docs/business-rules/termos.md`, skill `orari-ui` se surgir decisão de interface.

- [ ] **Step 1:** Backend e frontend no ar (o Renato sobe a 3333; frontend na 3000).
- [ ] **Step 2:** Roteiro no celular (mesmo Wi-Fi, `http://<IP do computador>:3000/app`): cliente de teste com acesso ao app; enviar 2 termos pelo painel; conferir os 2 avisos no app do cliente e do profissional; profissional assina no app (com e sem "Minha assinatura"); cliente assina os dois (erro de CPF, bloqueio, "Usar a mesma assinatura", em pé e deitado); baixar o PDF ("Pelo app" no comprovante); revogar pelo app e ver no painel; cancelar um termo e abrir o link antigo.
- [ ] **Step 3:** Propor os textos dos documentos; aplicar após o OK.
- [ ] **Step 4:** Commit dos documentos aprovados — `docs(termos): apps do cliente e do profissional`
