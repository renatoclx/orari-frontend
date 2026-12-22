# Documentos

> **Nome na tela:** "Documentos" (antes "Termos"). No código, nas rotas (`/termos`) e na API (`terms`, `term-templates`), o nome técnico continua.

> Documentos que o cliente lê e assina, como termos de consentimento. Módulo novo, de uso geral (qualquer segmento), só no segmento **Clinical**. Desenho completo: `docs/superpowers/specs/2026-12-08-termos-e-assinatura-design.md`. Implementado: modelos de documento, envio, assinatura (painel, presencial e pelos apps), PDF, cancelamento, revogação e comprovante de revogação. Os documentos nos apps estão em `app-cliente.md` e `app-profissional.md`.

## Quem acessa

- **Modelos de documento:** só o ADMIN, com a funcionalidade `term-templates` liberada à empresa (Acessos e limites → seção "Documentos"). Os demais perfis veem 404; a API também recusa (403).
- A funcionalidade nasce **desmarcada** nas empresas existentes e fora do modelo padrão de empresa nova: o SUPER_ADMIN libera a quem contratar o Clinical.
- Ao liberar com a sessão aberta, o item só aparece no menu depois de recarregar a página.
- **Documentos a assinar** (`/termos`): ADMIN com a funcionalidade `terms`. Ações por permissão: Visualiza (listar, ver, baixar), Cria (enviar), Edita (assinar), Exclui (cancelar e registrar revogação).

## Menu

- Itens **Documentos** (`/termos`) e **Modelos de documento** (`/termos/modelos`) dentro do grupo **Portal do cliente**, depois de "Avisos no celular".

## Modelos de documento

Rotas: `/termos/modelos` (lista), `/termos/modelos/novo` e `/termos/modelos/[id]/editar`.

### Listagem

- Colunas: Nome (descrição na segunda linha), Versão (a vigente), Status e Ações.
- Busca por nome, filtro de status e paginação na URL, como nas demais listagens.
- Ações: **Alterar** em destaque; no menu, **Visualizar** (o documento com dados de exemplo), **Inativar** (com confirmação) e **Ativar**. Não há exclusão.
- Inativar impede novos envios; os documentos já enviados continuam valendo.

### Cadastro e alteração

- Card de página inteira, nesta ordem:
  1. **Dados do modelo**, em duas colunas: Nome*, Descrição, Título do documento* e Subtítulo ("aparece no cabeçalho, abaixo do nome da empresa").
  2. Lado a lado: **Campos do atendimento** e **Itens de marcar** (seções recolhíveis, abertas).
  3. **Texto do documento***, na largura toda, por último (usa os campos criados acima).
- **Editor do texto** (Tiptap): Título, Subtítulo, Negrito, Itálico, Lista, Lista numerada, Desfazer, Refazer e **Inserir campo**. Texto colado de outro programa entra só com o que é permitido (links, tabelas, cores e imagens somem).
- **Inserir campo** abre uma busca com as variáveis (Cliente, Empresa, Profissional, Data) e os campos do atendimento do modelo. No texto, cada um vira uma **etiqueta**: azul para variável, de outra cor para campo. A etiqueta mostra o nome do dado e acompanha a renomeação do campo; ninguém digita a chave à mão.
- **Campos do atendimento:** nome, tipo (Texto ou Data) e Obrigatório; até 30. Todo campo precisa aparecer no texto, e dois campos não podem ter o mesmo nome (sem diferenciar acentos nem maiúsculas), porque no envio campos de mesmo nome se juntam. Excluir um campo que está no texto pede confirmação ("aparece N vezes") e tira as etiquetas dele.
- **Itens de marcar:** frases que o cliente marca ou não ao assinar (ex.: uso de imagem); até 20.
- **Pré-visualizar** (rodapé) mostra o documento como o cliente vai ler, com dados fictícios fixos no lugar das variáveis e "[Nome do campo]" no lugar dos campos.
- **Versões:** mudar título, subtítulo, texto, campos ou itens cria a versão seguinte (aviso no topo na alteração); renomear ou mudar a descrição não cria. Salvar sem mudar o conteúdo não cria versão.
- Nome repetido (409) aparece no campo Nome; os demais erros, em aviso.

## Documentos a assinar (`/termos`)

- Filtros: cliente, situação e período de envio. Situações: Aguardando as duas assinaturas, Aguardando cliente, Aguardando profissional, Assinado, Revogado e Cancelado.
- **Enviar documento** leva a `/termos/enviar`.

## Enviar documento (`/termos/enviar`)

- Cliente (com busca) e profissional responsável.
- **Tabela de documentos**: caixa de marcar, Documento (nome e descrição), Situação e Ações.
  - Situação: **Preenchido** (verde) ou **Não preenchido** (cinza).
  - Ação: **Preencher** (cor primária) ou **Alterar** (com borda).
- Marcar ou tocar em Preencher abre um dialog só com os campos daquele documento.
  - **Salvar:** o documento entra no envio.
  - **Cancelar ou fechar:** o que foi digitado é descartado.
  - **Desmarcar:** tira o documento e limpa os valores dele.
  - Campo de mesmo nome em dois documentos é um dado só: vem preenchido no segundo documento.
- **Avisos:**
  - **Dado faltando no cadastro:** um aviso por responsável (cliente, profissional ou empresa), cada um com o link do cadastro.
  - **Cliente sem o app:** "Este cliente ainda não usa o app. O documento fica esperando até ele entrar." Aparece ao escolher o cliente (com o portal no plano), com o link **Gerar acesso ao app**, que abre em outra aba.
- **Pré-visualizar** mostra os documentos já preenchidos.
- **Enviar**, ou **Assinar e enviar** quando o profissional escolhido é o próprio usuário logado. Sem "Minha assinatura" cadastrada, o cadastro dela abre antes.

## Detalhe do documento (`/termos/[id]`)

- Cliente, profissional, data de envio e as ações numa linha; abaixo, as assinaturas e o texto.
- **Baixar PDF** em cor primária. Enquanto o documento não fica pronto: "Gerando documento…", e a tela se atualiza sozinha.
- **Assinar aqui** (assinatura presencial): dialog no computador; tela cheia no celular.
  - O cliente confirma CPF e data de nascimento; cada erro tem mensagem específica, em aviso.
  - Depois de 3 erros, a assinatura trava por 15 minutos.
- **Cancelar** (antes de assinado) e **Registrar revogação** (depois de assinado) pedem motivo, de 3 a 500 caracteres.
- Documento revogado: "Revogado em … Motivo: …" ou "Revogado pelo cliente no app em …", e o botão **Comprovante de revogação** (com borda) ao lado de Baixar PDF.

## Minha assinatura

- No menu do usuário (avatar). Desenhada ou digitada (fonte cursiva Dancing Script). Usada ao assinar pelo painel.

## Histórico do cliente

- Aba **Documentos**, com os documentos do cliente e o botão de enviar.

## Pessoas: Registro profissional

- Campo opcional **Registro profissional** (ex.: "Coren 228.054", até 60 caracteres) em "Mais informações", só no cadastro de **profissional** e **funcionário**. Vai sob a assinatura nos documentos (variável "Registro profissional").
