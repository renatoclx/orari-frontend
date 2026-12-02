# Manual do usuário (PDF)

Gera `manual-usuario.pdf` (A4, pt-BR) a partir de `manual.html` + `manual.css`,
com capturas de tela de uma clínica fictícia ("Clínica Bem-Estar").
`images/` e o PDF não vão para o git (`.gitignore`): são regenerados.

## Regenerar

1. Banco local de desenvolvimento, API (3333) e frontend (`npm run dev`, 3000) no ar.
2. Dados fictícios: `demo/demo-1.mjs`, `demo-2.mjs`, `demo-3.mjs` (nessa ordem;
   usam `lib-api.mjs`, `lib-demo.mjs` e `avatars.mjs`).
3. Chrome com depuração remota: `google-chrome --headless=new --remote-debugging-port=9333`.
4. Capturas: `node scripts/cap-1-inicio.mjs` … `cap-5-financeiro.mjs` (gravam em `images/`).
5. PDF: `node build.mjs` (precisa de `google-chrome`, `pdftotext` e `pdfinfo`).
6. Manual de Turmas (`manual-turmas.pdf`): usa o "Studio Aurora" (login em
   `scripts/demo-config.mjs`, `AURORA`). Capturas com `node scripts/cap-7-turmas.mjs`
   (só abre telas; não grava nada), `scripts/cap-8-encaixe-turma.mjs` (imagem 103, também sem gravar) e PDF com `node build.mjs manual-turmas`.
7. Tela **Ajuda** do sistema: depois de regerar um PDF, copie-o para
   `public/manuais/` (`manual-usuario.pdf` vai como `manual-administrador.pdf`;
   os outros com o mesmo nome) e faça o commit. A lista da tela fica em
   `src/components/help/manuals.ts`.

8. Manuais do Portal do cliente, do app do cliente e de Mensagens
   (`manual-portal.pdf`, `manual-app.pdf`, `manual-mensagens.pdf`), no "Studio Aurora":
   - ligue "Aparecer na busca" do Aurora (com um segmento) só durante as capturas;
   - `node scripts/cap-9-app.mjs conta`: **grava** a conta da cliente fictícia
     "Ana Demo" (`AURORA_APP`, telefone de teste 31990009999), a entrada no Aurora
     e um agendamento; ponha avisos de exemplo na caixa dela (`client_messages`) e
     rode `node scripts/cap-9-app.mjs avisos`;
   - `node scripts/cap-10-portal-mensagens.mjs`: telas da clínica (gera um link de
     acesso da Ana; a mensagem de Enviar não é enviada);
   - depois, **apague tudo o que é da Ana** (conta, sessões, avisos, o cadastro no
     Aurora com contato, link e agendamento) e volte a busca do Aurora como estava;
   - PDFs: `node build.mjs manual-portal`, `manual-app` e `manual-mensagens`.

O sumário é numerado pelo `build.mjs` em duas passadas. Textos: `manual.html`.

9. Manuais de Relatórios e Dashboard, de Comissões e de Contas a pagar
   (`manual-relatorios.pdf`, `manual-comissoes.pdf`, `manual-contas-a-pagar.pdf`):
   - **Relatórios** e as imagens 28, 29 e 33 do manual do administrador:
     `node scripts/cap-11-relatorios.mjs`, na Clínica Bem-Estar, período de
     outubro de 2026. **Só leitura** (abre telas e fecha os diálogos sem salvar).
   - **Comissões e Contas a pagar**: `node scripts/cap-12-comissoes-contas.mjs`, no
     Studio Aurora. Antes: comissões **em aberto** de um profissional (o roteiro usa
     a Camila Rocha), fornecedores com nomes de demonstração (CNPJ e categoria
     principal) e clientes com nomes fictícios em todas as telas. O roteiro
     **grava um fechamento** (para a "Comissão fechada", o recibo e a conta
     gerada); depois, apague o fechamento, a conta paga dele e o que foi criado
     para as capturas, e volte os nomes como estavam.
   - O recorte do menu ⋮ (`f08-mais-acoes.png`) sai pelo Playwright, com clique
     real: pelo CDP o menu abre no canto da tela.
   - PDFs: `node build.mjs manual-relatorios`, `manual-comissoes` e
     `manual-contas-a-pagar`; copie-os para `public/manuais/`.

10. Avisos, sino e Primeiros passos (imagens `n01`, `n02`, `m01`, `m04`, `m05`, `a06`,
    `a07`, `a14` e `pro-13` a `pro-15`, nos manuais do administrador, de Mensagens, do
    app do cliente e do app do profissional): `node scripts/cap-13-avisos.mjs`, com
    `DATABASE_URL` do banco local e a conta de um cliente de teste em
    `CLIENT_PHONE` e `CLIENT_PASSWORD`. Usa o Playwright (Studio Aurora e Clínica
    Nova Teste). **Insere avisos de exemplo** (e esconde os existentes durante a
    captura) e **apaga/restaura tudo** ao terminar; não grava agendamento nem mensagem.
    A tela de entrar do app (`a01` e `pro-01`) é uma captura simples de `/app/entrar`.

11. Manual da plataforma (`manual-super-admin.pdf`, imagens `s01` a `s16`), para o
    SUPER_ADMIN: `SA_TOKEN=<token do SUPER_ADMIN local> node scripts/cap-14-super-admin.mjs`.
    Usa o Playwright e a API local. **Grava** assinaturas e pagamentos fictícios no
    Aurora, Orari Demo, John Doe, Renatone e Bela Vista e uma assinatura na Clínica
    Nova Teste (a Clínica Bem-Estar só aparece nas listas); a faixa do teste e o
    somente leitura saem do login da Marina (Aurora). Sem a senha do SUPER_ADMIN
    local, o token pode ser assinado com o `JWT_SECRET` do `.env` do backend
    (`sub` = id do usuário SUPER_ADMIN). Depois, **apague tudo** no banco local:
    `delete from subscription_payments; delete from company_subscriptions;` e os
    `audit_logs` das ações `SUBSCRIPTION_*`. PDF: `node build.mjs manual-super-admin`;
    copie para `public/manuais/`. A Ajuda mostra só este manual ao SUPER_ADMIN.

12. Ajustes de 24/11/2026 (imagens `01-login`, `03-menu-usuario`, `a07-agendar`,
    `a07b-confirmar` e `pro-04-agenda`, nos manuais do administrador, do app do
    cliente e do app do profissional): `CLIENT_PHONE=... CLIENT_PASSWORD=...
    PRO_PASSWORD=... node scripts/cap-15-ajustes.mjs`, no Studio Aurora (Marina,
    Camila e uma conta de cliente do Aurora; o Agendar não mostra o nome de quem
    entrou). Usa o Playwright e **só abre telas**: para no resumo do agendamento,
    sem confirmar. PDFs: `node build.mjs`, `manual-app` e `manual-app-profissional`;
    copie-os para `public/manuais/`. As outras imagens do app ainda estão com a
    fonte antiga (Jakarta); o app passou a usar a Inter.

13. Manual de Pilates mensal (`manual-pilates-mensal.pdf`, imagens `pm01` a `pm07`),
    para o estúdio que cobra mensalidade (plano 1x/2x por semana, 12 meses a 0%):
    `node scripts/cap-16-pilates-mensal.mjs`, no Studio Aurora. Usa o Playwright e
    **só abre e preenche telas** (não salva serviço nem plano, não contrata, não
    repõe e não cancela). Precisa de uma contratação mensal em turma no Aurora
    (padrão: a da Sofia Barreto; outra pelo `CLIENT_PLAN_ID`). PDF:
    `node build.mjs manual-pilates-mensal`; copie para `public/manuais/`.

14. Recorrências, contratações e turmas de dezembro/2026 (filtro e ordenação das
    recorrências, aviso de plano vigente, Alterar agenda, Trocar plano, alterar
    horários da turma e Trocar turma ou dias): `node scripts/cap-17-contratacoes-turmas.mjs`,
    no Studio Aurora. Imagens `18`, `19`, `24`, `24b`, `24c` e `25` (administrador),
    `84b`, `95` e `99b` (Turmas) e `pm03b` (Pilates mensal). Usa o Playwright e
    **só abre e preenche telas**: não cadastra, não contrata, não troca plano nem
    turma e não salva a turma. Precisa da contratação mensal em turma da Sofia
    Barreto (`CLIENT_PLAN_ID`) e da recorrência em turma da Fernanda Gomes
    (`RECURRENCE_ID`). PDFs: `node build.mjs`, `manual-turmas` e
    `manual-pilates-mensal`; copie-os para `public/manuais/` (o do administrador
    como `manual-administrador.pdf`).
