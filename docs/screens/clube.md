# Clube de assinaturas

O cliente paga uma mensalidade (ou vários meses adiantado) e usa os serviços do
clube sem pagar por atendimento. Só o ADMIN acessa, com a funcionalidade `club`
liberada; para os demais, as telas respondem 404. É um módulo separado de Pacotes.

Menu: grupo **Clube**, depois de Pacotes, com **Visão geral**, **Assinantes** e **Clubes**. O selo
"NOVO" some sozinho 60 dias depois de `CLUB_LAUNCH_DATE`
(`components/club/club-launch.ts`), que deve ser ajustada ao publicar.

## Visão geral (`/clube`)

- **Período** na URL (`?de=`, `?ate=`; padrão: este mês), com os atalhos **Hoje**,
  **Esta semana** (segunda a domingo) e **Este mês** e as duas datas. No celular
  ficam só os atalhos.
- **No período:** Recebido, Visitas (e a média por assinante), Entraram e Cancelaram.
- **Como está agora** (não muda com o período): Usando o clube (em dia, em atraso no
  prazo e canceladas em uso; suspensos e aguardando pagamento vão no detalhe), A
  receber, Em atraso e Sumindo.
- **Quem está sumindo** (paginado): sem vir há 30 dias e sem horário marcado, do mais
  sumido ao menos, com WhatsApp e o histórico do cliente na aba Clube.
- **Uso por clube**, sempre dos últimos 30 dias: assinantes, quanto pagaram, visitas,
  quanto custariam avulsas e comissões. Usar mais do que pagou **não** é tratado como
  perda; só fica em vermelho a comissão acima do que foi pago. Visita de serviço sem
  preço fica fora da conta, com aviso.

## Clubes (`/clube/clubes`)

- Colunas: Nome, Incluso, Dias, Preços, Assinantes, Status e Ações (Alterar;
  no menu, Ver assinantes e Inativar/Reativar). Não há exclusão.
- Busca por nome, filtro de status e paginação, pela URL.
- Inativar pede confirmação: o clube deixa de receber assinantes; quem já assina
  continua.

### Cadastro e alteração (`/clube/clubes/novo`, `/clube/clubes/[id]/editar`)

- **Dias:** valem para o clube inteiro; ao menos um. Começa de segunda a sábado.
- **O que está incluso** (ao menos um item): serviços escolhidos ou todos; quantidade por mês,
  por semana (segunda a domingo) ou à vontade. Os serviços de um item dividem
  a mesma quantidade.
- **Preços** (ao menos um): mensal, sem prazo; e opções de pagamento adiantado, de
  2 a 24 meses, com o total e a economia calculados na hora.
- **Comissão pelo clube:** percentual da comissão normal, começa em 100. O exemplo em reais usa o primeiro serviço do clube com preço e comissão;
  sem nenhum, R$ 50,00 com R$ 20,00 de comissão.
- **Mostrar no app do cliente:** só guarda a escolha; o app ainda não mostra.
- Ao salvar um clube com assinantes, se dias, benefícios, preços ou comissão
  mudaram, pergunta se aplica também aos atuais (na próxima renovação de cada um)
  ou só aos novos. Nome, descrição e aplicativo não perguntam.

## Assinantes (`/clube/assinantes`)

- Colunas: Cliente, Clube (com a forma de pagar), Situação, Ainda tem, Renovação,
  Pagamento e Ações.
- Situações: Ativa, Em atraso (na tolerância), Suspensa, Aguardando pagamento
  (adiantado sem baixa), Cancelada, em uso, e Encerrada.
- Avisos na linha: 30 dias suspensa sem pagar (em vermelho), adiantado perto do
  fim e mudança de clube marcada.
- Ações: **Receber** (só com pagamento em aberto e permissão de editar Comandas,
  exigida pela rota da baixa), Ver a assinatura e, no menu, Trocar de clube (no
  adiantado, "Renovar ou trocar de clube") e Cancelar assinatura.
- Busca por nome, filtros de situação e de clube e paginação, pela URL.
- **Suspender após X dias de atraso:** de 0 a 30 dias, para todos os clubes da empresa.

### Inscrever cliente (`/clube/assinantes/nova`)

- Cliente, clube, forma de pagar e início (hoje ou depois). Um clube por cliente:
  se já tiver, a recusa da API aparece no campo Cliente. Vindo do histórico
  (`?cliente=<id>`), o cliente já chega escolhido.
- Lista os horários já marcados que o clube cobre, todos selecionados; os que
  ficarem selecionados passam para o clube.

### Trocar de clube

- Na próxima renovação (no adiantado, no fim do prazo) ou agora. "Agora" avisa que
  o cliente paga o valor inteiro e perde o que sobrou; o adiantado não permite.
- Antes de confirmar, mostra os horários que saem do clube e passam a ser cobrados.

### Cancelar assinatura

- Mostra o último dia de uso e os horários que saem do clube.
- No adiantado, sugere a devolução (pago menos meses usados a preço do mensal). O
  valor pode mudar; com devolução, a assinatura termina antes, e a data e os
  horários da tela acompanham. A devolução é feita fora do Orari e registrada em
  Contas a pagar, já como paga.

## No histórico do cliente (`/clientes/[id]?aba=clube`)

- Aba só do ADMIN com a funcionalidade `club`. Sem nenhuma assinatura, oferece
  **Inscrever cliente** (cliente ativo e permissão de cadastrar).
- **O clube** (o mais recente, também o encerrado): situação, o que ainda tem, dias,
  entrada e validade. Receber, trocar e cancelar ficam em Assinantes (atalho).
- **Frequência**, somando todas as assinaturas: visitas, de quanto em quanto tempo vem,
  última visita, faltas, liberados sem cobrar e as visitas dos últimos 6 meses.
- **Visitas pelo clube** (com quem liberou sem cobrar e a falta não descontada) e
  **Pagamentos do clube**, cada lista com a própria página (`?page=`, `?pagamentos=`).

## Dialog da agenda (`ClubBookingDialog`)

Recebe a cobertura pronta (`ClubCoverage`) e só mostra e devolve a decisão. O título
traz a resposta e, se ajudar, há um detalhe embaixo (`coverageMessage`).

- **Coberto:** quanto ainda tem e até quando; "Usar o clube, sem cobrar" (em destaque)
  e "Cobrar R$ X".
- **Não coberto:** o motivo no título; "Cobrar R$ X" (em destaque), "Liberar sem
  cobrar" e "Escolher outro horário" ("Voltar ao agendamento" quando outro
  horário não resolve: serviço de fora ou assinatura suspensa).
- Botões de 56 px na largura toda, sem switches.

## Na agenda

- **Faixa** "Assinante do Clube X" (`ClubMemberNotice`) ao escolher o cliente, com a situação quando não está ativa.
- Antes de salvar (novo, encaixe, alterar ou remanejar), `useClubChoice` consulta a cobertura e, se o cliente é assinante, abre o `ClubBookingDialog`. A escolha vai no campo `club`. "Liberar sem cobrar" só aparece para o ADMIN.
- Na alteração, só pergunta se mudou cliente, serviço, dia ou horário, e se o atendimento não foi pago.
- **Selo "Clube"** (coroa) no bloco, no cartão e nos detalhes, sem mudar a cor do serviço.
- Falta que gastou crédito: "Não descontar do clube" nos detalhes.
- **Comanda:** o atendimento aparece com o selo "Clube", sem valor e sem marcar para receber.
