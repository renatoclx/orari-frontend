"use client";

import { useRouter } from "next/navigation";
import { changeDate } from "@/components/client-portfolio/portfolio-filters";
import {
  activePreset,
  CLUB_OVERVIEW_PATH,
  type DayRange,
  periodPresets,
} from "@/components/club/overview/overview-filters";
import { packagesReportQuery } from "@/components/packages-report/packages-report-filters";
import { DatePicker } from "@/components/shared/DatePicker";
import { Button } from "@/components/ui/button";

/**
 * Período da Visão geral (na URL): os atalhos e as duas datas. No celular
 * ficam só os atalhos, que cabem numa linha.
 */
export function ClubOverviewToolbar({
  filters,
  today,
}: {
  /** Vazias = este mês. */
  filters: DayRange;
  today: string;
}) {
  const router = useRouter();
  const presets = periodPresets(today);
  const month = presets.find((item) => item.id === "month")!;
  const active = activePreset(filters, today);

  function change(range: DayRange) {
    const query = packagesReportQuery(range, month).toString();
    router.push(query ? `${CLUB_OVERVIEW_PATH}?${query}` : CLUB_OVERVIEW_PATH);
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div
        role="group"
        aria-label="Período"
        className="grid grid-cols-3 gap-2 max-sm:w-full"
      >
        {presets.map(({ id, label, from, to }) => (
          <Button
            key={id}
            type="button"
            variant="outline"
            className="aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary max-sm:px-2"
            aria-pressed={active?.id === id}
            onClick={() => change({ from, to })}
          >
            {label}
          </Button>
        ))}
      </div>
      <div className="w-44 max-sm:hidden">
        <DatePicker
          key={`from-${filters.from}`}
          id="club-overview-from"
          name="from"
          placeholder="Período de"
          initialValue={filters.from || month.from}
          onValueChange={(value) =>
            change(changeDate(filters, month, "from", value))
          }
        />
      </div>
      <div className="w-44 max-sm:hidden">
        <DatePicker
          key={`to-${filters.to}`}
          id="club-overview-to"
          name="to"
          placeholder="Período até"
          // O mês atual termina no futuro: o fim do mês precisa ser escolhível.
          maxDate={new Date(new Date().getFullYear() + 1, 11, 31)}
          initialValue={filters.to || month.to}
          onValueChange={(value) =>
            change(changeDate(filters, month, "to", value))
          }
        />
      </div>
    </div>
  );
}
