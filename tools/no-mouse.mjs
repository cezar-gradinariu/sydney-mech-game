// Runs in a page before the game does. When the game takes the mouse, Chrome holds the real one even with no window
// open, and whoever is using the computer loses it. This pretends instead, so tests can run while you work.
export const noMouse = () => {
  let held = null;
  const set = e => {
    held = e;
    document.dispatchEvent(new Event('pointerlockchange'));
  };
  Object.defineProperty(Document.prototype, 'pointerLockElement', { configurable: true, get: () => held });
  Element.prototype.requestPointerLock = function () {
    return Promise.resolve().then(() => set(this));
  };
  Document.prototype.exitPointerLock = () => Promise.resolve().then(() => held && set(null));
};
