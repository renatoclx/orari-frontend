import type { Metadata } from "next";
import { SignupForm } from "@/components/auth/SignupForm";
import { planFromQuery } from "@/components/auth/signup-validation";

export const metadata: Metadata = {
  title: "Teste grátis | Orari",
};

/**
 * Cadastro sozinho (screens/cadastro.md): o plano sai do segmento da landing
 * (?segmento=essential|barber|salon|clinical; sem ele, o Plus). O ?plano= é dos
 * links antigos, que continuam valendo.
 */
export default async function SignupPage({
  searchParams,
}: PageProps<"/cadastro">) {
  const { segmento, plano } = await searchParams;
  return (
    <div className="w-full max-w-md">
      <div className="mb-6 space-y-2">
        <h1 className="text-2xl font-semibold">Teste o Orari por 20 dias</h1>
        <p className="text-sm text-muted-foreground">
          Crie a conta do seu negócio e comece a agendar agora mesmo.
        </p>
      </div>
      <SignupForm initialPlan={planFromQuery(segmento ?? plano)} />
    </div>
  );
}
