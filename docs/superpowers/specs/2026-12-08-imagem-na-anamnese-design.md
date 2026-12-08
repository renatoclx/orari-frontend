# Pergunta do tipo Imagem (anamnese) — design

Data: 2026-12-08. Projetos: backend (`../backend`) e frontend.

## Intenção

O profissional precisa anexar fotos à ficha de anamnese, tiradas na hora pela
câmera (sobretudo no celular, no PWA que vem a seguir) ou escolhidas da galeria,
cada uma com uma legenda. As fotos se acumulam a cada acompanhamento, para que
a ficha guarde a evolução e, mais adiante, permita um "antes e depois".

Fotos do rosto ou do corpo de uma cliente são dado sensível (LGPD): têm de ter a
mesma proteção do resto da ficha, que é criptografada.

## Decidido com o usuário

- **Tipo novo de pergunta: Imagem** (`IMAGE`), que o ADMIN põe no modelo de ficha.
- **Legenda** por foto, escrita pelo profissional ao anexar; aparece embaixo da imagem.
- **As fotos se acumulam:** cada acompanhamento acrescenta fotos; as anteriores
  continuam na ficha (como o mapa de aplicação).
- **Foto gravada pode ser removida:** só o ADMIN, informando o motivo; a remoção
  entra na Auditoria da anamnese.
- **Guarda: caminho A** — arquivo criptografado no servidor, entregue só pela API.
- **Fotos uniformes:** na galeria e no PDF, todas no mesmo tamanho, **quadradas**,
  **pequenas** (o PDF não pode ficar enorme) e com **cantos arredondados**.

## Objetivos

- Anexar fotos (câmera ou galeria) no preenchimento da ficha inicial e nos acompanhamentos.
- Ver as fotos na Situação atual, agrupadas por data, e abri-las em tamanho grande.
- Imprimir as fotos no PDF da ficha.
- Remover, pelo ADMIN, uma foto gravada por engano, com rastro na Auditoria.

## Fora do escopo (agora)

- Tela de "antes e depois" lado a lado (o formato dos dados já permite).
- Editar a legenda de uma foto já gravada.
- Desenhar ou marcar por cima da foto.
- Vídeo ou outros arquivos (PDF de exame etc.).

## Anti-objetivos

- Foto clínica acessível por link aberto, sem login, ou guardada sem criptografia.
- Foto removida que continua existindo em disco.
- Banco de dados inchado com as imagens.

## Abordagens consideradas

- **A. Arquivo criptografado no servidor, entregue só pela API (escolhida).**
  Banco leve, mesma proteção e mesma regra de acesso da ficha. Custo: a pasta
  entra no backup (já entra: `uploads-*.tgz`) e é preciso limpar fotos enviadas
  e nunca gravadas.
- **B. Imagem criptografada dentro do banco.** Backup e gravação juntos, mas o
  banco cresce vários GB e o backup diário fica lento. Descartada.
- **C. Pasta de fotos atual, com link assinado.** Rápida, mas sem criptografia e
  acessível a quem tiver o link aberto. Descartada para foto clínica.

## Como funciona

### Resposta

`{ images: [{ id, caption, date }] }`, criptografada como as demais respostas.

- `id`: UUID da foto (tabela abaixo). `caption`: opcional, até 200 caracteres,
  sem espaços nas pontas. `date`: AAAA-MM-DD, a data da consulta do registro em
  que a foto entrou — **definida pelo servidor**, não digitada.
- De 1 a **20 fotos** por pergunta (contando só as não removidas).
- Acumula como o mapa: no acompanhamento, as fotos do último registro que
  respondeu a pergunta vêm na mesma ordem e iguais (id, legenda, data), e as
  novas vão para o fim. Fotos removidas pelo ADMIN não precisam vir.

### Tabela `AnamnesisImage`

`id`, `companyId`, `clientId`, `uploadedByUserId`, `anamnesisId?` e `entryId?`
(preenchidos quando o registro é gravado), `mimeType` (jpeg/png), `size`,
`thumbSize`, `createdAt`, `attachedAt?`, `removedAt?`, `removedByUserId?`,
`removedReason?`.

- Enviada e não gravada (`attachedAt` nulo): apagada por uma limpeza automática
  depois de 24 h (arquivo e linha).
- Ao gravar o registro, o servidor confere que cada foto nova é da mesma empresa
  e do mesmo cliente, foi enviada por quem está gravando, ainda não foi usada e
  não foi removida; e então a liga ao registro.

### Arquivo

- Dois arquivos por foto, na pasta `UPLOADS_DIR/anamnesis/`: a foto
  (`<id>.bin`) e a **miniatura quadrada** (`<id>-thumb.bin`), ambos cifrados em
  AES-256-GCM com a chave da anamnese (`ANAMNESIS_ENCRYPTION_KEY`; IV novo por
  arquivo). Remover a foto apaga os dois.
- **O `/uploads` público não entrega essa pasta** (o porteiro `uploadsGate` a
  recusa; um teste fixa isso). Mesmo que entregasse, o conteúdo está cifrado.
- Entra no backup diário (`uploads-*.tgz`), que já cobre a pasta de envios.

### Envio e exibição

- **Envio:** `POST` de uma foto por vez (multipart), antes de gravar o registro;
  devolve o `id`. Aceita JPEG ou PNG conferidos pelo conteúdo (`image-type.ts`),
  até 5 MB. Quem envia precisa ter acesso às fichas daquele cliente (ADMIN ou
  profissional vinculado, como na anamnese).
- **Redução no aparelho:** antes de enviar, o navegador gera duas versões, sem
  biblioteca de imagem no servidor:
  - a **foto**, reduzida para no máximo 1600 px no lado maior, em JPEG, sem
    recorte (é a que abre em tamanho grande);
  - a **miniatura quadrada**, 480 × 480 px, recortada do centro da foto, em JPEG
    (dezenas de KB). É a única usada na galeria e no PDF, o que deixa todas as
    fotos do mesmo tamanho e o PDF leve.
  O envio leva as duas no mesmo `POST`; o servidor confere as duas (tipo pelo
  conteúdo; a miniatura até 200 KB).
- **Exibição:** `GET` da foto ou da miniatura pela API, que confere o acesso à ficha, decifra e
  entrega com `Cache-Control: private`. Foto removida: 404. No frontend, a
  imagem passa por uma rota própria do Next que repassa a sessão (o navegador não
  fala direto com a API).

### Remoção (ADMIN)

- Na foto aberta em tamanho grande, o ADMIN vê "Remover foto"; o diálogo pede o
  motivo (obrigatório, até 500 caracteres) e confirma.
- O servidor marca `removedAt`, `removedByUserId` e `removedReason`, **apaga o
  arquivo** e registra na Auditoria (ação nova, `ANAMNESIS_IMAGE_REMOVED`, com a
  ficha e o motivo; nunca a imagem).
- As respostas já gravadas não são reescritas: quem lê a ficha (tela e PDF)
  ignora as fotos removidas.

### Telas

- **Preenchimento (ficha inicial e acompanhamento):** a pergunta mostra as fotos
  já gravadas (só leitura) e os botões "Tirar foto" (câmera, reaproveitando o
  `CameraCaptureDialog`, sem o recorte quadrado) e "Escolher foto". Cada foto
  nova aparece com o campo de legenda e pode ser removida antes de registrar.
  Enquanto envia, a miniatura mostra o andamento; se falhar, "Tentar de novo".
- **Situação atual:** galeria por data, da mais antiga para a mais recente, com
  a legenda embaixo de cada miniatura. Todas as miniaturas quadradas, do mesmo
  tamanho (cerca de 112 px), com cantos arredondados (token de raio do projeto)
  e a legenda quebrando linha na largura da miniatura. Clicar abre a foto
  inteira (sem recorte), também com cantos arredondados.
- **Histórico de acompanhamentos:** só o texto da evolução (como o mapa).
- **PDF:** fotos agrupadas por data, só as miniaturas, quadradas e pequenas
  (cerca de 3,5 cm, quatro por linha), com cantos arredondados e a legenda
  embaixo; o histórico do PDF não repete as fotos. Se o pdfmake não arredondar o
  recorte da imagem, os cantos são desenhados por cima na cor do papel.

## Restrições

- Mesmas regras de acesso da anamnese (ADMIN e profissional vinculado); a API
  barra, o frontend esconde.
- Textos da interface em linguagem simples (skill `orari-ui`).
- Uma foto removida nunca volta: nem na tela, nem no PDF, nem por link.

## Deixado para quem implementar

- Nome e caminho exato das rotas da API e da rota do Next que repassa a imagem.
- Como reduzir a foto no navegador (canvas) e a qualidade do JPEG.
- O horário da limpeza das fotos não gravadas (cron já existente no backend).
- O tamanho da foto grande na tela (as miniaturas estão definidas acima).
- Mensagens de erro, seguindo o padrão das respostas da anamnese.

## Documentação a atualizar

- Backend: `docs/business-rules/anamnese.md`, `docs/technical-debt.md` (se a
  pasta local continuar sendo o armazenamento).
- Frontend: `docs/screens/anamnese.md`, skill `orari-ui` (galeria, câmera e
  remoção).
