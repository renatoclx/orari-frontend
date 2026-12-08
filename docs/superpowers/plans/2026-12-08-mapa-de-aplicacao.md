# Mapa de aplicação — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Um tipo novo de pergunta da anamnese, `APPLICATION_MAP`, em que o profissional marca pontos de aplicação numa imagem fixa do rosto (região, dose, unidade, via, cor), com a resposta guardada, exibida e impressa como as demais.

**Architecture:** O backend ganha o valor no enum, a validação da resposta (`{ points: [...] }`) e o bloco do PDF (imagem + círculos + tabela). O frontend ganha funções puras do mapa (posição, dose, totais), o tipo no formulário de respostas e dois componentes: `ApplicationMap` (edição e leitura) e `ApplicationPointDialog`. A resposta segue o caminho das outras (JSON criptografado, registro inicial e acompanhamentos), sem rota nova.

**Tech Stack:** Backend NestJS + Prisma 7 + pdfmake 0.3 + vitest. Frontend Next.js 16 (App Router) + shadcn/ui + Tailwind + vitest.

**Spec:** `docs/superpowers/specs/2026-12-08-mapa-de-aplicacao-design.md` (frontend). Backend em `../backend`.

## Global Constraints

- Valor do enum: `APPLICATION_MAP`; rótulo na tela: **"Mapa de aplicação"**.
- Resposta: `{ "points": [{ x, y, region, dose, unit, via, color }] }`, sem outras chaves (no objeto nem nos pontos).
- `x`, `y`: 0 a 100 (% da imagem), arredondados a 2 casas no servidor.
- `region`: sem espaços nas pontas, 1 a 100 caracteres.
- `dose`: > 0, até 9.999, até 2 casas.
- `unit`: `"U"` ou `"ml"`; padrão **U**.
- `via`: `"ID"`, `"SC"` ou `"IM"`.
- `color`: uma das 10 cores do `ColorField`, em maiúsculas: `#EF4444 #F97316 #F59E0B #22C55E #14B8A6 #22D3EE #2563EB #8B5CF6 #EC4899 #71717A`. Padrão **`#2563EB`**.
- De 1 a **100** pontos. Pergunta obrigatória = pelo menos um ponto.
- Ponto novo começa com a **cor e a unidade do último** ponto (sem pontos: Azul e U).
- Total por unidade, nunca somando U com ml: `"21 U"`, `"1,5 ml"`, `"21 U · 1,5 ml"`; números em pt-BR.
- Ponto **sem número**: círculo de 16 px na cor do ponto, borda branca de 2 px, halo da cor a 28%.
- Diálogo: Região (texto livre), Dose + Unidade, Via, Cor; Remover só ao alterar. Visual dos diálogos do Orari (`components/ui/dialog`).
- Imagem: `mapa-rosto.jpg`, **428 × 553**, igual no frontend (`public/anamnesis/`) e no backend (`assets/anamnesis/`). Fonte: `/tmp/claude-1000/s/785584065559/scratchpad/mapa-facial/rosto2.jpg`.
- Textos da interface em pt-BR, para leigos; comentários curtos de "por quê" em pt-BR no código novo.
- **Commits só com o OK do usuário** (ver memória `feedback_no_commit_without_ok`); commitar só os arquivos da tarefa, pelo nome, nunca `git add -A`. Conferir `git status` e a branch antes de trocar de branch.
- Backend: não iniciar uma segunda instância nem a suíte e2e inteira (cron em dobro). Pedir ao usuário que reinicie o `npm run start:dev` após a migração.
- Documentação só depois da confirmação do usuário (Task 7).

## Review Focus

1. **Ponto fora do lugar**: o contêiner dos pontos precisa ter exatamente o tamanho da imagem (sem padding nem `object-fit` que deixe faixa vazia); uma faixa desloca todos os pontos. Coberto por `pointFromClick` (Task 3) e pela verificação no navegador (Task 5).
2. **Dose digitada no jeito brasileiro**: "1,5" é 1,5; "1.5" também; "0", "", "10000", "1,555" e "abc" são recusados. Teste em `parseDose` (Task 3).
3. **Acompanhamento sem mudança no mapa** não envia a resposta; qualquer mudança (um ponto movido, a cor, a ordem) envia o mapa inteiro. Teste em `changedAnswers` (Task 4).
4. **Resposta adulterada** (chave extra, cor fora da paleta, `NaN`, `x` = 100,0001, 101 pontos, região só com espaços) é 400 citando o ponto. Testes em `validateApplicationMap` (Task 1).
5. **Mapa com as duas unidades** mostra o total separado na tela e no PDF. Testes em `doseTotals` (Task 3) e `applicationMapTotal` (Task 2).

---

## Backend (`../backend`)

Antes da Task 1: `git status` limpo, `git switch main && git pull`, `git switch -c feature/mapa-de-aplicacao`.

### Task 1: Tipo no banco e validação da resposta

**Files:**
- Modify: `prisma/schema.prisma` (enum `AnamnesisQuestionType`, depois de `SCALE`)
- Create: `prisma/migrations/20261208120000_application_map/migration.sql`
- Modify: `src/modules/anamnesis/anamnesis-answer-rules.ts`
- Test: `src/modules/anamnesis/anamnesis-answer-rules.spec.ts`

**Interfaces:**
- Produces (exportados de `anamnesis-answer-rules.ts`):
  - `APPLICATION_MAP_COLORS: readonly string[]` (as 10 cores, maiúsculas)
  - `MAX_APPLICATION_POINTS = 100`
  - `type ApplicationPoint = { x: number; y: number; region: string; dose: number; unit: "U" | "ml"; via: "ID" | "SC" | "IM"; color: string }`
  - `type ApplicationMapAnswer = { points: ApplicationPoint[] }`
  - `AnswerValue` passa a incluir `ApplicationMapAnswer`.

- [ ] **Step 1: Write the failing tests** (no `describe("validateAnswerValue")`, com `question({ type: "APPLICATION_MAP" })`):

```ts
const point = { x: 41.256, y: 33.8, region: " Corrugador E ", dose: 6, unit: "U", via: "IM", color: "#EF4444" };

it("mapa de aplicação: aceita os pontos, arredonda a posição e limpa a região", () => {
  expect(validateAnswerValue(question({ type: "APPLICATION_MAP" }), { points: [point] }))
    .toEqual({ points: [{ ...point, x: 41.26, region: "Corrugador E" }] });
});

it.each([
  ["sem pontos", { points: [] }, "informe ao menos um ponto"],
  ["lista solta", [point], 'informe { "points": [...] }'],
  ["chave extra no objeto", { points: [point], figure: "x" }, 'informe { "points": [...] }'],
  ["chave extra no ponto", { points: [{ ...point, note: "a" }] }, "ponto 1"],
  ["x fora de 0 a 100", { points: [{ ...point, x: 100.01 }] }, "ponto 1: posição inválida"],
  ["y não numérico", { points: [{ ...point, y: Number.NaN }] }, "ponto 1: posição inválida"],
  ["região vazia", { points: [{ ...point, region: "   " }] }, "ponto 1: informe a região"],
  ["região longa", { points: [{ ...point, region: "a".repeat(101) }] }, "ponto 1: a região aceita até 100 caracteres"],
  ["dose zero", { points: [{ ...point, dose: 0 }] }, "ponto 1: informe a dose"],
  ["dose acima do limite", { points: [{ ...point, dose: 10000 }] }, "ponto 1: informe a dose"],
  ["dose com 3 casas", { points: [{ ...point, dose: 1.555 }] }, "ponto 1: informe a dose"],
  ["unidade inválida", { points: [{ ...point, unit: "mg" }] }, "ponto 1: unidade"],
  ["via inválida", { points: [{ ...point, via: "IV" }] }, "ponto 1: via"],
  ["cor fora da paleta", { points: [{ ...point, color: "#000000" }] }, "ponto 1: cor"],
])("mapa de aplicação: recusa %s", (_, value, reason) => {
  expect(messageOf(() => validateAnswerValue(question({ type: "APPLICATION_MAP", label: "Pontos" }), value)))
    .toContain(reason);
});

it("mapa de aplicação: recusa mais de 100 pontos", () => {
  const points = Array.from({ length: 101 }, () => point);
  expect(messageOf(() => validateAnswerValue(question({ type: "APPLICATION_MAP" }), { points })))
    .toContain("até 100 pontos");
});

it("mapa de aplicação: aceita a cor em minúsculas e guarda em maiúsculas", () => {
  const result = validateAnswerValue(question({ type: "APPLICATION_MAP" }), { points: [{ ...point, color: "#ef4444" }] });
  expect((result as { points: { color: string }[] }).points[0].color).toBe("#EF4444");
});
```

- [ ] **Step 2: Run** `npx vitest run src/modules/anamnesis/anamnesis-answer-rules.spec.ts` — Expected: FAIL (o tipo não existe / caso não tratado).

- [ ] **Step 3: Schema e migração.** `APPLICATION_MAP` no enum; `migration.sql` = `ALTER TYPE "AnamnesisQuestionType" ADD VALUE 'APPLICATION_MAP';`. Aplicar com `npx prisma migrate deploy` e `npx prisma generate`.

- [ ] **Step 4: Implement `validateApplicationMap(value: unknown, fail: (reason: string) => never): ApplicationMapAnswer`** e o `case AnamnesisQuestionType.APPLICATION_MAP` no `switch`. Mensagens (o prefixo `Resposta da pergunta "X": ` vem do `fail`): objeto inválido `informe { "points": [...] }`; vazio `informe ao menos um ponto`; excesso `informe até 100 pontos`; por ponto, `ponto N: …` (N a partir de 1): `posição inválida`, `informe a região`, `a região aceita até 100 caracteres`, `informe a dose (maior que zero, até 9.999, com até 2 casas)`, `unidade deve ser U ou ml`, `via deve ser ID, SC ou IM`, `cor fora da paleta`, chave extra `campo não aceito`. Duas casas da dose: `Math.round(dose * 100) === dose * 100` com tolerância de ponto flutuante (`Math.abs(dose * 100 - Math.round(dose * 100)) < 1e-9`).

- [ ] **Step 5: Run** o spec — Expected: PASS. Depois `npx vitest run src/modules/anamnesis` e `npx tsc --noEmit` — sem falhas. As regras da pergunta (`anamnesis-question-rules.ts`) já tratam tipo sem opções e sem detalhe: não mudam.

- [ ] **Step 6: Commit** (com o OK do usuário): `feat(anamnese): tipo de pergunta mapa de aplicação`.

### Task 2: Mapa no PDF

**Files:**
- Create: `assets/anamnesis/mapa-rosto.jpg` (cópia de `rosto2.jpg`, 428 × 553)
- Modify: `src/modules/anamnesis/anamnesis-pdf-format.ts` (+ spec)
- Modify: `src/modules/anamnesis/anamnesis-pdf-document.ts` (+ spec)
- Modify: `src/modules/anamnesis/anamnesis-pdf.service.ts` (+ spec)

**Interfaces:**
- Consumes: `ApplicationPoint`, `ApplicationMapAnswer` (Task 1).
- Produces:
  - `formatDose(point: Pick<ApplicationPoint, "dose" | "unit">): string` → `"6 U"`, `"1,5 ml"`
  - `applicationMapTotal(points: ApplicationPoint[]): string` → `"21 U"`, `"21 U · 1,5 ml"` (U antes de ml)
  - `AnamnesisPdfInput.applicationMapImage: string` (data URL JPEG)
  - `APPLICATION_MAP_IMAGE_SIZE = { width: 428, height: 553 }` em `anamnesis-pdf-document.ts`

- [ ] **Step 1: Failing tests.** Em `anamnesis-pdf-format.spec.ts`: `formatDose({dose: 6, unit: "U"})` = `"6 U"`; `formatDose({dose: 1.5, unit: "ml"})` = `"1,5 ml"`; `applicationMapTotal` com 4 U + 6 U + 1,5 ml = `"10 U · 1,5 ml"`, só ml = `"1,5 ml"`; `formatAnswer({type: "APPLICATION_MAP", detailLabel: null}, {points:[p1,p2]})` = `"2 pontos · 10 U"` (1 ponto: `"1 ponto · 6 U"`). Em `anamnesis-pdf-document.spec.ts`, uma ficha com uma pergunta `APPLICATION_MAP` respondida com 2 pontos (x 50, y 25 e x 10, y 80): o bloco da resposta é `unbreakable`, tem `{ image: <applicationMapImage>, width: 200 }`, um `canvas` com 2 `ellipse` em `x = 200 * x/100`, `y = H * y/100` (H = `200 * 553 / 428`, arredondado a 2 casas) e `color` do ponto, e uma tabela com as linhas `["Corrugador E", "6 U", "IM"]` e a linha `Dose total` com `applicationMapTotal`. Em `anamnesis-pdf.service.spec.ts`: o `buildAnamnesisPdf` recebe `applicationMapImage` começando com `data:image/jpeg;base64,`.

- [ ] **Step 2: Run** os três specs — Expected: FAIL.

- [ ] **Step 3: Implement.**
  - `formatDose` e `applicationMapTotal` com `toLocaleString("pt-BR", { maximumFractionDigits: 2 })`; `formatAnswer` ganha o caso do mapa (resumo `N ponto(s) · total`).
  - Em `answersOf`, quando `question.type === "APPLICATION_MAP"` e há resposta, o `stack` da pergunta usa `applicationMapBlock(points, image)`: `columns` com a imagem (largura 200) e, por cima dela, o `canvas` dos círculos (raio 5, borda branca 1,5) posicionado com `relativePosition: { x: 0, y: -H }` logo depois da imagem; ao lado, a tabela `Região | Dose | Via` (cabeçalho em `Jakarta`) e o total. O bloco inteiro é `unbreakable: true` (o limite de caracteres de `KEEP_TOGETHER_MAX_CHARS` não se aplica). `answersOf` e `historySection` recebem a imagem do `input`.
  - No service, ler `assets/anamnesis/mapa-rosto.jpg` a partir de `process.cwd()` (como `TITLE_FONTS_DIR`), uma vez (cache em memória do módulo), e passar como data URL. O `Dockerfile` já copia a raiz (`COPY . .`).

- [ ] **Step 4: Run** os specs — Expected: PASS. Depois `npx vitest run src/modules/anamnesis` e `npx tsc --noEmit`.

- [ ] **Step 5: Verificação visual.** Script em scratchpad que monta uma definição com `buildAnamnesisPdf` (ficha falsa com o mapa) e grava o PDF com `pdfmake`; converter a página com `pdftoppm -png` e olhar: os círculos sobre os músculos certos e a tabela ao lado, sem cortar entre páginas.

- [ ] **Step 6: Commit** (com o OK): `feat(anamnese): mapa de aplicação no PDF da ficha`.

---

## Frontend (este repositório, branch `feature/mapa-de-aplicacao`)

### Task 3: Tipos, paleta e funções do mapa

**Files:**
- Modify: `src/types/anamnesis.ts` (`QuestionType` + `"APPLICATION_MAP"`; tipos do ponto)
- Create: `src/utils/color-palette.ts` (+ usar em `src/components/shared/ColorField.tsx`)
- Create: `src/components/anamnesis/application-map/application-map.ts`
- Test: `src/components/anamnesis/application-map/application-map.spec.ts`
- Create: `public/anamnesis/mapa-rosto.jpg` (cópia de `rosto2.jpg`)

**Interfaces:**
- Produces:
  - `types/anamnesis.ts`: `type DoseUnit = "U" | "ml"`, `type ApplicationVia = "ID" | "SC" | "IM"`, `type ApplicationPoint = { x: number; y: number; region: string; dose: number; unit: DoseUnit; via: ApplicationVia; color: string }`
  - `utils/color-palette.ts`: `COLOR_PALETTE: readonly { value: string; label: string }[]` (as 10 do `ColorField`, mesmos rótulos)
  - `application-map.ts`:
    - `APPLICATION_MAP_IMAGE = { src: "/anamnesis/mapa-rosto.jpg", width: 428, height: 553 }`
    - `DEFAULT_POINT_COLOR = "#2563EB"`, `MAX_APPLICATION_POINTS = 100`
    - `pointFromClick(rect: { left: number; top: number; width: number; height: number }, clientX: number, clientY: number): { x: number; y: number }`
    - `parseDose(text: string): number | null`
    - `formatDose(point: Pick<ApplicationPoint, "dose" | "unit">): string`
    - `doseTotals(points: ApplicationPoint[]): string`
    - `nextPointDefaults(points: ApplicationPoint[]): { color: string; unit: DoseUnit }`
    - `readApplicationMap(value: unknown): ApplicationPoint[] | null` (guarda de formato para exibir; `null` se não for `{ points: [...] }` válido)

- [ ] **Step 1: Failing tests** em `application-map.spec.ts`:

```ts
it("pointFromClick: posição em % da imagem, 2 casas, presa entre 0 e 100", () => {
  const rect = { left: 100, top: 50, width: 400, height: 517 };
  expect(pointFromClick(rect, 300, 50 + 517 / 4)).toEqual({ x: 50, y: 25 });
  expect(pointFromClick(rect, 133.333, 50)).toEqual({ x: 8.33, y: 0 });
  expect(pointFromClick(rect, 90, 600)).toEqual({ x: 0, y: 100 });
});

it("parseDose: aceita vírgula ou ponto, recusa zero, excesso e 3 casas", () => {
  expect(parseDose("1,5")).toBe(1.5);
  expect(parseDose(" 6 ")).toBe(6);
  expect(parseDose("1.5")).toBe(1.5);
  for (const bad of ["", "0", "-2", "10000", "1,555", "abc"]) expect(parseDose(bad)).toBeNull();
});

it("doseTotals: separa por unidade, U antes de ml", () => {
  const p = (dose: number, unit: "U" | "ml") => ({ x: 0, y: 0, region: "r", dose, unit, via: "IM" as const, color: "#2563EB" });
  expect(doseTotals([p(4, "U"), p(6, "U")])).toBe("10 U");
  expect(doseTotals([p(1.5, "ml"), p(4, "U")])).toBe("4 U · 1,5 ml");
  expect(doseTotals([])).toBe("");
});

it("nextPointDefaults: herda cor e unidade do último ponto", () => {
  expect(nextPointDefaults([])).toEqual({ color: "#2563EB", unit: "U" });
  expect(nextPointDefaults([{ x: 1, y: 1, region: "a", dose: 1, unit: "ml", via: "SC", color: "#EF4444" }]))
    .toEqual({ color: "#EF4444", unit: "ml" });
});

it("readApplicationMap: devolve os pontos ou null", () => {
  const point = { x: 1, y: 2, region: "a", dose: 1, unit: "U", via: "IM", color: "#2563EB" };
  expect(readApplicationMap({ points: [point] })).toEqual([point]);
  expect(readApplicationMap([point])).toBeNull();
  expect(readApplicationMap({ points: [{ ...point, dose: "1" }] })).toBeNull();
});
```

- [ ] **Step 2: Run** `npx vitest run src/components/anamnesis/application-map` — Expected: FAIL.
- [ ] **Step 3: Implement** as funções; `COLOR_PALETTE` em `utils/color-palette.ts` e o `ColorField` passa a importá-la (sem mudar comportamento).
- [ ] **Step 4: Run** — Expected: PASS; `npx tsc --noEmit` limpo (o `Record<QuestionType, …>` de `question-types.ts` vai exigir o rótulo: `APPLICATION_MAP: "Mapa de aplicação"`, último da lista).
- [ ] **Step 5: Commit** (com o OK): `feat(anamnese): tipo e funções do mapa de aplicação`.

### Task 4: Resposta no formulário e no resumo em texto

**Files:**
- Modify: `src/components/anamnesis/records/answer-form.ts` (+ spec)
- Modify: `src/components/anamnesis/records/answer-format.ts` (+ spec)

**Interfaces:**
- Consumes: `ApplicationPoint`, `readApplicationMap`, `doseTotals`, `MAX_APPLICATION_POINTS` (Task 3).
- Produces: `AnswerDraft.points: ApplicationPoint[]` (vazio em `emptyDraft()`).

- [ ] **Step 1: Failing tests.**
  - `draftFromValue({ type: "APPLICATION_MAP" }, { points: [p] }).points` = `[p]`; valor malformado → `[]`.
  - `parseAnswer` do mapa: sem pontos → `{ kind: "empty" }`; com pontos → `{ kind: "value", value: { points } }`; 101 pontos → erro `"Use no máximo 100 pontos."`.
  - `changedAnswers`: mapa igual ao atual → não envia; um ponto com outra cor → envia `{ points }` inteiro.
  - `buildNewAnswers`: pergunta obrigatória do mapa sem pontos → erro da pergunta (o mesmo das demais obrigatórias).
  - `formatAnswer({ type: "APPLICATION_MAP" }, { points: [p1, p2] })` = `"2 pontos · 10 U"`; 1 ponto → `"1 ponto · 6 U"`; malformado → `null`.
- [ ] **Step 2: Run** os dois specs — Expected: FAIL.
- [ ] **Step 3: Implement** os casos `APPLICATION_MAP` em `draftFromValue`, `parseAnswer` e `formatAnswer`. O `sameValue` atual já compara listas de objetos: não muda.
- [ ] **Step 4: Run** — Expected: PASS; `npx vitest run src/components/anamnesis` sem falhas.
- [ ] **Step 5: Commit** (com o OK): `feat(anamnese): resposta do mapa de aplicação no formulário`.

### Task 5: Componentes do mapa e ligação nas telas

**Files:**
- Create: `src/components/anamnesis/application-map/ApplicationMap.tsx`
- Create: `src/components/anamnesis/application-map/ApplicationPointDialog.tsx`
- Modify: `src/components/anamnesis/records/AnswerField.tsx` (modo edição)
- Modify: `src/components/anamnesis/records/CurrentAnswers.tsx` e `AnamnesisTimeline.tsx` (modo leitura)

**Interfaces:**
- Consumes: Tasks 3 e 4.
- Produces:
  - `ApplicationMap({ points, onChange?, readOnly?, idPrefix }: { points: ApplicationPoint[]; onChange?: (points: ApplicationPoint[]) => void; readOnly?: boolean; idPrefix: string })`
  - `ApplicationPointDialog({ open, point, defaults, onSave, onRemove, onOpenChange })`: `point` nulo = "Novo ponto"; `defaults: { color; unit }` de `nextPointDefaults`; `onSave(values: Omit<ApplicationPoint, "x" | "y">)`.

- [ ] **Step 1: `ApplicationPointDialog`** com `Dialog` do Orari (`sm:max-w-sm`), `FormField` e `Input`:
  - **Região** * (texto, `maxLength` 100);
  - **Dose** * (`inputMode="decimal"`, validada com `parseDose`) e, ao lado, **Unidade** em dois botões de escolha `U` | `ml`;
  - **Via** * em três botões `ID` | `SC` | `IM` (`aria-pressed`, como o `ToggleButton` do `AnswerField`);
  - **Cor do ponto**: círculos de `COLOR_PALETTE` com ✓ (mesmo visual do `ColorField`, sem "Remover cor").
  - Erros: `"Informe a região."`, `"Informe a dose (maior que zero, até 9.999, com até 2 casas)."`, `"Escolha a via."`.
  - Rodapé: Remover (`Trash2`, `variant="ghost"`, texto `text-destructive`, só ao alterar), Cancelar (`X`), Salvar (`Save`). Títulos "Novo ponto" / "Alterar ponto"; descrição "Informe a região e a dosagem aplicada neste ponto.".
  - O Enter dentro do diálogo salva o ponto e não envia o formulário da ficha (o diálogo tem o seu próprio `<form>`, que fica fora do da ficha pelo portal).
- [ ] **Step 2: `ApplicationMap`** (Versão B do protótipo):
  - contêiner `relative` do tamanho exato da imagem (`next/image` com `width`/`height` de `APPLICATION_MAP_IMAGE`, `className="h-auto w-full"`, sem padding);
  - pontos como `<button type="button">` com `left`/`top` em %, `aria-label` "Região: dose, via. Alterar", estilo da Global Constraints; cor por variável CSS (`style={{ "--c": color }}`), por ser dado do cliente;
  - na edição, clique no contêiner → `pointFromClick` + diálogo; clique no ponto → diálogo de alterar (`stopPropagation`); com 100 pontos, o clique não abre o diálogo e mostra `toast` "O mapa aceita até 100 pontos.";
  - tabela ao lado (`lg:grid-cols-[minmax(0,520px)_minmax(0,1fr)]`, abaixo da imagem no celular): cabeçalho Região | Dose | Via, linhas com a bolinha da cor, a dose (`formatDose`, `tabular-nums`, à direita) e a via num selo; rodapé "Dose total" com `doseTotals`; vazio "Nenhum ponto ainda. Clique no rosto para marcar." (na leitura: só a tabela, sem esse texto);
  - passar o mouse numa linha destaca o ponto (escala 1,35) e vice-versa;
  - `readOnly`: sem clique de criação nem diálogo; imagem até 320 px.
- [ ] **Step 3: Ligar.** `AnswerField`: `question.type === "APPLICATION_MAP"` → `<ApplicationMap points={value.points} onChange={(points) => set({ points })} idPrefix={id} />`. `CurrentAnswers` e `AnamnesisTimeline`: para esse tipo, `readApplicationMap(value)` → `<ApplicationMap readOnly …/>` (malformado → `EmptyValue`); os demais tipos seguem com `formatAnswer`.
- [ ] **Step 4: Verificação.** `npx tsc --noEmit`, `npx eslint` nos arquivos tocados, `npx vitest run` (suíte inteira). No navegador (dev server; backend reiniciado pelo usuário), no Studio Aurora: criar um modelo com a pergunta "Mapa de aplicação", abrir uma ficha, marcar 3 pontos (um em ml), salvar; conferir a ficha, um acompanhamento alterando a cor de um ponto (o histórico mostra o mapa novo, a ficha inicial o antigo) e o PDF. Capturas de tela no computador e com 390 px de largura.
- [ ] **Step 5: Commit** (com o OK): `feat(anamnese): mapa de aplicação na ficha`.

### Task 6: Revisão final

- [ ] Revisão de toda a mudança (os dois repositórios) por um revisor novo (`superpowers:requesting-code-review`), com este plano, o spec e a Review Focus. Correções Critical/Important com teste RED→GREEN; Minor anotadas.

### Task 7: Documentação (só com a confirmação do usuário)

- [ ] Propor o texto e aplicar após o OK:
  - backend `docs/business-rules/anamnese.md`: o tipo na lista de tipos, o formato da resposta, os limites, "obrigatória = um ponto", o mapa no PDF e a frase "Não há perguntas condicionais, anexos nem imagens nesta versão" ajustada;
  - frontend `docs/screens/` da anamnese (editor de modelos e ficha);
  - skill `orari-ui`: padrão do mapa (ponto sem número, tabela ao lado, diálogo do ponto);
  - manual (Ajuda): só se o usuário pedir.
- [ ] Lembrete ao usuário: a imagem definitiva (licenciada, alta resolução, **mesmo enquadramento**) precisa substituir `mapa-rosto.jpg` nos dois projetos **antes** do uso real.
