import { vi } from "vitest";

export type FakeTask = {
  id: string;
  title: string;
  description: string;
  status: string;
  due_date: string | null;
  created_at: string;
};

type Method = "GET" | "POST" | "PATCH" | "DELETE";

export function buildTask(overrides: Partial<FakeTask> = {}): FakeTask {
  return {
    id: "task-1",
    title: "牛乳を買う",
    description: "",
    status: "todo",
    due_date: null,
    created_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

// Supabase の REST API (tasks テーブル) を、外部境界の fetch で置き換える
export function setupFakeSupabase(initialTasks: FakeTask[] = []) {
  let tasks = initialTasks.map((task) => ({ ...task }));
  let nextId = 1;
  const requests: Method[] = [];
  const failures = new Set<Method>();
  const holds = new Map<Method, Promise<void>>();

  const fetchFake = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    if (url.pathname !== "/rest/v1/tasks") {
      throw new Error(`想定外のリクエスト: ${url.pathname}`);
    }

    const method = (init?.method ?? "GET") as Method;
    requests.push(method);
    await holds.get(method);

    if (failures.has(method)) {
      return json({ message: "failed" }, 500);
    }

    if (method === "GET") {
      return json(tasks);
    }

    const single = new Headers(init?.headers)
      .get("Accept")
      ?.includes("vnd.pgrst.object");
    const respond = (rows: FakeTask[]) => {
      if (!single) return json(rows);
      if (rows.length === 1) return json(rows[0]);
      return json({ code: "PGRST116", message: "no rows" }, 406);
    };

    if (method === "POST") {
      const created = buildTask({
        ...JSON.parse(String(init?.body)),
        id: `new-${nextId++}`,
        created_at: "2026-02-01T00:00:00Z",
      });
      tasks.push(created);
      return respond([created]);
    }

    const id = url.searchParams.get("id")?.replace(/^eq\./, "");
    const matched = tasks.filter((task) => task.id === id);

    if (method === "PATCH") {
      const changes = JSON.parse(String(init?.body));
      for (const task of matched) Object.assign(task, changes);
      return respond(matched);
    }

    tasks = tasks.filter((task) => task.id !== id);
    return respond(matched);
  };

  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  vi.stubGlobal("fetch", vi.fn(fetchFake));

  return {
    requests,
    get tasks() {
      return tasks;
    },
    // 一覧に表示済みのタスクが、他の場所で削除された状態を作る
    removeOnServer(id: string) {
      tasks = tasks.filter((task) => task.id !== id);
    },
    fail(method: Method) {
      failures.add(method);
    },
    recover(method: Method) {
      failures.delete(method);
    },
    // 戻り値の関数を呼ぶまで、そのメソッドの応答を止める
    hold(method: Method) {
      let release = () => {};
      holds.set(
        method,
        new Promise<void>((resolve) => {
          release = resolve;
        }),
      );
      return () => release();
    },
  };
}
