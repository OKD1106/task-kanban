import { CalendarIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  formatDueDate,
  formatLocalDate,
  getDueState,
} from "@/lib/tasks/dueDate";

const warnings = {
  overdue: { label: "期限切れ", variant: "destructive" },
  today: { label: "今日まで", variant: "default" },
  soon: { label: "まもなく", variant: "outline" },
} as const;

// カードの期限表示。完了したタスクには警告を出さない
export function DueDate({
  dueDate,
  isDone,
}: {
  dueDate: string;
  isDone: boolean;
}) {
  const today = formatLocalDate(new Date());
  const state = getDueState(dueDate, today);
  const warning = isDone || state === "later" ? null : warnings[state];
  const date = (
    <time dateTime={dueDate}>{formatDueDate(dueDate, today)}</time>
  );

  if (warning) {
    return (
      <Badge variant={warning.variant}>
        <CalendarIcon aria-hidden="true" />
        {warning.label} {date}
      </Badge>
    );
  }

  return (
    <p className="flex items-center gap-1 text-xs text-muted-foreground">
      <CalendarIcon aria-hidden="true" className="size-3" />
      <span className="sr-only">期限</span>
      {date}
    </p>
  );
}
