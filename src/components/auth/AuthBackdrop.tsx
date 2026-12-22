"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { AuthAgendaSkeleton } from "@/components/auth/AuthAgendaSkeleton";
import { segmentFromQuery } from "@/components/auth/signup-validation";
import type { CompanySegment } from "@/types/company-segment";

// Na ordem das portas do portal (a página principal do site). Ficam em /logo
// porque o proxy libera essa pasta sem sessão.
const PHOTOS: { segment: CompanySegment; src: string }[] = [
  { segment: "BARBER", src: "/logo/segments/barber.jpg" },
  { segment: "SALON", src: "/logo/segments/salon.jpg" },
  { segment: "CLINICAL", src: "/logo/segments/clinical.jpg" },
  { segment: "ESSENTIAL", src: "/logo/segments/essential.jpg" },
];

/**
 * Fundo das telas públicas: as quatro fotos do portal, cada uma no tom do seu
 * segmento (segments.css). Só ilustração: quem define o segmento é a empresa.
 */
export function AuthBackdrop() {
  return (
    // O endereço só é conhecido no navegador: até lá, as fotos sem destaque.
    <Suspense fallback={<Photos />}>
      <HighlightedPhotos />
    </Suspense>
  );
}

// No cadastro vindo do site (?segmento=), a foto do segmento fica mais clara.
function HighlightedPhotos() {
  const params = useSearchParams();
  const segment = segmentFromQuery(
    params.get("segmento") ?? params.get("plano") ?? undefined,
  );
  return <Photos highlighted={segment || undefined} />;
}

function Photos({ highlighted }: { highlighted?: CompanySegment }) {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 -z-10 grid grid-cols-2 grid-rows-2 sm:grid-cols-4 sm:grid-rows-1"
    >
      {PHOTOS.map(({ segment, src }) => (
        <div
          key={segment}
          data-auth-segment={segment}
          className="relative overflow-hidden bg-(--auth-tone)"
        >
          <Image
            src={src}
            alt=""
            fill
            sizes="(min-width: 640px) 25vw, 50vw"
            priority
            className="object-cover"
          />
          <div
            className={`absolute inset-0 bg-linear-to-t from-(--auth-tone) via-(--auth-tone)/60 to-(--auth-tone)/35 ${
              highlighted && highlighted !== segment ? "bg-black/60" : ""
            }`}
          />
        </div>
      ))}
      {/* Fade único sobre as quatro: escurece no alto e, mais ainda, embaixo. */}
      <div className="absolute inset-0 bg-linear-to-b from-black/80 via-black/65 to-black/95" />
      <AuthAgendaSkeleton />
    </div>
  );
}
