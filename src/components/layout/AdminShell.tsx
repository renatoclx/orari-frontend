"use client";

import { Suspense, useState } from "react";
import { AnamnesisAccessProvider } from "@/components/anamnesis/AnamnesisAccessProvider";
import { AccessProvider } from "@/components/layout/Access";
import { ActionBar } from "@/components/layout/ActionBar";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { WelcomeToast } from "@/components/layout/WelcomeToast";
import { panelSegment } from "@/components/layout/panel-segment";
import { SIDEBAR_COOKIE } from "@/components/layout/sidebar-cookie";
import { SubscriptionBanner } from "@/components/layout/SubscriptionBanner";
import type { SubscriptionNotice } from "@/components/layout/subscription-notice";
import { OnboardingDialogHost } from "@/components/onboarding/OnboardingDialogHost";
import { anamnesisAccess } from "@/utils/anamnesis-access";
import { canAccess } from "@/utils/access";
import type { CurrentUser } from "@/types/auth";

type AdminShellProps = {
  defaultCollapsed: boolean;
  user: CurrentUser;
  /** Aviso da assinatura (teste, atraso, somente leitura); nulo quando não há. */
  notice: SubscriptionNotice | null;
  children: React.ReactNode;
};

/** Moldura da área administrativa: sidebar, header, barra de ações e conteúdo. */
export function AdminShell({
  defaultCollapsed,
  user,
  notice,
  children,
}: AdminShellProps) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);

  function toggleCollapsed() {
    const next = !collapsed;
    setCollapsed(next);
    document.cookie = `${SIDEBAR_COOKIE}=${next}; path=/; max-age=31536000`;
  }

  // Fichas: o perfil do usuário e também a empresa ter a anamnese liberada.
  const canAccessRecords =
    anamnesisAccess(user).canAccess && canAccess(user.access, "anamnesis");

  const segment = panelSegment(user.company.segment);

  return (
    <AccessProvider access={user.access}>
      <AnamnesisAccessProvider canAccess={canAccessRecords}>
        {/* Primeiro item do teclado: leva ao conteúdo sem passar por todo o menu. */}
        <a
          href="#conteudo"
          className="sr-only z-50 rounded-control bg-card px-4 py-2 text-sm font-medium text-foreground shadow-lg focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:px-4 focus:py-2"
        >
          Pular para o conteúdo
        </a>
        {/* data-segment: as cores do painel (segments.css), já no HTML do servidor. */}
        <div
          data-segment={segment}
          className="flex h-dvh overflow-hidden bg-background text-foreground"
        >
          <Sidebar
            isSuperAdmin={user.type === "SUPER_ADMIN"}
            isAdmin={anamnesisAccess(user).isAdmin}
            canAccessAnamnesis={canAccessRecords}
            access={user.access}
            segment={segment}
            collapsed={collapsed}
            onToggleCollapsed={toggleCollapsed}
            mobileOpen={mobileOpen}
            onCloseMobile={() => setMobileOpen(false)}
          />

          <div className="flex min-w-0 flex-1 flex-col">
            <Header
              user={user}
              segment={segment}
              onOpenMobile={() => setMobileOpen(true)}
            />
            {notice && <SubscriptionBanner notice={notice} />}
            {/* A página não rola: cada componente cuida da própria rolagem. */}
            <main
              id="conteudo"
              tabIndex={-1}
              className="flex min-h-0 flex-1 flex-col p-4 md:p-8"
            >
              {children}
            </main>
          </div>

          {/* Atalhos da agenda: o SUPER_ADMIN não usa a aplicação da empresa. */}
          {user.type !== "SUPER_ADMIN" && (
            <ActionBar timeZone={user.company.timezone} />
          )}
          <WelcomeToast userName={user.name} />
          {/* Primeiros passos: só o ADMIN; abre por ?passos=1 (notificação). */}
          {user.type === "ADMIN" && (
            <Suspense>
              <OnboardingDialogHost />
            </Suspense>
          )}
        </div>
      </AnamnesisAccessProvider>
    </AccessProvider>
  );
}
