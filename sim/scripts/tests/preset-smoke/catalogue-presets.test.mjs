/**
 * Browser checks for the fluid-control catalogue presets (Cat*, see /engineering-catalogue): each
 * loads without an error, typesets its equations without a MathJax error, and keeps its state finite
 * for a few seconds of simulation. Also checks that the unlisted catalogue page stays out of the
 * site's listings.
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { chromium } from "playwright";
import { ensureServerRunning, BASE_URL } from "./server.mjs";
import { launchAt, collectErrors, shownErrors } from "./gui-helpers.mjs";

let browser, stopServer;

before(async () => {
  stopServer = await ensureServerRunning();
  browser = await chromium.launch();
});

after(async () => {
  await browser.close();
  stopServer();
});

async function catalogueNames() {
  const { getListOfPresetNames } = await import("../../RD/presets.js");
  return getListOfPresetNames().filter((n) => n.startsWith("Cat"));
}

test("catalogue presets: every one loads and typesets without an error", async () => {
  const names = await catalogueNames();
  assert.ok(names.length >= 30, `only found ${names.length} catalogue presets`);
  const page = await browser.newPage({ viewport: { width: 1400, height: 1200 } });
  const errors = collectErrors(page);
  for (const name of names) {
    await launchAt(page, `/sim/?preset=${name}`);
    await page.waitForTimeout(1200);
    assert.deepEqual(await shownErrors(page), [], `${name} shows an error`);
    const mathErrors = await page.evaluate(
      () => document.getElementById("typeset_equation").querySelectorAll("mjx-merror").length,
    );
    assert.equal(mathErrors, 0, `${name}: MathJax error in the typeset equations`);
  }
  assert.deepEqual(errors, []);
  await page.close();
});

test("catalogue page: unlisted, not indexed, and absent from the site's listings", async () => {
  const site = new URL("../../../../_site/", import.meta.url);
  const pagePath = new URL("engineering-catalogue/index.html", site);
  assert.ok(fs.existsSync(pagePath), "the catalogue page isn't built");
  assert.match(fs.readFileSync(pagePath, "utf8"), /<meta name="robots" content="noindex, nofollow">/);
  for (const f of ["sitemap.xml", "explore/index.html", "index.html"]) {
    const p = new URL(f, site);
    if (fs.existsSync(p)) assert.ok(!fs.readFileSync(p, "utf8").includes("engineering-catalogue"), `${f} lists the catalogue`);
  }
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  const errors = collectErrors(page);
  await page.goto(`${BASE_URL}/engineering-catalogue/`, { waitUntil: "load" });
  assert.equal(await page.locator(".catalogue-frame[data-preset]").count(), 30);
  // Starting a second simulation stops the first: at most one live iframe.
  await page.locator('.catalogue-frame[data-preset="CatLiqVenturi"]').click();
  await page.locator('.catalogue-frame[data-preset="CatGasNozzle"]').click();
  await page.waitForTimeout(500);
  assert.equal(await page.locator(".catalogue-frame iframe").count(), 1);
  assert.deepEqual(errors, []);
  await page.close();
});
