import { Skeleton } from "@/components/ui/skeleton";

// Esqueleto enquanto a Visão geral do Clube carrega.
export function ClubOverviewLoading() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-6">
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Visão geral</h1>
        <Skeleton className="h-10 w-80 max-w-full" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <Skeleton key={index} className="h-24 rounded-card" />
        ))}
      </div>
      <Skeleton className="min-h-48 flex-1 rounded-card" />
    </div>
  );
}
