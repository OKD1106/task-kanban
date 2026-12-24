import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { TaskCardActions } from "@/components/TaskCardActions";

function renderActions(isMoving: boolean) {
  const handlers = { onEdit: vi.fn(), onDelete: vi.fn() };
  render(
    <TaskCardActions
      title="牛乳を買う"
      isMoving={isMoving}
      handleRef={() => {}}
      {...handlers}
    />,
  );
  return handlers;
}

const button = (action: string) =>
  screen.getByRole<HTMLButtonElement>("button", {
    name: `「牛乳を買う」を${action}`,
  });

test("保存中でない場合、編集と削除を実行できる", () => {
  const { onEdit, onDelete } = renderActions(false);

  fireEvent.click(button("編集"));
  fireEvent.click(button("削除"));

  expect(onEdit).toHaveBeenCalledOnce();
  expect(onDelete).toHaveBeenCalledOnce();
});

test("保存中の場合、編集と削除は無効で、移動ハンドルはフォーカスを受けられる", () => {
  renderActions(true);

  expect(button("編集").disabled).toBe(true);
  expect(button("削除").disabled).toBe(true);
  expect(button("移動").disabled).toBe(false);
});
