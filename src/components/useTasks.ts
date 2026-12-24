import { useEffect, useState } from "react";
import {
  createTask,
  deleteTask,
  listTasks,
  updateTask,
  updateTaskStatus,
  type Task,
  type TaskInput,
  type TaskStatus,
} from "@/lib/tasks/tasks";

// タスクの一覧と、その読み込み・保存を管理する
export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [reloadCount, setReloadCount] = useState(0);
  const [movingIds, setMovingIds] = useState<string[]>([]);
  const [moveError, setMoveError] = useState<string | null>(null);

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
    setMoveError(null);
    setLoadState("loading");
    setReloadCount((count) => count + 1);
  }

  // 追加・編集・削除は、失敗した場合に例外を投げて一覧を変えない
  async function addTask(input: TaskInput) {
    const created = await createTask(input);
    setTasks((current) => [...current, created]);
    setMoveError(null);
  }

  async function editTask(id: string, input: TaskInput) {
    const updated = await updateTask(id, input);
    setTasks((current) =>
      current.map((task) => (task.id === updated.id ? updated : task)),
    );
    setMoveError(null);
  }

  async function removeTask(id: string) {
    await deleteTask(id);
    setTasks((current) => current.filter((task) => task.id !== id));
    setMoveError(null);
  }

  function setStatus(id: string, status: TaskStatus) {
    setTasks((current) =>
      current.map((task) => (task.id === id ? { ...task, status } : task)),
    );
  }

  // 先に画面を移動し、保存に失敗したら元の列に戻す
  async function moveTask(task: Task, status: TaskStatus) {
    // 保存中のカードは、ロールバック先がずれないよう再度は動かさない
    if (movingIds.includes(task.id)) return;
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

  return {
    tasks,
    loadState,
    reload,
    addTask,
    editTask,
    removeTask,
    moveTask,
    movingIds,
    moveError,
  };
}
