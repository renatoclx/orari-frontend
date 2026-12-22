import { SUBSCRIPTION_STATUS } from "@/components/club/club-text";
import { Badge } from "@/components/ui/badge";
import type { ClubSubscriptionStatus } from "@/types/club";

/** Situação da assinatura do clube. */
export function ClubSubscriptionBadge({
  status,
}: {
  status: ClubSubscriptionStatus;
}) {
  const { label, variant } = SUBSCRIPTION_STATUS[status];
  return <Badge variant={variant}>{label}</Badge>;
}
