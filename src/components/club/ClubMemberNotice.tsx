"use client";

import { Crown } from "lucide-react";
import { useEffect, useState } from "react";
import { getClubMemberAction } from "@/app/(admin)/appointment-actions";
import { clubTitle, SUBSCRIPTION_STATUS } from "@/components/club/club-text";
import type { ClubMember } from "@/types/club";

/** Faixa "Assinante do Clube X", assim que o cliente é escolhido na agenda. */
export function ClubMemberNotice({ clientId }: { clientId: string }) {
  // O resultado guarda o cliente a que se refere: outro cliente, faixa some.
  const [loaded, setLoaded] = useState<{
    clientId: string;
    member: ClubMember | null;
  }>();

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;
    getClubMemberAction(clientId).then((member) => {
      if (!cancelled) setLoaded({ clientId, member });
    });
    return () => {
      cancelled = true;
    };
  }, [clientId]);

  const member = loaded?.clientId === clientId ? loaded.member : null;
  if (!member) return null;
  return (
    <p
      role="status"
      className="flex items-center gap-2 rounded-control border border-border bg-muted px-3 py-2 text-sm"
    >
      <Crown className="size-4 shrink-0 text-primary" aria-hidden="true" />
      <span>
        Assinante do{" "}
        <strong className="text-primary">{clubTitle(member.clubName)}</strong>
        {member.status !== "ACTIVE" &&
          `, ${SUBSCRIPTION_STATUS[member.status].label}`}
      </span>
    </p>
  );
}
