import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { TaskBoard } from "@/components/TaskBoard";
import type { Task } from "@/lib/tasks/tasks";
import { dragByKeyboard, installDragSupport } from "./helpers/dnd";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const task: Task = {
  id: "task-1",
  title: "牛乳を買う",
  description: "",
  status: "todo",
  created_at: "2026-01-01T00:00:00Z",
  due_date: null,
};

function renderBoard() {
  installDragSupport();
  const handlers = { onMove: vi.fn(), onEdit: vi.fn(), onDelete: vi.fn() };
  render(<TaskBoard tasks={[task]} movingIds={[]} {...handlers} />);
  return handlers;
}

test("タスクはステータスの列に表示され、編集と削除は対象のタスクを通知する", () => {
  const { onEdit, onDelete } = renderBoard();
  const todo = within(screen.getByRole("region", { name: "Todo" }));

  fireEvent.click(todo.getByRole("button", { name: "「牛乳を買う」を編集" }));
  fireEvent.click(todo.getByRole("button", { name: "「牛乳を買う」を削除" }));

  expect(onEdit).toHaveBeenCalledWith(task);
  expect(onDelete).toHaveBeenCalledWith(task);
});

test.each([
  ["隣の列に置いた", 6, " ", [[task, "in_progress"]]],
  ["同じ列に置いた", 1, " ", []],
  ["Esc キーで取り消した", 6, "Escape", []],
] as const)("カードを%s場合の移動の通知", async (_, presses, finish, calls) => {
  const { onMove } = renderBoard();

  await dragByKeyboard("牛乳を買う", Array<string>(presses).fill("ArrowRight"), finish);

  expect(onMove.mock.calls).toEqual(calls);
});
