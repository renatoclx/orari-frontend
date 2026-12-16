import "server-only";

import { notFound } from "next/navigation";
import { requireFeature } from "@/lib/require-feature";

/**
 * Páginas de modelos de termo: só o ADMIN e com a funcionalidade liberada à
 * empresa (plano Clinical). Os demais veem 404; a API recusa de qualquer forma.
 */
export async function requireTermTemplatesAdmin() {
  const user = await requireFeature("term-templates");
  if (user.type !== "ADMIN") notFound();
  return user;
}
