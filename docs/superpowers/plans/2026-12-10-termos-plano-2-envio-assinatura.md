# Termos — Plano 2: Envio, assinatura no painel e documento — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A empresa envia termos preenchidos a um cliente em nome de um profissional; profissional (no painel) e cliente (presencialmente, "Assinar neste aparelho") assinam em qualquer ordem; o termo assinado vira um PDF imutável, criptografado, baixável; a empresa acompanha, cancela e registra revogação.

**Architecture:** Backend: módulo `term` ganha documentos (`TermDocument`) e assinaturas (`TermSignature`), com texto preenchido e congelado no envio e guardado criptografado; uma fila genérica em Postgres (`BackgroundJob`, atrás da interface `JobQueue`) gera o PDF depois da segunda assinatura. Frontend: telas `/termos` (enviados), `/termos/enviar` e `/termos/[id]`, aba "Termos" no histórico do cliente, componente de assinatura desenhada (aparelho deitado) e "Minha assinatura" no menu do usuário.

**Tech Stack:** NestJS + Prisma 7 + `@nestjs/schedule` + pdfmake 0.3 + vitest (backend); Next.js 16 + shadcn/ui + Tailwind 4 + Tiptap 3 (leitura via `TermContent`) + vitest (frontend).

**Spec:** `docs/superpowers/specs/2026-12-08-termos-e-assinatura-design.md` — seções "Envio (painel)", "Assinatura do profissional" (só a parte do painel), "Assinatura presencial", "Área de assinatura", "Documento final", "Revogação", "Situações e selos", "Fila", "Telas" (painel), "Acessos e plano", "Auditoria". Fica para o Plano 3: app do cliente, app do profissional, notificações, revogação pelo cliente.

**Worktrees:** backend `../backend-termos`, frontend `../frontend-termos`, branch `feature/termos`. Plano 1 (modelos, `term-content-rules`, `TermContent`, `TermEditor`) está pronto nessa branch.

## Global Constraints

- Funcionalidade nova **`terms`** (acessos): só **Clinical** (`CLINICAL_ONLY_KEYS`), em `DEFAULT_OFF`, nasce desmarcada; grupo "Termos" da matriz junto de "Modelos de termo". Ações: Visualiza = listar/ver/baixar; Cria = enviar; Edita = assinar (profissional e presencial); Exclui/Inativa = cancelar e registrar revogação (`@FeatureAction`).
- Painel = ADMIN: todas as rotas de `/terms` com `@Roles(UserType.ADMIN)`.
- **Situações** (`TermStatus`) e textos: `AWAITING_BOTH` "Aguardando assinaturas"; `AWAITING_PROFESSIONAL` "Aguardando assinatura do profissional"; `AWAITING_CLIENT` "Aguardando assinatura do cliente"; `SIGNED` "Assinado"; `REVOKED` "Revogado"; `CANCELLED` "Cancelado". Selos: Assinado `success`; os três "Aguardando" `secondary`; Revogado e Cancelado `destructive`.
- **Congelamento:** no envio, o texto (com variáveis e campos já preenchidos), título, subtítulo, itens de marcar e valores dos campos são gravados no documento e **nunca** mudam; nada é relido do modelo ou do cadastro depois.
- **Criptografia:** conteúdo, valores, assinaturas desenhadas e o PDF usam o `AnamnesisCryptoService` existente (AES-256-GCM, chave `ANAMNESIS_ENCRYPTION_KEY`), exportado pelo `AnamnesisModule`. PDF em `uploads/terms/<documentId>.pdf.bin`, pasta bloqueada no `/uploads` público.
- **Envio exige** do cliente: **CPF e data de nascimento** ("Cadastre o CPF e a data de nascimento do cliente antes de enviar"); e toda variável usada no texto com valor ("Falta no cadastro: <rótulos>").
- **Assinatura do profissional:** só o usuário logado vinculado (`User.peopleId`) ao **profissional responsável** do termo; usa a assinatura salva ("Minha assinatura"); sem ela, 400 "Cadastre sua assinatura antes de assinar".
- **Assinatura presencial do cliente:** confere CPF e data de nascimento com o cadastro **congelado no envio**; 3 erros seguidos bloqueiam por 15 min ("Dados não conferem" / "Muitas tentativas. Tente de novo em 15 minutos"); registra IP, user agent, usuário do painel logado, itens marcados e método `IN_PERSON`.
- **Fila:** tabela `BackgroundJob`; interface `JobQueue.enqueue(type, payload, tx?)`; executor a cada 10 s com `FOR UPDATE SKIP LOCKED`; até 5 tentativas, esperas 1, 5, 15, 60 min; tarefa desta versão: `term.generate-pdf`.
- **PDF:** gerado uma vez quando a situação vira `SIGNED`; SHA-256 do arquivo no banco; nunca regerado; download antes de pronto → 409 "O documento ainda está sendo gerado. Tente de novo em instantes".
- Auditoria: `TERM_SENT`, `TERM_SIGNED`, `TERM_CANCELLED`, `TERM_REVOKED`, `TERM_PDF_DOWNLOADED` (entityType `TERM`, com `clientId`).
- Assinatura desenhada: PNG em data URL, até 200 KB; desenho com o aparelho **deitado** em celular ("Gire o aparelho para assinar"); tablet e computador em qualquer posição; girar não apaga (traços guardados como pontos relativos).
- Textos em português simples; comentários curtos em pt-BR com o porquê; skill `orari-ui` (ícone à esquerda, `h-10`, card de página inteira, `ConfirmDialog`); ler `node_modules/next/dist/docs/` antes de criar rotas; commits locais autorizados na `feature/termos`, arquivos pelo nome, sem push, com `Co-Authored-By`.

## Review Focus

1. Cadastro do cliente muda depois do envio (CPF corrigido, nome trocado): o termo continua com os dados do envio, e a assinatura presencial confere com os dados congelados.
2. Duas assinaturas quase simultâneas (profissional e cliente no mesmo minuto): a situação termina `SIGNED` exatamente uma vez e só uma tarefa de PDF é criada.
3. Cancelar ou revogar fora de hora (termo já assinado, já cancelado, já revogado): 409 com mensagem clara, sem mudar nada.
4. Falha na geração do PDF (erro no pdfmake, disco): a assinatura fica gravada, a tarefa é tentada de novo, e o download responde "ainda está sendo gerado" em vez de 500.
5. Profissional do termo diferente do usuário logado (secretária ADMIN): o botão "Assinar" não aparece para ela e a API recusa (403 "Só o profissional responsável assina este termo").

---

## Backend (`../backend-termos`)

### Task 1: Fila de tarefas em Postgres

**Files:**
- Modify: `prisma/schema.prisma` (+ `BackgroundJob`, enum `BackgroundJobStatus { PENDING RUNNING DONE FAILED }`)
- Create: `prisma/migrations/20261210100000_background_jobs/migration.sql`
- Create: `src/common/jobs/job-queue.ts`, `src/common/jobs/postgres-job-queue.ts`, `src/common/jobs/job-runner.ts`, `src/common/jobs/jobs.module.ts`
- Modify: `src/app.module.ts` (importa `JobsModule`, `@Global`)
- Test: `src/common/jobs/postgres-job-queue.spec.ts`, `src/common/jobs/job-runner.spec.ts`

**Interfaces:**
- Produces:
  - Prisma `BackgroundJob { id, type String, payload Json, status BackgroundJobStatus @default(PENDING), attempts Int @default(0), runAt DateTime @default(now()), lastError String?, createdAt, updatedAt? }`, `@@index([status, runAt])`, `@@map("background_jobs")`.
  - `export const JOB_QUEUE = Symbol("JOB_QUEUE")`; `export interface JobQueue { enqueue(type: string, payload: Record<string, unknown>, tx?: Prisma.TransactionClient): Promise<void> }`.
  - `export interface JobHandler { type: string; handle(payload: Record<string, unknown>): Promise<void> }`; `JobRunner.register(handler: JobHandler): void`; `JobRunner.runDue(now?: Date): Promise<number>` (tarefas executadas).
  - `JobsModule` (global) exporta `JOB_QUEUE` (`useClass: PostgresJobQueue`) e `JobRunner`.
  - Constantes: `MAX_ATTEMPTS = 5`, `RETRY_DELAYS_MS = [60_000, 300_000, 900_000, 3_600_000]`.

- [ ] **Step 1: Testes que falham**
  - `enqueue` grava `{ type, payload, status: PENDING }` usando `tx` quando informado e `prisma` quando não.
  - `runDue`: busca as pendentes com `runAt <= now` via `$queryRaw` com `FOR UPDATE SKIP LOCKED` (até 10), marca `RUNNING`, chama o handler do tipo, marca `DONE`.
  - Handler que lança: `attempts + 1`, `status PENDING`, `runAt = now + RETRY_DELAYS_MS[attempts-1]`, `lastError` com a mensagem; na 5ª falha, `FAILED`.
  - Tipo sem handler registrado: `FAILED` com `lastError` "Sem tratador para <tipo>".
  - O `@Cron(CronExpression.EVERY_10_SECONDS)` chama `runDue` e registra o erro sem lançar.
- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run src/common/jobs` → FAIL
- [ ] **Step 3: Esquema e migração** (`--create-only`, renomear para o carimbo acima, ler o SQL, `npx prisma migrate dev`, `npx prisma generate`; se pedir reset, parar e reportar BLOCKED)
- [ ] **Step 4: Implementar** — a reserva (SELECT … FOR UPDATE SKIP LOCKED + UPDATE para RUNNING) numa transação; a execução do handler fora dela.
- [ ] **Step 5: Rodar e ver passar** — `npx vitest run src/common/jobs && npx tsc --noEmit` → PASS
- [ ] **Step 6: Commit** — `feat(jobs): fila de tarefas em Postgres`

### Task 2: Base de PDF compartilhada

**Files:**
- Create: `src/common/pdf/pdf-fonts.ts` (`configurePdfFonts(): void`, idempotente; `PDF_FONT_DIRS: string[]` para a política de acesso local)
- Create: `src/common/pdf/company-logo.ts` (`companyLogoDataUrl(logoUrl: string | null, storage: LocalFileStorage): Promise<string | null>`)
- Modify: `src/modules/anamnesis/anamnesis-pdf.service.ts` (usa os dois; comportamento igual)
- Test: `src/common/pdf/company-logo.spec.ts`

**Interfaces:**
- Produces: as duas funções acima, com o mesmo comportamento que hoje está em `AnamnesisPdfService` (prefixo `/uploads/companies/`, `posix.normalize`, `detectImageExtension`, PNG/JPEG; qualquer problema → `null`).

- [ ] **Step 1: Testes que falham** — logo válida → data URL `image/png`; caminho `/uploads/companies/../people/x.png` → null; URL externa → null; arquivo ausente → null.
- [ ] **Step 2: Rodar e ver falhar**
- [ ] **Step 3: Extrair e trocar no serviço da anamnese**
- [ ] **Step 4: Rodar** `npx vitest run src/common/pdf src/modules/anamnesis` → PASS (os testes do PDF da anamnese continuam verdes)
- [ ] **Step 5: Commit** — `refactor(pdf): fontes e logo da empresa compartilhadas`

### Task 3: Tabelas dos termos, acesso `terms` e regras puras de preenchimento

**Files:**
- Modify: `prisma/schema.prisma`; Create: `prisma/migrations/20261210110000_term_documents/migration.sql`
- Modify: `src/modules/company-access/access-catalog.ts` (`FEATURE_KEYS` += `"terms"`, catálogo `{ key: "terms", actions: ALL, requiresView: ["clients", "professionals"] }`, `DEFAULT_OFF` += `"terms"`), `plan-templates.ts` (`CLINICAL_ONLY_KEYS` += `"terms"`)
- Modify: `src/app.setup.ts` (`BLOCKED_UPLOAD_FOLDERS` += `"terms"`)
- Modify: `src/modules/anamnesis/anamnesis.module.ts` (`exports` += `AnamnesisCryptoService`)
- Create: `src/modules/term/term-fill.ts`, `src/modules/term/term-status.ts`
- Test: `src/modules/term/term-fill.spec.ts`, `src/modules/term/term-status.spec.ts`, `plan-templates.spec.ts`, `access-rules.spec.ts`, `app.setup.spec.ts` (se existir; senão o teste do porteiro onde `anamnesis` é testado)

**Interfaces:**
- Produces (Prisma):
  - enums `TermStatus { AWAITING_BOTH AWAITING_PROFESSIONAL AWAITING_CLIENT SIGNED REVOKED CANCELLED }`, `TermSignerRole { PROFESSIONAL CLIENT }`, `TermSignMethod { PANEL IN_PERSON }`; `AuditAction` += `TERM_SENT TERM_SIGNED TERM_CANCELLED TERM_REVOKED TERM_PDF_DOWNLOADED`.
  - `TermDocument { id, companyId, clientId, professionalId, templateVersionId, batchId String, status TermStatus @default(AWAITING_BOTH), title, subtitle?, content String (cifrado: JSON { body, checkItems, fieldValues, client: { name, document, birthDate }, professional: { name, registration } }), sentById, sentAt @default(now()), clientAttempts Int @default(0), clientLockedUntil?, cancelledAt?, cancelledById?, cancelReason?, revokedAt?, revokedById?, revokeReason?, pdfSha256?, pdfGeneratedAt?, createdAt }`, índices `@@index([companyId, status])`, `@@index([clientId])`, `@@index([batchId])`, `@@map("term_documents")`. Relações: Company, People (cliente e profissional, nomes `termsAsClient`/`termsAsProfessional`), TermTemplateVersion, User (sentBy, cancelledBy, revokedBy).
  - `TermSignature { id, documentId, role TermSignerRole, method TermSignMethod, image String (cifrado), signedAt @default(now()), ip?, userAgent?, panelUserId?, checkedItems Json?, @@unique([documentId, role]), @@map("term_signatures") }`.
  - `People.signatureImage String?` (cifrado; "Minha assinatura" do profissional).
- Produces (puro, `term-fill.ts`):
  - `type MergedField = { mergeKey: string; label: string; type: "TEXT" | "DATE"; required: boolean }`
  - `mergeKeyOf(field: { label: string; type: string }): string` → `` `${type}:${normalizeForSearch(label.trim())}` ``
  - `mergeFields(versions: { fields: TermField[] }[]): MergedField[]` — mesma chave = um campo; obrigatório se algum for; rótulo do primeiro; ordem de primeira aparição.
  - `type TermVariableValues = Record<TermVariableKey, string | null>`
  - `resolveVariables(input: { client: { name; document; birthDate: Date | null; phone; email; address }; company: { name; document; phone; address; city }; professional: { name; registration }; now: Date; timeZone: string }): TermVariableValues` — CPF/CNPJ e telefone com máscara (`formatDocument`, `formatPhone`), datas dd/mm/aaaa, `date.todayLong` como "10 de dezembro de 2026" no fuso da empresa.
  - `missingVariables(doc: TermDoc, values: TermVariableValues): TermVariableKey[]`
  - `fillTermDoc(doc: TermDoc, values: TermVariableValues, fieldValues: Record<string /*mergeKey*/, string>, fields: TermField[]): TermDoc` — placeholder → nó `text` (sem marca); valor de campo `DATE` "aaaa-mm-dd" → "dd/mm/aaaa"; campo opcional vazio → "—".
- Produces (puro, `term-status.ts`):
  - `afterSignature(status: TermStatus, role: TermSignerRole): TermStatus` — BOTH+PROFESSIONAL→AWAITING_CLIENT; BOTH+CLIENT→AWAITING_PROFESSIONAL; AWAITING_PROFESSIONAL+PROFESSIONAL→SIGNED; AWAITING_CLIENT+CLIENT→SIGNED; qualquer outro → lança `ConflictException("Este termo não aceita mais esta assinatura")`.
  - `canCancel(status)`: só os três "Aguardando"; `canRevoke(status)`: só `SIGNED`.
  - `TERM_STATUS_LABELS: Record<TermStatus, string>` (textos das Global Constraints).

- [ ] **Step 1: Testes que falham** — todos os casos de `afterSignature` (incluindo SIGNED+CLIENT → 409); `mergeFields` com "Data do retorno"/"data do RETORNO" (DATE) juntos e "Data do retorno" TEXT separado; `resolveVariables` com CPF "12345678909" → "123.456.789-09", nascimento 1990-03-15 → "15/03/1990", `now` 2026-12-10T02:00Z em `America/Sao_Paulo` → `date.today` "09/12/2026" e `date.todayLong` "9 de dezembro de 2026"; `fillTermDoc` troca variável, campo DATE e opcional vazio; `missingVariables` aponta `client.email` vazio; acesso: Clinical tem `terms`, Plus/Essencial não, `defaultFeatureAccessRows` não; porteiro: `/uploads/terms/x` → 403.
- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run src/modules/term src/modules/company-access`
- [ ] **Step 3: Esquema e migração** (mesmo procedimento da Task 1)
- [ ] **Step 4: Implementar**
- [ ] **Step 5: Suíte e tipos** — `npx vitest run && npx tsc --noEmit` → PASS
- [ ] **Step 6: Commit** — `feat(termos): documentos, assinaturas e regras de preenchimento`

### Task 4: Envio (prévia e criação) e "Minha assinatura"

**Files:**
- Create: `src/modules/term/dto/send-terms.dto.ts`, `dto/preview-terms.dto.ts`, `dto/merged-fields-query.dto.ts`, `dto/save-signature.dto.ts`
- Create: `src/modules/term/term-send.service.ts`, `src/modules/term/term-signature-image.ts` (validação do PNG), `src/modules/term/term.controller.ts`, `src/modules/term/my-signature.controller.ts`
- Modify: `src/modules/term/term.module.ts` (importa `AnamnesisModule`, `PeopleModule`)
- Test: `term-send.service.spec.ts`, `term-signature-image.spec.ts`, `dto/send-terms.dto.spec.ts`

**Interfaces:**
- Consumes: Task 3 (`mergeFields`, `resolveVariables`, `missingVariables`, `fillTermDoc`, tabelas), `AnamnesisCryptoService.encrypt`, `PeopleService.findDetail`.
- Produces:
  - `GET /term-templates/merged-fields?ids=<uuid,…>` (`@Feature("terms")`) → `MergedField[]` dos modelos **ativos** da empresa (id inválido, inativo ou de outra empresa → 404 "Modelo de termo não encontrado").
  - `SendTermsDto { clientId: uuid; professionalId: uuid; templateIds: uuid[] (1–10, sem repetir); fieldValues: Record<string, string> (valores até 200); signNow?: boolean }`; `PreviewTermsDto` = o mesmo sem `signNow`.
  - `POST /terms/preview` (`@FeatureAction("create")`) → `{ templateId, title, subtitle, body: TermDoc, checkItems }[]` (nada gravado).
  - `POST /terms` → `{ batchId, documents: { id, title, status }[] }`. Regras, nesta ordem: cliente da empresa e do tipo CLIENT; profissional da empresa e do tipo PROFESSIONAL; modelos ativos; CPF e nascimento do cliente (mensagem das Global Constraints); campos obrigatórios preenchidos ("Preencha: <rótulos>"); `DATE` válido; variáveis faltando ("Falta no cadastro: <rótulos do TERM_VARIABLES>"); grava um `TermDocument` por modelo (mesmo `batchId`, `content` cifrado), audita `TERM_SENT` por documento, tudo numa transação. Com `signNow`: assina como profissional na mesma transação (regras da Task 5, método `PANEL`).
  - `TermSendService.send(dto, user, ip, userAgent)`, `TermSendService.preview(dto, user)`.
  - `GET /terms/my-signature` → `{ image: string | null }`; `PUT /terms/my-signature { image }` → 204. Só usuário com `peopleId`; sem vínculo → 403 "Só quem é profissional tem assinatura". Grava `People.signatureImage` cifrado.
  - `validateSignatureImage(dataUrl: string): void` — `data:image/png;base64,` + PNG válido (assinatura do arquivo) + até 200 KB → senão 400 "Assinatura inválida".

- [ ] **Step 1: Testes que falham** — cada regra acima com a mensagem exata; o `content` gravado é o JSON cifrado com `body` preenchido (descriptografar no teste com o serviço real e uma chave de teste); dois modelos com "Data do retorno" recebem o mesmo valor; `signNow` cria a assinatura e deixa `AWAITING_CLIENT`; `my-signature` sem vínculo → 403; PNG de 201 KB → 400.
- [ ] **Step 2: Rodar e ver falhar**
- [ ] **Step 3: Implementar**
- [ ] **Step 4: Suíte e tipos** — PASS
- [ ] **Step 5: Commit** — `feat(termos): envio de termos e assinatura salva do profissional`

### Task 5: Leitura, assinaturas, cancelamento e revogação

**Files:**
- Create: `src/modules/term/term-document.service.ts`, `src/modules/term/term-sign.service.ts`, DTOs `find-terms-query.dto.ts`, `sign-in-person.dto.ts`, `term-reason.dto.ts`
- Modify: `src/modules/term/term.controller.ts`
- Test: `term-document.service.spec.ts`, `term-sign.service.spec.ts`

**Interfaces:**
- Consumes: Tasks 1, 3, 4 (`JOB_QUEUE`, `afterSignature`, `canCancel`, `canRevoke`).
- Produces:
  - `GET /terms?clientId&status&from&to&page&limit` → `Paginated<TermListItem>` com `{ id, batchId, title, status, client: { id, name }, professional: { id, name }, sentAt, signedAt: { professional: string | null; client: string | null }, pdfReady: boolean }`, ordem `sentAt desc`.
  - `GET /terms/:id` → `TermDetail` = item + `{ subtitle, body, checkItems, fieldValues, clientChecked: string[] | null, signatures: { role, method, signedAt, panelUserName: string | null }[], cancelReason, revokeReason, cancelledAt, revokedAt, canSignAsProfessional: boolean }` (`canSignAsProfessional` = logado vinculado ao profissional e ainda falta a assinatura dele).
  - `POST /terms/:id/sign-professional` (`@FeatureAction("edit")`) → `TermDetail`. Regras: 403 "Só o profissional responsável assina este termo"; assinatura salva obrigatória; `afterSignature`.
  - `POST /terms/:id/sign-in-person` (`@FeatureAction("edit")`) `SignInPersonDto { document: string (11 dígitos), birthDate: "aaaa-mm-dd", image: string, checkedItems: string[] }` → `TermDetail`. Regras: bloqueado → 429 com a mensagem; dados não conferem → `clientAttempts + 1` (3 → `clientLockedUntil = now + 15 min`, zera tentativas) e 400 "Dados não conferem"; conferem → zera tentativas; `checkedItems` só com chaves do documento; `afterSignature`.
  - Ambas as assinaturas: a atualização da situação usa `updateMany({ where: { id, status: <lido> } })` e, se `count === 0`, relê e tenta `afterSignature` de novo uma vez (corrida entre as duas assinaturas); quando o resultado é `SIGNED`, `jobQueue.enqueue("term.generate-pdf", { documentId }, tx)` na mesma transação; audita `TERM_SIGNED`.
  - `POST /terms/:id/cancel` e `POST /terms/:id/revoke` (`@FeatureAction("remove")`) `TermReasonDto { reason: string (3–500) }` → `TermDetail`; fora de hora → 409 "Este termo não pode mais ser cancelado" / "Só um termo assinado pode ser revogado". Auditam `TERM_CANCELLED` / `TERM_REVOKED`.

- [ ] **Step 1: Testes que falham** — cada regra e mensagem; Review Focus 1 (cadastro mudou: confere com os dados congelados no `content`); Review Focus 2 (corrida: `updateMany` com `count 0` → relê `AWAITING_CLIENT` → vira `SIGNED`, enfileira uma vez); Review Focus 3 (cancelar `SIGNED` → 409, nada gravado); Review Focus 5 (secretária → 403); terceira tentativa errada bloqueia e a quarta, mesmo certa, dá 429.
- [ ] **Step 2: Rodar e ver falhar**
- [ ] **Step 3: Implementar**
- [ ] **Step 4: Suíte e tipos** — PASS
- [ ] **Step 5: Commit** — `feat(termos): assinaturas, cancelamento e revogação`

### Task 6: PDF do termo assinado

**Files:**
- Create: `src/modules/term/term-pdf-document.ts` (puro: `buildTermPdf(input: TermPdfInput): TDocumentDefinitions`; `termDocToPdf(doc: TermDoc): Content[]`)
- Create: `src/modules/term/term-pdf.service.ts` (handler `term.generate-pdf`, registrado no `JobRunner` em `onModuleInit`; `download(id, user, ip)`)
- Create: `src/modules/term/term-file-storage.ts` (`save(id, pdf)`, `read(id)`; cifrado; `uploads/terms/<uuid>.pdf.bin`; só UUID válido)
- Modify: `term.controller.ts` (`GET /terms/:id/pdf`)
- Test: `term-pdf-document.spec.ts`, `term-pdf.service.spec.ts`, `term-file-storage.spec.ts`

**Interfaces:**
- Consumes: Tasks 1, 2, 5.
- Produces:
  - `TermPdfInput { company: { name; logo: string | null; address: string | null; phone: string | null; city: string | null }; title; subtitle: string | null; body: TermDoc; checkItems: { label; checked: boolean }[]; client: { name; document }; professional: { name; registration: string | null }; signatures: { role; image: string; signedAt: Date; method; ip: string | null; userAgent: string | null; panelUserName: string | null }[]; documentId; templateName; templateVersion: number; sentAt: Date; timeZone: string }`.
  - Página do termo: cabeçalho (logo, nome da empresa, subtítulo), título, texto (`termDocToPdf`: títulos 2/3, parágrafos, listas com `start`/tipo, negrito/itálico, quebras), itens com ☑/☐ conforme a escolha, cidade e data por extenso da última assinatura, as duas assinaturas lado a lado (imagem, linha, nome; CPF do cliente; registro do profissional), rodapé com endereço e telefone.
  - **Página de comprovante**: "Comprovante de assinatura eletrônica", número do documento, modelo e versão, enviado em, e para cada assinatura: quem, quando (fuso da empresa), como ("No painel" / "Presencialmente, neste aparelho"), IP, aparelho, usuário do painel; mais "Identidade do cliente conferida por CPF e data de nascimento" e a frase "O código SHA-256 deste arquivo fica registrado no Orari; qualquer alteração no arquivo muda o código."
  - Handler: lê e descriptografa, monta, gera o buffer, grava cifrado, `pdfSha256` (hex do arquivo **sem** cifra) e `pdfGeneratedAt`; documento que já tem PDF → não faz nada (idempotente).
  - `GET /terms/:id/pdf` → `application/pdf`, `Content-Disposition: inline; filename="termo.pdf"`, `Cache-Control: no-store`; sem PDF → 409 (Global Constraints); audita `TERM_PDF_DOWNLOADED`.

- [ ] **Step 1: Testes que falham** — `termDocToPdf` com lista ordenada `start: 3` e itálico; `buildTermPdf` tem 2 páginas (quebra antes do comprovante) e contém o número do documento; handler idempotente; Review Focus 4 (pdfmake lança → o handler lança, nada gravado, a fila tenta de novo); download sem PDF → 409; com PDF → bytes descriptografados e auditoria.
- [ ] **Step 2: Rodar e ver falhar**
- [ ] **Step 3: Implementar** (fontes por `configurePdfFonts`, logo por `companyLogoDataUrl`, `pdfmake.setUrlAccessPolicy(() => false)`)
- [ ] **Step 4: Suíte e tipos** — PASS
- [ ] **Step 5: Commit** — `feat(termos): PDF do termo assinado com comprovante`

---

## Frontend (`../frontend-termos`)

### Task 7: Tipos, serviço, ações, situações e acesso `terms`

**Files:**
- Create: `src/types/term-document.ts`, `src/services/term.service.ts`, `src/app/(admin)/term-actions.ts`, `src/components/terms/documents/term-status.ts`
- Modify: `src/components/companies/company-access.ts` (grupo "Termos" += `{ key: "terms", label: "Termos enviados", actions: ALL_ACTIONS }`, `CLINICAL_ONLY_KEYS` += `"terms"`), `src/components/layout/Sidebar.tsx` (grupo Portal do cliente: `{ href: "/termos", label: "Termos", feature: "terms" }` antes de "Modelos de termo"), `src/types/audit.ts` e `audit-filters.ts` (5 ações: "Termo enviado", "Termo assinado", "Termo cancelado", "Revogação registrada", "PDF do termo baixado")
- Test: `term-status.spec.ts`, `company-access.spec.ts`

**Interfaces:**
- Produces: tipos espelho da Task 4/5 (`MergedField`, `TermListItem`, `TermDetail`, `TermStatus`, `SendTermsInput`); serviço (`server-only`): `getMergedFields(ids)`, `previewTerms(input)`, `sendTerms(input)`, `listTerms(params)`, `getTerm(id)`, `signAsProfessional(id)`, `signInPerson(id, input)`, `cancelTerm(id, reason)`, `revokeTerm(id, reason)`, `getTermPdf(id)`, `getMySignature()`, `saveMySignature(image)`; ações `"use server"` com o mesmo nome + `Action`, cada uma conferindo `isUuid` e devolvendo `{ ok: true, … } | ActionFailure`; `TERM_STATUS_LABELS` e `termStatusVariant(status): "success" | "secondary" | "destructive"` (Global Constraints).

- [ ] **Step 1: Testes que falham** (rótulo e variante de cada situação; matriz Clinical com `terms`)
- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run src/components/terms src/components/companies`
- [ ] **Step 3: Implementar**
- [ ] **Step 4: Suíte, tipos e lint** — PASS
- [ ] **Step 5: Commit** — `feat(termos): tipos, serviço e ações dos termos enviados`

### Task 8: Área de assinatura e "Minha assinatura"

**Files:**
- Create: `src/components/terms/signature/signature-strokes.ts` (puro), `SignaturePad.tsx`, `RotateToSign.tsx`, `use-landscape.ts`, `MySignatureDialog.tsx`
- Modify: `src/components/layout/UserMenu.tsx` (item "Minha assinatura", ícone `Signature`, só quando `user.professional`)
- Test: `signature-strokes.spec.ts`

**Interfaces:**
- Produces:
  - `type Stroke = { x: number; y: number }[]` (coordenadas **relativas** 0–1); `scaleStrokes(strokes, width, height): { x; y }[][]` (para redesenhar ao girar); `isBlank(strokes): boolean` (menos de 2 traços com pelo menos 3 pontos no total → em branco); `strokesToPng(strokes, width, height): string` só no componente (canvas).
  - `<SignaturePad onConfirm={(png: string) => void} onCancel={() => void} confirmLabel="Confirmar" />` — canvas com Pointer Events (`touch-action: none`), "Limpar" (`Eraser`), "Confirmar" (`Check`, desabilitado em branco). Em tela `< 768px` em pé, mostra `RotateToSign` ("Gire o aparelho para assinar", ícone `Smartphone` girado) no lugar da área. Ocupa a tela quase toda quando aberto em `fullscreen`.
  - `MySignatureDialog`: mostra a assinatura salva (ou "Nenhuma assinatura cadastrada"), "Desenhar nova" abre o `SignaturePad`, salva por `saveMySignatureAction`.

- [ ] **Step 1: Testes que falham** — `scaleStrokes` de `[{x:0.5,y:0.5}]` em 200×100 → `[{x:100,y:50}]`; `isBlank` vazio → true, um ponto → true, dois traços de 3 pontos → false.
- [ ] **Step 2: Rodar e ver falhar**
- [ ] **Step 3: Implementar**
- [ ] **Step 4: Suíte, tipos e lint** — PASS
- [ ] **Step 5: Commit** — `feat(termos): área de assinatura e minha assinatura`

### Task 9: Envio de termos

**Files:**
- Create: `src/app/(admin)/termos/enviar/page.tsx`, `src/components/terms/send/SendTermsPage.tsx`, `SendTermsForm.tsx`, `send-terms-form.ts` (puro), `TermsPreviewDialog.tsx`
- Test: `send-terms-form.spec.ts`

**Interfaces:**
- Consumes: Task 7 (ações), Task 8 (`MySignatureDialog`), Plano 1 (`TermContent`).
- Produces:
  - Rota `/termos/enviar?cliente=<id>` (`requireFeature("terms","create")` + ADMIN). Card de página inteira: Cliente* (`Combobox` com `useClientSearch`, pré-selecionado pela URL), Profissional responsável* (`Select`; pré-selecionado quando `user.professional`), Termos* (lista de caixas dos modelos ativos), "Campos do atendimento" (montado por `getMergedFieldsAction` ao mudar a seleção: `Input` ou `DatePicker` por tipo), e rodapé: Pré-visualizar (`Eye`), Cancelar (`X`), e "Enviar" (`Send`) ou, quando o logado é o profissional escolhido, "Assinar e enviar" (`Signature`; sem assinatura salva, abre `MySignatureDialog` antes).
  - Avisos antes de enviar: cliente sem CPF ou nascimento → aviso com link "Alterar cadastro"; o erro de variável faltando da API aparece em aviso.
  - Sucesso: toast "Termos enviados." e vai para `/termos/<id>` quando 1 termo, ou `/termos?lote=<batchId>` quando mais.
  - `send-terms-form.ts`: `validateSendForm(values, mergedFields): Partial<Record<"client" | "professional" | "templates" | "fields", string>>` — mensagens "Escolha o cliente", "Escolha o profissional", "Escolha ao menos um termo", "Preencha: <rótulos>".

- [ ] **Step 1: Testes que falham** (cada mensagem; obrigatório vazio lista os rótulos na ordem)
- [ ] **Step 2: Rodar e ver falhar**
- [ ] **Step 3: Ler `node_modules/next/dist/docs/` (searchParams assíncronos) e implementar**
- [ ] **Step 4: Suíte, tipos e lint** — PASS
- [ ] **Step 5: Commit** — `feat(termos): envio de termos`

### Task 10: Termos enviados, detalhe e assinatura presencial

**Files:**
- Create: `src/app/(admin)/termos/page.tsx`, `loading.tsx`, `[id]/page.tsx`, `[id]/pdf/route.ts`
- Create: `src/components/terms/documents/TermsListPage.tsx`, `TermList.tsx`, `TermsToolbar.tsx`, `TermStatusBadge.tsx`, `TermDetailPage.tsx`, `TermSignatures.tsx`, `InPersonSignDialog.tsx`, `TermReasonDialog.tsx`
- Modify: `src/components/people/history/HistoryTabs.tsx` e `ClientHistoryPage.tsx` (aba "Termos", `?aba=termos`, só com `terms` liberado; lista do cliente + botão "Enviar termos" → `/termos/enviar?cliente=<id>`)
- Test: `src/components/people/history/history-filters.spec.ts` (se a aba entrar no filtro) ou um teste puro novo para a montagem das abas

**Interfaces:**
- Consumes: Tasks 7–9.
- Produces:
  - `/termos`: listagem (filtros situação, cliente, período e `lote` na URL), colunas Termo / Cliente / Profissional / Enviado em / Situação / Ações (Visualizar `Eye` em destaque; menu: Baixar `Download` quando `pdfReady`, Cancelar `Ban`, Registrar revogação `Undo2`); botão "Enviar termos" (`Send`).
  - `/termos/[id]`: card com selo, título/subtítulo, `TermContent` do texto congelado, itens (☑/☐ quando assinado), valores dos campos; bloco "Assinaturas" (profissional e cliente: pendente ou data/hora e como); ações: "Assinar" (`Signature`, só com `canSignAsProfessional`), "Assinar neste aparelho" (`TabletSmartphone`, cliente pendente), "Baixar PDF" (`Download`, quando pronto; "Gerando documento…" enquanto não), "Cancelar termo" (`Ban`, com motivo), "Registrar revogação" (`Undo2`, com motivo, só Assinado).
  - `InPersonSignDialog` (tela cheia): passo 1 — texto do termo e itens de marcar (desmarcados) com a nota "Leia com atenção. Ao assinar, você concorda com este termo."; passo 2 — CPF (`MaskedInput`) e data de nascimento (`DatePicker`) "Confirme seus dados"; passo 3 — `SignaturePad` "Assine no espaço abaixo"; erros da API no passo 2; ao concluir: "Termo assinado. Obrigado!" e volta ao detalhe.
  - `[id]/pdf/route.ts`: proxy como o PDF da anamnese (token do cookie, `no-store`, nome genérico `termo.pdf`, 409 da API repassado em JSON).

- [ ] **Step 1: Teste que falha** (montagem das abas do histórico inclui "Termos" só com a funcionalidade)
- [ ] **Step 2: Rodar e ver falhar**
- [ ] **Step 3: Implementar**
- [ ] **Step 4: Suíte, tipos e lint** — PASS
- [ ] **Step 5: Commit** — `feat(termos): termos enviados, detalhe e assinatura presencial`

### Task 11: Verificação no navegador e documentação

- [ ] **Step 1: Backend da worktree no ar** (o usuário reinicia) e `terms` liberado ao Studio Aurora.
- [ ] **Step 2: Roteiro no navegador** (desktop e largura de celular deitado/em pé; tema escuro):
  - "Minha assinatura" do ADMIN vinculado a um profissional.
  - Enviar o TCLE de exemplo + um segundo modelo com "Data do retorno" à Beatriz Nogueira (com CPF e nascimento): campo comum aparece uma vez; prévia com dados reais.
  - Cliente sem CPF: aviso e bloqueio.
  - "Assinar e enviar" → "Aguardando assinatura do cliente"; "Assinar neste aparelho": CPF errado 3× bloqueia; certo assina → "Assinado"; o PDF aparece em até ~20 s e abre com 2 páginas (termo e comprovante).
  - Cancelar um termo pendente; registrar revogação num assinado.
  - Aba "Termos" no histórico da cliente.
  - Expected: sem erro no console; dados de teste apagados ao final.
- [ ] **Step 3: Documentação** — propor ao usuário (aplicar só com OK): `docs/screens/termos.md` (seções Enviar, Termos enviados, Detalhe, Assinatura presencial, Minha assinatura), backend `docs/business-rules/termos.md` (envio, situações, assinaturas, PDF, fila), skill `orari-ui` (ícones `Send`, `Signature`, `TabletSmartphone`, `Undo2`, `Eraser`, `Check`; selos das situações; regra do aparelho deitado).
- [ ] **Step 4: Commit** da documentação após o OK.
