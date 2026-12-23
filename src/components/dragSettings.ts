import {
  Accessibility,
  DragDropManager,
  KeyboardSensor,
  PointerSensor,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/dom";
import { statuses } from "@/lib/tasks/tasks";

type ManagerInput = NonNullable<
  ConstructorParameters<typeof DragDropManager>[0]
>;

const statusLabel = (id: unknown) =>
  statuses.find((status) => status.value === id)?.label;

// 読み上げの文言を日本語にする
export const dragPlugins: ManagerInput["plugins"] = (defaults) => [
  ...defaults,
  Accessibility.configure({
    screenReaderInstructions: {
      draggable:
        "スペースキーかEnterキーでつかみ、矢印キーで移動します。もう一度押すと置き、Escキーで取り消します。",
    },
    announcements: {
      dragstart({ operation: { source } }: DragStartEvent) {
        if (source) return `「${source.data.title}」をつかみました`;
      },
      dragover({ operation: { source, target } }: DragOverEvent) {
        const label = statusLabel(target?.id);
        if (source && label) {
          return `「${source.data.title}」は ${label} の上にあります`;
        }
      },
      dragend({
        operation: { source, target },
        canceled,
      }: DragEndEvent) {
        if (!source) return;
        const label = statusLabel(target?.id);
        if (canceled || !label) return "移動を取り消しました";
        return `「${source.data.title}」を ${label} に置きました`;
      },
    },
  }),
];

// 矢印キー1回の移動量を広げ、少ない操作で隣の列に届くようにする (Shift で5倍)
export const dragSensors: ManagerInput["sensors"] = [
  // ドラッグはハンドルからだけ始まり、ハンドル上ではスクロールしないので、長押しを待たない
  PointerSensor.configure({ activationConstraints: () => undefined }),
  KeyboardSensor.configure({ offset: 50 }),
];
