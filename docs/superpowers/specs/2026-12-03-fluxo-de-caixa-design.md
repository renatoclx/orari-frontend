# Fluxo de caixa — design

Data: 2026-12-03 · Projetos: backend (NestJS + Prisma) e frontend (Next.js).

## Intenção

O dono da clínica, que muitas vezes nunca usou um sistema, quer responder três
perguntas sobre o dinheiro:

1. **O que entrou e saiu em cada dia** (movimentação diária).
2. **O que vai entrar e sair** (previsão de caixa).
3. **Como foram os períodos anteriores** (comparar meses).

E quer saber **quanto dinheiro tem**: um saldo que começa no dia em que a
clínica passou a usar o Orari.

Hoje o Relatório financeiro mostra só o que entrou; Contas a pagar mostra só o
que sai. O fluxo de caixa junta os dois lados numa linha do tempo, com saldo.

## Objetivos

- Uma tela com entradas, saídas, resultado (entradas − saídas) e saldo por
  **dia** (de um mês) ou por **mês** (de 12 meses).
- Até hoje, o **realizado** (pago, pela data do pagamento); de hoje em diante,
  o **previsto** (pendente, pela data de vencimento), marcado como previsto.
- Um **saldo inicial** informado uma vez, com a data de início; daí em diante,
  o saldo de cada período.
- A **planilha de fluxo de caixa**: entradas por origem e saídas por
  categoria nas linhas, os períodos nas colunas, com as linhas de total,
  resultado e saldo inicial e final de cada período.
- Pendências fora da linha do tempo (atrasados e sem vencimento) à parte.

## Fora do escopo (agora)

- Várias contas (caixa, banco) e transferências entre elas: **um saldo só**.
- Prazo de repasse e taxa da maquininha: o cartão entra na **data em que o
  pagamento foi registrado, pelo valor cheio**.
- Lançamentos avulsos de entrada que não são cobrança (ex.: aporte do sócio).
  Saídas avulsas já podem ser contas a pagar.
- Estimativa pelos agendamentos marcados: a previsão usa **só o que tem
  vencimento**.
- DRE, exportação, impressão.

## O que não pode acontecer (anti-objetivos)

- O fluxo mostrar números diferentes de Pagamentos e de Contas a pagar para o
  mesmo período e situação.
- Jargão contábil na tela: o usuário é leigo (ver `feedback_plain_language_ui`).
- O atrasado sumir: o que venceu e não foi pago precisa continuar visível.

## Caminhos considerados

1. **Calcular na hora, a partir dos registros que já existem** — escolhido.
   Uma consulta soma pagamentos e contas por período; só o saldo inicial é
   dado novo. Os números nunca divergem das outras telas.
2. **Livro-caixa à parte** (uma tabela que recebe um lançamento a cada
   pagamento, conta, cancelamento e estorno). Permitiria entradas avulsas, mas
   todo ponto que mexe em dinheiro (comanda, pacote, comissão, venda de produto,
   cancelamentos) teria de escrever nele; um esquecimento faz o fluxo divergir.
   Descartado: mais trabalho e mais risco, para um ganho deixado para depois.
3. **Só no frontend**, juntando as listas atuais: muitas consultas e nenhum
   lugar para o saldo inicial. Descartado.

## Regras (decididas com o usuário)

- **Entradas realizadas:** pagamentos `PAID`, não excluídos (`deletedAt` nulo),
  pela **data do pagamento** (`paidAt`) no fuso da empresa. Origem: atendimento
  (`appointmentId`), pacote (`clientPlanId`) ou produto (`productSaleId`). É a
  mesma base do Relatório financeiro.
- **Saídas realizadas:** contas a pagar `PAID`, pela data do pagamento
  (`paidAt`, já é data de calendário), por categoria. Inclui as de comissão.
- **Previsto:** pagamentos e contas `PENDING` (pagamentos não excluídos) com
  **vencimento de hoje em diante**, pelo vencimento. Cancelados nunca entram.
- **Saldo:** existe só a partir da data de início. Saldo no fim de um período
  = saldo inicial + entradas realizadas − saídas realizadas desde a data de
  início (inclusive) até o fim do período. Para os períodos futuros, o saldo
  **previsto** continua somando o previsto. Antes da data de início: sem saldo
  (as colunas de movimento aparecem normalmente).
- **Saldo inicial:** valor (pode ser negativo, ex.: conta no vermelho) e data
  (hoje ou antes). É o dinheiro **no começo** daquele dia. Pode ser alterado a
  qualquer momento; tudo é recalculado. Enquanto não for informado, a tela
  avisa e oferece o botão para informar; a coluna Saldo fica vazia.
- **Quem vê:** só o **ADMIN**. Nova funcionalidade `cash-flow` em Acessos e
  limites, com as ações **Visualiza** e **Edita** (Edita = informar ou alterar o
  saldo inicial), exigindo ver `payments` e `payables`.
- **Liberação nas empresas que já existem:** automática. Na implantação (na
  migration), toda empresa que **vê Contas a pagar** (`payables` com
  Visualiza) ganha `cash-flow` com Visualiza e Edita. Exceção consciente à
  regra "funcionalidade nova nasce desmarcada", porque o fluxo só faz sentido
  junto com Contas a pagar. Registrar a exceção em `empresa-e-acesso.md`.

## Escolhas minhas (o usuário pode corrigir)

- **Pendências** num cartão à parte, fora da linha do tempo: "A receber em
  atraso", "A receber sem vencimento" (pendentes com `dueDate` nulo, que o
  sistema não considera atrasados) e "A pagar em atraso", com valor e
  quantidade, cada um com link para a tela que resolve (Contas a receber e
  Contas a pagar, já filtradas).
- **Planilha:** categoria sem valor no intervalo inteiro não aparece como linha.
  Clicar num valor para ver os lançamentos que o formam fica para depois.
- **Planos:** `cash-flow` entra nos modelos **Plus** e **Clinical** (o Essencial
  não tem Contas a pagar). Mudar `plan-templates.ts` no backend e
  `ACCESS_TEMPLATES` no frontend (`company-access.ts`), que se espelham.
- **Menu:** grupo Financeiro, item "Fluxo de caixa", logo depois de "Contas a
  pagar". Rota `/financeiro/fluxo-de-caixa`.
- **Limites de período:** visão diária = um mês do calendário; visão mensal = 12
  meses terminando no mês escolhido.
- **O dia de hoje** soma o realizado de hoje e o previsto que vence hoje; a
  linha é marcada como "hoje".

## API (backend)

Módulo novo `cash-flow`, só ADMIN, `@FeatureAction` como os relatórios.

- `GET /cash-flow?view=day|month&month=AAAA-MM`
  - `day`: os dias do mês; `month`: os 12 meses até o mês informado (padrão:
    mês atual, no fuso da empresa).
  - Resposta:
    - `opening`: `{ amount, startDate }` ou `null`;
    - `today` ("aaaa-mm-dd");
    - `periods`: um item por dia ou mês: `period` ("aaaa-mm-dd" ou "aaaa-mm"),
      `forecast` (verdadeiro quando o período é inteiramente futuro),
      `inflow` e `outflow` (realizado + previsto do período), `net`,
      `openingBalance` e `closingBalance` (`null` antes da data de início ou
      sem saldo inicial); e as linhas da planilha:
      - `inflows`: por origem (`appointments`, `packages`, `products`),
        cada uma com `realized` e `forecast`;
      - `outflows`: por categoria de despesa (`categoryId`), cada uma com
        `realized` e `forecast`;
    - `categories`: as categorias que aparecem no intervalo (id e nome,
      inclusive inativas), na ordem do nome, para montar as linhas;
    - `totals`: as mesmas somas do intervalo inteiro, com o saldo inicial do
      primeiro período e o final do último;
    - `pending`: `overdueReceivable`, `undatedReceivable`, `overduePayable`,
      cada um `{ count, amount }` (de qualquer data, não do intervalo).
  - Valores em string decimal com 2 casas, como o resto da API.
- `PUT /cash-flow/opening-balance` `{ amount, startDate }`: grava ou substitui;
  `startDate` no futuro → 400. Exige Edita em `cash-flow`.
- Somas no banco (agrupando por dia no fuso da empresa), não em memória. O
  saldo antes do intervalo (da data de início até a véspera do intervalo) sai
  de uma soma só.

## Banco

- Tabela nova `cash_opening_balances`: `companyId` (único), `amount`
  `Decimal(12,2)`, `startDate` (`@db.Date`), `updatedById` (usuário),
  `createdAt`, `updatedAt`. Migration escrita à mão, como as anteriores
  (`migrate diff` + `migrate deploy`; o `migrate dev` não é interativo aqui).

## Tela (frontend)

```
Fluxo de caixa                         [Diário | Mensal]  [‹ dezembro de 2026 ›]

[Entradas R$ 18.400] [Saídas R$ 9.150] [Resultado +R$ 9.250] [Saldo R$ 23.900]
[Pendências: a receber em atraso R$ 1.200 (4) · sem vencimento R$ 300 (1)
             a pagar em atraso R$ 450 (1)]

Gráfico: barras de entradas e saídas por período; linha do saldo (mesmo eixo,
em reais). O previsto em tom mais claro/hachurado.

Planilha (visão Mensal; na Diária, os dias do mês nas colunas):

                              jul      ago      set      out      nov      dez*
ENTRADAS
  Atendimentos              6.200    5.900    7.100    6.800    7.400    3.100
  Pacotes                   9.800   10.200   10.200   11.000   11.300   12.000
  Produtos                    400      350      520      610      480      150
  Total de entradas        16.400   16.450   17.820   18.410   19.180   15.250
SAÍDAS
  Aluguel                   3.000    3.000    3.000    3.000    3.000    3.000
  Comissões                 2.100    2.300    2.400    2.250    2.600    1.200
  ...
  Total de saídas           6.900    7.100    7.300    7.150    7.600    5.900
RESULTADO                  +9.500   +9.350  +10.520  +11.260  +11.580   +9.350
SALDO INICIAL               5.000   14.500   23.850   34.370   45.630   57.210
SALDO FINAL                14.500   23.850   34.370   45.630   57.210   66.560

* coluna prevista (futura): tom mais claro e selo "Previsto"; a de hoje,
  marcada como "hoje" (soma o pago e o que ainda vence hoje).
```

- Página Server Component que lê `?visao=` e `?mes=` e busca pelo service;
  barra com o seletor Diário/Mensal e as setas de mês (padrão das outras telas).
- Cartões no padrão `SummaryCard` do Relatório financeiro; os quatro mostram o
  intervalo (o Saldo, o do fim do intervalo, com "previsto" se o fim é futuro).
- Gráfico com a biblioteca já usada no Relatório financeiro
  (`components/ui/chart.tsx`), seguindo a skill `dataviz` e as cores dos
  relatórios.
- **Planilha** (computador): linhas de total em negrito; o saldo inicial de
  uma coluna é o final da anterior. Na visão Diária, até 31 colunas: a tabela
  rola na horizontal dentro do card, com a coluna dos nomes fixa à esquerda.
  Valores com `tabular-nums`, alinhados à direita; zero como "--"
  (`EmptyValue`).
- Aviso de saldo inicial: enquanto não houver, uma faixa acima dos cartões
  ("Informe quanto a clínica tinha em caixa e no banco para ver o saldo") com o
  botão **Informar saldo inicial**; depois, um link discreto "Saldo inicial:
  R$ X em dd/mm/aaaa · Alterar". Dialog com valor (`MaskedInput` de moeda,
  aceitando negativo) e data (`DatePicker`, até hoje).
- Textos sem jargão: "Entradas", "Saídas", "Resultado", "Saldo", "Previsto".
- Celular: cartões empilhados e, por período, só os totais (entradas, saídas,
  resultado e saldo) em lista. A planilha completa é do computador (o painel
  é de computador; o celular é adaptação).

## Documentação e manual

- Backend: `docs/business-rules/financeiro.md` (seção Fluxo de caixa) e
  `empresa-e-acesso.md` (nova funcionalidade).
- Frontend: `docs/screens/fluxo-de-caixa.md` e a entrada no
  `docs/screens/README.md`.
- Manual do administrador: um capítulo novo, com capturas (no Studio Aurora).
- Toda documentação só depois do OK do usuário.

## Para o construtor decidir

- Nomes internos, divisão em arquivos e testes, seguindo os padrões do projeto.
- A forma exata das consultas SQL (agrupamento por dia no fuso da empresa).
- Detalhes visuais dentro das regras da skill `orari-ui` e da `dataviz`.
