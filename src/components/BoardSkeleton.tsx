import { Skeleton } from "@/components/ui/skeleton";
import { statuses } from "@/lib/tasks/tasks";

export function BoardSkeleton() {
  return (
    <div role="status" className="grid gap-4 md:grid-cols-3">
      <span className="sr-only">読み込み中…</span>
      {statuses.map((status) => (
        <div
          key={status.value}
          className="flex flex-col gap-3 rounded-xl bg-muted/60 p-3"
        >
          <Skeleton className="h-5 w-24 bg-foreground/10" />
          <Skeleton className="h-20 bg-foreground/10" />
          <Skeleton className="h-20 bg-foreground/10" />
        </div>
      ))}
    </div>
  );
}
