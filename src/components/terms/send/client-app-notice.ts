/**
 * Decide se o envio avisa "cliente ainda não usa o app". O cadastro do cliente
 * (`clientAccountId`: nulo = sem conta) vale já ao escolhê-lo; quando a lista não
 * traz esse dado, vale a resposta da prévia (`previewSaysNoApp`).
 */
export function showNoAppNotice(
  clientAppEnabled: boolean,
  client: { clientAccountId?: string | null } | undefined,
  previewSaysNoApp: boolean,
): boolean {
  if (!clientAppEnabled) return false;
  if (client && client.clientAccountId !== undefined) {
    return client.clientAccountId === null;
  }
  return previewSaysNoApp;
}
