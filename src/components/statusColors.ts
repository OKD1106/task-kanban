import type { TaskStatus } from "@/lib/tasks/tasks";

// 列とステータス選択欄で使う色の目印
export const statusColors: Record<TaskStatus, string> = {
  todo: "bg-sky-500",
  in_progress: "bg-amber-500",
  done: "bg-emerald-500",
};
