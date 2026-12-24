import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { KanbanBoard } from "@/components/KanbanBoard";
import { buildTask, setupFakeSupabase, type FakeTask } from "./helpers/fakeSupabase";

beforeEach(() => {
  // 日付だけを固定し、waitFor が使うタイマーは本物のままにする
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 24, 12));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

async function renderBoard(tasks: FakeTask[]) {
  const server = setupFakeSupabase(tasks);
  render(<KanbanBoard />);
  await screen.findByRole("region", { name: "Todo" });
  return server;
}

const card = (title: string) =>
  within(screen.getByRole("heading", { name: title }).closest("li")!);

const titles = () =>
  screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);

const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

function setDueDate(value: string) {
  fireEvent.change(screen.getByLabelText("期限（任意）"), {
    target: { value },
  });
}

test.each([
  ["2026-12-23", "期限切れ 12月23日"],
  ["2026-12-24", "今日まで 12月24日"],
  ["2026-12-27", "まもなく 12月27日"],
])("未完了で期限が %s の場合、「%s」と表示される", async (due_date, text) => {
  await renderBoard([buildTask({ due_date })]);

  expect(
    card("牛乳を買う").getByText(
      (_, element) =>
        element?.getAttribute("data-slot") === "badge" &&
        element.textContent === text,
    ),
  ).toBeDefined();
});

test("完了したタスクは期限が過ぎていても警告を出さず、日付だけを表示する", async () => {
  await renderBoard([buildTask({ status: "done", due_date: "2026-12-01" })]);

  expect(card("牛乳を買う").getByText("12月1日")).toBeDefined();
  expect(screen.queryByText(/期限切れ/)).toBeNull();
});

test("期限を設定して追加すると保存され、期限の近い順に並ぶ", async () => {
  const server = await renderBoard([
    buildTask({ id: "1", title: "期限なし" }),
    buildTask({ id: "2", title: "来月", due_date: "2027-01-10" }),
  ]);

  click("タスクを追加");
  fireEvent.change(screen.getByLabelText("タイトル"), {
    target: { value: "明日" },
  });
  setDueDate("2026-12-25");
  click("追加");

  await screen.findByRole("heading", { name: "明日" });
  expect(titles()).toEqual(["明日", "来月", "期限なし"]);
  expect(server.tasks.at(-1)?.due_date).toBe("2026-12-25");
});

test("編集で期限を空にすると、期限なしとして保存され、表示が消える", async () => {
  const server = await renderBoard([buildTask({ due_date: "2026-12-23" })]);

  click("「牛乳を買う」を編集");
  expect(screen.getByLabelText<HTMLInputElement>("期限（任意）").value).toBe(
    "2026-12-23",
  );
  setDueDate("");
  click("保存");

  await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(server.tasks[0].due_date).toBeNull();
  expect(screen.queryByText(/期限切れ/)).toBeNull();
});
