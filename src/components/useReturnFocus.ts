import { useState } from "react";

// DialogTrigger を使わずに開くダイアログ用。開いた時点でフォーカスのあった要素を覚え、
// 閉じたときに戻す。戻り値は Content の onCloseAutoFocus に渡す。
export function useReturnFocus() {
  const [opener] = useState(() => document.activeElement);

  return (event: Event) => {
    event.preventDefault();
    if (opener instanceof HTMLElement) opener.focus();
  };
}
