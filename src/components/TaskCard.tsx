import { useDraggable } from "@dnd-kit/react";
import { GripVerticalIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { useCallback, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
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
        <CardAction className="flex gap-1">
          {/* 保存中もフォーカスを保てるよう、disabled ではなく aria-disabled (dnd-kit が付与) にする */}
          <Button
            ref={setHandle}
            variant="ghost"
            size="icon-sm"
            className="cursor-grab touch-none aria-disabled:opacity-50"
            aria-label={`「${task.title}」を移動`}
            aria-roledescription="ドラッグ可能"
            title="ドラッグして移動"
          >
            <GripVerticalIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`「${task.title}」を編集`}
            title="編集"
            disabled={isMoving}
            onClick={() => onEdit(task)}
          >
            <PencilIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            className="hover:bg-destructive/10 hover:text-destructive"
            aria-label={`「${task.title}」を削除`}
            title="削除"
            disabled={isMoving}
            onClick={() => onDelete(task)}
          >
            <Trash2Icon />
          </Button>
        </CardAction>
      </CardHeader>
    </Card>
  );
}
