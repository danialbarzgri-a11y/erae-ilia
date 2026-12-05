"use strict";
(function () {
  const root = document.documentElement;
  const system = window.matchMedia("(prefers-color-scheme: dark)");
  let chosen;
  try {
    chosen = localStorage.getItem("earth-archive-theme");
  } catch (_) {
    /* file:// may deny storage */
  }
  const icons = {
    dark: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/></svg>',
    light:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/></svg>',
  };
  function set(theme) {
    root.dataset.theme = theme;
    const button = document.getElementById("theme-toggle");
    if (button) {
      button.innerHTML = icons[theme];
      button.setAttribute(
        "aria-label",
        theme === "dark" ? "فعال کردن تم روشن" : "فعال کردن تم تیره",
      );
      button.title = button.getAttribute("aria-label");
    }
  }
  set(
    chosen === "light" || chosen === "dark"
      ? chosen
      : system.matches
        ? "dark"
        : "light",
  );
  document.addEventListener("DOMContentLoaded", () => {
    set(root.dataset.theme);
    document.getElementById("theme-toggle").addEventListener("click", () => {
      chosen = root.dataset.theme === "dark" ? "light" : "dark";
      set(chosen);
      try {
        localStorage.setItem("earth-archive-theme", chosen);
      } catch (_) {
        /* graceful fallback */
      }
    });
  });
  system.addEventListener("change", (event) => {
    if (!chosen) set(event.matches ? "dark" : "light");
  });
})();
