# Fichas de atendimento

> **Nome na tela:** "Fichas de atendimento" (antes "Anamnese"). No código, nas rotas (`/anamnese`) e na API (`anamnesis`), o nome técnico continua.

> Ficha de saúde do cliente. É dado **sensível** (LGPD): o acesso é restrito, o backend criptografa as respostas e audita toda ação. Módulo implementado (etapas A a E: menu, modelos, fichas do cliente, PDF e auditoria). Plano original: `prompts/anamnese-frontend.md`.

## Quem acessa

- **Fichas (Fichas preenchidas, nova ficha, ficha completa, acompanhamento e PDF):** o ADMIN e o usuário vinculado a um **profissional** ativo. Funcionário vinculado e usuário sem vínculo não acessam (a API responde 403).
- **Modelos de ficha e auditoria:** só o ADMIN.
- O SUPER_ADMIN só acessa fichas se estiver vinculado a um profissional da própria empresa.
- A regra de tela está em `utils/anamnesis-access.ts` (`anamnesisAccess`) e só esconde o que não vale; quem decide é a API.

## Menu (etapa A)

- Grupo **Fichas de atendimento** na barra lateral, depois de Financeiro, para o **ADMIN**: **Fichas preenchidas** (`/anamnese/fichas`), **Modelos de ficha** (`/anamnese/modelos`) e **Auditoria** (`/anamnese/auditoria`).
- O **profissional vinculado** (que acessa fichas, mas não modelos nem auditoria) vê só o item **Fichas preenchidas**, direto no menu, sem grupo.
- As fichas de um cliente também ficam na aba "Fichas de atendimento" da página dele.

## Modelos de ficha (etapa B, só ADMIN)

Rotas: `/anamnese/modelos` (lista), `/anamnese/modelos/novo` e `/anamnese/modelos/[id]/editar`. Os demais perfis veem 404 (a API também recusa com 403).

### Listagem

- Colunas: Nome (com a **descrição na segunda linha**, menor), Perguntas (quantidade), Versão (a vigente), Status e Ações.
- Busca por nome e filtro de status, na URL, e paginação, como nas demais listagens.
- Ações: **Alterar** em destaque; no menu, **Visualizar** (dialog com as perguntas da versão vigente), **Inativar** (com confirmação) e **Ativar**. Não há exclusão.
- Inativar impede novas fichas; as fichas já existentes continuam acessíveis e recebendo acompanhamentos.

### Cadastro e alteração

- Campos: Nome (obrigatório, único na empresa, sem diferenciar acento nem maiúsculas; repetido volta como erro no campo), Descrição (opcional) e as **perguntas**.
- Cada pergunta: texto (até 400), tipo, obrigatória (padrão: não), texto de ajuda (até 500) e, conforme o tipo:
  - Escolha única e múltipla: 2 a 50 opções, sem repetir (ignora acento e maiúsculas), até 100 caracteres cada.
  - Sim ou não: texto de detalhe opcional (ex.: "Qual?"), que vale só quando a resposta é "sim".
  - Texto curto, texto longo, número, data e escala de 0 a 10: sem campo extra.
  - **Mapa de aplicação (exclusivo para esteticistas)** e **Imagem**: sem campo extra (ver "Mapa de aplicação" e "Fotos" abaixo).
- **Montagem:** cada informação é uma pergunta. Ex. para estética: mapa de aplicação ("Pontos de aplicação"), imagem ("Fotos antes e depois") e texto longo ("Observações sobre o resultado").
- De 1 a 100 perguntas. Trocar o tipo descarta o que o novo tipo não aceita.
- A ordem da lista é a ordem da ficha; a numeração é automática. O corpo enviado **não leva `id` nem `position`** (a API recusa campos desconhecidos).
- A validação da tela espelha a da API (`template-validation.ts`, com testes); as mensagens da API continuam aparecendo.

### Versões (destaque técnico)

- Cada modelo tem **versões** numeradas. Criar o modelo cria a versão 1. **Mudar as perguntas** (texto, tipo, opções, ordem, incluir ou remover) **ou o termo de responsabilidade** cria uma **nova versão**; renomear, mudar a descrição ou inativar **não** cria.
- As fichas já abertas continuam presas à versão em que nasceram: editar o modelo só vale para as **próximas** fichas. A tela avisa isso na alteração, com o número da versão que será criada.
- Para não criar versões à toa, a alteração só envia `questions` quando elas ou o termo realmente mudaram em relação à versão vigente (a Server Action relê o modelo na API e compara). Reenviar a mesma lista criaria uma versão igual. O termo vai sempre junto com as perguntas (a API recusa o termo sozinho); apagado, a nova versão vai sem ele.
- **Termo de responsabilidade** (opcional, até 3.000 caracteres): seção depois das perguntas, com uma caixa de texto. Sai no PDF, justificado, logo acima da assinatura do cliente.
- **Limite da API:** a descrição, uma vez preenchida, não pode ser apagada (só trocada por outro texto); a tela recusa deixá-la vazia na alteração.

### Reordenar por arrastar e soltar (destaque técnico)

- Biblioteca **`@dnd-kit`** (`core`, `sortable` e `utilities`): a lista de perguntas é uma lista "ordenável" e cada cartão tem uma **alça** (ícone de pontos) para arrastar.
- Funciona com **mouse** e **toque** (a alça tem `touch-action: none` e só começa a arrastar depois de 5 px, para não disparar ao clicar) e com **teclado**: foque a alça, `Espaço` levanta, as setas movem e `Espaço` solta (`Esc` cancela).
- Leitores de tela recebem avisos em **português** ("Pergunta 8 solta na posição 6"), configurados em `QuestionsEditor.tsx`.
- Cada pergunta e cada opção tem uma **chave estável** (só da tela, não vai para a API): ela mantém o foco e os erros certos ao reordenar e remover.

### Perguntas recolhíveis (accordion)

- Cada pergunta é um `Collapsible` (Radix): **recolhida**, vira uma linha com a alça, o número, o enunciado e um resumo (tipo, obrigatória, nº de opções); **aberta**, mostra os campos. Várias podem ficar abertas ao mesmo tempo. Assim a lista longa cabe na tela e fica fácil arrastar.
- A pergunta **nova nasce aberta** e recebe o foco; no cadastro, a primeira já vem aberta; na alteração, todas vêm recolhidas.
- O botão **Recolher todas / Expandir todas** aparece com mais de uma pergunta.
- **Validação:** o estado aberto/fechado fica no `TemplateForm` (só em memória). Ao enviar com erro, as perguntas com erro abrem sozinhas e o foco vai ao primeiro campo inválido; recolhida, a linha mostra "Revise esta pergunta".
- Os campos de uma pergunta recolhida saem do DOM, mas os valores continuam no estado do formulário, então nada se perde ao recolher.

## Fichas do cliente (aba "Fichas de atendimento")

> Etapa C entregue: **lista**, **ficha completa**, **acompanhamento** e **nova ficha**.

- A aba **Fichas de atendimento** fica na página do cliente (`/clientes/[id]?aba=anamnese`), depois de Pagamentos. Só aparece para quem tem acesso (ADMIN ou usuário vinculado a profissional, `anamnesisAccess`); sem acesso, `?aba=anamnese` cai em Agendamentos e a ficha nem é buscada.
- Lista (`GET /anamnesis?clientId=`): Modelo, Versão em que a ficha nasceu, Acompanhamentos e Última consulta. "Acompanhamentos" é `entriesCount - 1`, porque a API conta também o registro inicial.
- **Datas de consulta** chegam como data pura (`…T00:00:00.000Z`) e são exibidas em **UTC** (`formatDateOnly`); no fuso local apareceria o dia anterior.

### Ficha completa (`/clientes/[id]/anamnese/[fichaId]`)

- Abre pelo nome do modelo na lista. Duas colunas em tela larga (**Situação atual** à esquerda, **Evolução** à direita), empilhadas no celular.
- **Destaque técnico:** a ficha é desenhada com `version.questions` (a versão em que ela **nasceu**), nunca com a versão atual do modelo. É por isso que renomear ou reordenar perguntas do modelo não mexe nas fichas já preenchidas.
- **Situação atual:** a resposta mais recente de cada pergunta (`current`); sem resposta aparece "--". Respondida de novo num acompanhamento, mostra "atualizada em dd/mm/aaaa". O mapa de aplicação aparece como mapa e as fotos como galeria (ver abaixo).
- **Evolução:** o mapa e as fotos não aparecem nos registros (estão na Situação atual, com a data de cada item; `accumulates`).
- **Evolução:** do registro mais recente para o mais antigo, com selo Inicial/Acompanhamento, data, autor (`authorProfessional` ou, se não houver, `authorUser`), texto da evolução e as respostas daquele registro (no acompanhamento, só as alteradas). O agendamento vinculado aparece só como "Vinculado a um agendamento".
- **Formato das respostas** (`answer-format.ts`, com testes): sim/não ("Sim: detalhe"), escolhas separadas por vírgula, data dd/mm/aaaa, escala "7 de 10", número pt-BR. Valor fora do formato esperado vira "--", sem exibir o valor cru.
- **404** quando a ficha não existe, é de outro cliente que o da URL ou o usuário não tem acesso (`requireAnamnesisAccess`).
- **Agendamento vinculado:** cada acompanhamento mostra qual agendamento é ("Massagem · 21/01/2027 às 14:30 · com Carol"). A API devolve só o `appointmentId`, então a página busca cada agendamento (`getAppointment`, sem repetir ids). Se um não puder ser lido, aparece "Agendamento indisponível", sem quebrar a página.
- Sem botões de editar ou excluir: a ficha e os acompanhamentos são imutáveis.
- **Atualizar ficha:** quando o modelo tem versão mais nova que a da ficha (modelo ativo, cliente ativo e sem ficha dessa versão), um aviso abaixo do cabeçalho diz "Há uma versão mais nova deste modelo (versão N)" e traz o botão **Atualizar ficha** (`RefreshCw`). Ele abre a Nova ficha com o cliente, o modelo e as respostas preenchidos (`?de={fichaId}`); a ficha antiga fica guardada, com o histórico.
- **Ficha substituída** (atualizada para uma versão nova): aviso "Esta ficha foi atualizada para a versão N e fica só para consulta…" com **Abrir ficha atual** (`ArrowRight`); somem Novo acompanhamento e Atualizar ficha, e a página de acompanhamento dela é 404. A ficha atual mostra "Versão anterior: versão N" abaixo do título, com link. As listas do cliente (aba Fichas de atendimento e dialog) mostram só as fichas atuais: o corte vem da API (`replacedBy` e `previous` na ficha).

### Mapa de aplicação

- Imagem do rosto (`public/anamnesis/mapa-rosto.jpg`); clicar marca um ponto e abre o dialog com Região, Dose, Unidade (U ou ml), Via (ID, SC, IM), Cor e Data da aplicação. Ao lado, a lista agrupada por data (ordem cronológica), sem subtotal por dia, e a **Dose total** por unidade.
- No acompanhamento, os pontos anteriores ficam no mapa e não saem. Um ponto anterior recebe **"Nova aplicação neste ponto"**: o dialog mostra "Já realizado neste ponto", os valores antigos vão para o histórico e a lista mostra "Antes: …"; **"Desfazer aplicação"** volta ao ponto gravado.

### Fotos (pergunta do tipo Imagem)

- **No formulário** (nova ficha e acompanhamento, `ImageAnswerField`): as fotos já gravadas aparecem em miniatura (96 px), com legenda e data, só para ver. As novas entram por **Tirar foto** (`Camera`, câmera com o quadro inteiro) ou **Escolher foto** (`ImagePlus`, JPEG ou PNG, várias de uma vez); cada uma mostra "Enviando…", erro com **Tentar de novo** (`RotateCcw`), campo **Legenda** (até 200) e **Remover** (`Trash2`, só tira do rascunho). Contagem "N de 20 fotos"; os botões somem no limite.
- **Destaque técnico:** a foto é reduzida no navegador (`prepare-image.ts`: até 1.600 px e miniatura quadrada de 480 px, recorte central) e enviada na hora pela Server Action `uploadAnamnesisImageAction`. Enquanto houver foto em envio ou com erro, a ficha não é registrada ("Aguarde o envio das fotos." / "Envie de novo ou remova a foto com erro."). Os envios terminam fora de ordem, por isso o campo atualiza o rascunho com uma função sobre o valor atual. Só as fotos novas mudam a resposta (`changedAnswers` ignora a data).
- **Na ficha** (`ImageGallery`): grupos por data, do mais antigo para o mais recente (antes e depois), miniaturas quadradas de 160 px (144 px no celular) com a legenda embaixo; clicar abre o dialog com a foto inteira, a legenda e a data. O **ADMIN** vê **Remover foto**, que pede o **Motivo** (obrigatório, até 500, `RemoveImageDialog`) e mostra "Foto removida.".
- **Leitura das fotos:** a tag `<img>` não envia o token, então o Route Handler `anamnese/imagens/[imageId]/route.ts` lê a sessão e repassa os bytes (`?variant=thumb|full`), com `Cache-Control: private, max-age=300`.
- **Atualizar ficha** não leva as fotos (ficam na ficha antiga).

### Novo acompanhamento (`/clientes/[id]/anamnese/[fichaId]/acompanhamento`)

- Botão **"Novo acompanhamento"** na ficha completa; **some com o cliente inativo** (a API recusaria com 409) e a página responde 404 nesse caso.
- **Evolução do atendimento:** campo de texto grande, obrigatório, com contador (até 10.000 caracteres). É a anotação textual do profissional; fica no histórico da ficha.
- **Data da consulta** (padrão: hoje no fuso da empresa; não pode ser futura nem anterior ao registro inicial) e **Agendamento** opcional (todos os agendamentos do cliente, do mais recente ao mais antigo).
- **Atualizar respostas da ficha** (seção recolhida, opcional): cada pergunta vem preenchida com a resposta atual. **Destaque técnico:** só as respostas que **mudaram** vão no envio (`changedAnswers`); campo vazio nunca vai como `null` e uma resposta já dada **não pode ser apagada**, só atualizada.
- **Um campo por tipo** (`AnswerField`, reaproveitado na nova ficha): texto curto e longo, sim/não (botões, com campo de detalhe quando a pergunta pede), escolha única (rádio), múltipla (caixas), número (aceita vírgula), data, escala 0–10 (botões), mapa de aplicação e fotos.
- A conversão tela → API e a validação ficam em funções puras testadas (`answer-form.ts`, `entry-validation.ts`), fora dos componentes.
- Server Action `createEntryAction`: confere o acesso e o texto da evolução, mostra o erro da API como veio e atualiza a ficha (`revalidatePath`). O rascunho fica só em memória.

### Fichas preenchidas (`/anamnese/fichas`)

- Tela de entrada das fichas, no menu **Fichas de atendimento** (o ADMIN a vê no grupo; o **profissional vinculado**, que só tem esse item, o vê direto). Lista os **clientes que já têm ficha**: Cliente, quantidade de **Fichas**, **Status** (ativo ou inativo, que continua legível) e a ação de ver as fichas. Tem busca por nome (sem acento nem maiúscula) e paginação; o botão **Nova ficha** fica no topo.
- **Destaque técnico:** a API não tem listagem geral de fichas (`GET /anamnesis` exige o cliente). A tabela usa `GET /anamnesis/clients`, que devolve nome e contagem numa chamada só e grava **uma** auditoria; contar cliente a cliente geraria uma auditoria por linha só de abrir a tela.
- **Dialog "Fichas de {cliente}":** abre pela ação da linha e busca as fichas do cliente só nesse momento (Server Action). Mostra modelo, versão, acompanhamentos e última consulta, com **Abrir** em cada uma (é na ficha aberta que se usa **Novo acompanhamento**; a ficha preenchida não é editada). O botão **Nova ficha** (cliente ativo) leva ao formulário com o cliente já escolhido.

### Nova ficha (`/anamnese/fichas/nova`)

- **Duas entradas, uma tela:** o botão **Nova ficha** da tela **Fichas preenchidas** (e do dialog dela), em que se escolhe o cliente, e o botão **Nova ficha** da aba Fichas de atendimento do cliente (some com cliente inativo), que chega com o cliente já escolhido (`?clienteId=`, só o id na URL). Assim ninguém precisa abrir o cliente, a aba e só então lançar a ficha.
- **Cliente:** seletor com busca no servidor (`useClientSearch`, os mesmos clientes ativos do agendamento). Escolher leva à mesma página com o cliente na URL; `?clienteId=` inválido é 404 e cliente inativo mostra o aviso.
- **Modelo:** só os modelos **ativos** cuja **versão atual** o cliente ainda não tem (uma ficha por cliente e por versão do modelo). Com um só, já vem escolhido. Sem nenhum disponível, a tela explica o motivo: **o cliente já tem ficha da versão atual de todos os modelos ativos** (com o caminho para abrir a ficha e usar Novo acompanhamento e o botão "Ver fichas do cliente") ou **não há modelo ativo** na empresa (o ADMIN ganha o link para os Modelos). **Trocar o modelo descarta as respostas digitadas**, porque as perguntas mudam.
- **Data da consulta:** hoje no fuso da empresa; pode ser passada, nunca futura (`validateConsultationDate`, compartilhada com o acompanhamento).
- **Perguntas:** as da versão vigente do modelo, com o mesmo `AnswerField` do acompanhamento (os 10 tipos), agora com `*` nas obrigatórias. **Destaque técnico:** `buildNewAnswers` envia as respondidas, **omite a opcional vazia** (nunca `null`) e acusa a obrigatória vazia no campo; o foco vai ao primeiro erro.
- **Termo de responsabilidade:** quando a versão tem termo, ele aparece só para leitura no fim do formulário, para o profissional ler com o cliente antes de imprimir.
- **Vindo de "Atualizar ficha"** (`?de=`): o modelo vem escolhido e as respostas preenchidas. **Destaque técnico:** `carryOverAnswers` (`carry-over.ts`, com testes) leva a resposta mais recente de cada pergunta da ficha antiga para a pergunta da versão nova com o mesmo texto (sem acento nem maiúscula) e o mesmo tipo, porque cada versão tem ids próprios; nas escolhas, descarta as opções que deixaram de existir; as fotos não são levadas; pergunta nova fica em branco. Ficha antiga inválida ou de outro cliente: o formulário abre vazio.
- Ao criar, abre a ficha completa. Erros da API (409, 400) aparecem como vieram; o rascunho fica só em memória.

### Impressão (PDF)

- Botão **Imprimir** na ficha completa: abre um dialog com a opção **"Incluir histórico de acompanhamento"** (marcada por padrão; desmarque para a via do cliente, só com a ficha para assinar) e o botão **Gerar PDF**. O PDF aparece no próprio dialog, no visualizador do navegador (que tem o botão de imprimir), e há **Abrir em nova aba** para quando o celular não embute o PDF. Mudar a opção descarta o PDF anterior.
- **Destaque técnico:** a API exige o token no cabeçalho `Authorization`, então um link direto não funciona. O Route Handler `clientes/[id]/anamnese/[fichaId]/pdf/route.ts`, no servidor do Next, lê o token do cookie httpOnly (a renovação da sessão é a do `proxy`), busca o PDF e devolve os **bytes** com `Content-Type: application/pdf` e `Cache-Control: no-store`. A chamada usa `apiFetchBytes` (em `services/api.ts`), porque o `apiFetch` leria a resposta como texto e corromperia o arquivo.
- **Privacidade:** o PDF vive só na memória da página (URL de blob, revogada ao fechar o dialog ou trocar a opção); sem cache e sem nome com dado pessoal (`ficha-anamnese.pdf`).
- **Erros:** 403 ("sem acesso às fichas"), 404 e falha de conexão aparecem no dialog; sessão vencida leva ao login. O estado "Gerando…" cobre a geração.

### Atalho a partir do agendamento

- **Atalho:** o dialog de detalhes do agendamento (agenda, histórico do cliente e financeiro) tem o botão **Fichas de atendimento**, que abre a aba de fichas do cliente. Só aparece para quem tem acesso; o acesso chega por um contexto (`AnamnesisAccessProvider`, no `AdminShell`), sem repassar prop pelas três telas.

## Auditoria (`/anamnese/auditoria`, só ADMIN)

- Tela **somente leitura** com os registros de auditoria da empresa, do mais recente para o mais antigo: **Data e hora** (no fuso da empresa), **Usuário**, **Ação** (em português), **Cliente**, **Alvo** (o usuário alterado, nas ações sobre usuário) e **IP**. Os demais perfis veem 404 (`requireAnamnesisAdmin`); a API também recusa (403). Não há editar nem excluir, e a própria consulta não é auditada.
- **Filtros** (cliente com busca, usuário, ação, data inicial e final), guardados na URL (`?cliente=`, `?usuario=`, `?acao=`, `?de=`, `?ate=`, `?page=`, só ids, ação e datas). Valor inválido na URL é ignorado (`parseAuditFilters`). O período vai à API como o **dia inteiro no fuso da empresa** (do início do dia inicial ao último instante do dia final), porque ela lê data e hora completas e inclui as duas pontas.
- **Rótulos:** ficha visualizada, fichas consultadas (lista de um cliente ou a tela Fichas preenchidas), ficha ou acompanhamento registrado, PDF da ficha gerado, foto removida da ficha, modelo de ficha criado ou alterado, vínculo de usuário alterado, tipo de usuário alterado e usuário reativado (`auditActionLabels`). Nas ações sobre usuário, quem fez e não está na lista da empresa é o **administrador da plataforma** (o ADMIN não enxerga o SUPER_ADMIN); o alvo vem de `entityId`.
- **Destaque técnico:** a API devolve só ids. Os nomes de usuário vêm de **uma** chamada à lista de usuários (até 100, inativos incluídos) e os de cliente de **uma busca por cliente distinto da página** (no máximo 10, sem repetir; ler uma pessoa não gera auditoria). Sem nome, a tela mostra "Usuário desconhecido" ou "Cliente desconhecido". Se pesar, o backend pode passar a devolver os nomes.
- O IP chega no formato IPv6 mapeado (`::ffff:10.0.0.1`) e é mostrado como IPv4.

## Regras de privacidade no frontend (valem em todas as etapas)

> Destaque técnico: estas regras protegem o dado de saúde e não podem ser quebradas por conveniência.

- **Nada de dado de saúde** em `localStorage`, `sessionStorage`, cookies, URL (query ou caminho), logs ou mensagens de erro. Ids de ficha e de cliente na URL são aceitáveis; respostas e evolução, não.
- **Sem cache:** as chamadas de fichas de atendimento usam `cache: "no-store"` (o `apiFetch` já faz isso) e as páginas são dinâmicas; nada de `"use cache"` nem ISR nessas rotas.
- **Rascunho só em memória:** ao sair da tela, o que foi digitado é descartado.
- **Erros:** mostram o texto da API (já em português), nunca o conteúdo da ficha.
- **Ids de fora não entram crus na API:** os ids da URL e das Server Actions são conferidos como UUID (`lib/uuid.ts`, `isUuid`) antes de qualquer chamada: nas páginas, fora do formato é 404 (e não erro do servidor); nas actions, "Pedido inválido."; nos services, o id também passa por `encodeURIComponent`. Assim um caminho forjado (`..%2F..%2Fusers`) não vira outra rota da API nem outro `revalidatePath`.
- **Cache do HTML:** nas páginas dinâmicas o Next já responde `private, no-cache, no-store` em produção (`no-cache, must-revalidate` é só do modo de desenvolvimento); não é preciso configurar cabeçalho extra. O PDF sai `no-store` pelo Route Handler.
- Os registros são **imutáveis**: nenhuma tela oferece editar ou excluir ficha ou acompanhamento; corrige-se com um novo acompanhamento.
