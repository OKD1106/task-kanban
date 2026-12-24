import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeAll, expect, test, vi } from "vitest";
import { TaskDialogs, type TaskDialog } from "@/components/TaskDialogs";
import type { Task } from "@/lib/tasks/tasks";
import { installRadixSupport } from "./helpers/radix";

beforeAll(installRadixSupport);

const task: Task = {
  id: "task-1",
  title: "牛乳を買う",
  description: "2本",
  status: "done",
  created_at: "2026-01-01T00:00:00Z",
  due_date: null,
};

function renderDialogs(dialog: TaskDialog | null) {
  const handlers = {
    onClose: vi.fn(),
    onAdd: vi.fn(async () => {}),
    onEdit: vi.fn(async () => {}),
    onDelete: vi.fn(async () => {}),
  };
  render(<TaskDialogs dialog={dialog} {...handlers} />);
  return handlers;
}

const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

test("対象がない場合、ダイアログは表示されない", () => {
  renderDialogs(null);

  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.queryByRole("alertdialog")).toBeNull();
});

test("追加した場合、入力内容を渡してから閉じる", async () => {
  const { onAdd, onClose } = renderDialogs({ type: "add" });

  fireEvent.change(screen.getByLabelText("タイトル"), {
    target: { value: "掃除" },
  });
  click("追加");

  await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
  expect(onAdd).toHaveBeenCalledWith({
    title: "掃除",
    description: "",
    status: "todo",
    due_date: null,
  });
});

test("編集した場合、現在の内容を初期値にして、対象の id と内容を渡してから閉じる", async () => {
  const { onEdit, onClose } = renderDialogs({ type: "edit", task });
  expect(screen.getByLabelText<HTMLInputElement>("タイトル").value).toBe(
    "牛乳を買う",
  );

  click("保存");

  await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
  expect(onEdit).toHaveBeenCalledWith("task-1", {
    title: "牛乳を買う",
    description: "2本",
    status: "done",
    due_date: null,
  });
});

test("削除した場合、対象の id を渡してから閉じる", async () => {
  const { onDelete, onClose } = renderDialogs({ type: "delete", task });

  click("削除する");

  await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
  expect(onDelete).toHaveBeenCalledWith("task-1");
});
