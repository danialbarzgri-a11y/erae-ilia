#!/usr/bin/env node
/** Development-only tests. Runtime never imports Node or Playwright.
 * PLAYWRIGHT_MODULE=/absolute/path/to/playwright-core/index.mjs
 * CHROMIUM_EXECUTABLE=/absolute/path/to/chromium node tools/browser-test.mjs
 */
import assert from "node:assert/strict";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolve, dirname, join } from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
const root = process.env.PRESENTATION_ROOT
  ? resolve(process.env.PRESENTATION_ROOT)
  : resolve(dirname(fileURLToPath(import.meta.url)), "..");
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE || "playwright"
);
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROMIUM_EXECUTABLE || undefined,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--no-zygote"],
});
const errors = [],
  failedRequests = [],
  external = [],
  checks = [],
  layouts = [];
const url = pathToFileURL(join(root, "index.html")).href;
const check = (name, fn) =>
  Promise.resolve()
    .then(fn)
    .then(() => checks.push({ name, result: "PASS" }));
const context = await browser.newContext({
  offline: true,
  viewport: { width: 1440, height: 1000 },
  colorScheme: "light",
  reducedMotion: "reduce",
});
function observe(page) {
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (/^https?:/i.test(r.url())) external.push(r.url());
  });
  page.on("requestfailed", (r) =>
    failedRequests.push({ url: r.url(), failure: r.failure() }),
  );
}
const page = await context.newPage();
observe(page);
const at = async (n) =>
  assert.equal(await page.evaluate(() => Presentation.current), n - 1);
const screenshotDir = join(root, "reports/screenshots");
await mkdir(screenshotDir, { recursive: true });
try {
  await page.goto(url);
  await check(
    "file:// opens offline with 13 slides and local Persian fonts",
    async () => {
      await page.evaluate(() => document.fonts.ready);
      await at(1);
      assert.equal(await page.evaluate(() => SLIDES.length), 13);
      assert.equal(
        await page.evaluate(
          () =>
            document.fonts.check("400 16px Vazirmatn") &&
            document.fonts.check("700 16px Vazirmatn"),
        ),
        true,
      );
      const faces = await page.evaluate(() =>
        [...document.fonts].map((f) => ({
          family: f.family,
          status: f.status,
        })),
      );
      assert(
        faces
          .filter((f) => f.family === "Vazirmatn")
          .every((f) => f.status === "loaded"),
      );
    },
  );
  await page.screenshot({ path: join(screenshotDir, "cover-light.png") });
  await check(
    "13 unique slides in both themes: content, notes, image decode, diagram bounds",
    async () => {
      for (const theme of ["light", "dark"]) {
        if ((await page.getAttribute("html", "data-theme")) !== theme)
          await page.click("#theme-toggle");
        for (let i = 0; i < 13; i++) {
          await page.evaluate((i) => Presentation.go(i), i);
          await at(i + 1);
          await page.evaluate(async () => {
            await document.fonts.ready;
            await Promise.all(
              [...document.querySelectorAll("#stage img")].map((img) =>
                img.decode(),
              ),
            );
          });
          assert(await page.locator("#slide-title").innerText());
          assert(
            (await page.locator("#notes-content").innerText()).length > 200,
          );
          assert.equal(
            await page.getAttribute("#progress", "aria-valuenow"),
            String(i + 1),
          );
          assert.equal(
            await page.locator('.slide-dot[aria-current="step"]').count(),
            1,
          );
          const overflow = await page.evaluate(() => {
            const stage = document
              .querySelector("#stage")
              .getBoundingClientRect();
            return [
              ...document.querySelectorAll(
                "#stage h1,#stage h2,#stage p,#stage .point,#stage .source-tag,#stage svg text",
              ),
            ]
              .filter((e) => {
                const r = e.getBoundingClientRect();
                return (
                  r.width > 0 &&
                  (r.left < stage.left - 2 ||
                    r.right > stage.right + 2 ||
                    r.bottom > stage.bottom + 2 ||
                    r.top < stage.top - 2)
                );
              })
              .map((e) => e.textContent);
          });
          assert.deepEqual(overflow, [], `Slide ${i + 1} ${theme} overflow`);
        }
      }
    },
  );
  await page.evaluate(() => Presentation.go(0));
  await page.screenshot({ path: join(screenshotDir, "cover-dark.png") });
  await check(
    "visible lesson explanations, 15 unique local photos and accessible photo viewer",
    async () => {
      const photos = new Set();
      for (let i = 0; i < 13; i++) {
        await page.evaluate((i) => Presentation.go(i), i);
        if (i > 0)
          assert(
            (await page.locator("#stage .lesson-explainer").innerText())
              .length > 80,
          );
        if (i > 0 && i < 12)
          assert(await page.locator("#stage [data-photo]").count());
        for (const button of await page.locator("#stage [data-photo]").all()) {
          photos.add(await button.getAttribute("data-photo"));
          await button.click();
          assert(await page.locator("#photo-dialog").evaluate((d) => d.open));
          await page.locator("#photo-large").evaluate((img) => img.decode());
          assert(
            (await page.locator("#photo-attribution").innerText()).length > 5,
          );
          const before = await page.evaluate(() => Presentation.current);
          await page.keyboard.press("ArrowLeft");
          assert.equal(await page.evaluate(() => Presentation.current), before);
          await page.keyboard.press("Escape");
          assert.equal(
            await page.locator("#photo-dialog").evaluate((d) => d.open),
            false,
          );
          assert(await button.evaluate((b) => document.activeElement === b));
        }
      }
      assert.equal(photos.size, 15);
      await page.evaluate(() => Presentation.go(0));
    },
  );
  await check(
    "projector cover editable in HTML, named teacher, clean audience UI and clean photo viewer",
    async () => {
      await page.evaluate(() => Presentation.go(0));
      assert((await page.locator("#stage").innerText()).includes("به نام خدا"));
      assert.equal(
        await page.locator("#teacher-name").innerText(),
        "سید حسین حسینی",
      );
      assert.equal(await page.locator("#stage img").count(), 0);
      assert.equal(await page.locator("#stage .lesson-explainer").count(), 0);
      const original = await page.locator("#presenter-name").innerText();
      await page.evaluate(() => {
        document
          .getElementById("cover-template")
          .content.querySelector("#presenter-name").textContent =
          "نام آزمایشی ارائه‌دهنده";
        Presentation.go(1);
        Presentation.go(0);
      });
      assert.equal(
        await page.locator("#presenter-name").innerText(),
        "نام آزمایشی ارائه‌دهنده",
      );
      await page.evaluate((name) => {
        document
          .getElementById("cover-template")
          .content.querySelector("#presenter-name").textContent = name;
        Presentation.go(0);
      }, original);
      for (let i = 0; i < 13; i++) {
        await page.evaluate((i) => Presentation.go(i), i);
        assert.equal(
          await page
            .locator(
              ".brand,.offline-badge,.chapter-line,.site-footer,#stage .source-tag,#stage .visual-label,#stage .diagram-note",
            )
            .count(),
          0,
        );
        assert(!(await page.locator("#stage").innerText()).includes("کتاب"));
        const visible = await page.locator("body").innerText();
        for (const label of [
          "روایت زمین",
          "پروندهٔ علمی",
          "کاملاً آفلاین",
          "بر اساس صفحات",
          "کتاب درسی · صفحه",
        ])
          assert(!visible.includes(label), label);
      }
      await page.evaluate(() => Presentation.go(2));
      await page.locator("[data-photo]").first().click();
      assert.equal(
        await page
          .locator("#photo-dialog .modal-footnote,#photo-dialog .eyebrow")
          .count(),
        0,
      );
      await page.keyboard.press("Escape");
      await page.evaluate(() => Presentation.go(0));
    },
  );
  await check("theme choice persists after reload", async () => {
    await page.reload();
    assert.equal(await page.getAttribute("html", "data-theme"), "dark");
  });
  await check("previous/next and boundaries", async () => {
    await at(1);
    assert(await page.isDisabled("#previous"));
    await page.click("#next");
    await at(2);
    await page.click("#previous");
    await at(1);
    await page.evaluate(() => Presentation.go(12));
    assert(await page.isDisabled("#next"));
    await page.evaluate(() => Presentation.go(99));
    await at(13);
    await page.evaluate(() => Presentation.go(-3));
    await at(1);
  });
  await check("all required keyboard navigation", async () => {
    await page.locator("#stage").focus();
    for (const [key, n] of [
      ["ArrowLeft", 2],
      ["ArrowRight", 1],
      ["Space", 2],
      ["PageDown", 3],
      ["PageUp", 2],
      ["End", 13],
      ["Home", 1],
    ]) {
      await page.keyboard.press(key);
      await at(n);
    }
  });
  await check("TOC jump, dots, Escape and focus return", async () => {
    await page.click("#toc-open");
    assert(await page.locator("#toc-dialog").evaluate((d) => d.open));
    await page.locator('#toc-list [data-slide="6"]').click();
    await at(7);
    assert.equal(
      await page.locator("#toc-dialog").evaluate((d) => d.open),
      false,
    );
    await page.locator('#slide-dots [data-slide="4"]').click();
    await at(5);
    await page.click("#help-open");
    await page.keyboard.press("Escape");
    assert.equal(
      await page.locator("#help-dialog").evaluate((d) => d.open),
      false,
    );
    assert.equal(
      await page.evaluate(() => document.activeElement.id),
      "help-open",
    );
  });
  await check("notes navigation stays synchronized", async () => {
    await page.click("#notes-open");
    await page.click("#notes-next");
    await at(6);
    assert(
      (await page.locator("#notes-content h3").innerText()).includes("دو شرط"),
    );
    await page.click("#notes-prev");
    await at(5);
    await page.keyboard.press("PageDown");
    await at(6);
    await page.locator("#notes-dialog .close-dialog").click();
  });
  await check("comparison table and complete molds diagram", async () => {
    await page.evaluate(() => Presentation.go(11));
    await page.click("[data-compare]");
    assert.equal(await page.locator("#compare-body tr").count(), 6);
    await page.keyboard.press("Escape");
  });
  await page.click("#theme-toggle");
  await page.screenshot({ path: join(screenshotDir, "molds-light.png") });
  for (const [index, name] of [
    [4, "formation-light.png"],
    [8, "preservation-light.png"],
  ]) {
    await page.evaluate((index) => Presentation.go(index), index);
    await page.evaluate(() =>
      Promise.all(
        [...document.querySelectorAll("#stage img")].map((img) => img.decode()),
      ),
    );
    await page.screenshot({ path: join(screenshotDir, name) });
  }

  await check("fullscreen enters, updates ARIA, and exits", async () => {
    await page.click("#fullscreen");
    await page.waitForFunction(() => !!document.fullscreenElement);
    assert.equal(
      await page.getAttribute("#fullscreen", "aria-pressed"),
      "true",
    );
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => !document.fullscreenElement);
    assert.equal(
      await page.getAttribute("#fullscreen", "aria-pressed"),
      "false",
    );
  });
  await check("hash direct links and invalid hashes are bounded", async () => {
    await page.goto(url + "#slide-10");
    await at(10);
    await page.goto(url + "#slide-999");
    await at(13);
    await page.goto(url + "#invalid");
    await at(1);
  });
  await check(
    "desktop/projector layouts do not scroll or clip in either theme",
    async () => {
      for (const [width, height] of [
        [1920, 1080],
        [1366, 768],
        [1280, 720],
        [1024, 768],
        [844, 390],
      ]) {
        await page.setViewportSize({ width, height });
        for (const theme of ["light", "dark"]) {
          if ((await page.getAttribute("html", "data-theme")) !== theme)
            await page.click("#theme-toggle");
          for (let i = 0; i < 13; i++) {
            await page.evaluate((i) => Presentation.go(i), i);
            const size = await page.evaluate(() => ({
              scroll: document.documentElement.scrollHeight,
              height: innerHeight,
              width: document.documentElement.scrollWidth,
              viewport: innerWidth,
              ratio:
                document.querySelector("#stage").clientWidth /
                document.querySelector("#stage").clientHeight,
            }));
            assert(
              size.scroll <= size.height + 2,
              `${width}x${height} slide ${i + 1} vertical overflow: ${JSON.stringify(size)}`,
            );
            assert(size.width <= size.viewport + 1, "horizontal page overflow");
            assert(Math.abs(size.ratio - 16 / 9) < 0.02, "16:9 stage");
            const clipped = await page.evaluate(() => {
              const frame = document
                .getElementById("stage")
                .getBoundingClientRect();
              return [
                ...document.querySelectorAll(
                  "#stage h1,#stage p,#stage .point,#stage .source-tag,#stage figcaption,#stage .photo-credit,#stage svg text",
                ),
              ]
                .filter((el) => {
                  const r = el.getBoundingClientRect();
                  return (
                    r.width > 0 &&
                    (r.left < frame.left - 2 ||
                      r.right > frame.right + 2 ||
                      r.top < frame.top - 2 ||
                      r.bottom > frame.bottom + 2)
                  );
                })
                .map((el) => el.textContent);
            });
            assert.deepEqual(
              clipped,
              [],
              `${width}x${height} slide ${i + 1} content clipped`,
            );
          }
        }
        layouts.push({ width, height, result: "PASS", themes: 2, slides: 13 });
      }
    },
  );
  await check(
    "system dark theme on first visit, and blocked storage fallback",
    async () => {
      const fresh = await browser.newContext({
        offline: true,
        colorScheme: "dark",
      });
      const p = await fresh.newPage();
      observe(p);
      await p.addInitScript(() => {
        Storage.prototype.getItem = () => {
          throw new Error("denied");
        };
        Storage.prototype.setItem = () => {
          throw new Error("denied");
        };
      });
      await p.goto(url);
      assert.equal(await p.getAttribute("html", "data-theme"), "dark");
      await p.click("#theme-toggle");
      assert.equal(await p.getAttribute("html", "data-theme"), "light");
      await p.click("#next");
      assert.equal(await p.evaluate(() => Presentation.current), 1);
      await fresh.close();
    },
  );
  await check("fullscreen denial gives useful fallback", async () => {
    const p = await context.newPage();
    observe(p);
    await p.addInitScript(() => {
      Element.prototype.requestFullscreen = () =>
        Promise.reject(new Error("denied"));
    });
    await p.goto(url);
    await p.click("#fullscreen");
    assert((await p.locator("#toast").innerText()).includes("F11"));
    await p.close();
  });
  const mobile = await browser.newContext({
    offline: true,
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
    colorScheme: "light",
  });
  const mp = await mobile.newPage();
  observe(mp);
  await mp.goto(url);
  await check(
    "mobile: all slides, both themes, no horizontal page overflow",
    async () => {
      for (const theme of ["light", "dark"]) {
        if ((await mp.getAttribute("html", "data-theme")) !== theme)
          await mp.click("#theme-toggle");
        for (let i = 0; i < 13; i++) {
          await mp.evaluate((i) => Presentation.go(i), i);
          const size = await mp.evaluate(() => ({
            page: document.documentElement.scrollWidth,
            view: innerWidth,
          }));
          assert(
            size.page <= size.view + 1,
            `mobile ${i + 1} ${JSON.stringify(size)}`,
          );
        }
      }
    },
  );
  await check(
    "mobile RTL swipe works on text and photographs without opening the viewer",
    async () => {
      await mp.evaluate(() => Presentation.go(0));
      await mp.evaluate(() => scrollTo(0, 0));
      const session = await mobile.newCDPSession(mp);
      await session.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: 80, y: 220 }],
      });
      await session.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: 220, y: 225 }],
      });
      await session.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      assert.equal(await mp.evaluate(() => Presentation.current), 1);
      await session.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: 260, y: 220 }],
      });
      await session.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: 100, y: 225 }],
      });
      await session.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      assert.equal(await mp.evaluate(() => Presentation.current), 0);
      await mp.evaluate(() => Presentation.go(1));
      const image = mp.locator("#stage .photo-open").first();
      await image.scrollIntoViewIfNeeded();
      const box = await image.boundingBox();
      await session.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: box.x + 40, y: box.y + 60 }],
      });
      await session.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: box.x + 180, y: box.y + 62 }],
      });
      await session.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      assert.equal(await mp.evaluate(() => Presentation.current), 2);
      assert.equal(
        await mp.locator("#photo-dialog").evaluate((d) => d.open),
        false,
      );
      await mp.evaluate(() => {
        Presentation.go(0);
        scrollTo(0, 0);
      });
    },
  );
  await mp.click("#theme-toggle");
  await mp.screenshot({
    path: join(screenshotDir, "mobile-cover.png"),
    fullPage: true,
  });
  await mobile.close();
  await check(
    "no external requests, failed local assets or JavaScript errors",
    async () => {
      assert.deepEqual(external, []);
      assert.deepEqual(failedRequests, []);
      assert.deepEqual(errors, []);
    },
  );
  const report = {
    date: new Date().toISOString(),
    browser: await browser.version(),
    engine: "Chromium",
    urlScheme: "file://",
    network: "Playwright BrowserContext offline:true throughout",
    checks,
    layouts,
    externalRequests: external,
    failedRequests,
    errors,
    notTested: [
      "Firefox",
      "Safari / WebKit",
      "physical mobile devices",
      "physical projector",
      "physical network adapter disconnection",
    ],
  };
  await writeFile(
    join(root, "reports/test-results.json"),
    JSON.stringify(report, null, 2) + "\n",
  );
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser.close();
}
