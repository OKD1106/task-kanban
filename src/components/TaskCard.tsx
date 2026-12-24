import { useDraggable } from "@dnd-kit/react";
import { useCallback, useEffect, useRef } from "react";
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

  // 移動先の列で作り直されたときだけ、フォーカスを戻す
  useEffect(() => {
    if (shouldFocus) handleElement.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Card ref={ref} size="sm" className="shadow-xs transition-shadow hover:shadow-md">
      <CardHeader>
        <h3 className="font-medium wrap-anywhere">{task.title}</h3>
        {task.description && (
          <CardDescription className="wrap-anywhere whitespace-pre-wrap">
            {task.description}
          </CardDescription>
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
