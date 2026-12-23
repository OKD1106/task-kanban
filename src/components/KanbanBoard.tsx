"use client";

import { DragDropProvider, type DragEndEvent } from "@dnd-kit/react";
import { PlusIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { DeleteConfirmDialog } from "@/components/DeleteConfirmDialog";
import { dragPlugins, dragSensors } from "@/components/dragSettings";
import { TaskColumn } from "@/components/TaskColumn";
import { TaskFormDialog } from "@/components/TaskFormDialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  createTask,
  deleteTask,
  listTasks,
  statuses,
  updateTask,
  updateTaskStatus,
  type Task,
  type TaskStatus,
} from "@/lib/tasks/tasks";

export function KanbanBoard() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [reloadCount, setReloadCount] = useState(0);
  const [form, setForm] = useState<
    { mode: "add" } | { mode: "edit"; task: Task } | null
  >(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);

  const [movingIds, setMovingIds] = useState<string[]>([]);
  const [moveError, setMoveError] = useState<string | null>(null);
  // キーボードで移動したカードは列をまたぐと作り直されるため、フォーカスを戻す
  const [focusTaskId, setFocusTaskId] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;
    listTasks().then(
      (loaded) => {
        if (ignore) return;
        setTasks(loaded);
        setLoadState("ready");
      },
      () => {
        if (!ignore) setLoadState("error");
      },
    );
    return () => {
      ignore = true;
    };
  }, [reloadCount]);

  function reload() {
    setLoadState("loading");
    setReloadCount((count) => count + 1);
  }

  function setStatus(id: string, status: TaskStatus) {
    setTasks((current) =>
      current.map((task) => (task.id === id ? { ...task, status } : task)),
    );
  }

  // 先に画面を移動し、保存に失敗したら元の列に戻す
  async function moveTask(task: Task, status: TaskStatus) {
    setMoveError(null);
    setMovingIds((current) => [...current, task.id]);
    setStatus(task.id, status);
    try {
      await updateTaskStatus(task.id, status);
    } catch {
      setStatus(task.id, task.status);
      setMoveError(
        `「${task.title}」を移動できませんでした。時間をおいてもう一度お試しください`,
      );
    } finally {
      setMovingIds((current) => current.filter((id) => id !== task.id));
    }
  }

  function handleDragEnd({ operation, canceled }: DragEndEvent) {
    if (canceled) return;
    const task = tasks.find((item) => item.id === operation.source?.id);
    const status = statuses.find((item) => item.value === operation.target?.id);
    if (!task || !status || task.status === status.value) return;
    setFocusTaskId(
      operation.activatorEvent instanceof KeyboardEvent ? task.id : null,
    );
    void moveTask(task, status.value);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          ステータスごとにタスクを管理します
        </p>
        <Button
          size="lg"
          disabled={loadState !== "ready"}
          onClick={() => setForm({ mode: "add" })}
        >
          <PlusIcon data-icon="inline-start" />
          タスクを追加
        </Button>
      </div>

      {loadState === "loading" && (
        <div role="status" className="grid gap-4 md:grid-cols-3">
          <span className="sr-only">読み込み中…</span>
          {statuses.map((status) => (
            <div
              key={status.value}
              className="flex flex-col gap-3 rounded-xl bg-muted/60 p-3"
            >
              <Skeleton className="h-5 w-24 bg-foreground/10" />
              <Skeleton className="h-20 bg-foreground/10" />
              <Skeleton className="h-20 bg-foreground/10" />
            </div>
          ))}
        </div>
      )}

      {loadState === "error" && (
        <div className="flex flex-col items-start gap-3">
          <Alert variant="destructive">
            <AlertDescription>タスクを読み込めませんでした</AlertDescription>
          </Alert>
          <Button variant="outline" onClick={reload}>
            再読み込み
          </Button>
        </div>
      )}

      {moveError && (
        <Alert variant="destructive">
          <AlertDescription>{moveError}</AlertDescription>
        </Alert>
      )}

      {loadState === "ready" && (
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
                tasks={tasks.filter((task) => task.status === status.value)}
                movingIds={movingIds}
                focusTaskId={focusTaskId}
                onEdit={(task) => setForm({ mode: "edit", task })}
                onDelete={setDeletingTask}
              />
            ))}
          </div>
        </DragDropProvider>
      )}

      {form?.mode === "add" && (
        <TaskFormDialog
          title="タスクを追加"
          description="タイトル、説明、ステータスを入力してください。"
          submitLabel="追加"
          failureMessage="追加できませんでした。時間をおいてもう一度お試しください"
          onClose={() => setForm(null)}
          onSubmit={async (input) => {
            const created = await createTask(input);
            setTasks((current) => [...current, created]);
            setForm(null);
          }}
        />
      )}

      {form?.mode === "edit" && (
        <TaskFormDialog
          title="タスクを編集"
          description="内容を変更して保存してください。"
          submitLabel="保存"
          failureMessage="保存できませんでした。時間をおいてもう一度お試しください"
          initialValue={{
            title: form.task.title,
            description: form.task.description,
            status: form.task.status,
          }}
          onClose={() => setForm(null)}
          onSubmit={async (input) => {
            const updated = await updateTask(form.task.id, input);
            setTasks((current) =>
              current.map((item) => (item.id === updated.id ? updated : item)),
            );
            setForm(null);
          }}
        />
      )}

      {deletingTask && (
        <DeleteConfirmDialog
          taskTitle={deletingTask.title}
          onCancel={() => setDeletingTask(null)}
          onConfirm={async () => {
            await deleteTask(deletingTask.id);
            setTasks((current) =>
              current.filter((task) => task.id !== deletingTask.id),
            );
            setDeletingTask(null);
          }}
        />
      )}
    </div>
  );
}
