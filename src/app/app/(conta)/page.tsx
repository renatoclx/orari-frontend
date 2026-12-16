import { AppNotice } from "@/components/client-app/AppNotice";
import type { Metadata } from "next";
import { PendingTermsCard } from "@/components/client-app/terms/PendingTermsCard";
import { AppTips } from "@/components/client-app/AppTips";
import { FeaturedAppointmentCard } from "@/components/client-app/FeaturedAppointmentCard";
import { InstallPrompt } from "@/components/client-app/InstallPrompt";
import { PushInvite } from "@/components/client-app/PushInvite";
import { ProfessionalHome } from "@/components/professional-app/ProfessionalHome";
import { RecentPlaces } from "@/components/client-app/RecentPlaces";
import { SearchShortcut } from "@/components/client-app/SearchShortcut";
import {
  DEFAULT_TIME_ZONE,
  firstName,
  greetingDate,
} from "@/components/client-app/client-app";
import {
  featuredAppointment,
  recentPlaces,
} from "@/components/client-app/home-feed";
import {
  getAccount,
  listAccountAppointments,
} from "@/services/app-account.service";
import { ApiError } from "@/services/api";
import { getPushInfo } from "@/services/app-push.service";
import { getAppSessionKind } from "@/services/app-session";

export const metadata: Metadata = { title: "Início" };

/**
 * Início do app (screens/app-cliente.md): saudação com a data, o convite para
 * ativar os avisos (enquanto não estão ativados neste aparelho), o atalho de
 * busca, o próximo agendamento (ou o último), as dicas do app e os últimos
 * acessos.
 */
export default async function AppHomePage({ searchParams }: PageProps<"/app">) {
  // Quem entrou como profissional vê o Início dele (a rota e o app são os mesmos).
  if ((await getAppSessionKind()) === "professional") {
    return <ProfessionalHome />;
  }
  const { bemVindo, agendado } = await searchParams;
  const [{ account, places, pendingTerms }, { upcoming, past }, pushInfo] = await Promise.all(
    [
      getAccount(),
      listAccountAppointments(),
      // Os avisos são um extra do Início: se a API falhar só nessa parte, a
      // tela abre sem o convite (a sessão vencida continua indo para Entrar).
      getPushInfo().catch((error: unknown) => {
        if (error instanceof ApiError) return null;
        throw error;
      }),
    ],
  );
  const publicKey = pushInfo?.publicKey ?? null;
  const featured = featuredAppointment(upcoming, past);
  // A data da saudação no fuso do primeiro estabelecimento (todos no Brasil).
  const timeZone = places[0]?.timezone ?? DEFAULT_TIME_ZONE;

  return (
    <>
      <header>
        <h1 className="text-2xl font-semibold">
          Olá <span className="text-primary">{firstName(account.name)}</span>
        </h1>
        <p className="text-sm text-muted-foreground">
          {greetingDate(new Date(), timeZone)}
        </p>
      </header>

      {/* A busca logo abaixo da saudação: o atalho mais usado do Início. */}
      <SearchShortcut />

      {agendado && (
        <AppNotice
          param="agendado"
          message="Agendamento confirmado. Fique de olho nas notificações!"
        />
      )}

      {bemVindo && (
        <AppNotice
          param="bemVindo"
          message="Conta criada. Boas-vindas ao Orari!"
        />
      )}

      {/* Termo esperando a assinatura: é documento do local, vale chamar a atenção. */}
      {pendingTerms > 0 && <PendingTermsCard count={pendingTerms} />}

      {featured && <FeaturedAppointmentCard featured={featured} />}

      {/* Instalar o app (Android: botão do navegador; iPhone: instruções). */}
      <InstallPrompt />

      {/* Sem as chaves no servidor, os avisos estão desligados: sem convite. */}
      {publicKey && <PushInvite publicKey={publicKey} />}

      <AppTips />

      <RecentPlaces places={recentPlaces(places, upcoming, past)} />
    </>
  );
}
