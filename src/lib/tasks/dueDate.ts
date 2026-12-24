// 期限日は "YYYY-MM-DD" の文字列で扱う
export type DueState = "overdue" | "today" | "soon" | "later";

// 何日後までを「まもなく」とするか
const soonDays = 3;

const millisecondsPerDay = 24 * 60 * 60 * 1000;

// UTC に変換すると日付がずれるため、端末の日付から組み立てる
export function formatLocalDate(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function getDueState(dueDate: string, today: string): DueState {
  const days = (Date.parse(dueDate) - Date.parse(today)) / millisecondsPerDay;
  if (days < 0) return "overdue";
  if (days === 0) return "today";
  if (days <= soonDays) return "soon";
  return "later";
}

// 今年の日付は年を省く
export function formatDueDate(dueDate: string, today: string) {
  const [year, month, day] = dueDate.split("-").map(Number);
  const monthDay = `${month}月${day}日`;
  return dueDate.slice(0, 4) === today.slice(0, 4)
    ? monthDay
    : `${year}年${monthDay}`;
}

// 期限の近い順。期限なしは後ろに置き、同じ期限は元の順 (作成順) を保つ
export function sortByDueDate<T extends { due_date: string | null }>(
  tasks: T[],
) {
  // どの日付よりも後になる値
  const noDueDate = "9999-99-99";
  return [...tasks].sort((a, b) =>
    (a.due_date ?? noDueDate).localeCompare(b.due_date ?? noDueDate),
  );
}
