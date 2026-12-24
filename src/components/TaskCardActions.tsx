import { GripVerticalIcon, PencilIcon, Trash2Icon } from "lucide-react";
import type { Ref } from "react";
import { Button } from "@/components/ui/button";
import { CardAction } from "@/components/ui/card";

type Props = {
  title: string;
  isMoving: boolean;
  // ドラッグを始めるハンドルの ref
  handleRef: Ref<HTMLButtonElement>;
  onEdit: () => void;
  onDelete: () => void;
};

export function TaskCardActions({
  title,
  isMoving,
  handleRef,
  onEdit,
  onDelete,
}: Props) {
  return (
    <CardAction className="flex gap-1">
      {/* 保存中もフォーカスを保てるよう、disabled ではなく aria-disabled (dnd-kit が付与) にする */}
      <Button
        ref={handleRef}
        variant="ghost"
        size="icon-sm"
        className="cursor-grab touch-none aria-disabled:opacity-50"
        aria-label={`「${title}」を移動`}
        aria-roledescription="ドラッグ可能"
        title="ドラッグして移動"
      >
        <GripVerticalIcon />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`「${title}」を編集`}
        title="編集"
        disabled={isMoving}
        onClick={onEdit}
      >
        <PencilIcon />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        className="hover:bg-destructive/10 hover:text-destructive"
        aria-label={`「${title}」を削除`}
        title="削除"
        disabled={isMoving}
        onClick={onDelete}
      >
        <Trash2Icon />
      </Button>
    </CardAction>
  );
}
