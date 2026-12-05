#!/usr/bin/env node
// Development-only: same Playwright/Chromium variables as browser-test.mjs,
// plus AXE_SCRIPT=/absolute/path/to/axe-core/axe.min.js.
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolve, dirname, join } from "node:path";
import assert from "node:assert/strict";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE || "playwright"
);
assert(
  process.env.AXE_SCRIPT,
  "Set AXE_SCRIPT to the local axe.min.js development dependency.",
);
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROMIUM_EXECUTABLE || undefined,
  args: ["--no-sandbox", "--no-zygote", "--disable-dev-shm-usage"],
});
const results = [];
try {
  const context = await browser.newContext({
    offline: true,
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  await page.goto(pathToFileURL(join(root, "index.html")).href);
  await page.evaluate(await readFile(process.env.AXE_SCRIPT, "utf8"));
  async function scan(name) {
    const r = await page.evaluate(() =>
      axe.run(document, {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "best-practice"],
        },
      }),
    );
    const violations = r.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      targets: v.nodes.map((n) => n.target),
    }));
    results.push({
      name,
      violations,
      incompleteRules: r.incomplete.map((i) => i.id),
    });
    assert.deepEqual(violations, [], name);
  }
  for (const theme of ["light", "dark"]) {
    await page.evaluate(
      (theme) => (document.documentElement.dataset.theme = theme),
      theme,
    );
    for (let i = 0; i < 13; i++) {
      await page.evaluate((i) => Presentation.go(i), i);
      await scan(`${theme} slide ${i + 1}`);
    }
    for (const name of ["toc", "notes", "help"]) {
      await page.click("#" + name + "-open");
      await scan(`${theme} ${name} dialog`);
      await page.keyboard.press("Escape");
    }
    await page.evaluate(() => Presentation.go(2));
    await page.locator("[data-photo]").first().click();
    await scan(`${theme} photo viewer`);
    await page.keyboard.press("Escape");
    await page.evaluate(() => Presentation.go(11));
    await page.click("[data-compare]");
    await scan(`${theme} comparison dialog`);
    await page.keyboard.press("Escape");
  }
  const report = {
    date: new Date().toISOString(),
    tool: await page.evaluate(() => `axe-core ${axe.version}`),
    browser: await browser.version(),
    scans: results.length,
    violations: results.reduce((s, r) => s + r.violations.length, 0),
    results,
    scope:
      "Automated WCAG 2 A/AA and best-practice checks, not a full accessibility certification. Incomplete rules still need human review, especially text over images.",
  };
  await writeFile(
    join(root, "reports/accessibility-results.json"),
    JSON.stringify(report, null, 2) + "\n",
  );
  console.log(
    `PASS: ${report.scans} scans; ${report.violations} automated violations. Manual review remains necessary.`,
  );
} finally {
  await browser.close();
}
