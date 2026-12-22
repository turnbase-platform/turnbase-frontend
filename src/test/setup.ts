import "@testing-library/jest-dom/vitest";
import { configure } from "@testing-library/react";

// A file's first test also loads the app, which takes over a second when every core runs a worker.
// Waiting longer than the default 1 s costs time only in a test that fails.
configure({ asyncUtilTimeout: 4_000 });

// jsdom does not implement matchMedia, and Astryx's navigation and menu components read it on
// mount. A stub that never matches is the "desktop, no preferences" answer.
if (typeof window.matchMedia !== "function") {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    }),
  });
}

// jsdom does not implement the <dialog> element's modal methods, and Astryx's AlertDialog/Dialog
// call them on open/close.
if (typeof HTMLDialogElement.prototype.showModal !== "function") {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
}

// jsdom does not implement canvas drawing and logs "Not implemented" on every getContext call.
// `null` is the real "no 2D context" answer, which the starfield treats as "draw nothing"; the
// starfield's own tests install a recording context over it.
HTMLCanvasElement.prototype.getContext = () => null;
