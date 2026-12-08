# Mapa de aplicação (anamnese) — design

Data: 2026-12-08 · Projetos: backend (NestJS + Prisma) e frontend (Next.js).
Protótipo aprovado (Versão B): `scratchpad/mapa-facial/mapa-de-aplicacao.html`
(fora do repositório).

## Intenção

Uma esteticista, cliente nova, registra no papel a **dosagem das aplicações
faciais** (toxina botulínica): numa ilustração do rosto com a musculatura, ela
marca os pontos e anota, para cada um, a dose e a via. Ela quer isso no Orari,
dentro do histórico do cliente, e o pedido abre a porta para captar clientes da
área de estética avançada.

O registro faz parte da **anamnese**: é uma pergunta a mais da ficha, de um tipo
novo, e não um módulo à parte.

## Objetivos

- Um tipo novo de pergunta, **Mapa de aplicação**, que o ADMIN põe no modelo de
  ficha como qualquer outra pergunta.
- Ao responder, a imagem fixa do rosto é **clicável**: o clique marca um ponto
  naquele lugar e abre um diálogo com **Região**, **Dose**, **Unidade**,
  **Via** e **Cor**.
- Ao lado da imagem, a **tabela dos pontos** (Região, Dose, Via) com a **dose
  total** no rodapé, como na Versão B do protótipo.
- No **acompanhamento** (retoque), o mapa abre com os pontos atuais; ela altera,
  acrescenta ou remove pontos, e o mapa inteiro vira a resposta nova daquele
  registro. Os registros anteriores guardam o mapa como estava.
- A ficha, o histórico e o **PDF** mostram o mapa (imagem com os pontos e a
  tabela).

## Fora do escopo (agora)

- Outras figuras (perfil, corpo): a imagem é **uma só, fixa**. Se aparecer a
  demanda, a pergunta ganha um campo "figura" depois.
- Produto, lote e validade do topo da ficha de papel, as perguntas de
  contraindicação e a assinatura: já podem ser perguntas comuns do modelo
  (texto, sim ou não), sem nada novo.
- Mapa no app do profissional (a anamnese só existe no painel).
- Upload de imagem pela clínica.

## O que não pode acontecer (anti-objetivos)

- **O ponto sair do lugar**: a posição é guardada em porcentagem da imagem e
  precisa cair no mesmo músculo no computador, no celular e no PDF.
- **Número em cima do ponto**: os pontos são só destacados (cor), sem número,
  porque um número no rosto se confunde com a quantidade aplicada (decisão do
  usuário).
- O dado de saúde sair da proteção da anamnese (criptografia, auditoria,
  acesso restrito).
- Somar U com ml no total.

## Caminhos considerados

1. **Tipo novo de pergunta da anamnese (escolhido).** Reaproveita o modelo de
   ficha, as versões, o registro inicial e os acompanhamentos, a criptografia,
   a auditoria, o acesso e o PDF. A resposta é um JSON como as outras.
2. Módulo próprio ("Aplicações"), com tabelas e tela próprias: duplicaria tudo
   o que a anamnese já resolve (histórico, criptografia, auditoria, PDF) e
   separaria o mapa da ficha que o cliente assina.
3. Item de menu de teste que grava dados, migrado depois para a anamnese
   (ideia inicial do usuário): o protótipo sem gravação já cumpriu o papel de
   teste, e gravar fora da anamnese deixaria dado de saúde sem a proteção dela.

## Regras (decididas com o usuário)

- **Imagem fixa**: a ilustração do rosto de frente com a musculatura que o
  usuário enviou (`rosto2`). Igual para todas as clínicas.
- **Ponto sem número**, destacado pela cor (círculo com borda branca e halo).
- **Diálogo**: Região é **texto livre** (sem lista de músculos); Dose; Via
  **ID, SC ou IM**; **Cor** do ponto. Visual dos diálogos do Orari.
- **Unidade em cada ponto**: **U** ou **ml**. Toxina se mede em U, por isso
  **U é o padrão**.
- **Versão B**: tabela dos pontos ao lado da imagem; passar o mouse numa linha
  destaca o ponto; clicar numa linha ou num ponto abre o diálogo para alterar
  ou remover.
- **Retoque**: altera o mapa e registra como um novo item (acompanhamento),
  sem "mapa novo".

## Escolhas minhas (o usuário pode corrigir)

- **Cor**: a paleta do `ColorField` do Orari (10 cores). O ponto sempre tem
  cor; o primeiro começa em Azul (`#2563EB`) e cada ponto novo começa com a cor
  do último marcado.
- **Unidade do ponto novo**: começa com a do último ponto marcado (U no
  primeiro), pelo mesmo motivo da cor (vários pontos seguidos do mesmo
  produto).
- **Dose total por unidade**: "21 U", ou "21 U · 1,5 ml" quando há as duas.
- **Pergunta obrigatória** = pelo menos **um ponto**. Um mapa sem pontos não é
  resposta (como a escolha múltipla sem opção).
- **Remover todos os pontos no acompanhamento** não é possível, como hoje não
  dá para apagar uma resposta já dada; corrige-se alterando os pontos.
- **Limites**: até **100 pontos** por mapa; região até **100** caracteres; dose
  maior que zero, até **9.999**, com até **2 casas**.
- **Ordem dos pontos** = a ordem em que foram marcados (a tabela segue a mesma).
- **No celular** (painel é de computador; celular só adaptação): a tabela vai
  para baixo da imagem; tocar num ponto abre o diálogo.
- Cada clínica decide se usa: o tipo aparece para todos os modelos, sem
  liberação por plano (a anamnese já tem o seu acesso).

## Resposta (formato guardado)

O valor da resposta, em JSON criptografado como as demais:

```json
{
  "points": [
    {
      "x": 41.25,
      "y": 33.8,
      "region": "Corrugador E",
      "dose": 6,
      "unit": "U",
      "via": "IM",
      "color": "#EF4444"
    }
  ]
}
```

- `x` e `y`: porcentagem da largura e da altura **da imagem**, de 0 a 100, com
  até 2 casas (o servidor arredonda).
- `region`: texto sem espaços nas pontas, de 1 a 100 caracteres.
- `dose`: número maior que zero, até 9.999, com até 2 casas.
- `unit`: `"U"` ou `"ml"`.
- `via`: `"ID"`, `"SC"` ou `"IM"`.
- `color`: uma das 10 cores da paleta (hexadecimal em maiúsculas).
- Nenhuma outra chave, no objeto nem nos pontos (400, como no sim ou não).
- O objeto `{ points }` (e não a lista solta) deixa espaço para a figura, se
  um dia houver mais de uma.

## Backend

- **Banco**: valor novo `APPLICATION_MAP` no enum `AnamnesisQuestionType`.
  Migração só com o `ALTER TYPE ... ADD VALUE`.
- **Pergunta** (`anamnesis-question-rules`): como Número e Data, **sem opções e
  sem detalhe**; texto de ajuda permitido.
- **Resposta** (`anamnesis-answer-rules`): `validateApplicationMap`, com as
  regras da seção anterior; mensagem de erro no padrão "Resposta da pergunta
  "X": …" e citando o ponto ("ponto 3: informe a região").
- **Atualizar a ficha para a versão nova**: já leva a resposta quando o texto e
  o tipo são iguais; nada muda.
- **PDF** (`anamnesis-pdf-*`): a resposta vira um bloco que não se divide entre
  páginas: a imagem (largura fixa, ~200 pt) com os pontos desenhados por cima
  (círculos da cor do ponto, na posição em %) e, ao lado ou abaixo, a tabela
  Região | Dose | Via, com o total por unidade. Vale na ficha (registro
  inicial) e no histórico (quando o acompanhamento alterou o mapa). A imagem
  fica em `assets/anamnesis/` do backend.
- **Testes**: validação (formatos certos e cada recusa), formatação do total e
  montagem do bloco do PDF.

## Frontend

- **Tipo**: `APPLICATION_MAP` em `types/anamnesis.ts` e "Mapa de aplicação" em
  `question-types.ts` (sem opções no editor de modelos).
- **Componente do mapa** (`ApplicationMap`, em `components/anamnesis/`): a
  imagem com os pontos e a tabela, nos dois modos:
  - **edição** (registro inicial e acompanhamento): clique marca, diálogo
    (`ApplicationPointDialog`: Região, Dose + Unidade, Via, Cor, Remover ao
    alterar), passar o mouse na linha destaca o ponto;
  - **leitura** (ficha atual e histórico): imagem e tabela sem clique de
    edição, mais compacta.
  - Os pontos em % da imagem: `left`/`top` em porcentagem dentro de um
    contêiner `relative` com a imagem (`next/image`, com largura e altura da
    imagem para não "pular").
- **Formulário**: `AnswerDraft` ganha `points`; `draftFromValue`,
  `parseAnswer`/validação e `changedAnswers` tratam o tipo (o mapa igual ao
  atual não é enviado no acompanhamento).
- **Exibição**: `CurrentAnswers` e `AnamnesisTimeline` usam o componente em
  modo leitura; `formatAnswer` devolve um resumo em texto ("5 pontos · 21 U")
  para onde só cabe texto.
- **Cores** da paleta: as mesmas do `ColorField` (dado do cliente, não token da
  interface), num lugar só para o mapa e o `ColorField` usarem.
- A imagem fica em `public/` do frontend (a mesma do backend).

## Imagem

- O arquivo atual tem **612 × 612** (o desenho, 428 × 553): serve para
  desenvolver, mas fica levemente borrado ampliado e no PDF.
- **Antes de liberar para as clínicas**, é preciso a **licença** da ilustração
  (parece de banco de imagens) e o arquivo em alta resolução ou vetor.
- **A troca precisa manter o mesmo enquadramento** (mesmo corte e proporção):
  os pontos guardados estão em % da imagem, e outra ilustração os deixaria fora
  do lugar. Por isso a imagem definitiva deve entrar **antes** do uso real.

## Documentação

- Backend `docs/business-rules/anamnese.md`: o tipo novo (formato, limites,
  obrigatória = um ponto) e a frase "Não há … imagens nesta versão" ajustada.
- Frontend `docs/screens/` da anamnese (editor de modelos e ficha) e a skill
  `orari-ui` (padrão do mapa: ponto sem número, tabela ao lado).
- Manual (Ajuda): um trecho no capítulo da anamnese, se o usuário quiser.

## Para o construtor decidir

- Nome dos arquivos e a divisão interna do componente do mapa.
- Tamanho exato da imagem no formulário, na leitura e no PDF.
- Como o PDF posiciona a tabela (ao lado ou abaixo da imagem), desde que o
  bloco não se divida entre páginas.
