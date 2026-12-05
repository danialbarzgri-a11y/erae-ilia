"use strict";
(() => {
  function photo(slide) {
    const item = window.PHOTOS[slide.image];
    return `<div class="photo-card"><figure class="photo-wrap"><button class="photo-open" type="button" data-photo="${slide.image}" aria-label="نمایش بزرگ‌تر: ${slide.alt}" aria-haspopup="dialog"><img src="${item.file}" alt="${slide.alt}" decoding="sync"><span class="photo-zoom" aria-hidden="true">↗</span></button><figcaption>${slide.caption}</figcaption></figure></div>`;
  }
  function gallery(slide, includeMain = false) {
    const items = [
      ...(includeMain && slide.image ? [slide] : []),
      ...(slide.gallery || []),
    ];
    return items.length
      ? `<div class="photo-grid ${items.length > 1 ? "photo-pair" : ""}">${items.map(photo).join("")}</div>`
      : "";
  }
  function explanation(slide) {
    return `<aside class="lesson-explainer" aria-label="توضیح علمی"><strong>${slide.explanation.title}</strong><p>${slide.explanation.text}</p></aside>`;
  }
  function diagram(slide) {
    return slide.diagram
      ? `<div class="diagram"${(slide.type || "").includes("wide") ? ' tabindex="0" role="region" aria-label="نمودار آموزشی؛ در نمایشگر کوچک با کلیدهای افقی قابل پیمایش"' : ""}>${window.DIAGRAMS[slide.diagram]}</div>`
      : "";
  }
  function render() {
    const i = Presentation.current,
      slide = window.SLIDES[i];
    const isWide = (slide.type || "").includes("wide");
    const isCover = slide.type === "cover";
    const heading = `<h1 id="slide-title">${slide.title}</h1><p class="lead">${slide.lead}</p>`;
    const detail = `<p class="detail">${slide.detail}</p>`;
    const points = slide.points.length
      ? '<div class="slide-points">' +
        slide.points
          .map(
            ([title, body]) =>
              `<div class="point"><strong>${title}</strong><p>${body}</p></div>`,
          )
          .join("") +
        "</div>"
      : "";
    const compare = slide.compare
      ? '<button class="compare-btn" type="button" data-compare aria-haspopup="dialog">مقایسهٔ روش‌های حفظ ↗</button>'
      : "";
    let body;
    if (isCover) {
      body = document.getElementById("cover-template").innerHTML;
    } else if (isWide) {
      body = `<div class="slide-copy">${heading}</div><div class="slide-visual"><div class="diagram-panel">${diagram(slide)}</div>${gallery(slide)}</div><div class="wide-bottom"><div class="wide-science">${explanation(slide)}${detail}</div><div class="wide-actions">${compare}</div></div>`;
    } else {
      body = `<div class="slide-copy">${heading}${detail}${points}${explanation(slide)}</div><div class="slide-visual">${slide.image ? gallery(slide, true) : gallery(slide)}${diagram(slide)}</div>`;
    }
    const stage = document.getElementById("stage");
    stage.classList.toggle("cover-stage", isCover);
    stage.innerHTML = `<article class="slide ${slide.type || ""} ${slide.compact ? "compact" : ""} ${slide.gallery ? "has-gallery" : ""} ${slide.image && slide.diagram ? "photo-and-diagram" : ""}" aria-labelledby="slide-title" data-number="${String(i + 1).padStart(2, "0")}">${body}</article>`;
    document.getElementById("section-label").textContent = slide.section;
    document.getElementById("counter").textContent =
      `${Presentation.fa(i + 1, true)} / ${Presentation.fa(Presentation.total, true)}`;
    document
      .getElementById("counter")
      .setAttribute(
        "aria-label",
        `اسلاید ${Presentation.fa(i + 1)} از ${Presentation.fa(Presentation.total)}`,
      );
    document.getElementById("announcement").textContent =
      `اسلاید ${Presentation.fa(i + 1)} از ${Presentation.fa(Presentation.total)}؛ ${slide.title.replace("\n", " ")}`;
    document.title = `${slide.short} | علوم نهم · فصل هفتم`;
    for (const id of ["previous", "notes-prev"])
      document.getElementById(id).disabled = i === 0;
    for (const id of ["next", "notes-next"])
      document.getElementById(id).disabled = i === Presentation.total - 1;
    document.querySelector("#next span").textContent =
      i === Presentation.total - 1 ? "پایان ارائه" : "اسلاید بعدی";
    document.querySelectorAll("[data-slide]").forEach((button) => {
      if (Number(button.dataset.slide) === i)
        button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    });
    const progress = document.getElementById("progress");
    progress.setAttribute("aria-valuenow", String(i + 1));
    progress.querySelector("span").style.width =
      `${((i + 1) / Presentation.total) * 100}%`;
    document.getElementById("notes-content").innerHTML =
      `<span class="notes-source">اسلاید ${Presentation.fa(i + 1)} · صفحهٔ ${slide.page}</span><h3>${slide.title.replace("\n", " ")}</h3><p>${slide.note}</p><p class="next-link"><strong>پیوند به ادامه</strong><br>${slide.next}</p>`;
    document.getElementById("notes-dialog").scrollTop = 0;
  }
  document.getElementById("compare-body").innerHTML = window.COMPARISON.map(
    (row) =>
      "<tr>" +
      row
        .map((cell, i) =>
          i === 0 ? `<th scope="row">${cell}</th>` : `<td>${cell}</td>`,
        )
        .join("") +
      "</tr>",
  ).join("");
  document.addEventListener("slidechange", render);
  Interactions.init();
  Presentation.init();
})();
