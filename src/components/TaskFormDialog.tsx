"use client";

import { useState, type ComponentProps } from "react";
import { TaskForm } from "@/components/TaskForm";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useReturnFocus } from "@/components/useReturnFocus";

type Props = Omit<
  ComponentProps<typeof TaskForm>,
  "label" | "onPendingChange" | "onCancel"
> & {
  title: string;
  description: string;
  onClose: () => void;
};

// 開いている間だけマウントする
export function TaskFormDialog({
  title,
  description,
  onClose,
  ...formProps
}: Props) {
  const [pending, setPending] = useState(false);
  const returnFocus = useReturnFocus();

  return (
    <Dialog
      open
      // 保存中は Esc キーや閉じるボタンで閉じない
      onOpenChange={(open) => {
        if (!open && !pending) onClose();
      }}
    >
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md"
        showCloseButton={!pending}
        // 入力内容を失わないよう、枠外のクリックでは閉じない
        onInteractOutside={(event) => event.preventDefault()}
        onCloseAutoFocus={returnFocus}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <TaskForm
          {...formProps}
          label={title}
          onPendingChange={setPending}
          onCancel={onClose}
        />
      </DialogContent>
    </Dialog>
  );
}
