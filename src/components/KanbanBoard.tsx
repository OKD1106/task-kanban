"use client";

import { PlusIcon } from "lucide-react";
import { useState } from "react";
import { BoardLoadError } from "@/components/BoardLoadError";
import { BoardSkeleton } from "@/components/BoardSkeleton";
import { TaskBoard } from "@/components/TaskBoard";
import { TaskDialogs, type TaskDialog } from "@/components/TaskDialogs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useTasks } from "@/components/useTasks";

export function KanbanBoard() {
  const {
    tasks,
    loadState,
    reload,
    addTask,
    editTask,
    removeTask,
    moveTask,
    movingIds,
    moveError,
  } = useTasks();
  const [dialog, setDialog] = useState<TaskDialog | null>(null);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          ステータスごとにタスクを管理します
        </p>
        <Button
          size="lg"
          disabled={loadState !== "ready"}
          onClick={() => setDialog({ type: "add" })}
        >
          <PlusIcon data-icon="inline-start" />
          タスクを追加
        </Button>
      </div>

      {loadState === "loading" && <BoardSkeleton />}

      {loadState === "error" && <BoardLoadError onRetry={reload} />}

      {moveError && (
        <Alert variant="destructive">
          <AlertDescription>{moveError}</AlertDescription>
        </Alert>
      )}

      {loadState === "ready" && (
        <TaskBoard
          tasks={tasks}
          movingIds={movingIds}
          onMove={moveTask}
          onEdit={(task) => setDialog({ type: "edit", task })}
          onDelete={(task) => setDialog({ type: "delete", task })}
        />
      )}

      <TaskDialogs
        dialog={dialog}
        onClose={() => setDialog(null)}
        onAdd={addTask}
        onEdit={editTask}
        onDelete={removeTask}
      />
    </div>
  );
}
