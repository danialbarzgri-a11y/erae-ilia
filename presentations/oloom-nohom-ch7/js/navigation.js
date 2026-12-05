"use strict";
window.Presentation = (() => {
  let current = 0;
  const total = window.SLIDES.length;
  const fa = (value, pad = false) =>
    String(value)
      .padStart(pad ? 2 : 1, "0")
      .replace(/[0-9]/g, (n) => "۰۱۲۳۴۵۶۷۸۹"[n]);
  function fromHash() {
    const match = /^#slide-(\d+)$/.exec(location.hash);
    return match ? Math.max(0, Math.min(total - 1, Number(match[1]) - 1)) : 0;
  }
  function go(index, syncHash = true) {
    if (!Number.isFinite(index)) return;
    current = Math.max(0, Math.min(total - 1, Math.trunc(index)));
    if (syncHash && location.hash !== "#slide-" + (current + 1)) {
      // replaceState is supported on file:// in current desktop browsers; hash is a fallback.
      try {
        history.replaceState(null, "", "#slide-" + (current + 1));
      } catch (_) {
        location.hash = "slide-" + (current + 1);
      }
    }
    document.dispatchEvent(
      new CustomEvent("slidechange", { detail: { index: current } }),
    );
  }
  function init() {
    document
      .getElementById("next")
      .addEventListener("click", () => go(current + 1));
    document
      .getElementById("previous")
      .addEventListener("click", () => go(current - 1));
    document
      .getElementById("notes-next")
      .addEventListener("click", () => go(current + 1));
    document
      .getElementById("notes-prev")
      .addEventListener("click", () => go(current - 1));
    document.getElementById("slide-dots").innerHTML = window.SLIDES.map(
      (slide, i) =>
        `<button class="slide-dot" type="button" data-slide="${i}" aria-label="اسلاید ${fa(i + 1)}: ${slide.short}" title="${fa(i + 1)} · ${slide.short}"></button>`,
    ).join("");
    document.getElementById("toc-list").innerHTML = window.SLIDES.map(
      (slide, i) =>
        `<button class="toc-item" type="button" data-slide="${i}"><span>${fa(i + 1, true)}</span>${slide.short}</button>`,
    ).join("");
    for (const id of ["slide-dots", "toc-list"]) {
      document.getElementById(id).addEventListener("click", (event) => {
        const button = event.target.closest("[data-slide]");
        if (!button) return;
        go(Number(button.dataset.slide));
        const dialog = button.closest("dialog");
        if (dialog) dialog.close();
      });
    }
    window.addEventListener("hashchange", () => go(fromHash(), false));
    document.addEventListener("keydown", (event) => {
      if (
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey
      )
        return;
      const open = document.querySelector("dialog[open]");
      if (open && open.id !== "notes-dialog") return;
      // Keep native button activation (Space) and editable fields accessible.
      if (
        event.target.closest('input,textarea,select,[contenteditable="true"]')
      )
        return;
      if (event.code === "Space" && event.target.closest("button,a,summary"))
        return;
      const scrollDiagram = event.target.closest(".diagram");
      if (
        scrollDiagram &&
        scrollDiagram.scrollWidth > scrollDiagram.clientWidth &&
        ["ArrowLeft", "ArrowRight"].includes(event.key)
      )
        return;
      let target;
      switch (event.key) {
        case "ArrowLeft":
        case "PageDown":
          target = current + 1;
          break;
        case "ArrowRight":
        case "PageUp":
          target = current - 1;
          break;
        case "Home":
          target = 0;
          break;
        case "End":
          target = total - 1;
          break;
        case " ":
          target = current + 1;
          break;
        default:
          return;
      }
      event.preventDefault();
      go(target);
    });
    go(fromHash());
  }
  return {
    init,
    go,
    fa,
    get current() {
      return current;
    },
    total,
  };
})();
