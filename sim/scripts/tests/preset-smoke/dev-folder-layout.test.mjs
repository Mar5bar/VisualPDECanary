/**
 * The right panel's scrollbar takes up some of its width. Whether it's showing must not change
 * how the panel's contents wrap, or they jump when opening a folder (e.g. "Developer tools")
 * makes the panel tall enough to scroll.
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { ensureServerRunning } from "./server.mjs";
import { launchAt, ensureOpen, collectErrors } from "./gui-helpers.mjs";

let browser, page, stopServer, errors;

before(async () => {
  stopServer = await ensureServerRunning();
  // Headless Chromium hides scrollbars by default, so they'd take up no width.
  browser = await chromium.launch({ ignoreDefaultArgs: ["--hide-scrollbars"] });
  page = await browser.newPage({ viewport: { width: 1280, height: 2000 } });
  errors = collectErrors(page);
  await launchAt(page, "/sim/");
  await page.locator("#settings").click();
  await ensureOpen(page, "More...");
  await ensureOpen(page, "Developer tools");
});

after(async () => {
  await browser?.close();
  stopServer?.();
});

// Whether the panel scrolls, where its folder titles start and end across the page, and how far
// each button is below the first one.
async function layoutAtHeight(height) {
  await page.setViewportSize({ width: 1280, height });
  await page.waitForTimeout(300);
  return page.evaluate(() => {
    const panel = document.getElementById("rightGUI");
    const buttons = [...panel.querySelectorAll("#dev_buttons button")];
    const origin = buttons[0].getBoundingClientRect();
    return {
      scrolls: panel.scrollHeight > panel.clientHeight,
      titles: [...panel.querySelectorAll("li.title")].map((t) => {
        const r = t.getBoundingClientRect();
        return `${t.textContent.trim()}: ${r.left.toFixed(1)} to ${r.right.toFixed(1)}`;
      }),
      buttons: buttons.map((b) => {
        const r = b.getBoundingClientRect();
        return `${b.textContent.trim()}: ${Math.round(r.y - origin.y)}`;
      }),
    };
  });
}

test("the panel's contents don't move or re-wrap when it starts to scroll", async () => {
  const tall = await layoutAtHeight(2000);
  const short = await layoutAtHeight(600);
  assert.equal(tall.scrolls, false);
  assert.equal(short.scrolls, true);
  assert.deepEqual(short.titles, tall.titles);
  assert.deepEqual(short.buttons, tall.buttons);
  assert.match(short.buttons[1], /^Copy debug: 0$/, "should share the first row");
});

test("no console errors or uncaught exceptions occurred", () => {
  assert.deepEqual(errors, []);
});
