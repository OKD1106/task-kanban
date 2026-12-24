import { describe, expect, test } from "vitest";
import {
  formatDueDate,
  formatLocalDate,
  getDueState,
  sortByDueDate,
} from "@/lib/tasks/dueDate";
import { validateTaskInput } from "@/lib/tasks/tasks";

test.each([
  ["昨日", "2026-12-23", "overdue"],
  ["今日", "2026-12-24", "today"],
  ["1日後", "2026-12-25", "soon"],
  ["3日後", "2026-12-27", "soon"],
  ["4日後", "2026-12-28", "later"],
])("期限が%sの場合、状態は %s → %s になる", (_, dueDate, state) => {
  expect(getDueState(dueDate, "2026-12-24")).toBe(state);
});

test("年をまたいで3日後の場合、まもなくと判定する", () => {
  expect(getDueState("2027-01-02", "2026-12-30")).toBe("soon");
});

test("端末の日付を YYYY-MM-DD にする (深夜でも日付がずれない)", () => {
  expect(formatLocalDate(new Date(2026, 0, 5, 0, 30))).toBe("2026-01-05");
});

describe("表示する日付", () => {
  test("今年の場合は年を省く", () => {
    expect(formatDueDate("2026-01-05", "2026-12-24")).toBe("1月5日");
  });

  test("今年でない場合は年を付ける", () => {
    expect(formatDueDate("2027-01-05", "2026-12-24")).toBe("2027年1月5日");
  });
});

test("期限の近い順に並び、期限なしは後ろで、同じ期限は元の順になる", () => {
  const tasks = [
    { id: "なし", due_date: null },
    { id: "後", due_date: "2027-01-01" },
    { id: "先1", due_date: "2026-12-01" },
    { id: "先2", due_date: "2026-12-01" },
  ];

  expect(sortByDueDate(tasks).map((task) => task.id)).toEqual([
    "先1",
    "先2",
    "後",
    "なし",
  ]);
});

test.each([
  ["期限なし", null, null],
  ["4桁の年", "2026-12-24", null],
  ["5桁の年", "20260-12-24", "期限の年は4桁で入力してください"],
])("%sの場合の入力検証", (_, due_date, message) => {
  const input = { title: "掃除", description: "", status: "todo" } as const;

  expect(validateTaskInput({ ...input, due_date })).toBe(message);
});
