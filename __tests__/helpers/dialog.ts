// jsdom は <dialog> の showModal / close を実装していないため、開閉状態だけを再現する
export function installDialogSupport() {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
}
