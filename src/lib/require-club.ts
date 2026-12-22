import "server-only";

import { notFound } from "next/navigation";
import { requireFeature } from "@/lib/require-feature";
import type { AccessAction } from "@/types/company-access";

/** Páginas do Clube: só o ADMIN, e só com a funcionalidade liberada. */
export async function requireClub(action: AccessAction = "view") {
  const user = await requireFeature("club", action);
  if (user.type !== "ADMIN") notFound();
  return user;
}
