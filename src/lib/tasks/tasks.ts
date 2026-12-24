import { createSupabaseClient } from "@/lib/supabase/client";

export const statuses = [
  { value: "todo", label: "Todo" },
  { value: "in_progress", label: "In Progress" },
  { value: "done", label: "Done" },
] as const;

export type TaskStatus = (typeof statuses)[number]["value"];

export type TaskInput = {
  title: string;
  description: string;
  status: TaskStatus;
  // "YYYY-MM-DD"。期限なしは null
  due_date: string | null;
};

export type Task = TaskInput & {
  id: string;
  created_at: string;
};

const titleMaxLength = 100;
const descriptionMaxLength = 1000;

// データベースの char_length と同じく、絵文字なども1文字として数える
const countCharacters = (value: string) => [...value].length;

// 問題があればエラーメッセージを返す。値は前後の空白を除いた状態で渡す。
export function validateTaskInput({
  title,
  description,
  due_date,
}: TaskInput) {
  if (!title) {
    return "タイトルを入力してください";
  }
  if (countCharacters(title) > titleMaxLength) {
    return `タイトルは${titleMaxLength}文字以内で入力してください`;
  }
  if (countCharacters(description) > descriptionMaxLength) {
    return `説明は${descriptionMaxLength}文字以内で入力してください`;
  }
  // 日付の入力欄は5桁以上の年も入力できる
  if (due_date !== null && !/^\d{4}-\d{2}-\d{2}$/.test(due_date)) {
    return "期限の年は4桁で入力してください";
  }
  return null;
}

let client: ReturnType<typeof createSupabaseClient> | undefined;

// ビルド時の事前レンダリングで環境変数を要求しないよう、最初の操作で作成する
function tasksTable() {
  client ??= createSupabaseClient();
  return client.from("tasks");
}

// status は DB の check 制約で TaskStatus の値に限られる
const toTask = (row: Omit<Task, "status"> & { status: string }) => row as Task;

export async function listTasks(): Promise<Task[]> {
  const { data, error } = await tasksTable()
    .select("*")
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data.map(toTask);
}

export async function createTask(input: TaskInput): Promise<Task> {
  const { data, error } = await tasksTable().insert(input).select().single();
  if (error) throw error;
  return toTask(data);
}

// 対象が存在しない場合は single() がエラーを返す
export async function updateTask(id: string, input: TaskInput): Promise<Task> {
  const { data, error } = await tasksTable()
    .update(input)
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return toTask(data);
}

// ドラッグでの移動用。古いタイトルや説明で上書きしないよう、status だけを更新する
export async function updateTaskStatus(
  id: string,
  status: TaskStatus,
): Promise<Task> {
  const { data, error } = await tasksTable()
    .update({ status })
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return toTask(data);
}

export async function deleteTask(id: string): Promise<void> {
  const { error } = await tasksTable().delete().eq("id", id).select().single();
  if (error) throw error;
}
