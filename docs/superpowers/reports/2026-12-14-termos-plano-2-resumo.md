# Termos — Plano 2 (frontend): resumo da implementação

Branch `feature/termos`, worktree `frontend-termos`. Commits locais, sem push:
`12a701a..fc9947d` (10 commits). Plano: `docs/superpowers/plans/2026-12-10-termos-plano-2-envio-assinatura.md`.
O resumo do backend está em `backend-termos/docs/superpowers/reports/2026-12-14-termos-plano-2-resumo.md`.

Cada tarefa foi feita por um subagente, revisada por outro e corrigida até a
revisão sair limpa. No fim, uma revisão do conjunto inteiro pediu mais uma
rodada de ajustes (último commit).

## O que foi feito, tarefa por tarefa

### 7. Tipos, serviço, ações, situações e acesso (`e18502a`)
- `src/types/term-document.ts`: espelho das respostas da API.
- `src/services/term.service.ts` (`server-only`): todas as chamadas HTTP dos termos.
- `src/app/(admin)/term-actions.ts`: Server Actions que conferem o id (`isUuid`) e
  devolvem `{ ok: true, … }` ou `ActionFailure`.
- `src/components/terms/documents/term-status.ts`: textos e cores dos selos das
  situações, e as regras "pode cancelar / revogar / assinar presencialmente".
- Acesso `terms` ("Termos enviados") só no Clinical; item "Termos" no menu, no
  grupo Portal do cliente; 5 textos novos na auditoria.

**Por quê** esta separação: a página só desenha; regra fica em módulo puro (testável),
HTTP fica no serviço, e a Server Action é a porta entre os dois.

### 8. Área de assinatura e "Minha assinatura" (`4be80b4`, `1452233`, `ed1c879`)
`src/components/terms/signature/`:
- `SignaturePad`: desenho com Pointer Events. Os traços são guardados como pontos
  relativos (0 a 1), por isso girar o aparelho redesenha sem perder nada.
- No celular em pé aparece "Gire o aparelho para assinar" (`RotateToSign`).
- A imagem exportada mantém a proporção do desenho (maior lado 600 px), preta
  sobre branco; o canvas só é redimensionado quando a área muda de tamanho,
  e cada movimento desenha só o pedaço novo (leve em celular simples).
- `MySignatureDialog` no menu do usuário: aparece só para profissional de empresa
  com Termos; ver e desenhar a assinatura salva.

### 9. Envio de termos — `/termos/enviar` (`cba5b49`, `989ba54`)
- Cliente (pode vir pela URL `?cliente=`), profissional responsável, modelos
  (caixas), "Campos do atendimento" montados a partir dos modelos escolhidos
  (campos de mesmo rótulo aparecem uma vez).
- Pré-visualizar, Cancelar, e "Enviar" ou "Assinar e enviar" (quando quem está
  logado é o profissional escolhido **e** tem a permissão Edita).
- Sem assinatura salva, abre "Minha assinatura" e, ao salvar, segue o envio sozinho.
- Só manda os campos dos modelos ainda marcados; botão travado desde o 1º clique
  (clique duplo não envia duas vezes).
- Avisos com link "Alterar cadastro" quando falta CPF/nascimento ou variável.

### 10. Termos enviados, detalhe e assinatura presencial (`30f0220`, `892fffb`, `52bd138`)
- `/termos`: lista com filtros (situação, cliente, período no fuso da empresa) e
  o chip "Só deste envio" quando se chega de um envio com vários termos.
- `/termos/[id]`: selo, texto congelado, itens, campos com rótulo, bloco
  "Assinaturas" e ações conforme permissão e situação (Assinar, Assinar neste
  aparelho, Baixar PDF, Cancelar termo, Registrar revogação).
- Assinatura presencial em tela cheia, 3 passos: ler e marcar itens → confirmar
  CPF e nascimento → assinar. O CPF do cadastro nunca aparece para quem assina.
  O passo de assinar cabe no celular deitado (botões sempre visíveis).
- `/termos/[id]/pdf`: proxy do PDF, como o da anamnese (sem cache, nome genérico).
- Enquanto o PDF é gerado, o detalhe se atualiza a cada 5 s (para em 5 min). Se
  a geração falhar de vez, mostra "Não foi possível gerar o documento." e o
  botão "Gerar de novo".
- Aba "Termos" no histórico do cliente (`?aba=termos`) com "Enviar termos".

### Revisão final (`fc9947d`)
"Minha assinatura" escondida em empresa sem Termos; clique duplo; envio após
salvar a assinatura; PDF com falha; textos "Presencial, com X" e "Só deste envio";
motivo obrigatório mostrado no campo; botão "Voltar" no passo de assinar;
`.catch` nas buscas; download do PDF sem duplicar.

## Testes
Suíte completa: 113 arquivos, 894 testes passando; `tsc` limpo; lint sem erros.
**Nada foi testado no navegador ainda** (Tarefa 11).

## Falta (Tarefa 11)
- Roteiro no navegador: desktop, celular deitado/em pé, tema escuro (ver o plano).
- Documentação de tela (`docs/screens/termos.md`), regras de negócio do backend e
  skill `orari-ui` — propostas a aplicar só com o seu OK.

## Pendências conhecidas (nada bloqueia)
- `SendTermsForm` com ~460 linhas (dá para extrair "Campos do atendimento").
- O `loading.tsx` da lista aparece também ao abrir um termo ou o envio.
- Download do PDF sem indicação visual de "baixando".
