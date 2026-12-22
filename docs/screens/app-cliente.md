# App do cliente

App que o **cliente** usa para agendar nos seus estabelecimentos (rota `/app`). Cor de destaque: o **ciano da logo** (`#00B8DB`, com texto escuro sobre ele; a clínica continua azul). Sempre **escuro**, feito para o celular (no computador, uma coluna centralizada), na direção do AppBarber. A sessão é própria, separada da clínica (`frontend-auth.md`, "App do cliente").

> Feitas: 7b1 (entrar, criar conta, link de acesso, Início e Menu), a instalação no celular com o splash (antecipada da 7b5), 7b2 (Buscar e página do estabelecimento), 7b3 (Agendar), 7b4 (Agendamentos e Menu) e Meus dados, Pacotes e Recorrências. O app do cliente está completo para a primeira versão. Depois: **Avisos** (8b, módulo Mensagens).

## Telas abertas (sem entrar)

### Entrar (`/app/entrar`)

- **Telefone ou e-mail** e **Senha**; botão **Entrar**. A máscara de telefone vale enquanto só houver números; com letra ou `@` o campo vira texto livre. O **e-mail é só do profissional**; o cliente entra pelo telefone.
- Erro: "Telefone, e-mail ou senha incorretos." (a mesma mensagem com ou sem conta).
- `?voltar=<caminho do app>` (vindo da página de um estabelecimento): depois de entrar, volta para ela; o link Criar conta leva o mesmo `voltar`. Só caminhos de `/app/` são aceitos.
- Link **Criar conta** e a dica: "Esqueceu a senha? Peça ao estabelecimento um novo link de acesso: com ele, você cria uma senha nova."
- Avisos: "Sua sessão terminou. Entre de novo." (`?expirou=1`) e "Você saiu do app." (`?saiu=1`).
- Já entrado: vai para o Início.
- **Login único:** o mesmo formulário serve ao profissional. A Server Action tenta primeiro o telefone como profissional, depois como cliente; a mensagem de erro é a mesma nos dois casos. Se a mesma pessoa for profissional e cliente com a mesma senha, entra como profissional. Veja [app-profissional.md](app-profissional.md).

### Criar conta (`/app/criar-conta`)

- **Nome**, **Telefone (com DDD)**, **Senha (mínimo de 8 caracteres)** e **Confirmar a senha**; botão **Criar conta**.
- Erros no campo (nome, telefone com 10 ou 11 dígitos, senha de 8 a 72, confirmação igual). Telefone já usado: a mensagem da API ("Já existe uma conta com este telefone…").
- A conta nasce sem estabelecimentos. Depois de criar, Início com "Conta criada. Boas-vindas ao Orari!" (ou, com `?voltar=`, de volta à página do estabelecimento).

### Link de acesso (`/app/acesso/<token>`)

O link que a clínica gera (lista de Clientes, ícone de QR code; `pessoas.md`). A tela confere o link **sem usá-lo**; só o envio o usa (uma vez só).

- Topo: logo (ou iniciais) e nome do estabelecimento, "Olá, <primeiro nome>".
- Três casos:
  - **Sem conta** ("Crie uma senha para entrar no app…"): Telefone (só se a clínica não tem o telefone do cliente), Senha e Confirmar; botão **Criar senha e entrar**.
  - **Já tem conta** ("Crie uma senha nova para ela"): Senha nova e Confirmar; botão **Salvar a senha nova** (é o "esqueci a senha"; os outros aparelhos saem).
  - **Já entrado no app**: botão **Adicionar à minha conta**.
- Link inválido, usado ou vencido: a mensagem da API e "Já tenho conta: entrar".

## Telas de quem entrou

Barra de navegação embaixo, do app inteiro: **Início**, **Buscar** (marcada também na página de um estabelecimento), **Agendamentos** e **Menu** (marcada também nas telas abertas por ele). Com aviso não lido, um ponto ciano na aba Menu (some na tela Avisos).

**Toaster do app, no rodapé** (logo acima da barra de abas; o toaster da clínica não aparece no `/app`): as confirmações (Agendamento confirmado, Conta criada, Senha trocada, Dados salvos, Você saiu do app, Sua sessão terminou, Avisos ativados, resultado do Testar) e a **notificação nova com o app aberto**, com **Abrir**. Cliente: a caixa de Avisos; profissional: o destino da notificação (e agendamento novo atualiza a agenda aberta). O app confere a cada 15 s. Os erros ficam na tela, até o cliente corrigir, e "Pronto, você agora é cliente de…", que explica o limite de agendamentos, também.

### Início (`/app`)

- "Olá <primeiro nome>" (o nome em azul) e a data ("Quinta, 5 nov 2026").
- **Busca**, logo abaixo da saudação: "Encontre um estabelecimento", com cara de campo; leva à aba Buscar.
- **Card do agendamento** (logo do local, nome, serviço, "Qui, 12/11 às 08:00, com profissional" no relógio da clínica): o **Próximo agendamento** (o mais próximo de todos os estabelecimentos; a seta leva a Agendamentos); sem nenhum marcado, o **Último agendamento** (sem os cancelados; tocar abre a página do local), com **Agendar de novo** numa linha própria. Sem agendamento nenhum, o card não aparece.
- **Convite para os avisos** (com os avisos ligados no servidor), enquanto não estão ativados neste aparelho: "Receba lembretes dos seus horários", "Ative os avisos e saiba antes de cada agendamento." e **Ativar avisos** (ativado: "Avisos ativados. Você vai receber os lembretes dos seus horários."). No iPhone pelo Safari: "No iPhone, os avisos chegam pelo app instalado na tela de início." e **Ver como instalar** (leva a Avisos). O **X** fecha o convite neste aparelho; com os avisos bloqueados, não aparece.
- Card **"Você tem N documentos para assinar"** enquanto houver documentos pendentes.
- Depois de agendar (`?agendado=1`): "Agendamento confirmado. Fique de olho nas notificações!"
- **Dicas do app** (carrossel): quatro banners do Orari, sem fotos (gradiente na cor do app e um ícone), cada um levando à tela dele: Buscar, Avisos, Pacotes e Recorrências. Troca pelo arrasto ou pelos pontos, sem passar sozinho. Baixas o bastante para o Início caber numa tela do iPhone.
- **Últimos acessos**: os locais da conta em linha, com o logo (ou as iniciais) num anel ciano e o nome embaixo. Primeiro os locais com agendamento marcado (o mais próximo antes), depois os demais, do último atendimento para o mais antigo; os sem agendamento no fim (cancelados não contam). Sempre aparecem três locais e meio, a pista de que a lista rola; tocar abre a página do estabelecimento. Sem nenhum: "Você ainda não tem estabelecimentos. Encontre um em Buscar ou peça o link de acesso ao seu estabelecimento."

### Buscar (`/app/buscar`)

- Campo "Pesquise pelo nome" (o `ListSearch` da clínica, no tamanho grande): busca durante a digitação, a partir de 2 letras, pelo nome fantasia ou pela razão social, sem diferença de acentos.
- Cada resultado: logo (ou iniciais), nome e "segmento · cidade"; tocar abre a página do estabelecimento.
- Só aparecem os estabelecimentos com o portal ligado e "Aparecer na busca" (`portal-do-cliente.md`). Antes de digitar: "Encontre um estabelecimento pelo nome."; sem resultado: "Nenhum estabelecimento encontrado para “…”".

### Página do estabelecimento (`/app/local/<subdomínio>`)

- É o **Endereço no app** que a clínica divulga: abre **com ou sem** a conta.
- Topo: logo (ou iniciais), nome e "segmento · cidade". Embaixo, os **Serviços** que aparecem no app (com profissional ligado): nome, duração, preço e descrição, em **cartões separados** (um por serviço, com espaço entre eles). **Para o cliente do local**, cada linha é um link para o Agendar com o serviço já escolhido (`?servico=`), com **seta** à direita e a dica "Toque em um serviço para agendar."; **para quem ainda não é cliente** (ou sem conta), as linhas são só informação, sem seta e sem toque.
- **Sem a conta:** "Entre ou crie sua conta para agendar aqui." e os botões **Entrar** e **Criar conta** (voltam para esta página).
- **Com a conta, sem ser cliente:** "Você ainda não é cliente daqui. Ao entrar, o estabelecimento recebe o seu nome e telefone." e **Entrar neste estabelecimento**: cria um cadastro novo na clínica, **não confirmado** (até 2 agendamentos futuros até a clínica confirmar; `pessoas.md`). Depois: "Pronto, você agora é cliente de …".
- **Já cliente:** sem botão Agendar; o título da lista passa a ser **"Escolha um serviço para agendar"**, e tocar no serviço abre o Agendar com ele escolhido.
- Erro ao montar uma tela (ex.: a API fora do ar): "Não foi possível abrir esta tela", escura, com **Tentar de novo**.
- Estabelecimento inexistente, com o portal desligado ou fora do plano: a página "Não encontramos esta página", escura e com o botão **Buscar estabelecimentos** (vale para qualquer endereço do app que não existe).

### Agendamentos (`/app/agendamentos`)

- De **todos** os estabelecimentos da conta. Abas **Próximos** e **Anteriores** (`?aba=`); com dois ou mais estabelecimentos, a lista "Filtrar por estabelecimento" (nativa do celular; `?local=`).
- Cartão: serviço, "Sex, 06/11 às 08:00 · profissional" (no relógio da clínica) e o estabelecimento. Pacote, turma e horário fixo têm um selo ("Pacote", "Turma", "Horário fixo"). Nos anteriores, a situação: Concluído, Cancelado ou Não compareceu.
- **Cancelar** (só avulso, dentro do prazo da clínica): confirma **no próprio cartão** ("Cancelar este agendamento?", **Manter** ou **Cancelar**), porque os diálogos da clínica ficam fora da área escura do app. Cancelado: some da lista, e o Início é atualizado.
- Sem poder cancelar: "Fora do prazo para cancelar pelo app. Fale com o estabelecimento." (avulso) ou "Para cancelar ou remarcar, fale com o estabelecimento." (pacote, turma, horário fixo).
- Vazio: "Nenhum agendamento" com "Você não tem agendamentos marcados." ou "Nenhum atendimento anterior.".

### Menu (`/app/menu`)

- Foto (ou iniciais), nome e telefone da conta.
- Linhas no estilo do AppBarber (ícone, título, explicação e seta), com espaço generoso para o dedo:
  - **Avisos** · Lembretes e mensagens dos estabelecimentos → `/app/menu/avisos`, com o número de não lidos.
  - **Meus dados** · Altere as informações do seu perfil → `/app/menu/dados`.
  - **Pacotes** · Acompanhe seus pacotes → `/app/menu/pacotes`.
  - **Recorrências** · Seus horários fixos e turmas → `/app/menu/recorrencias`.
  - **Documentos** · Documentos para assinar → `/app/menu/termos`, com o número de pendentes.
  - **Segurança** · Altere sua senha de acesso → `/app/menu/senha` (Senha atual, Senha nova e Confirmar; senha atual errada no campo; trocada: "Senha trocada. Os outros aparelhos saíram da sua conta.").
  - **Sair** · Só deste aparelho.
- Telas abertas pelo Menu têm "‹ Menu" no topo.

### Meus dados (`/app/menu/dados`)

- **Foto**: **Adicionar foto** / **Trocar foto** abre a escolha do celular (tirar na hora ou galeria, no Android e no iPhone) e **Remover**. A foto é reduzida no próprio celular (lado maior de 960 px, JPEG) e vale na hora, sem esperar o Salvar; trocar a foto não apaga o que já foi digitado.
- **Dados pessoais**: Nome, CPF (opcional, com máscara), Data de nascimento (opcional; o seletor de data do celular) e Profissão (opcional).
- **Contato**: Telefone (com DDD) e E-mail (opcional). Mudou o telefone (o login): aparece **Senha atual (para trocar o telefone)**.
- **Endereço (opcional)**: o **CEP** preenche rua, bairro e cidade (a cidade não é digitada); Número, Complemento e Bairro. CEP não encontrado: o aviso abaixo do campo.
- Abaixo: "Ao salvar, seus dados também são atualizados nos estabelecimentos em que você é cliente." e **Salvar**. Salvo: Menu com "Dados salvos. Eles também foram atualizados nos seus estabelecimentos.".
- Erros no campo: nome, telefone, e-mail, CPF inválido, nascimento no futuro, endereço incompleto, senha atual, CPF já em outro cadastro de uma clínica (a mensagem da API).
- As observações do cadastro na clínica não aparecem no app.

### Avisos (`/app/menu/avisos`)

- **Avisos neste aparelho** (some com os avisos desligados no servidor):
  - iPhone pelo Safari: "No iPhone, os avisos chegam pelo app instalado na tela de início." e o passo a passo (Compartilhar → Adicionar à Tela de Início → abrir pelo ícone e ativar aqui).
  - Navegador sem suporte: "Este navegador não recebe avisos. No Android, use o Chrome; no iPhone, instale o app (iOS 16.4 ou mais novo)."
  - Não ativados: **Ativar avisos** (o pedido de permissão do celular abre no toque). Pedido fechado sem resposta: "Toque em Permitir quando o celular perguntar."
    - Ativar espera o service worker do próprio registro (não o `serviceWorker.ready`, que não termina no app instalado aberto em `/app`, fora do escopo `/app/`). Cada etapa tem limite de 20 s e um erro que diz onde parou: "O app não conseguiu preparar os avisos…" (service worker), "O serviço de avisos do celular não respondeu…" (inscrição), "Não foi possível salvar os avisos…" (API). O pedido de permissão não tem limite.
  - Bloqueados: "Os avisos estão bloqueados neste aparelho." e onde liberar (iPhone: Ajustes → Notificações → Orari; Android: configurações do aparelho ou o cadeado do Chrome).
  - Ativados: "Ativados neste aparelho.", **Testar** (resposta: "Aviso de teste enviado. Ele chega em alguns segundos."; nenhum aparelho: "Nenhum aparelho recebeu. Desative e ative os avisos de novo.") e **Desativar**.
  - Interruptores da conta, que valem em todos os aparelhos: **Lembretes e agendamentos** ("Antes do horário e quando a clínica marca, muda ou cancela") e **Novidades e promoções** ("Aniversário e mensagens dos estabelecimentos"). Mudam na hora; recusados, voltam com o aviso.
- **Recebidos**: logo (ou iniciais) da clínica, título, "Hoje, 14:30" / "Ontem, 09:00" / "03/11, 18:15", o texto, a clínica (quando o título não é o nome dela) e um ponto nos novos. O aviso de teste vem do "Orari", com o símbolo. Tocar num aviso com destino (ex.: um lembrete) abre a tela dele. Sem nenhum: "Nenhum aviso por enquanto." Mostra os 50 mais recentes.
- Abrir a tela marca todos como lidos (o destaque dos novos fica até sair dela).
- **Limpar** (ao lado de "Recebidos", só com avisos): confirma no próprio lugar ("Apagar todos os avisos?", **Manter** / **Apagar**) e apaga todos os avisos da conta (`DELETE /portal-account/messages`). Não muda nada na clínica (o "Recebida por N" e os automáticos já enviados ficam como estão).
- **A notificação no celular**: título e texto do aviso, ícone do Orari; tocar abre o app no destino do aviso (reaproveitando o app aberto). Quem mostra é o service worker (ver "Instalar no celular").

### Pacotes (`/app/menu/pacotes`)

- Só para ver ("Para contratar ou mudar, fale com o estabelecimento."). Cada pacote: nome do plano, selo da situação (**Ativo** verde, **Encerrado** cinza, **Cancelado** vermelho), "De dd/mm/aaaa a dd/mm/aaaa" e o estabelecimento. Sem valores. Ativos primeiro.

### Recorrências (`/app/menu/recorrencias`)

- Só para ver ("Para mudar, fale com o estabelecimento."). Cada uma: serviço, selo (**Turma**, **Pacote** ou **Horário fixo**), os dias e horários juntando os iguais ("Ter e Qui às 09:00"), profissional · estabelecimento e o período ("De … a …" ou "Desde …").

### Documentos (`/app/menu/termos`)

- Duas partes: **Para assinar** e **Assinados** (inclui os revogados). Os cancelados não aparecem.
- Os documentos continuam aqui mesmo que o estabelecimento feche o portal.
- **Sua assinatura guardada**: a imagem e o botão **Apagar assinatura**, com confirmação. Só aparece quando existe uma assinatura guardada.
- **Detalhe** (`/app/menu/termos/<id>`):
  - O texto completo e os itens de marcar, que vêm desmarcados.
  - **Assinar** abre "Confirme seus dados" (CPF e data de nascimento), com o aviso de que a assinatura fica guardada. Em seguida vem a tela cheia para assinar, que pede para girar o celular.
  - Com assinatura guardada, aparece **Usar a mesma assinatura** ou **Assinar de novo**.
  - Depois de assinar:
    - "Gerando documento…", que se atualiza sozinho.
    - Em seguida, **Baixar documento** e **Revogar**. Revogar não pede motivo: a confirmação diz "A empresa verá que você revogou e o documento deixa de valer."
  - Documento revogado: "Revogado por você em …", com Baixar documento e **Baixar comprovante de revogação**.
  - Documento cancelado: "Este documento foi cancelado pela empresa.", sem ações.
- O aviso "Novo documento para assinar" chega na caixa de Avisos e abre o documento.

### Agendar (`/app/local/<subdomínio>/agendar`)

- Só para quem já é cliente do estabelecimento: sem a conta, vai a Entrar e volta; sem ser cliente, volta à página do estabelecimento.
- Topo: "‹ <estabelecimento>" (volta à página dele) e o título **Agendar**.
- Uma página só, que se completa conforme as escolhas (mudar uma apaga as que dependem dela):
  1. **Escolha o serviço**: cartões separados, um por serviço (nome, duração, preço e uma **seta** à direita, que mostra que dá para tocar). O escolhido ganha o visto e um fundo suave com uma faixa à esquerda, sem virar um bloco cheio. Vindo da página do local (`?servico=<id>`), o serviço já vem escolhido e a lista **nem aparece**: a tela abre com o serviço num cartão ("1 · Serviço", com **Trocar**) e já nos passos seguintes; um id que não existe é ignorado e a lista aparece. Escolher na lista também a fecha no cartão, e **Trocar** a abre de novo. Os passos têm número (1 · serviço, 2 · profissional, 3 · dia, 4 · horário).
  2. **Profissional**: quem atende o serviço, em círculos com a foto (ou as iniciais, como os estabelecimentos) e o nome embaixo, **centralizados**; com mais do que cabe na tela, a linha rola de lado. O escolhido ganha anel ciano e ✓. Com um só, já vem escolhido.
  3. **Dia**: faixa que rola de lado (dia da semana, número e mês), de hoje até os **dias à frente** da clínica (no máximo 60). Começa em hoje, que aparece como "hoje". A mesma faixa (`DayStrip`) é usada na Agenda do app do profissional.
  4. **Horário · <dia por extenso>**: os horários livres do dia, calculados no servidor com as regras da clínica (antecedência, janelas, compromissos e turmas), agrupados em **Manhã**, **Tarde** e **Noite** (com a quantidade), 3 por linha, com contorno azul; o escolhido fica preenchido. Sem horário: "Nenhum horário livre neste dia. Escolha outro dia."
- Dia e horário: botões de escolha com contorno e, escolhido, preenchido em ciano (`aria-pressed`); o serviço usa a lista acima e o profissional, os círculos.
- **Revisar agendamento** (preso embaixo, logo acima da barra de navegação) abre a **confirmação** na própria página (não é diálogo: os diálogos ficam fora da área escura do app): estabelecimento, serviço (duração e preço), profissional, dia por extenso e horário com o fim ("15:15 às 16:15"). **Confirmar agendamento** grava; **Voltar** volta às escolhas sem perder nada. Agendado: Início com o aviso.
- Recusas da API voltam às escolhas e aparecem no topo: horário que deixou de estar livre (e os horários são buscados de novo) e o limite do cliente não confirmado ("Até o estabelecimento confirmar o seu cadastro, você pode ter no máximo 2 agendamentos futuros.").
- Só avulsos: recorrências, pacotes e turmas continuam sendo marcados pela clínica.

## Instalar no celular

- **Manifesto só do app** (`/app/manifest.webmanifest`, Route Handler): nome "Orari", abre em `/app`, escopo `/app`, tela cheia (`standalone`), retrato. O painel da clínica não tem manifesto e não vira app instalável.
- **Ícones** (`public/app-assets/`): fundo na cor da logo (`#00B8DB`) e o símbolo em branco gelo (`#F4F4F5`), dentro da área segura (o Android pode recortar em círculo): 192, 512 (também `maskable`) e o `apple-touch-icon` de 180 para o iPhone. Ficam fora de `/app` porque o proxy protege tudo o que começa com `/app`.
- **iPhone:** Safari → Compartilhar → "Adicionar à Tela de Início" (o iPhone não mostra aviso de instalar). Marcas próprias: `apple-mobile-web-app-capable`, título "Orari" e a barra de status por cima do app (`black-translucent`; o layout desconta a área do entalhe com `env(safe-area-inset-*)`).
- **Android:** o Chrome oferece "Instalar app" **só em HTTPS** (em produção). Pelo IP do computador (`http://…`), não aparece.
- **Convite de instalar no Início** (`InstallPrompt`, cliente e profissional, só no **Início**): cartão "Instale o Orari no celular" ("Abra direto da tela de início, em tela cheia, sem digitar o endereço."), com botão de fechar. Só aparece fora do app instalado (`display-mode: standalone`, ou `navigator.standalone` no Safari antigo) e depois de montar (no servidor conta como "nenhum").
  - **Android:** o `InstallPromptListener`, no layout de `/app`, guarda o evento `beforeinstallprompt` (com `preventDefault`) assim que o app abre, em qualquer tela. O cartão só aparece com o evento guardado; o botão **Instalar** chama `prompt()` e, com a resposta (`accepted` ou `dismissed`), o evento é limpo (`appinstalled` também limpa). Recusar na janela do navegador também deixa o convite quieto.
  - **iPhone** (sem evento): o botão é **Como instalar**, que abre uma folha própria (`InstallIosSheet`, não o Dialog do shadcn, que abriria fora da área escura) com quatro passos ilustrados (os três pontinhos da barra do Safari, Compartilhar, Adicionar à Tela de Início, Adicionar; em iOS mais antigo, o Compartilhar já fica na barra). Em outro navegador do iPhone (Chrome, Firefox, Edge, navegador de dentro de outros apps), a folha pede para **abrir no Safari**, com **Copiar endereço**. Fecha por **Entendi**, pelo fundo ou pelo Esc.
  - **Fechar** (X) deixa o convite quieto por **5 dias**, neste aparelho (`localStorage` `orari-app:install-dismissed-at`; sem o armazenamento, volta a cada visita).
  - O `sw.js` não mudou: em produção, o Chrome com agente de Android disparou o `beforeinstallprompt` sem service worker registrado.
- **Splash** (`AppSplash`): ao abrir o app **instalado**, fundo `#00B8DB` com o símbolo em cima e "orari" embaixo, em branco gelo; sai em cerca de 1 segundo (sem animação para quem pede menos movimento). Não aparece no navegador (CSS `display-mode: standalone`). No Android, antes dele, o sistema mostra o próprio splash com a mesma cor (`background_color` do manifesto).
- **Service worker** (`public/app-assets/sw.js`), registrado ao ativar os avisos, só para `/app/` (o `next.config.ts` manda `Service-Worker-Allowed: /app/` e sem cache). Só mostra as notificações e abre o app ao tocar; não guarda nada em cache (o app continua precisando de internet). Avisos só em HTTPS (em produção) ou em `localhost`; pelo IP do computador (`http://…`), não.
- Ao abrir o app com os avisos já permitidos, a inscrição do aparelho é enviada de novo à API: quem saiu e entrou no mesmo celular volta a receber sem ativar outra vez.

## Testar no celular (desenvolvimento)

- Celular e computador na mesma rede. Abra o painel da clínica pelo IP do computador (ex.: `http://172.20.10.2:3000`), não por `localhost`: o link de acesso e o QR são montados com o endereço aberto.
- O `next.config.ts` libera as faixas de rede local em `allowedDevOrigins` (só vale em desenvolvimento). Sem isso, o Next bloqueia os scripts de desenvolvimento quando a página vem pelo IP, e nada responde (menus, máscaras, botões). Mudou o `next.config.ts`: reinicie o `npm run dev`.

## Pendências

- **Confirmar o telefone** ao trocá-lo em Meus dados: hoje pede a senha atual; o código no WhatsApp confirmaria que o número novo é do cliente.
- **Recuperar a senha pelo próprio app**: hoje é pelo link da clínica; o código no WhatsApp resolve (etapa 3).
- **Abrir sem internet**: o service worker existe, mas não guarda as telas.
- **Avisos além dos 50 mais recentes**: a tela não pagina.
- **Número no ícone do app** (Badging API) com os não lidos: não feito.
