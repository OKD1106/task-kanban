import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, test, vi } from "vitest";
import { KanbanBoard } from "@/components/KanbanBoard";
import {
  dragByKeyboard,
  installDragSupport,
  touchHandle,
} from "./helpers/dnd";
import { buildTask, setupFakeSupabase, type FakeTask } from "./helpers/fakeSupabase";
import { installRadixSupport } from "./helpers/radix";

beforeAll(installRadixSupport);

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

async function renderBoard(tasks: FakeTask[] = []) {
  const server = setupFakeSupabase(tasks);
  render(<KanbanBoard />);
  await screen.findByRole("region", { name: "Todo" });
  return server;
}

const column = (name: string) => within(screen.getByRole("region", { name }));
// ダイアログ表示中の背景は aria-hidden になるため、閉じるのを待ってから列を取得する
const findColumn = async (name: string) =>
  within(await screen.findByRole("region", { name }));
const addForm = () => within(screen.getByRole("form", { name: "タスクを追加" }));
const editForm = () => within(screen.getByRole("form", { name: "タスクを編集" }));

type Form = ReturnType<typeof addForm>;

function fill(form: Form, label: string, value: string) {
  fireEvent.change(form.getByLabelText(label), { target: { value } });
}

// Select はキーボード操作で開いて選ぶ
function selectStatus(form: Form, label: string) {
  fireEvent.keyDown(form.getByRole("combobox", { name: "ステータス" }), {
    key: "ArrowDown",
  });
  fireEvent.keyDown(screen.getByRole("option", { name: label }), {
    key: "Enter",
  });
}

const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

const openAddDialog = () => click("タスクを追加");

const pressEscape = () =>
  fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });

describe("一覧表示", () => {
  test("タスクがある場合、ステータスに対応する列にタイトルと説明が表示される", async () => {
    await renderBoard([
      buildTask({ id: "1", title: "設計", description: "画面を考える" }),
      buildTask({ id: "2", title: "実装", status: "in_progress" }),
      buildTask({ id: "3", title: "調査", status: "done" }),
    ]);

    expect(column("Todo").getByText("設計")).toBeDefined();
    expect(column("Todo").getByText("画面を考える")).toBeDefined();
    expect(column("In Progress").getByText("実装")).toBeDefined();
    expect(column("Done").getByText("調査")).toBeDefined();
    expect(column("Todo").queryByText("実装")).toBeNull();
  });

  test("タスクが0件の場合、すべての列に「タスクはありません」と表示される", async () => {
    await renderBoard();

    expect(screen.getAllByText("タスクはありません")).toHaveLength(3);
  });

  test("取得中の場合、読み込み中と表示され、追加できない", async () => {
    const server = setupFakeSupabase();
    const release = server.hold("GET");
    render(<KanbanBoard />);

    expect(screen.getByRole("status").textContent).toContain("読み込み中");
    expect(
      screen.getByRole<HTMLButtonElement>("button", { name: "タスクを追加" })
        .disabled,
    ).toBe(true);

    release();
    await screen.findByRole("region", { name: "Todo" });
  });

  test("取得に失敗した場合はエラーが表示され、再読み込みで一覧が表示される", async () => {
    const server = setupFakeSupabase([buildTask()]);
    server.fail("GET");
    render(<KanbanBoard />);

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("タスクを読み込めませんでした");

    server.recover("GET");
    click("再読み込み");

    expect(await screen.findByText("牛乳を買う")).toBeDefined();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("追加", () => {
  test("入力して追加した場合、ダイアログが閉じて選んだ列にすぐ表示され、開き直すと入力欄が空になる", async () => {
    const server = await renderBoard();
    openAddDialog();

    fill(addForm(), "タイトル", "  掃除  ");
    fill(addForm(), "説明", "玄関");
    selectStatus(addForm(), "In Progress");
    click("追加");

    expect(await (await findColumn("In Progress")).findByText("掃除")).toBeDefined();
    expect(column("In Progress").getByText("玄関")).toBeDefined();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(server.tasks[0]).toMatchObject({
      title: "掃除",
      status: "in_progress",
    });

    openAddDialog();
    expect(addForm().getByLabelText<HTMLInputElement>("タイトル").value).toBe("");
  });

  test.each(["", "   "])(
    "タイトルが「%s」の場合、エラーが表示され、送信されない",
    async (title) => {
      const server = await renderBoard();
      openAddDialog();

      fill(addForm(), "タイトル", title);
      click("追加");

      expect(screen.getByRole("alert").textContent).toBe(
        "タイトルを入力してください",
      );
      expect(server.requests).not.toContain("POST");
    },
  );

  test.each([
    ["タイトルが100文字", "あ".repeat(100), ""],
    ["絵文字のタイトルが100文字", "🍎".repeat(100), ""],
    ["説明が1000文字", "掃除", "あ".repeat(1000)],
  ])("%sの場合、追加される", async (_, title, description) => {
    const server = await renderBoard();
    openAddDialog();

    fill(addForm(), "タイトル", title);
    fill(addForm(), "説明", description);
    click("追加");

    expect(await (await findColumn("Todo")).findByText(title)).toBeDefined();
    expect(server.tasks).toHaveLength(1);
  });

  test.each([
    ["タイトルが101文字", "あ".repeat(101), "", "タイトルは100文字以内"],
    ["説明が1001文字", "掃除", "あ".repeat(1001), "説明は1000文字以内"],
  ])(
    "%sの場合、エラーが表示され、送信されない",
    async (_, title, description, message) => {
      const server = await renderBoard();
      openAddDialog();

      fill(addForm(), "タイトル", title);
      fill(addForm(), "説明", description);
      click("追加");

      expect(screen.getByRole("alert").textContent).toContain(message);
      expect(server.requests).not.toContain("POST");
    },
  );

  test("保存に失敗した場合、エラーが表示され、入力内容が残る", async () => {
    const server = await renderBoard();
    server.fail("POST");
    openAddDialog();

    fill(addForm(), "タイトル", "掃除");
    click("追加");

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("追加できませんでした");
    expect(addForm().getByLabelText<HTMLInputElement>("タイトル").value).toBe(
      "掃除",
    );

    pressEscape();
    expect(column("Todo").queryByText("掃除", { selector: "h3" })).toBeNull();
  });

  test.each([
    ["キャンセルボタン", () => click("キャンセル")],
    ["閉じるボタン", () => click("閉じる")],
    ["Esc キー", pressEscape],
  ])(
    "%sで閉じた場合、追加されず、開き直すと入力欄が空になる",
    async (_, close) => {
      const server = await renderBoard();
      openAddDialog();
      fill(addForm(), "タイトル", "掃除");

      close();

      expect(screen.queryByRole("dialog")).toBeNull();
      openAddDialog();
      expect(addForm().getByLabelText<HTMLInputElement>("タイトル").value).toBe(
        "",
      );
      expect(server.requests).not.toContain("POST");
    },
  );

  test("送信中の場合、Esc キーやキャンセルでダイアログを閉じられない", async () => {
    const server = await renderBoard();
    const release = server.hold("POST");
    openAddDialog();
    fill(addForm(), "タイトル", "掃除");
    click("追加");

    pressEscape();
    click("キャンセル");

    expect(screen.getByRole("dialog", { name: "タスクを追加" })).toBeDefined();
    expect(screen.queryByRole("button", { name: "閉じる" })).toBeNull();

    release();
    await (await findColumn("Todo")).findByText("掃除", { selector: "h3" });
  });

  test("送信中に追加ボタンをもう一度押した場合、タスクは1件だけ追加される", async () => {
    const server = await renderBoard();
    const release = server.hold("POST");
    openAddDialog();

    fill(addForm(), "タイトル", "掃除");
    click("追加");
    click("追加");
    release();

    await (await findColumn("Todo")).findByText("掃除", { selector: "h3" });
    expect(server.tasks).toHaveLength(1);
  });
});

describe("編集", () => {
  test.each([
    ["Todo", "todo", "Done", "done"],
    ["Done", "done", "Todo", "todo"],
  ])(
    "%s のタスクの内容とステータスを変えて保存した場合、移動先の列にすぐ反映される",
    async (from, fromStatus, to, toStatus) => {
      const server = await renderBoard([buildTask({ status: fromStatus })]);

      click("「牛乳を買う」を編集");
      fill(editForm(), "タイトル", "豆乳を買う");
      fill(editForm(), "説明", "2本");
      selectStatus(editForm(), to);
      click("保存");

      expect(await (await findColumn(to)).findByText("豆乳を買う")).toBeDefined();
      expect(column(to).getByText("2本")).toBeDefined();
      expect(column(from).queryByText("豆乳を買う")).toBeNull();
      expect(screen.queryByRole("form", { name: "タスクを編集" })).toBeNull();
      expect(server.tasks[0]).toMatchObject({
        title: "豆乳を買う",
        status: toStatus,
      });
    },
  );

  test("キャンセルした場合、変更は保存されず元の内容が表示される", async () => {
    const server = await renderBoard([buildTask()]);

    click("「牛乳を買う」を編集");
    fill(editForm(), "タイトル", "豆乳を買う");
    click("キャンセル");

    expect(column("Todo").getByText("牛乳を買う")).toBeDefined();
    expect(server.requests).not.toContain("PATCH");
  });

  test("Esc キーで閉じた場合、変更は保存されず元の内容が表示される", async () => {
    const server = await renderBoard([buildTask()]);

    click("「牛乳を買う」を編集");
    fill(editForm(), "タイトル", "豆乳を買う");
    pressEscape();

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(column("Todo").getByText("牛乳を買う")).toBeDefined();
    expect(server.requests).not.toContain("PATCH");
  });

  test("タイトルを空にして保存した場合、エラーが表示され、送信されない", async () => {
    const server = await renderBoard([buildTask()]);

    click("「牛乳を買う」を編集");
    fill(editForm(), "タイトル", "");
    click("保存");

    expect(screen.getByRole("alert").textContent).toBe(
      "タイトルを入力してください",
    );
    expect(server.requests).not.toContain("PATCH");
  });

  test("保存に失敗した場合、エラーが表示され、入力内容が残る", async () => {
    const server = await renderBoard([buildTask()]);
    server.fail("PATCH");

    click("「牛乳を買う」を編集");
    fill(editForm(), "タイトル", "豆乳を買う");
    click("保存");

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("保存できませんでした");
    expect(editForm().getByLabelText<HTMLInputElement>("タイトル").value).toBe(
      "豆乳を買う",
    );
  });

  test("他の場所で削除されたタスクを保存した場合、エラーが表示される", async () => {
    const server = await renderBoard([buildTask()]);
    click("「牛乳を買う」を編集");
    server.removeOnServer("task-1");

    click("保存");

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("保存できませんでした");
  });
});

describe("削除", () => {
  test("削除ボタンを押した場合、対象のタイトルを含む確認ダイアログが表示され、まだ削除されない", async () => {
    const server = await renderBoard([buildTask()]);

    click("「牛乳を買う」を削除");

    expect(
      screen.getByRole("alertdialog", { name: "タスクを削除しますか？" })
        .textContent,
    ).toContain("牛乳を買う");
    expect(server.requests).not.toContain("DELETE");
  });

  test("確認ダイアログでキャンセルした場合、タスクは残る", async () => {
    const server = await renderBoard([buildTask()]);

    click("「牛乳を買う」を削除");
    click("キャンセル");

    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(column("Todo").getByText("牛乳を買う")).toBeDefined();
    expect(server.requests).not.toContain("DELETE");
  });

  test("確認ダイアログで Esc キーを押した場合、ダイアログが閉じてタスクは残る", async () => {
    await renderBoard([buildTask()]);

    click("「牛乳を買う」を削除");
    pressEscape();

    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(column("Todo").getByText("牛乳を買う")).toBeDefined();
  });

  test("確認ダイアログで削除した場合、一覧からすぐ消える", async () => {
    const server = await renderBoard([buildTask()]);

    click("「牛乳を買う」を削除");
    click("削除する");

    expect(await (await findColumn("Todo")).findByText("タスクはありません")).toBeDefined();
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(server.tasks).toHaveLength(0);
  });

  test("削除に失敗した場合、ダイアログにエラーが表示され、タスクは残る", async () => {
    const server = await renderBoard([buildTask()]);
    server.fail("DELETE");

    click("「牛乳を買う」を削除");
    click("削除する");

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("削除できませんでした");

    click("キャンセル");
    expect(column("Todo").getByText("牛乳を買う", { selector: "h3" })).toBeDefined();
  });

  test("削除中の場合、Esc キーやキャンセルでダイアログを閉じられない", async () => {
    const server = await renderBoard([buildTask()]);
    const release = server.hold("DELETE");
    click("「牛乳を買う」を削除");
    click("削除する");

    pressEscape();
    click("キャンセル");

    expect(screen.getByRole("alertdialog")).toBeDefined();

    release();
    await (await findColumn("Todo")).findByText("タスクはありません");
  });
});

describe("ドラッグでの移動", () => {
  // 矢印キー1回で 50px 動くため、隣の列 (300px 先) まで6回押す
  const right = Array<string>(6).fill("ArrowRight");
  const left = Array<string>(6).fill("ArrowLeft");
  const heading = { selector: "h3" };
  const button = (name: string, action: string) =>
    column(name).getByRole<HTMLButtonElement>("button", {
      name: `「牛乳を買う」を${action}`,
    });

  async function renderDraggable(tasks: FakeTask[]) {
    installDragSupport();
    return renderBoard(tasks);
  }

  test.each([
    ["Todo", "todo", "In Progress", "in_progress", right],
    ["Done", "done", "In Progress", "in_progress", left],
  ])(
    "%s のカードを隣の列に置いた場合、フォームを開かずに移動して保存される",
    async (from, fromStatus, to, toStatus, moves) => {
      const server = await renderDraggable([
        buildTask({ status: fromStatus, description: "2本" }),
      ]);

      await dragByKeyboard("牛乳を買う", moves);

      expect(column(to).getByText("牛乳を買う", heading)).toBeDefined();
      expect(column(from).queryByText("牛乳を買う", heading)).toBeNull();
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(server.tasks[0]).toMatchObject({
        status: toStatus,
        title: "牛乳を買う",
        description: "2本",
      });
      expect(document.activeElement).toBe(button(to, "移動"));
    },
  );

  test("Esc キーで取り消した場合、元の列に残り、保存されない", async () => {
    const server = await renderDraggable([buildTask()]);

    await dragByKeyboard("牛乳を買う", right, "Escape");

    expect(column("Todo").getByText("牛乳を買う", heading)).toBeDefined();
    expect(server.requests).not.toContain("PATCH");
  });

  test("ハンドルに指で触れた場合、長押しせずにすぐつかめる", async () => {
    await renderDraggable([buildTask()]);

    const handle = await touchHandle("牛乳を買う");

    expect(handle.getAttribute("aria-pressed")).toBe("true");
    fireEvent.pointerUp(document, { pointerType: "touch" });
  });

  test("同じ列に置いた場合、保存されない", async () => {
    const server = await renderDraggable([buildTask()]);

    await dragByKeyboard("牛乳を買う", ["ArrowRight"]);

    expect(column("Todo").getByText("牛乳を買う", heading)).toBeDefined();
    expect(server.requests).not.toContain("PATCH");
  });

  test("保存中の場合、移動先に表示され、そのカードは操作できない", async () => {
    const server = await renderDraggable([buildTask()]);
    const release = server.hold("PATCH");

    await dragByKeyboard("牛乳を買う", right);

    expect(button("In Progress", "移動").getAttribute("aria-disabled")).toBe(
      "true",
    );
    expect(button("In Progress", "編集").disabled).toBe(true);
    expect(button("In Progress", "削除").disabled).toBe(true);

    release();
    await vi.waitFor(() =>
      expect(button("In Progress", "編集").disabled).toBe(false),
    );
  });

  test("保存に失敗した場合、元の列に戻り、エラーが表示される", async () => {
    const server = await renderDraggable([buildTask()]);
    server.fail("PATCH");

    await dragByKeyboard("牛乳を買う", right);

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("「牛乳を買う」を移動できませんでした");
    expect(column("Todo").getByText("牛乳を買う", heading)).toBeDefined();
    expect(column("In Progress").queryByText("牛乳を買う", heading)).toBeNull();
  });
});
