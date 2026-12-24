import { DragDropProvider, type DragEndEvent } from "@dnd-kit/react";
import { useState } from "react";
import { dragPlugins, dragSensors } from "@/components/dragSettings";
import { TaskColumn } from "@/components/TaskColumn";
import { sortByDueDate } from "@/lib/tasks/dueDate";
import { statuses, type Task, type TaskStatus } from "@/lib/tasks/tasks";

type Props = {
  tasks: Task[];
  movingIds: string[];
  onMove: (task: Task, status: TaskStatus) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
};

// ステータスごとの列を並べ、ドラッグでの移動を受け付ける
export function TaskBoard({
  tasks,
  movingIds,
  onMove,
  onEdit,
  onDelete,
}: Props) {
  // キーボードで移動したカードは列をまたぐと作り直されるため、フォーカスを戻す
  const [focusTaskId, setFocusTaskId] = useState<string | null>(null);

  function handleDragEnd({ operation, canceled }: DragEndEvent) {
    if (canceled) return;
    const task = tasks.find((item) => item.id === operation.source?.id);
    const status = statuses.find((item) => item.value === operation.target?.id);
    if (!task || !status || task.status === status.value) return;
    setFocusTaskId(
      operation.activatorEvent instanceof KeyboardEvent ? task.id : null,
    );
    onMove(task, status.value);
  }

  return (
    <DragDropProvider
      plugins={dragPlugins}
      sensors={dragSensors}
      onDragEnd={handleDragEnd}
    >
      <div className="grid items-start gap-4 md:grid-cols-3">
        {statuses.map((status) => (
          <TaskColumn
            key={status.value}
            status={status}
            tasks={sortByDueDate(
              tasks.filter((task) => task.status === status.value),
            )}
            movingIds={movingIds}
            focusTaskId={focusTaskId}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
      </div>
    </DragDropProvider>
  );
}
