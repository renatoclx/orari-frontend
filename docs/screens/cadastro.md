# Cadastro sozinho

A empresa cria a própria conta pela landing e começa um **teste grátis de 20 dias**, sem cartão. As regras estão no backend (`docs/business-rules/empresa-e-acesso.md`, "Cadastro sozinho").

## Acesso

- Rota pública `/cadastro` (mesmo visual do login, [login.md](login.md); com `?segmento=`, a foto do segmento fica em destaque). Com sessão, vai para o sistema, como o login.
- O segmento chega da landing: `/cadastro?segmento=essential|barber|salon|clinical`. Sem ele, a pessoa escolhe. Os links antigos `?plano=essencial` e `?plano=clinical` continuam valendo; o `plus` não diz se é Barber ou Salon, então a pessoa também escolhe.
- No login, abaixo do botão: "Ainda não usa o Orari? **Teste grátis por 20 dias**".

## Formulário

- **Segmento** (obrigatório): um select com o nome e o mensal de cada um (para o formulário caber na tela); embaixo, uma linha com os profissionais inclusos e para quem é o escolhido (como na landing: Essential 1, Barber e Salon 5, Clinical 7).
- Em pares (no celular, um embaixo do outro): **Nome do negócio** e **CPF ou CNPJ** (máscara; dígitos conferidos na tela); **Seu nome** e **Celular (WhatsApp)**. Depois, **E-mail**, **Senha** (8 a 72 caracteres) e, embaixo, **Confirme a senha** (precisa ser igual; o olho mostra ou esconde as duas; só na tela, a API recebe uma senha) e o **aceite** dos termos de uso e da política de privacidade (links abrem em nova aba). Todos obrigatórios.
- A página tem a altura da tela e não rola: só a área do formulário rola (num monitor 1440×900 ele cabe inteiro).
- Botão **Começar o teste grátis** (`Rocket`, "Criando sua conta…" enquanto envia) e "Já tem conta? Entrar".
- Erros: cada campo com a sua mensagem; e-mail ou documento já usados aparecem no próprio campo (409 da API); muitos cadastros da mesma conexão (429) aparecem num aviso geral.
- Com sucesso, a Server Action grava a sessão e abre o **Dashboard** com as boas-vindas "Sua conta está pronta: o teste grátis de 20 dias começou." e os **primeiros passos** abertos.

## O que nasce

- A empresa (o nome vira a razão social e o subdomínio), com os **segmento** e os acessos e limites dele, o celular e o e-mail como contato principal, e o usuário **ADMIN**.
- A **assinatura em teste**: mensal, no valor da tabela para o segmento, com o fim do teste em hoje + 19 (20 dias contando hoje). A faixa do teste aparece no topo (`layout.md`, "Aviso da assinatura"), e a empresa aparece no Painel e em Assinaturas do SUPER_ADMIN.

## Termos e privacidade

- Páginas públicas `/termos` e `/privacidade` (layout próprio, largura de leitura), com o aviso "Rascunho em revisão" enquanto os textos não forem revisados. Os trechos `[A DEFINIR]` dependem de dados do Orari (razão social, CNPJ, contato, foro, prazo de guarda dos dados após o cancelamento).

## Pendências

- Confirmação do e-mail e "esqueci a senha" dependem de um serviço de envio de e-mail (decidido em 2026-11-17: lançar sem).
- Os botões da landing devem apontar para `https://app.orariapp.com.br/cadastro?segmento=<segmento>`.
