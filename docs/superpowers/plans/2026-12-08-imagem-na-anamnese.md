# Pergunta do tipo Imagem (anamnese) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Novo tipo de pergunta `IMAGE`: o profissional anexa fotos (câmera ou galeria) com legenda; as fotos se acumulam por consulta, ficam criptografadas no servidor, aparecem em galeria quadrada e no PDF, e o ADMIN pode remover uma foto gravada com motivo e auditoria.

**Architecture:** Backend: tabela `AnamnesisImage` + dois arquivos cifrados por foto (foto e miniatura quadrada) em `UPLOADS_DIR/anamnesis/`, rotas próprias de envio, leitura e remoção, e a resposta da pergunta guardando só `{ images: [{ id, caption?, date }] }`. Frontend: o navegador gera as duas versões (canvas), envia antes de registrar, e exibe pela rota do Next que repassa a sessão.

**Tech Stack:** NestJS + Prisma 7 + vitest + pdfmake 0.3 (backend); Next.js 16 + React + Tailwind + shadcn/ui + vitest (frontend).

**Spec:** `docs/superpowers/specs/2026-12-08-imagem-na-anamnese-design.md`

## Global Constraints

- Branch `feature/imagem-na-anamnese` nos dois projetos; commits só com o OK do usuário (stage por nome, nunca `git add -A`); mensagens terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Até **20 fotos** por pergunta (não removidas); legenda opcional, até **200** caracteres, sem espaços nas pontas; motivo da remoção obrigatório, até **500**.
- Foto: JPEG, no máximo **1600 px** no lado maior, sem recorte; servidor aceita até **5 MB**. Miniatura: **480 × 480** px, recorte central, JPEG; servidor aceita até **200 KB**. Tipo conferido pelo conteúdo (`detectImageExtension`).
- Arquivos: `UPLOADS_DIR/anamnesis/<id>.bin` e `<id>-thumb.bin`, AES-256-GCM com `ANAMNESIS_ENCRYPTION_KEY`, IV novo por arquivo. Nunca servidos pelo `/uploads`.
- Data da foto = data da consulta do registro em que entrou, **definida pelo servidor**.
- Fotos enviadas e não gravadas são apagadas após **24 h**.
- Tela: miniaturas quadradas ~112 px (`size-28`), `object-cover`, cantos arredondados pelo token do projeto (`rounded-control`); foto grande inteira, também arredondada. PDF: miniaturas ~99 pt (3,5 cm), 4 por linha, cantos arredondados, legenda embaixo.
- Histórico de acompanhamentos (tela e PDF) não mostra fotos.
- Comentários curtos em pt-BR explicando o porquê; textos de interface sem jargão; ícones conforme a skill `orari-ui` (novos: `Camera` "Tirar foto", `ImagePlus` "Escolher foto").
- Não rodar a suíte e2e nem subir segunda instância do backend; o usuário reinicia o backend.

## Review Focus

1. Registro que falha na validação depois de as fotos já terem sido enviadas: reenviar o mesmo registro reaproveita as fotos (continuam pendentes do mesmo autor) — teste na Task 5.
2. Foto removida pelo ADMIN enquanto outro profissional tem um acompanhamento aberto que a inclui: o servidor recusa com mensagem clara, sem gravar — teste na Task 5.
3. Usuário sem acesso às fichas (ou de outra empresa) tentando ler ou enviar foto por id: 404, sem revelar existência — teste na Task 5.
4. Arquivo que o navegador não consegue abrir (ex.: HEIC no Chrome do computador): aviso "Não foi possível abrir esta imagem. Use JPEG ou PNG." sem travar o formulário — teste na Task 8.
5. Foto removida ainda no cache do navegador: a rota do Next responde com `Cache-Control: private, max-age=300`, e a tela some com a foto após `router.refresh()`; o GET da API devolve 404 — teste na Task 5.

---

## Backend (`../backend`)

### Task 1: Banco — tipo, auditoria e tabela

**Files:**
- Modify: `prisma/schema.prisma` (enum `AnamnesisQuestionType`, enum `AuditAction`, novo `model AnamnesisImage`, relações em `Company`, `People`, `User`, `Anamnesis`, `AnamnesisEntry`)
- Create: `prisma/migrations/20261209120000_anamnesis_image/migration.sql`

**Interfaces:**
- Produces: `AnamnesisQuestionType.IMAGE`; `AuditAction.ANAMNESIS_IMAGE_REMOVED`; modelo `AnamnesisImage { id, companyId, clientId, uploadedByUserId, anamnesisId?, entryId?, size, thumbSize, createdAt, attachedAt?, removedAt?, removedByUserId?, removedReason? }`, `@@map("anamnesis_images")`, índices `[companyId, clientId]` e `[attachedAt, createdAt]`.

- [ ] **Step 1:** Editar o schema e escrever a migração (SQL gerado com `npx prisma migrate diff`, revisado à mão; sem `migrate dev` no banco do usuário).
- [ ] **Step 2:** `npx prisma validate && npx prisma generate && npx tsc --noEmit` — Expected: sem erros.
- [ ] **Step 3:** Aplicar no banco local com `npx prisma migrate deploy` — Expected: "1 migration applied".

### Task 2: Criptografia de arquivo

**Files:**
- Modify: `src/modules/anamnesis/anamnesis-crypto.service.ts`
- Test: `src/modules/anamnesis/anamnesis-crypto.service.spec.ts`

**Interfaces:**
- Produces: `encryptBuffer(plain: Buffer): Buffer` (formato `IV(12) | tag(16) | cifrado`) e `decryptBuffer(stored: Buffer): Buffer` (lança `Error("Não foi possível decifrar o dado da anamnese")` se alterado).

- [ ] **Step 1: Testes** `"encryptBuffer/decryptBuffer: ida e volta"`, `"cada gravação usa um IV novo"` (dois `encryptBuffer` do mesmo conteúdo diferem), `"conteúdo alterado falha na leitura"` (trocar 1 byte → `toThrow("Não foi possível decifrar")`).
- [ ] **Step 2:** `npx vitest run src/modules/anamnesis/anamnesis-crypto.service.spec.ts` — Expected: FAIL (`encryptBuffer is not a function`).
- [ ] **Step 3:** Implementar reaproveitando constantes e o `authTagLength` do `decrypt` atual.
- [ ] **Step 4:** Mesmo comando — Expected: PASS.

### Task 3: Armazenamento das fotos e porteiro do /uploads

**Files:**
- Create: `src/modules/anamnesis/anamnesis-image-storage.service.ts`
- Test: `src/modules/anamnesis/anamnesis-image-storage.service.spec.ts`
- Test: `src/app.setup.spec.ts` (ou o spec existente de `uploadsGate`)

**Interfaces:**
- Consumes: `encryptBuffer`/`decryptBuffer` (Task 2); `uploadsRoot()`.
- Produces: `AnamnesisImageStorage` com `save(id: string, variant: ImageVariant, content: Buffer): Promise<void>`, `read(id: string, variant: ImageVariant): Promise<Buffer | null>`, `remove(id: string): Promise<void>` (apaga as duas variantes; ausente não é erro); `type ImageVariant = "full" | "thumb"`.

- [ ] **Step 1: Testes** (com `UPLOADS_DIR` numa pasta temporária): `"grava cifrado: o arquivo no disco não contém os bytes originais"`, `"read devolve o conteúdo original"`, `"read de id inexistente é null"`, `"remove apaga foto e miniatura"`, `"id fora do formato UUID é recusado"` (`save("../x", …)` rejeita). No spec do porteiro: `"/uploads/anamnesis/<uuid>.bin é 403 mesmo com assinatura"`.
- [ ] **Step 2:** Rodar os dois specs — Expected: FAIL.
- [ ] **Step 3:** Implementar (caminho montado só com UUID validado; `mkdir` recursivo). O porteiro já recusa a pasta (não está em `PUBLIC_UPLOAD_FOLDERS` nem em `PRIVATE_UPLOAD_FOLDERS`); se o teste passar sem mudança, ele fica como garantia.
- [ ] **Step 4:** Rodar — Expected: PASS.

### Task 4: Regras da resposta Imagem

**Files:**
- Create: `src/modules/anamnesis/image-answer-rules.ts`
- Test: `src/modules/anamnesis/image-answer-rules.spec.ts`
- Modify: `src/modules/anamnesis/anamnesis-answer-rules.ts` (case `IMAGE` em `validateAnswerValue`; `AnswerValue` inclui `ImageAnswer`)

**Interfaces:**
- Produces:
  - `MAX_ANSWER_IMAGES = 20`, `MAX_IMAGE_CAPTION = 200`
  - `interface AnamnesisImageRef { id: string; caption?: string; date: string }`, `interface ImageAnswer { images: AnamnesisImageRef[] }`
  - `validateImageAnswer(value: unknown, fail: (reason: string) => never): { images: { id: string; caption?: string }[] }` — aceita chaves `id`, `caption`, `date` (date ignorada aqui); id UUID; ids sem repetição; 1 a 20; legenda aparada, vazia vira ausente.
  - `buildImageAnswer(label: string, next: { images: { id: string; caption?: string }[] }, consultationDate: string, previous: ImageAnswer | undefined, removedIds: ReadonlySet<string>): { value: ImageAnswer; newIds: string[] }`

- [ ] **Step 1: Testes** de `validateImageAnswer`: aceita e apara legenda; recusa `{images: []}` ("informe ao menos uma foto"), 21 fotos ("até 20 fotos"), id repetido ("as fotos não podem se repetir"), legenda de 201 ("a legenda aceita até 200 caracteres"), id inválido ("foto N: foto inválida"), chave extra ("foto N: campo não aceito"). De `buildImageAnswer`: inicial → todas com `date = consultationDate`, `newIds` = todas; acompanhamento → anteriores mantêm a data gravada e as novas recebem a da consulta; anterior faltando → `"as fotos de consultas anteriores não podem ser alteradas nem retiradas"`; legenda de anterior mudada → mesma mensagem; anterior removida pelo ADMIN pode faltar; foto removida reenviada → `"foto N: esta foto foi removida da ficha"`.
- [ ] **Step 2:** `npx vitest run src/modules/anamnesis/image-answer-rules.spec.ts` — Expected: FAIL.
- [ ] **Step 3:** Implementar; mensagens prefixadas por `Resposta da pergunta "<label>": `, como no mapa.
- [ ] **Step 4:** Rodar o spec e o de `anamnesis-answer-rules` — Expected: PASS.

### Task 5: Serviço, rotas, ligação ao registro e limpeza

**Files:**
- Create: `src/modules/anamnesis/anamnesis-image.service.ts`, `src/modules/anamnesis/anamnesis-image.controller.ts`, `src/modules/anamnesis/jobs/anamnesis-image-cleanup.job.ts`, `src/modules/anamnesis/dto/remove-anamnesis-image.dto.ts`, `src/modules/anamnesis/dto/upload-anamnesis-image.dto.ts`
- Modify: `src/modules/anamnesis/anamnesis.module.ts` (providers, `StorageModule` não é necessário), `src/modules/anamnesis/anamnesis.service.ts` (create/addEntry/visão)
- Test: `src/modules/anamnesis/anamnesis-image.service.spec.ts`, `src/modules/anamnesis/anamnesis.service.spec.ts`

**Interfaces:**
- Consumes: Tasks 1–4; `AnamnesisAccessService.ensureAccess`; `AuditService.record`.
- Produces (rotas, todas com `@Feature("anamnesis")`):
  - `POST /anamnesis/images` (multipart: `image`, `thumb`; campo `clientId`) → `201 { id }`
  - `GET /anamnesis/images/:id?variant=full|thumb` → bytes `image/jpeg` (ou png), `Cache-Control: private, max-age=300`
  - `DELETE /anamnesis/images/:id` (`@Roles(UserType.ADMIN)`, corpo `{ reason }`) → 204
- Produces (serviço): `AnamnesisImageService.upload(user, clientId, image: Buffer, thumb: Buffer): Promise<{ id: string }>`, `read(user, id, variant): Promise<{ bytes: Buffer; contentType: string }>`, `remove(user, id, reason): Promise<void>`, `attach(tx, ids: string[], ctx: { companyId; clientId; userId; anamnesisId; entryId }): Promise<void>`, `removedIds(ids: string[]): Promise<Set<string>>`, `purgePending(olderThan: Date): Promise<number>`.

- [ ] **Step 1: Testes do serviço:** envio grava linha e dois arquivos; recusa não-imagem (400 "Envie uma foto JPEG ou PNG"), foto > 5 MB ou miniatura > 200 KB (400), cliente de outra empresa (404); leitura por usuário de outra empresa → 404; leitura de removida → 404; leitura de pendente só pelo autor; remoção marca campos, apaga arquivos e grava `ANAMNESIS_IMAGE_REMOVED` com `{ anamnesisId, reason }` (sem bytes); remover já removida → 404; `attach` recusa foto de outro cliente, de outro autor, já ligada ou removida (400 "foto N: esta foto não pode ser usada nesta ficha"); `purgePending` apaga só pendentes mais velhas que o limite.
- [ ] **Step 2: Testes do AnamnesisService:** create com pergunta IMAGE grava datas da consulta e chama `attach` no mesmo `$transaction` com o `entryId`; addEntry usa a última resposta da pergunta como `previous` (mesma consulta do mapa) e os `removedIds`; falha de validação não chama `attach` (Review Focus 1); foto removida no meio do caminho → 400 sem gravar (Review Focus 2); a visão da ficha (`findOne`) devolve as respostas IMAGE sem as fotos removidas.
- [ ] **Step 3:** Rodar os specs — Expected: FAIL.
- [ ] **Step 4:** Implementar. Controller com `FileFieldsInterceptor([{ name: "image", maxCount: 1 }, { name: "thumb", maxCount: 1 }], { limits: { fileSize: 5 * 1024 * 1024 } })`. Job: `@Cron(CronExpression.EVERY_HOUR)` chamando `purgePending(agora − 24 h)`.
- [ ] **Step 5:** `npx vitest run src/modules/anamnesis` e `npx tsc --noEmit && npx eslint src/modules/anamnesis` — Expected: tudo verde.

### Task 6: PDF

**Files:**
- Modify: `src/modules/anamnesis/anamnesis-pdf.service.ts` (carrega as miniaturas das respostas IMAGE da ficha, já sem removidas), `src/modules/anamnesis/anamnesis-pdf-document.ts` (bloco da pergunta e filtro no histórico)
- Test: `src/modules/anamnesis/anamnesis-pdf-document.spec.ts`, `src/modules/anamnesis/anamnesis-pdf.service.spec.ts`

**Interfaces:**
- Consumes: `AnamnesisImageStorage.read(id, "thumb")`; `ImageAnswer`.
- Produces: opção `images?: Map<string, string>` (id → data URL) em `answersOf`; `imageQuestion(question, answer, images)`.

- [ ] **Step 1: Testes:** a pergunta IMAGE vira grupos por data (ordem cronológica, data em negrito) com as miniaturas `width: 99, height: 99` em linhas de 4 e a legenda embaixo; foto sem legenda não deixa texto vazio; foto sem miniatura carregada (arquivo sumiu) é omitida sem quebrar o PDF; o histórico do PDF não traz a pergunta IMAGE; o service só lê miniaturas quando a versão tem pergunta IMAGE.
- [ ] **Step 2:** Rodar — Expected: FAIL.
- [ ] **Step 3:** Implementar. Cantos arredondados: se o pdfmake 0.3 não recortar a imagem, sobrepor um `canvas` com os quatro cantos em branco (raio 6 pt), como o mapa já sobrepõe os pontos (`relativePosition`).
- [ ] **Step 4:** Rodar a suíte inteira do backend — Expected: verde. Gerar um PDF real de uma ficha com 6 fotos e conferir visualmente.

---

## Frontend

### Task 7: Tipos, rótulo, rascunho e resumo

**Files:**
- Modify: `src/types/anamnesis.ts`, `src/components/anamnesis/templates/question-types.ts`, `src/components/anamnesis/records/answer-form.ts`, `src/components/anamnesis/records/answer-format.ts`, `src/components/anamnesis/records/AnamnesisTimeline.tsx`
- Create: `src/components/anamnesis/image-answer/image-answer.ts`
- Test: `src/components/anamnesis/image-answer/image-answer.spec.ts`, `src/components/anamnesis/records/answer-form.spec.ts`, `src/components/anamnesis/records/answer-format.spec.ts`

**Interfaces:**
- Produces:
  - `QuestionType` inclui `"IMAGE"`; rótulo `"Imagem"`.
  - `type AnamnesisImageRef = { id: string; caption?: string; date: string }`
  - `type DraftImage = { id: string; caption: string; date?: string }` (sem `date` = nova)
  - `AnswerDraft.images: DraftImage[]`, `AnswerDraft.savedImages: number`
  - `readImageAnswer(value: unknown): AnamnesisImageRef[] | null`, `groupImagesByDate(images: AnamnesisImageRef[]): { date: string; images: AnamnesisImageRef[] }[]`
  - `parseAnswer` para IMAGE envia `{ images: [{ id, caption? }] }`

- [ ] **Step 1: Testes:** `readImageAnswer` aceita o formato e recusa malformado; `groupImagesByDate` em ordem cronológica; `draftFromValue` preenche `images` e `savedImages`; `parseAnswer` sem fotos é vazio, com legenda só de espaços envia sem `caption`; mais de 20 → erro "Anexe até 20 fotos."; `formatAnswer` IMAGE → `"3 fotos"` / `"1 foto"`; a linha do tempo ignora respostas IMAGE (como o mapa).
- [ ] **Step 2:** `npx vitest run src/components/anamnesis` — Expected: FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Rodar — Expected: PASS; `npx tsc --noEmit` limpo.

### Task 8: Preparar a foto no navegador

**Files:**
- Create: `src/components/anamnesis/image-answer/prepare-image.ts`
- Test: `src/components/anamnesis/image-answer/prepare-image.spec.ts`

**Interfaces:**
- Produces: `fitWithin(width, height, max): { width; height }`, `centerSquare(width, height): { sx; sy; size }`, `prepareAnamnesisImage(file: Blob): Promise<{ image: Blob; thumb: Blob }>` (lança `ImagePrepareError` com `message = "Não foi possível abrir esta imagem. Use JPEG ou PNG."`).

- [ ] **Step 1: Testes** (só as contas puras e o erro): `fitWithin(4000, 3000, 1600)` → `{1600, 1200}`; menor que o limite não amplia; `centerSquare(4000, 3000)` → `{ sx: 500, sy: 0, size: 3000 }`; `prepareAnamnesisImage` com `createImageBitmap` que rejeita → `ImagePrepareError` com a mensagem (Review Focus 4).
- [ ] **Step 2:** Rodar — Expected: FAIL.
- [ ] **Step 3:** Implementar com `createImageBitmap` + `OffscreenCanvas` (ou `<canvas>`), `toBlob("image/jpeg", 0.85)`; miniatura 480 × 480.
- [ ] **Step 4:** Rodar — Expected: PASS.

### Task 9: Serviço, actions e rota da imagem

**Files:**
- Modify: `src/services/anamnesis.service.ts`, `src/app/(admin)/anamnesis-actions.ts`
- Create: `src/app/(admin)/anamnese/imagens/[imageId]/route.ts`
- Test: `src/app/(admin)/anamnesis-actions.spec.ts` (ou o spec existente das actions)

**Interfaces:**
- Produces: `uploadAnamnesisImage(clientId, image: Blob, thumb: Blob): Promise<{ id: string }>`, `getAnamnesisImage(id, variant): Promise<{ bytes; contentType }>` (via `apiFetchBytes`), `removeAnamnesisImage(id, reason)`; actions `uploadAnamnesisImageAction(formData: FormData): Promise<{ ok: true; id } | ActionFailure>` e `removeAnamnesisImageAction(id: string, reason: string): Promise<{ ok: true } | ActionFailure>`; rota `GET /anamnese/imagens/<id>?variant=thumb|full`.

- [ ] **Step 1: Testes:** action de envio recusa sem acesso à anamnese e ids inválidos sem chamar a API; remoção recusa motivo vazio ou > 500 ("Informe o motivo, com até 500 caracteres.") e revalida a página da ficha; a rota devolve 404 JSON para id inválido e repassa `Cache-Control: private, max-age=300` (Review Focus 5).
- [ ] **Step 2:** Rodar — Expected: FAIL.
- [ ] **Step 3:** Implementar seguindo a rota do PDF (`clientes/[id]/anamnese/[fichaId]/pdf/route.ts`).
- [ ] **Step 4:** Rodar — Expected: PASS.

### Task 10: Campo de fotos no formulário

**Files:**
- Create: `src/components/anamnesis/image-answer/ImageAnswerField.tsx`
- Modify: `src/components/anamnesis/records/AnswerField.tsx` (branch IMAGE; recebe `clientId`), `EntryForm.tsx` e `NewAnamnesisForm.tsx` (passam `clientId`), `src/components/shared/CameraCaptureDialog.tsx` (prop `crop?: "square" | "none"`, padrão `"square"`)

**Interfaces:**
- Consumes: Tasks 7–9.
- Produces: `<ImageAnswerField images savedCount clientId idPrefix onChange />`.

- [ ] **Step 1:** Implementar: fotos gravadas em miniatura (só leitura); botões "Tirar foto" (`Camera`, abre o `CameraCaptureDialog` com `crop="none"`) e "Escolher foto" (`ImagePlus`, `<input type="file" accept="image/jpeg,image/png,image/*">`); cada nova mostra miniatura, estado "Enviando…", erro com "Tentar de novo" (`RotateCcw`), campo "Legenda" (`maxLength={200}`) e "Remover" (`Trash2`, só some do rascunho). Botões somem ao chegar a 20. O formulário não registra enquanto houver envio em andamento ("Aguarde o envio das fotos.").
- [ ] **Step 2:** `npx tsc --noEmit && npx eslint src/components` — Expected: limpo.
- [ ] **Step 3:** No navegador (Studio Aurora, modelo de teste com pergunta Imagem): anexar 2 fotos pela galeria e 1 pela câmera (computador), legendas, registrar; um acompanhamento com mais 1 foto. Capturas no computador e em 390 px.

### Task 11: Galeria na ficha e remoção pelo ADMIN

**Files:**
- Create: `src/components/anamnesis/image-answer/ImageGallery.tsx`, `src/components/anamnesis/image-answer/RemoveImageDialog.tsx`
- Modify: `src/components/anamnesis/records/AnswerDisplay.tsx` (branch IMAGE)

**Interfaces:**
- Consumes: `groupImagesByDate`, rota da Task 9, `removeAnamnesisImageAction`.
- Produces: `<ImageGallery images canRemove />`.

- [ ] **Step 1:** Implementar: grupos por data; miniaturas `size-28 rounded-control object-cover` com a legenda embaixo (quebra na largura da miniatura); clicar abre `Dialog` com a foto inteira (`rounded-control`, `max-h-[70vh] object-contain`), a legenda e a data; ADMIN vê "Remover foto" (`Trash2`, `destructive`) que abre o `RemoveImageDialog` (campo "Motivo" obrigatório, `Textarea`, contador até 500, botão "Removendo…") e, no sucesso, aviso "Foto removida." e `router.refresh()`.
- [ ] **Step 2:** `npx tsc --noEmit && npx eslint src/components && npx vitest run` — Expected: verde.
- [ ] **Step 3:** No navegador: galeria na Situação atual, foto grande, remoção com motivo, a foto some da tela e do PDF, e a Auditoria mostra a remoção. Capturas no computador e em 390 px, claro e escuro.

### Task 12: Verificação final e documentação

- [ ] **Step 1:** Suítes completas, `tsc` e `eslint` nos dois projetos — Expected: verdes.
- [ ] **Step 2:** Propor ao usuário o texto de `../backend/docs/business-rules/anamnese.md`, `docs/screens/anamnese.md` e da skill `orari-ui` (galeria, câmera, remoção, ícones `Camera` e `ImagePlus`); aplicar só após o OK.
- [ ] **Step 3:** Pedir ao usuário o OK para os commits (um por projeto) e o push.
