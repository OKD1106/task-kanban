"use client";

import { useEffect, useState } from "react";
import { DeleteConfirmDialog } from "@/components/DeleteConfirmDialog";
import { TaskForm } from "@/components/TaskForm";
import {
  createTask,
  deleteTask,
  listTasks,
  statuses,
  updateTask,
  type Task,
} from "@/lib/tasks/tasks";

const smallButtonClass = "rounded border border-foreground/20 px-2 py-1 text-xs";

export function KanbanBoard() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [reloadCount, setReloadCount] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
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
    <div className="flex flex-col gap-8">
      <section className="max-w-md">
        <TaskForm
          label="タスクを追加"
          submitLabel="追加"
          failureMessage="追加できませんでした。時間をおいてもう一度お試しください"
          disabled={loadState !== "ready"}
          onSubmit={async (input) => {
            const created = await createTask(input);
            setTasks((current) => [...current, created]);
          }}
        />
      </section>

      {loadState === "loading" && <p role="status">読み込み中…</p>}

      {loadState === "error" && (
        <div className="flex flex-col items-start gap-2">
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            タスクを読み込めませんでした
          </p>
          <button type="button" onClick={reload} className={smallButtonClass}>
            再読み込み
          </button>
        </div>
      )}

      {loadState === "ready" && (
        <div className="grid gap-4 md:grid-cols-3">
          {statuses.map((status) => {
            const columnTasks = tasks.filter(
              (task) => task.status === status.value,
            );
            return (
              <section
                key={status.value}
                aria-labelledby={`column-${status.value}`}
                className="rounded-lg bg-foreground/5 p-3"
              >
                <h2 id={`column-${status.value}`} className="mb-3 font-semibold">
                  {status.label}
                </h2>
                {columnTasks.length === 0 ? (
                  <p className="text-sm text-foreground/60">タスクはありません</p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {columnTasks.map((task) => (
                      <li
                        key={task.id}
                        className="rounded border border-foreground/10 bg-background p-3"
                      >
                        {editingId === task.id ? (
                          <TaskForm
                            label="タスクを編集"
                            submitLabel="保存"
                            failureMessage="保存できませんでした。時間をおいてもう一度お試しください"
                            initialValue={{
                              title: task.title,
                              description: task.description,
                              status: task.status,
                            }}
                            onCancel={() => setEditingId(null)}
                            onSubmit={async (input) => {
                              const updated = await updateTask(task.id, input);
                              setTasks((current) =>
                                current.map((item) =>
                                  item.id === updated.id ? updated : item,
                                ),
                              );
                              // 保存中に別のタスクの編集を始めた場合は閉じない
                              setEditingId((id) =>
                                id === updated.id ? null : id,
                              );
                            }}
                          />
                        ) : (
                          <>
                            <h3 className="text-sm font-medium break-words">
                              {task.title}
                            </h3>
                            {task.description && (
                              <p className="mt-1 text-sm break-words whitespace-pre-wrap text-foreground/70">
                                {task.description}
                              </p>
                            )}
                            <div className="mt-2 flex gap-2">
                              <button
                                type="button"
                                aria-label={`「${task.title}」を編集`}
                                onClick={() => setEditingId(task.id)}
                                className={smallButtonClass}
                              >
                                編集
                              </button>
                              <button
                                type="button"
                                aria-label={`「${task.title}」を削除`}
                                onClick={() => setDeletingTask(task)}
                                className={smallButtonClass}
                              >
                                削除
                              </button>
                            </div>
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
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
