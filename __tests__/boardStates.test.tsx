import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { BoardLoadError } from "@/components/BoardLoadError";
import { BoardSkeleton } from "@/components/BoardSkeleton";

test("読み込み中の表示は、状態として「読み込み中」を伝える", () => {
  render(<BoardSkeleton />);

  expect(screen.getByRole("status").textContent).toContain("読み込み中");
});

test("読み込みエラーの再読み込みを押した場合、再試行が呼ばれる", () => {
  const onRetry = vi.fn();
  render(<BoardLoadError onRetry={onRetry} />);
  expect(screen.getByRole("alert").textContent).toContain(
    "タスクを読み込めませんでした",
  );

  fireEvent.click(screen.getByRole("button", { name: "再読み込み" }));

  expect(onRetry).toHaveBeenCalledOnce();
});
