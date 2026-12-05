"use strict";
window.Interactions = (() => {
  let toastTimer;
  let suppressPhotoUntil = 0;
  function toast(message) {
    const element = document.getElementById("toast");
    clearTimeout(toastTimer);
    element.textContent = message;
    element.hidden = false;
    toastTimer = setTimeout(() => {
      element.hidden = true;
    }, 6500);
  }
  function open(id) {
    const dialog = document.getElementById(id);
    if (!dialog.open) dialog.showModal();
  }
  function init() {
    for (const prefix of ["toc", "notes", "help"]) {
      document
        .getElementById(prefix + "-open")
        .addEventListener("click", () => open(prefix + "-dialog"));
    }
    document.querySelectorAll("dialog").forEach((dialog) => {
      dialog
        .querySelector(".close-dialog")
        .addEventListener("click", () => dialog.close());
      dialog.addEventListener("click", (event) => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        if (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        )
          dialog.close();
      });
    });
    document.getElementById("stage").addEventListener("click", (event) => {
      if (event.target.closest("[data-compare]")) open("compare-dialog");
      const button = event.target.closest("[data-photo]");
      if (button) {
        if (performance.now() < suppressPhotoUntil) {
          event.preventDefault();
          return;
        }
        const item = window.PHOTOS[button.dataset.photo];
        const image = document.getElementById("photo-large");
        image.src = item.file;
        image.alt = button.querySelector("img").alt;
        document.getElementById("photo-caption").textContent = button
          .closest("figure")
          .querySelector("figcaption").textContent;
        document.getElementById("photo-attribution").textContent = item.credit;
        open("photo-dialog");
      }
    });
    const fullscreen = document.getElementById("fullscreen");
    fullscreen.addEventListener("click", async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else if (document.documentElement.requestFullscreen)
          await document.documentElement.requestFullscreen();
        else
          toast(
            "تمام‌صفحه در این مرورگر پشتیبانی نمی‌شود. در رایانه از F11 استفاده کنید.",
          );
      } catch (_) {
        toast("مرورگر اجازهٔ تمام‌صفحه نداد؛ در رایانه از F11 استفاده کنید.");
      }
    });
    document.addEventListener("fullscreenchange", () => {
      const active = !!document.fullscreenElement;
      fullscreen.setAttribute("aria-pressed", String(active));
      fullscreen.setAttribute(
        "aria-label",
        active ? "خروج از تمام‌صفحه" : "تمام‌صفحه",
      );
      fullscreen.title = fullscreen.getAttribute("aria-label");
    });
    fullscreen.setAttribute("aria-pressed", "false");
    document.addEventListener("keydown", (event) => {
      if (
        event.key === "Escape" &&
        !document.querySelector("dialog[open]") &&
        document.fullscreenElement
      )
        document.exitFullscreen().catch(() => {});
    });
    let start = null;
    const stage = document.getElementById("stage");
    stage.addEventListener(
      "touchstart",
      (event) => {
        if (
          event.touches.length !== 1 ||
          event.target.closest("button:not([data-photo]),a,.diagram")
        ) {
          start = null;
          return;
        }
        const p = event.touches[0];
        start = { x: p.clientX, y: p.clientY };
      },
      { passive: true },
    );
    stage.addEventListener(
      "touchend",
      (event) => {
        if (!start || event.changedTouches.length !== 1) return;
        const p = event.changedTouches[0],
          dx = p.clientX - start.x,
          dy = p.clientY - start.y;
        start = null;
        if (Math.abs(dx) < 55 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
        suppressPhotoUntil = performance.now() + 450;
        Presentation.go(Presentation.current + (dx > 0 ? 1 : -1));
      },
      { passive: true },
    );
    stage.addEventListener(
      "touchcancel",
      () => {
        start = null;
      },
      { passive: true },
    );
  }
  return { init, open, toast };
})();
