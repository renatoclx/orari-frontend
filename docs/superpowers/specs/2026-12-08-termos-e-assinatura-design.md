# Termos com assinatura eletrônica — design

Data: 2026-12-08. Projetos: frontend e backend (`../backend`). Módulo novo.

## Intenção

Empresas de qualquer segmento (estética, Pilates, barbearia…) precisam que o
cliente leia, consinta e assine termos: consentimento de procedimento,
recomendações pós-atendimento, autorização de uso de imagem. Hoje isso é papel
impresso, assinado à caneta e guardado em pasta. O pedido nasceu de uma clínica
de estética (termos de toxina botulínica: TCLE e Recomendações ao Paciente),
mas a funcionalidade é de uso geral.

O Orari passa a ter modelos de termo criados pela própria empresa, preenchidos e
enviados pelo painel em nome de um profissional e assinados pelos dois — o
profissional (no painel ou no app do profissional) e o cliente (no app ou
presencialmente); o documento assinado volta ao sistema, fica guardado e pode ser
baixado pelos dois lados. É um diferencial do plano Clinical.

## Decidido com o usuário

- Módulo novo, de uso geral; não é parte da anamnese. No menu lateral, fica
  dentro do grupo **Portal do cliente** (junto de "Portal" e "Avisos no
  celular").
- Notificação **uma por documento**: cada termo recebido gera um push e um
  aviso dentro do app, para o cliente e para o profissional.
- Modelos dinâmicos, como os da anamnese (com versões): a empresa escreve o
  texto e insere variáveis (nome, CPF, data de nascimento, data…).
- Fluxo: no painel, alguém (o próprio profissional ou uma secretária, ADMIN)
  preenche e envia o termo **em nome de um profissional responsável** → o
  termo vai **ao mesmo tempo** para o profissional e para o cliente → cada um
  assina quando puder, em qualquer ordem → com as duas assinaturas, o
  documento fica completo; painel mostra a situação de cada termo; cliente e
  empresa baixam o PDF.
- Quem envia nunca assina pelo profissional: se o usuário logado é o próprio
  profissional responsável, assina no ato; senão, o profissional assina no
  app do profissional.
- Vários termos no mesmo envio: escolhidos na hora (sem "pacotes" salvos);
  campos com o mesmo nome são preenchidos uma vez para todos.
- Assinatura feita no próprio Orari, sem serviço de terceiros.
- Autenticação do cliente: já logado no app, confirma CPF e data de nascimento
  e desenha a assinatura; o comprovante registra IP, aparelho, data e hora.
  Sem código por mensagem nesta versão (o envio de códigos não existe em
  produção).
- O PDF assinado é guardado, sem prazo de exclusão, com o hash SHA-256 no banco.
- Processamento em segundo plano numa fila no Postgres, atrás de uma interface
  nossa (Redis/BullMQ só se o volume pedir).
- Itens que o cliente marca (ex.: autorização de uso de imagem) e revogação do
  consentimento entram nesta versão.
- Plano: só Clinical.
- Assinatura presencial no aparelho da empresa entra nesta versão (cliente sem
  o app).

## Objetivos

- A empresa cria e versiona modelos de termo com texto formatado, variáveis,
  campos do atendimento e itens de marcar.
- A empresa envia um ou mais termos a um cliente, em nome de um profissional,
  preenchendo os campos uma vez.
- O profissional assina no painel (se for quem envia) ou no app do
  profissional.
- O cliente assina cada termo no app, escolhendo os itens de marcar.
- O termo assinado vira um PDF imutável, com página de comprovante, guardado
  criptografado; ambos baixam quando quiserem.
- A empresa vê, por cliente e no geral, o que está pendente, assinado, revogado
  ou cancelado.

## Fora do escopo (agora)

- Pacotes salvos de termos (pode vir por cima do envio múltiplo).
- Código de confirmação por WhatsApp ou e-mail na assinatura.
- Envio de termos pelo app do profissional (só pelo painel; o app do
  profissional só assina).
- Imagens ou tabelas dentro do texto do termo.
- Armazenamento externo (S3/R2) e certificado ICP-Brasil.

## Anti-objetivos

- Termo assinado que muda depois: o texto, os campos e o PDF congelam; nada
  os reescreve (nem mudança no cadastro, nem nova versão do modelo).
- Assinatura sem prova: cada assinatura guarda quem, quando, de onde e com que
  dados se confirmou.
- Depender de API de terceiros para assinar.
- Termo com lacuna: variável sem dado bloqueia o envio com aviso claro.

## Abordagens consideradas

1. **Assinatura no Orari, fila no Postgres (escolhida).** Sem custo por
   documento, sem dependência externa, reaproveita PDF, criptografia e
   modelos versionados que já existem.
2. **Serviço de assinatura (ZapSign, Clicksign).** Validade "de mercado" mais
   rápida, mas custo por documento e dependência de API — descartado pelo
   usuário.
3. **Fila com Redis/RabbitMQ desde já.** Volume previsto (centenas a poucos
   milhares de termos por dia) cabe no Postgres; seria um serviço a mais em
   produção sem ganho hoje. A interface da fila permite trocar depois.

Para os envios múltiplos: escolher na hora (escolhida) × pacotes salvos
(depois, se pedirem).

## Como funciona

### Modelo de termo

`TermTemplate` (empresa, nome, ativo/inativo) com `TermTemplateVersion`
imutáveis, como na anamnese: alterar um modelo cria versão nova; termos já
enviados apontam para a versão usada.

Cada versão tem:

- **Título** e **subtítulo** (o subtítulo aparece no cabeçalho do PDF, ex.:
  "Ficha de Anamnese e Exame Físico: Aplicação TBA").
- **Texto** formatado: títulos, parágrafos, negrito, itálico, listas
  numeradas e com marcadores. Guardado como o JSON do editor (Tiptap /
  ProseMirror). Variáveis e campos são nós próprios dentro do texto
  ("etiquetas"), inseridos pelo botão "Inserir campo", nunca digitados.
- **Campos do atendimento**: lista definida no modelo, cada um com rótulo,
  tipo (texto curto ou data) e obrigatório/opcional. Ex.: Produto, Nº do lote,
  Diluição, Validade, Data do retorno.
- **Itens de marcar**: frases que o cliente aceita ou não ao assinar (ex.:
  "Autorizo o uso das minhas imagens…"). Sempre opcionais para o cliente: a
  recusa fica registrada e não impede a assinatura.
- **Assinaturas**: o termo sempre tem a do cliente e a do profissional.

**Variáveis** (lista fixa, preenchidas pelo sistema):

| Grupo | Variáveis |
|---|---|
| Cliente | nome, CPF, data de nascimento, telefone, e-mail, endereço |
| Empresa | nome, CPF/CNPJ, telefone, endereço, cidade/UF |
| Profissional | nome, registro profissional |
| Data | data de hoje (dd/mm/aaaa), data por extenso ("8 de dezembro de 2026") |

**Registro profissional** é campo novo, opcional e genérico, no cadastro de
pessoas (profissional/funcionário): texto livre como "Coren 228.054",
"CREF 012345-G/SP". Aparece também sob a assinatura do profissional no PDF.

Cabeçalho e rodapé do PDF vêm da empresa: logo (`logoUrl`), nome, endereço e
telefone. A empresa não digita isso no modelo.

### Envio (painel)

Disponível na tela do cliente e na tela "Termos" (com escolha do cliente).

1. Escolher o **profissional responsável** (pré-selecionado quando o usuário
   logado é um profissional) e um ou mais modelos ativos.
2. O formulário junta os campos do atendimento dos modelos escolhidos; campos
   com o **mesmo rótulo e tipo** aparecem uma vez e valem para todos.
3. Pré-visualização de cada termo já preenchido.
4. Antes de enviar, o sistema confere:
   - toda variável usada tem dado (ex.: CPF do cliente);
   - o cliente tem **CPF e data de nascimento** (necessários para a
     assinatura dele);
   - o cliente tem acesso ao app; se não tiver, a tela orienta a gerar o
     acesso ("Acesso ao portal") e permite enviar mesmo assim — o termo fica
     esperando.
5. "Enviar" (ou "Assinar e enviar", quando o usuário logado é o profissional
   responsável): os termos são criados com o texto final congelado e vão ao
   mesmo tempo para o profissional e para o cliente. Cada termo gera a sua
   notificação (um push e um aviso no app por documento; dois termos no mesmo
   envio são duas notificações), com o nome do termo e o link direto para
   ele.

Um termo ainda incompleto (falta alguma assinatura) pode ser **cancelado** pela
empresa (enviado por engano), com motivo; ele some das listas de pendentes do
profissional e do cliente.

### Assinatura do profissional

Quem assina é o **profissional responsável** escolhido no envio; nome e
registro no termo vêm do cadastro dele.

- **No painel**: se o usuário logado é o próprio profissional responsável
  (usuário vinculado à pessoa), ele assina no envio ou depois, na tela do
  termo.
- **No app do profissional**: seção "Termos para assinar" com os termos
  pendentes dele; abre, lê e assina.
- A assinatura desenhada é cadastrada uma vez ("Minha assinatura", no painel
  e no app do profissional; desenho guardado criptografado) e reutilizada;
  cada termo pede um toque em "Assinar".
- O comprovante registra o profissional, data/hora, IP, aparelho e por onde
  assinou; o envio registra à parte quem enviou (ex.: a secretária).

### Assinatura do cliente (app)

No app, uma seção **Termos** (menu e aviso no Início quando há pendentes):

- Lista em duas partes: **Para assinar** e **Assinados** (com Revogados).
- Abrir um termo mostra o texto completo; os itens de marcar aparecem ao fim,
  desmarcados.
- "Assinar": pede **CPF** e **data de nascimento** (conferidos com o
  cadastro; três erros seguidos bloqueiam por 15 min) e o **desenho da
  assinatura**. Confirma com um botão.
- Registra: data/hora, IP, aparelho (user agent), a assinatura desenhada, os
  itens marcados e o fato de CPF e nascimento terem conferido.
- Termos do mesmo envio são assinados um a um (cada um tem prova própria);
  depois do primeiro, o app pode reaproveitar o desenho, mas pede um toque em
  "Assinar" em cada termo.

### Documento final

Quando o termo tem as duas assinaturas (a segunda, seja qual for), uma
tarefa na fila gera o PDF:

- Cabeçalho da empresa, título, subtítulo, texto final, itens de marcar com a
  escolha do cliente, as duas assinaturas desenhadas com nome, CPF (cliente) e
  registro (profissional), cidade e data.
- **Página de comprovante**: número do termo, modelo e versão, datas, IP e
  aparelho das duas assinaturas, como o cliente se identificou.
- O arquivo é gravado criptografado (mesma estrutura das fotos da anamnese) e
  o SHA-256 do arquivo vai para o banco. Nunca é regerado.
- Até o PDF ficar pronto, o termo mostra "Assinado — gerando documento".

### Revogação

- O cliente pode revogar um termo assinado pelo app, a qualquer momento, com
  confirmação; a empresa também pode registrar a revogação no painel (a pedido
  do cliente), com motivo.
- O termo passa a **Revogado**, com data e quem registrou. O PDF guardado não
  muda; a tela e a listagem mostram a revogação.

### Situações e selos

| Situação | Quando |
|---|---|
| Aguardando assinaturas | enviado; ninguém assinou |
| Aguardando assinatura do profissional | o cliente já assinou |
| Aguardando assinatura do cliente | o profissional já assinou |
| Assinado | os dois assinaram |
| Revogado | revogado pelo cliente depois de assinado |
| Cancelado | cancelado pela empresa antes de completo |

Cores dos selos: a combinar com o usuário (regra do `orari-ui`); proposta:
Assinado `success`, Aguardando `secondary`, Revogado e Cancelado
`destructive`.

### Área de assinatura (aparelho deitado)

Vale para todos os lugares onde se desenha a assinatura (cliente no app,
"Assinar neste aparelho", profissional no app e "Minha assinatura").

- A assinatura é desenhada com o aparelho **deitado** (paisagem): a área fica
  bem maior para o dedo ou a caneta.
- O navegador não consegue girar a tela sozinho em todos os aparelhos (o
  iPhone não permite). Então, com o celular em pé, a tela mostra um aviso com
  ilustração — "Gire o aparelho para assinar" — e a área de desenho só
  aparece deitado, ocupando a tela quase toda, com "Limpar" e "Confirmar".
- Tablet e computador já têm área suficiente: desenham em qualquer posição.
- Girar o aparelho no meio do desenho não apaga o que foi feito: os traços
  são guardados como pontos e redesenhados no novo tamanho.

### Fila

Tabela `BackgroundJob` (tipo, dados, situação, tentativas, próxima tentativa,
erro). Um job do `@nestjs/schedule` pega as tarefas pendentes com
`FOR UPDATE SKIP LOCKED` (funciona com mais de um servidor), com novas
tentativas espaçadas. Tarefas desta versão: gerar o PDF do termo e avisar o
profissional e o cliente. O resto do código usa uma interface (`JobQueue.enqueue`), para
trocar por BullMQ sem mexer nos módulos.

### Telas

- **Painel → Portal do cliente → Termos** e **Modelos de termo** (itens do
  grupo "Portal do cliente" no menu lateral):
  - **Enviados**: listagem com filtros (situação, cliente, período), selo de
    situação, ações Visualizar, Baixar, Cancelar/Registrar revogação.
  - **Modelos**: listagem e editor do modelo (texto com o editor formatado,
    campos, itens de marcar, pré-visualização).
- **Painel → Cliente**: seção ou aba "Termos" com os termos dele e o botão
  "Enviar termos".
- **Painel → Minha assinatura**: no perfil do usuário.
- **App do cliente → Termos**: lista, leitura, assinatura, download,
  revogação.
- **App do profissional → Termos para assinar**: lista dos pendentes dele,
  leitura, assinatura e "Minha assinatura".

### Acessos e plano

Funcionalidades novas no catálogo de acessos, só no **Clinical**
(`CLINICAL_ONLY_KEYS`):

- `terms` (enviar, ver, cancelar/revogar): Visualiza, Cria, Edita,
  Exclui/Inativa.
- `term-templates` (modelos): Visualiza, Cria, Edita, Exclui/Inativa.

### Auditoria

Envio (com quem enviou), cancelamento, as duas assinaturas, revogação e
download entram na auditoria geral.

## Restrições

- Texto, campos, assinaturas desenhadas e PDF guardados criptografados (mesmo
  serviço AES-256-GCM da anamnese, generalizado se preciso).
- Arquivos fora da pasta pública de uploads (como `uploads/anamnesis`).
- O cliente só vê os próprios termos; a empresa só os dela.
- Interface em português simples, sem jargão (um leigo opera).
- Uso de dados pessoais conforme a LGPD: os itens de marcar existem para que
  consentimentos específicos (como imagem) possam ser recusados à parte.

## Deixado para quem implementar

- Nomes de tabelas, colunas e rotas.
- Biblioteca de desenho da assinatura (canvas simples ou pacote pequeno).
- Conversão do JSON do editor para pdfmake (só os nós permitidos).
- Intervalo e tentativas da fila.

### Assinatura presencial

Para o cliente sem o app: no painel, num termo aguardando o cliente, "Assinar
neste aparelho" abre a tela de assinatura em modo de tela cheia no próprio
aparelho (tablet ou celular da empresa). O cliente confirma CPF e data de
nascimento, marca os itens e desenha a assinatura, como no app. O comprovante
registra que a assinatura foi presencial, o aparelho, o IP e o usuário do
painel que estava logado.

## Documentação a atualizar

- Backend: `docs/business-rules/` (novo `termos.md`), `domain.md`.
- Frontend: `docs/screens/termos.md` (nova), `docs/screens/README.md`,
  skill `orari-ui` (selos e ícones novos), manual de ajuda.
