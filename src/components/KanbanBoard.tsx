"use client";

import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useEffect, useState } from "react";
import { DeleteConfirmDialog } from "@/components/DeleteConfirmDialog";
import { statusColors } from "@/components/statusColors";
import { TaskFormDialog } from "@/components/TaskFormDialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  createTask,
  deleteTask,
  listTasks,
  statuses,
  updateTask,
  type Task,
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

      {loadState === "ready" && (
        <div className="grid items-start gap-4 md:grid-cols-3">
          {statuses.map((status) => {
            const columnTasks = tasks.filter(
              (task) => task.status === status.value,
            );
            return (
              <section
                key={status.value}
                aria-labelledby={`column-${status.value}`}
                className="min-w-0 rounded-xl bg-muted/60 p-3 dark:bg-muted/30"
              >
                <div className="mb-3 flex items-center gap-2 px-1">
                  <span
                    aria-hidden="true"
                    className={`size-2.5 rounded-full ${statusColors[status.value]}`}
                  />
                  <h2 id={`column-${status.value}`} className="font-semibold">
                    {status.label}
                  </h2>
                  <Badge variant="outline" className="ml-auto bg-background">
                    {columnTasks.length}
                    <span className="sr-only">件</span>
                  </Badge>
                </div>
                {columnTasks.length === 0 ? (
                  <p className="rounded-xl border border-dashed py-6 text-center text-sm text-muted-foreground">
                    タスクはありません
                  </p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {columnTasks.map((task) => (
                      <li key={task.id}>
                        <Card
                          size="sm"
                          className="shadow-xs transition-shadow hover:shadow-md"
                        >
                          <CardHeader>
                            <h3 className="font-medium wrap-anywhere">
                              {task.title}
                            </h3>
                            {task.description && (
                              <CardDescription className="wrap-anywhere whitespace-pre-wrap">
                                {task.description}
                              </CardDescription>
                            )}
                            <CardAction className="flex gap-1">
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`「${task.title}」を編集`}
                                title="編集"
                                onClick={() => setForm({ mode: "edit", task })}
                              >
                                <PencilIcon />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                className="hover:bg-destructive/10 hover:text-destructive"
                                aria-label={`「${task.title}」を削除`}
                                title="削除"
                                onClick={() => setDeletingTask(task)}
                              >
                                <Trash2Icon />
                              </Button>
                            </CardAction>
                          </CardHeader>
                        </Card>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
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
