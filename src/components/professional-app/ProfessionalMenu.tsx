import { AppNotice } from "@/components/client-app/AppNotice";
import Link from "next/link";
import {
  BellRing,
  ChevronRight,
  FileSignature,
  LockKeyhole,
  LogOut,
} from "lucide-react";
import { termsCount } from "@/components/client-app/terms/app-terms";
import { ApiError } from "@/services/api";
import {
  getProfessionalHome,
  getProfessionalMe,
} from "@/services/app-pro.service";
import { getProMySignature } from "@/services/app-pro-term.service";
import { canAccess } from "@/utils/access";
import { ProMySignatureRow } from "./terms/ProMySignatureRow";
import { ProfessionalLogoutForm } from "./ProfessionalLogoutForm";
import { formatPhone, getInitials } from "@/utils/format";

// Mesma linha do menu do cliente: ícone, título, explicação e seta.
const rowClass =
  "flex w-full items-center gap-4 border-b border-border py-5 text-left";

/**
 * Menu do app para quem entrou como profissional: quem é, Segurança (troca da
 * própria senha) e Sair. `senhaTrocada`: aviso depois de trocar a senha.
 */
export async function ProfessionalMenu({
  senhaTrocada,
}: {
  senhaTrocada: boolean;
}) {
  const me = await getProfessionalMe();
  // Termos só para quem tem a funcionalidade; a contagem e a assinatura salva
  // são extras: se a API falhar só nelas, o menu abre sem o número.
  const hasTerms = canAccess(me.access, "terms");
  const [pendingTerms, signature] = hasTerms
    ? await Promise.all([
        getProfessionalHome().then(
          (home) => home.pendingTerms,
          (error: unknown) => {
            if (error instanceof ApiError) return 0;
            throw error;
          },
        ),
        getProMySignature().catch((error: unknown) => {
          if (error instanceof ApiError) return { image: null, style: null };
          throw error;
        }),
      ])
    : [0, null];
  return (
    <>
      <header className="flex items-center gap-4">
        <span
          aria-hidden="true"
          className="grid size-16 shrink-0 place-items-center rounded-full bg-primary/20 text-xl font-bold text-primary"
        >
          {getInitials(me.name)}
        </span>
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold">{me.name}</h1>
          {me.phone && (
            <p className="truncate text-sm text-muted-foreground tabular-nums">
              {formatPhone(me.phone)}
            </p>
          )}
          <p className="truncate text-sm text-muted-foreground">
            {me.company.name}
          </p>
        </div>
      </header>

      {senhaTrocada && (
        <AppNotice
          param="senha"
          message="Senha trocada. Os outros aparelhos saíram da sua conta."
        />
      )}

      <nav aria-label="Opções da conta" className="border-t border-border">
        <Link href="/app/menu/notificacoes" className={rowClass}>
          <BellRing className="size-6 shrink-0" aria-hidden="true" />
          <span className="min-w-0 flex-1 space-y-0.5">
            <span className="block font-medium">Avisos no celular</span>
            <span className="block text-sm text-muted-foreground">
              Ative neste aparelho e escolha o que chega
            </span>
          </span>
          <ChevronRight
            className="size-5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
        </Link>
        {hasTerms && (
          <>
            <Link href="/app/termos" className={rowClass}>
              <FileSignature className="size-6 shrink-0" aria-hidden="true" />
              <span className="min-w-0 flex-1 space-y-0.5">
                <span className="block font-medium">
                  Documentos para assinar
                </span>
                <span className="block text-sm text-muted-foreground">
                  {pendingTerms > 0
                    ? `${termsCount(pendingTerms)} esperando você`
                    : "Nenhum documento esperando"}
                </span>
              </span>
              {pendingTerms > 0 && (
                <span className="grid h-6 min-w-6 shrink-0 place-items-center rounded-full bg-primary px-1.5 text-xs font-bold text-primary-foreground tabular-nums">
                  {pendingTerms}
                  <span className="sr-only"> para assinar</span>
                </span>
              )}
              <ChevronRight
                className="size-5 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
            </Link>
            <ProMySignatureRow
              initialImage={signature?.image ?? null}
              suggestedName={me.name}
              canEdit={canAccess(me.access, "terms", "edit")}
              className={rowClass}
            />
          </>
        )}
        <Link href="/app/menu/senha" className={rowClass}>
          <LockKeyhole className="size-6 shrink-0" aria-hidden="true" />
          <span className="min-w-0 flex-1 space-y-0.5">
            <span className="block font-medium">Segurança</span>
            <span className="block text-sm text-muted-foreground">
              Altere sua senha de acesso
            </span>
          </span>
          <ChevronRight
            className="size-5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
        </Link>
        <ProfessionalLogoutForm>
          <button type="submit" className={`${rowClass} cursor-pointer`}>
            <LogOut className="size-6 shrink-0" aria-hidden="true" />
            <span className="min-w-0 flex-1 space-y-0.5">
              <span className="block font-medium">Sair</span>
              <span className="block text-sm text-muted-foreground">
                Só deste aparelho
              </span>
            </span>
          </button>
        </ProfessionalLogoutForm>
      </nav>
    </>
  );
}
