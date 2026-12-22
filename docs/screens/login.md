# Login e recuperação de senha

## Visual (login, senha e cadastro)

- Fundo com as quatro fotos do portal, cada uma no tom do seu segmento, sob um fade escuro. São só ilustração: o segmento vem da empresa, e o painel abre nas cores dela.
- Sobre as fotos, uma agenda em skeleton bem leve e parada (`AuthAgendaSkeleton`), só ilustração; no computador, some em volta da logo e do cartão.
- Símbolo do Orari com a escrita "orari" ao lado, em branco, e o formulário num cartão de vidro escuro no centro, com brilho em volta. O botão principal é branco, também com brilho, sem cor de segmento.
- A tela é sempre escura, sem o botão de tema; dentro do sistema, o tema continua no menu do usuário.
- A página não rola: formulário mais alto que a tela rola dentro do cartão.

## Login

### Campos

- E-mail
- Senha (com opção de mostrar/ocultar)

### Regras específicas

- Link "Esqueci minha senha" (abaixo do botão Entrar) leva a `/esqueci-senha`.
- Sem login social (Google ou outro OAuth - implementação futura).
- Abaixo do botão, "Ainda não usa o Orari? **Teste grátis por 20 dias**" leva ao cadastro sozinho (`cadastro.md`).

---

## Recuperação de senha

- `/esqueci-senha`: pede o e-mail e mostra sempre a mesma confirmação (não revela se a conta existe). O link vale 1 hora.
- `/redefinir-senha?token=…` (link do e-mail): nova senha e confirmação, uma abaixo da outra, e um olho que mostra as duas. Abre mesmo com uma sessão aberta. Link usado, vencido ou sem token: aviso e "Pedir um novo link". Depois de salvar: "Entrar" (profissional: "Entrar no app"); os aparelhos conectados saem.
