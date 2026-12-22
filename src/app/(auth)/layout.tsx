import Image from "next/image";
import { AuthBackdrop } from "@/components/auth/AuthBackdrop";
import { APP_VERSION } from "@/lib/app-version";

// Telas públicas (login, senha e cadastro): sem sidebar e sem header. O
// formulário fica num cartão de vidro escuro, com brilho em volta, sobre as
// fotos dos segmentos. São sempre escuras (`dark`), qualquer que seja o tema:
// por isso não há o botão de tema aqui. A página não rola: quando o formulário
// é longo (cadastro), quem rola é o cartão. data-auth: cores em segments.css.
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div
      data-auth
      className="dark relative isolate flex h-dvh flex-col overflow-hidden bg-neutral-950 text-foreground [color-scheme:dark]"
    >
      <AuthBackdrop />

      <main className="flex min-h-0 flex-1 flex-col items-center justify-center gap-6 px-4 pt-8 pb-4">
        {/* Símbolo e escrita lado a lado, como uma imagem só para o leitor de tela. */}
        <div className="flex shrink-0 items-center gap-4">
          <Image
            src="/logo/logo-symbol-white.svg"
            alt=""
            width={261}
            height={261}
            className="size-16"
            priority
          />
          <Image
            src="/logo/logo-word-white.svg"
            alt="Orari"
            width={696}
            height={184}
            className="h-10 w-auto"
            priority
          />
        </div>
        {/* O brilho é a sombra clara. relative: o input escondido do Checkbox do
            Radix (aceite dos termos) fica preso aqui e não estica a página. */}
        <div className="relative flex min-h-0 w-full max-w-lg justify-center overflow-y-auto rounded-overlay border border-white/20 bg-neutral-950/65 px-6 py-8 shadow-[0_0_24px_rgb(255_255_255/0.18),0_0_90px_rgb(255_255_255/0.22)] backdrop-blur-xl sm:px-10">
          <div className="flex h-fit w-full justify-center">{children}</div>
        </div>
      </main>

      <footer className="shrink-0 px-6 pb-4 text-center text-xs text-white/70">
        © {new Date().getFullYear()} Orari
        {APP_VERSION && ` · v${APP_VERSION}`}
      </footer>
    </div>
  );
}
