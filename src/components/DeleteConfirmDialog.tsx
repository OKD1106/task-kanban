"use client";

import { useEffect, useId, useRef, useState } from "react";

type Props = {
  taskTitle: string;
  // 削除に失敗した場合は例外を投げる
  onConfirm: () => Promise<void>;
  onCancel: () => void;
};

export function DeleteConfirmDialog({ taskTitle, onConfirm, onCancel }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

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
    <dialog
      ref={ref}
      aria-labelledby={headingId}
      // Esc キー: 閉じるかどうかは state で管理する
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onCancel();
      }}
      // ブラウザが強制的に閉じた場合も state を合わせる
      onClose={() => {
        if (!ref.current?.open) onCancel();
      }}
      className="m-auto w-full max-w-sm rounded-lg border border-foreground/20 bg-background p-6 text-foreground backdrop:bg-black/50"
    >
      <h2 id={headingId} className="text-lg font-semibold">
        タスクを削除しますか？
      </h2>
      <p className="mt-2 text-sm break-words">
        「{taskTitle}」を削除します。この操作は取り消せません。
      </p>
      {failed && (
        <p role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">
          削除できませんでした。時間をおいてもう一度お試しください
        </p>
      )}
      <div className="mt-4 flex justify-end gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={onCancel}
          className="rounded border border-foreground/20 px-4 py-2 text-sm disabled:opacity-50"
        >
          キャンセル
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={handleConfirm}
          className="rounded bg-red-600 px-4 py-2 text-sm text-white disabled:opacity-50"
        >
          削除する
        </button>
      </div>
    </dialog>
  );
}
