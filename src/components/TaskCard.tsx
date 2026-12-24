import { useDraggable } from "@dnd-kit/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { DueDate } from "@/components/DueDate";
import { TaskCardActions } from "@/components/TaskCardActions";
import { Card, CardDescription, CardHeader } from "@/components/ui/card";
import type { Task } from "@/lib/tasks/tasks";

export function TaskCard({
  task,
  isMoving,
  shouldFocus,
  onEdit,
  onDelete,
}: {
  task: Task;
  isMoving: boolean;
  shouldFocus: boolean;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}) {
  const { ref, handleRef } = useDraggable({
    id: task.id,
    data: { title: task.title },
    disabled: isMoving,
  });
  const handleElement = useRef<HTMLButtonElement | null>(null);
  const setHandle = useCallback(
    (element: HTMLButtonElement | null) => {
      handleElement.current = element;
      handleRef(element);
    },
    [handleRef],
  );

  // 移動先の列で作り直されたときだけ、フォーカスを戻す (作成時の値を使う)
  const [focusOnMount] = useState(shouldFocus);
  useEffect(() => {
    if (focusOnMount) handleElement.current?.focus();
  }, [focusOnMount]);

  return (
    <Card ref={ref} size="sm" className="shadow-xs transition-shadow hover:shadow-md">
      <CardHeader>
        <h3 className="font-medium wrap-anywhere">{task.title}</h3>
        {task.description && (
          <CardDescription className="wrap-anywhere whitespace-pre-wrap">
            {task.description}
          </CardDescription>
        )}
        {task.due_date && (
          <DueDate dueDate={task.due_date} isDone={task.status === "done"} />
        )}
        <TaskCardActions
          title={task.title}
          isMoving={isMoving}
          handleRef={setHandle}
          onEdit={() => onEdit(task)}
          onDelete={() => onDelete(task)}
        />
      </CardHeader>
    </Card>
  );
}
