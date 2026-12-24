import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { useTasks } from "@/components/useTasks";
import { buildTask, setupFakeSupabase, type FakeTask } from "./helpers/fakeSupabase";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

async function renderTasks(initial: FakeTask[] = [buildTask()]) {
  const server = setupFakeSupabase(initial);
  const { result } = renderHook(() => useTasks());
  await waitFor(() => expect(result.current.loadState).toBe("ready"));
  return { server, result };
}

const input = {
  title: "掃除",
  description: "",
  status: "todo",
  due_date: null,
} as const;

describe("読み込み", () => {
  test("取得に失敗した場合は error になり、再読み込みすると一覧を取得する", async () => {
    const server = setupFakeSupabase([buildTask()]);
    server.fail("GET");
    const { result } = renderHook(() => useTasks());
    await waitFor(() => expect(result.current.loadState).toBe("error"));

    server.recover("GET");
    act(() => result.current.reload());

    expect(result.current.loadState).toBe("loading");
    await waitFor(() => expect(result.current.loadState).toBe("ready"));
    expect(result.current.tasks.map((task) => task.title)).toEqual(["牛乳を買う"]);
  });
});

describe("追加・編集・削除", () => {
  test("成功した場合、一覧に反映される", async () => {
    const { result } = await renderTasks();

    await act(() => result.current.addTask(input));
    expect(result.current.tasks.map((task) => task.title)).toEqual([
      "牛乳を買う",
      "掃除",
    ]);

    await act(() => result.current.editTask("task-1", { ...input, title: "洗濯" }));
    expect(result.current.tasks[0].title).toBe("洗濯");

    await act(() => result.current.removeTask("task-1"));
    expect(result.current.tasks.map((task) => task.title)).toEqual(["掃除"]);
  });

  test.each([
    ["追加", "POST"],
    ["編集", "PATCH"],
    ["削除", "DELETE"],
  ] as const)("%sに失敗した場合は例外を投げ、一覧は変わらない", async (name, method) => {
    const { server, result } = await renderTasks();
    server.fail(method);
    const before = result.current.tasks;
    const run = {
      追加: () => result.current.addTask(input),
      編集: () => result.current.editTask("task-1", input),
      削除: () => result.current.removeTask("task-1"),
    }[name];

    await act(() => expect(run()).rejects.toBeDefined());

    expect(result.current.tasks).toEqual(before);
  });
});

describe("移動", () => {
  test("保存中は移動先のステータスになり、移動中として扱う", async () => {
    const { server, result } = await renderTasks();
    const release = server.hold("PATCH");

    let moving = Promise.resolve();
    act(() => {
      moving = result.current.moveTask(result.current.tasks[0], "done");
    });
    expect(result.current.tasks[0].status).toBe("done");
    expect(result.current.movingIds).toEqual(["task-1"]);

    await act(async () => {
      release();
      await moving;
    });
    expect(result.current.movingIds).toEqual([]);
    expect(result.current.moveError).toBeNull();
  });

  test("保存に失敗した場合は元に戻してエラーを持ち、次の移動で消える", async () => {
    const { server, result } = await renderTasks();
    server.fail("PATCH");

    await act(() => result.current.moveTask(result.current.tasks[0], "done"));
    expect(result.current.tasks[0].status).toBe("todo");
    expect(result.current.moveError).toContain("「牛乳を買う」を移動できませんでした");

    server.recover("PATCH");
    await act(() => result.current.moveTask(result.current.tasks[0], "done"));
    expect(result.current.moveError).toBeNull();
  });
});
