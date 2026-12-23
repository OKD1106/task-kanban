"use client";

import { useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useReturnFocus } from "@/components/useReturnFocus";

type Props = {
  taskTitle: string;
  // 削除に失敗した場合は例外を投げる
  onConfirm: () => Promise<void>;
  onCancel: () => void;
};

// 開いている間だけマウントする
export function DeleteConfirmDialog({ taskTitle, onConfirm, onCancel }: Props) {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const returnFocus = useReturnFocus();

  async function handleConfirm() {
    setPending(true);
    setFailed(false);
    try {
      await onConfirm();
    } catch {
      setFailed(true);
      setPending(false);
    }
  }

  return (
    <AlertDialog
      open
      // 削除中は Esc キーで閉じない
      onOpenChange={(open) => {
        if (!open && !pending) onCancel();
      }}
    >
      <AlertDialogContent onCloseAutoFocus={returnFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle>タスクを削除しますか？</AlertDialogTitle>
          <AlertDialogDescription className="wrap-anywhere">
            「{taskTitle}」を削除します。この操作は取り消せません。
          </AlertDialogDescription>
        </AlertDialogHeader>
        {failed && (
          <Alert variant="destructive">
            <AlertDescription>
              削除できませんでした。時間をおいてもう一度お試しください
            </AlertDescription>
          </Alert>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>キャンセル</AlertDialogCancel>
          {/* 結果が出るまで開いたままにするため、AlertDialogAction は使わない */}
          <Button
            type="button"
            variant="destructive"
            disabled={pending}
            onClick={handleConfirm}
          >
            削除する
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
