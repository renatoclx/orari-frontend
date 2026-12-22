import { notFound } from "next/navigation";
import { ClubForm } from "@/components/club/ClubForm";
import { ApiError } from "@/services/api";
import { getClub } from "@/services/club.service";
import { listServices } from "@/services/service.service";

type ClubFormPageProps = {
  /** Na alteração, o clube; sem ele, é o cadastro. */
  id?: string;
};

// Cadastro e alteração do clube: busca os serviços (e o clube) no servidor.
export async function ClubFormPage({ id }: ClubFormPageProps) {
  const [services, club] = await Promise.all([
    listServices({ page: 1, limit: 100 }),
    id
      ? getClub(id).catch((error: unknown) => {
          if (error instanceof ApiError && error.status === 404) notFound();
          throw error;
        })
      : undefined,
  ]);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">
          {club ? "Alterar clube" : "Novo clube"}
        </h1>
        {club && (
          <p className="text-sm text-muted-foreground">
            Quem já assina só muda se você quiser. Perguntamos ao salvar.
          </p>
        )}
      </div>
      <ClubForm club={club} services={services.items} />
    </div>
  );
}
