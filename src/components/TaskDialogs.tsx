import { DeleteConfirmDialog } from "@/components/DeleteConfirmDialog";
import { TaskFormDialog } from "@/components/TaskFormDialog";
import type { Task, TaskInput } from "@/lib/tasks/tasks";

export type TaskDialog =
  | { type: "add" }
  | { type: "edit"; task: Task }
  | { type: "delete"; task: Task };

type Props = {
  dialog: TaskDialog | null;
  onClose: () => void;
  // 保存や削除に失敗した場合は例外を投げる
  onAdd: (input: TaskInput) => Promise<void>;
  onEdit: (id: string, input: TaskInput) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
};

// 追加・編集・削除のダイアログ。成功したら閉じる
export function TaskDialogs({
  dialog,
  onClose,
  onAdd,
  onEdit,
  onDelete,
}: Props) {
  switch (dialog?.type) {
    case "add":
      return (
        <TaskFormDialog
          key="add"
          title="タスクを追加"
          description="タイトル、説明、ステータス、期限を入力してください。"
          submitLabel="追加"
          failureMessage="追加できませんでした。時間をおいてもう一度お試しください"
          onClose={onClose}
          onSubmit={async (input) => {
            await onAdd(input);
            onClose();
          }}
        />
      );
    case "edit": {
      const { id, title, description, status, due_date } = dialog.task;
      return (
        <TaskFormDialog
          key="edit"
          title="タスクを編集"
          description="内容を変更して保存してください。"
          submitLabel="保存"
          failureMessage="保存できませんでした。時間をおいてもう一度お試しください"
          initialValue={{ title, description, status, due_date }}
          onClose={onClose}
          onSubmit={async (input) => {
            await onEdit(id, input);
            onClose();
          }}
        />
      );
    }
    case "delete": {
      const { id, title } = dialog.task;
      return (
        <DeleteConfirmDialog
          taskTitle={title}
          onCancel={onClose}
          onConfirm={async () => {
            await onDelete(id);
            onClose();
          }}
        />
      );
    }
    default:
      return null;
  }
}
