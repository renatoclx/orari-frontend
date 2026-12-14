// Regra pura dos termos no app do profissional (sem React).

/**
 * A API recusa assinar (400) quando o profissional não tem assinatura salva.
 * A tela usa isso para levá-lo a "Minha assinatura" em vez de só mostrar o erro.
 */
export function isMissingSignatureMessage(message: string): boolean {
  return message.toLowerCase().includes("cadastre sua assinatura");
}
