import Link from "next/link";
import { cn } from "cn";
import {
  visibleHistoryTabs,
  type HistoryTab,
  type HistoryTabAccess,
} from "@/components/people/history/history-tabs";
import { ScrollableTabList } from "@/components/people/history/ScrollableTabList";

/** Abas do histórico como links (a aba vai na URL; cada uma busca os próprios dados). */
export function HistoryTabs({
  basePath,
  current,
  access,
}: {
  basePath: string;
  current: HistoryTab;
  /** Anamnese, Termos e Clube só aparecem para quem tem acesso à funcionalidade. */
  access: HistoryTabAccess;
}) {
  return (
    <nav aria-label="Histórico do cliente" className="border-b border-border">
      <ScrollableTabList
        activeKey={current}
        className="-mb-px flex gap-1 overflow-x-auto"
      >
        {visibleHistoryTabs(access).map((tab) => {
          const active = tab.id === current;
          return (
            <li key={tab.id}>
              <Link
                href={`${basePath}?aba=${tab.id}`}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-10 items-center border-b-2 px-4 text-sm whitespace-nowrap",
                  active
                    ? "border-primary font-medium text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ScrollableTabList>
    </nav>
  );
}
