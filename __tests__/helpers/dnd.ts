import { act, fireEvent, screen } from "@testing-library/react";
import { vi } from "vitest";

const columnNames = ["Todo", "In Progress", "Done"];

// jsdom にはレイアウトがないため、列を横に並べた位置を与えて dnd-kit を動かす。
// カードとハンドルは、属している列の中にあるものとして扱う。
export function installDragSupport() {
  Object.assign(document, {
    getAnimations: () => [],
    elementFromPoint: () => null,
  });
  Object.assign(Element.prototype, {
    getAnimations: () => [],
    setPointerCapture() {},
    animate: () => ({
      finished: Promise.resolve(),
      finish() {},
      cancel() {},
      onfinish: null,
      effect: null,
    }),
  });
  class NoopObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal("ResizeObserver", NoopObserver);
  vi.stubGlobal("IntersectionObserver", NoopObserver);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function (this: Element) {
      const section = this.closest("section");
      const heading = section?.querySelector("h2")?.textContent ?? "";
      const index = columnNames.indexOf(heading);
      if (index < 0) return new DOMRect(0, 0, 0, 0);
      if (this === section) return new DOMRect(index * 300, 0, 280, 400);
      // ドラッグ中の要素は、dnd-kit が指定した移動量だけ位置をずらす
      const dragged = this.closest<HTMLElement>("[data-dnd-dragging]");
      const [x = 0, y = 0] = (
        dragged?.style.getPropertyValue("--dnd-translate") ?? ""
      )
        .split(" ")
        .map((value) => parseFloat(value) || 0);
      return new DOMRect(index * 300 + 10 + x, 50 + y, 260, 80);
    },
  );
}

// dnd-kit は描画の更新を次のフレームにまとめるため、少し待つ
const settle = () =>
  act(() => new Promise((resolve) => setTimeout(resolve, 50)));

async function press(element: Element, key: string) {
  fireEvent.keyDown(element, { key, code: key === " " ? "Space" : key });
  await settle();
}

// ハンドルに指で触れた直後の状態にする。長押しの時間は待たない
export async function touchHandle(taskTitle: string) {
  const handle = screen.getByRole("button", { name: `「${taskTitle}」を移動` });
  fireEvent.pointerDown(handle, {
    pointerType: "touch",
    isPrimary: true,
    button: 0,
    clientX: 20,
    clientY: 60,
  });
  await settle();
  return handle;
}

// ハンドルをキーボードでつかみ、矢印キーで動かしてから、置くか取り消す
export async function dragByKeyboard(
  taskTitle: string,
  moves: string[],
  finish: " " | "Escape" = " ",
) {
  const handle = screen.getByRole("button", { name: `「${taskTitle}」を移動` });
  handle.focus();
  await press(handle, " ");
  for (const key of moves) await press(document.activeElement ?? handle, key);
  await press(document.activeElement ?? handle, finish);
}
