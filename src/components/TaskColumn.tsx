import { useDroppable } from "@dnd-kit/react";
import { statusColors } from "@/components/statusColors";
import { TaskCard } from "@/components/TaskCard";
import { Badge } from "@/components/ui/badge";
import type { statuses, Task } from "@/lib/tasks/tasks";

export function TaskColumn({
  status,
  tasks,
  movingIds,
  focusTaskId,
  onEdit,
  onDelete,
}: {
  status: (typeof statuses)[number];
  tasks: Task[];
  movingIds: string[];
  focusTaskId: string | null;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}) {
  const { ref, isDropTarget } = useDroppable({ id: status.value });

  return (
    <section
      ref={ref}
      aria-labelledby={`column-${status.value}`}
      className={`min-w-0 rounded-xl bg-muted/60 p-3 dark:bg-muted/30 ${isDropTarget ? "ring-2 ring-ring" : ""}`}
    >
      <div className="mb-3 flex items-center gap-2 px-1">
        <span
          aria-hidden="true"
          className={`size-2.5 rounded-full ${statusColors[status.value]}`}
        />
        <h2 id={`column-${status.value}`} className="font-semibold">
          {status.label}
        </h2>
        <Badge variant="outline" className="ml-auto bg-background">
          {tasks.length}
          <span className="sr-only">件</span>
        </Badge>
      </div>
      {tasks.length === 0 ? (
        <p className="rounded-xl border border-dashed py-6 text-center text-sm text-muted-foreground">
          タスクはありません
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {tasks.map((task) => (
            <li key={task.id}>
              <TaskCard
                task={task}
                isMoving={movingIds.includes(task.id)}
                shouldFocus={focusTaskId === task.id}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
