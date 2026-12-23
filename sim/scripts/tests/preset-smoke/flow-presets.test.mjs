/**
 * Browser checks for the illustrative flow presets (FlowBentPipe etc., see /fluids/engineering_flows)
 * and the two display/pacing options added alongside them:
 *  - embossHighlightMask ("Highlight mask" in Lighting), which stops specular highlights from
 *    lighting up regions drawn in black;
 *  - maxFrameRate ("Max FPS" in Timestepping), which caps how often animate() timesteps.
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { ensureServerRunning } from "./server.mjs";
import { launchAt, ensureOpen, collectErrors, shownErrors } from "./gui-helpers.mjs";
import { BASE_URL } from "./server.mjs";

let browser, stopServer;

before(async () => {
  stopServer = await ensureServerRunning();
  browser = await chromium.launch();
});

after(async () => {
  await browser.close();
  stopServer();
});

/** RGB of the page's screenshot at (x, y), decoded in the browser to avoid a PNG dependency. */
async function pixelAt(page, x, y) {
  const b64 = (await page.screenshot()).toString("base64");
  return page.evaluate(
    async ([src, x, y]) => {
      const img = new Image();
      img.src = "data:image/png;base64," + src;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0);
      return Array.from(ctx.getImageData(x, y, 1, 1).data.slice(0, 3));
    },
    [b64, x, y],
  );
}

async function elapsedTime(page) {
  const text = await page.locator("#timeValue").innerText();
  return parseFloat(text);
}

/** Simulated time per second of wall-clock time, measured from the on-screen time display. */
async function simRate(page, ms = 3000) {
  const t0 = await elapsedTime(page);
  const w0 = Date.now();
  await page.waitForTimeout(ms);
  const t1 = await elapsedTime(page);
  return (t1 - t0) / ((Date.now() - w0) / 1000);
}

test("flow presets: black regions stay black under lighting (Highlight mask)", async () => {
  const page = await browser.newPage({ viewport: { width: 640, height: 423 } });
  const errors = collectErrors(page);
  await page.addInitScript(() => {
    localStorage.setItem("visited", true);
    localStorage.setItem("seenFullWelcome", true);
  });
  await page.goto(`${BASE_URL}/sim/?preset=FlowWavyChannel&clean`, { waitUntil: "load" });
  await page.waitForTimeout(3000);
  // The bottom-left corner is inside the (black) channel wall. Without the mask, the preset's
  // specular term would add a uniform grey of roughly 0.8*cos(0.6)^12*255 ~ 20 there.
  const [r, g, b] = await pixelAt(page, 5, 418);
  assert.ok(Math.max(r, g, b) <= 6, `corner pixel is (${r}, ${g}, ${b}), not black`);
  assert.deepEqual(errors, []);
  await page.close();
});

test("flow presets: Highlight mask and Max FPS controls show the preset's values", async () => {
  const page = await browser.newPage({ viewport: { width: 1400, height: 1200 } });
  await launchAt(page, "/sim/?preset=FlowBentPipe");
  await page.locator("#settings").click();
  await page.waitForTimeout(200);
  await ensureOpen(page, "Timestepping");
  const maxFPS = page.locator("li.cr", { hasText: "Max FPS" }).locator("input").first();
  assert.equal(await maxFPS.inputValue(), "60");
  // Highlight mask is in Views > Edit view > Lighting options, which needn't be open to be read.
  const mask = page.locator("li.cr", { hasText: "Highlight mask" }).locator("input").first();
  assert.equal(Number(await mask.inputValue()), 1);
  await page.close();
});

test("Max FPS: capping below the achievable frame rate slows the simulation in proportion", async (t) => {
  const page = await browser.newPage({ viewport: { width: 1400, height: 1200 } });
  await launchAt(page, "/sim/?preset=FlowWavyChannel&noop");
  await page.locator("#settings").click();
  await page.waitForTimeout(200);
  await ensureOpen(page, "Timestepping");
  await page.locator("li", { hasText: "Elapsed time" }).locator("text=Elapsed time").first().click();
  await page.waitForTimeout(1500);
  // FlowWavyChannel advances dt * numTimestepsPerFrame = 0.0012 * 14 per frame, so the rate of
  // simulated time gives the frame rate actually achieved (at most its preset cap of 60).
  const perFrame = 0.0012 * 14;
  const rateBefore = await simRate(page);
  const fps = rateBefore / perFrame;
  if (fps < 6) {
    t.skip(`only ${fps.toFixed(1)} fps on this machine`);
    await page.close();
    return;
  }
  const cap = Math.round(fps / 2);
  const maxFPS = page.locator("li.cr", { hasText: "Max FPS" }).locator("input").first();
  await maxFPS.fill(String(cap));
  await maxFPS.press("Enter");
  await page.waitForTimeout(1000);
  const ratio = (await simRate(page)) / rateBefore;
  const expected = cap / fps;
  assert.ok(
    Math.abs(ratio - expected) < 0.15,
    `capping ${fps.toFixed(1)}fps at ${cap} gave a rate ratio of ${ratio.toFixed(2)}, not ~${expected.toFixed(2)}`,
  );
  await page.close();
});

test("flow presets: equations typeset without MathJax errors, with the named terms and hidden helpers", async () => {
  // Regressions: the bent pipe's 64 geometry helpers overflowed MathJax's buffer until hidden;
  // nested min(...) (junction) and && (contraction) produced invalid TeX; and the u, v and p
  // diffusion terms alternated between div(D grad) and D lap forms.
  const page = await browser.newPage({ viewport: { width: 1400, height: 1200 } });
  const names = [
    "FlowBentPipe", "FlowValveChamber", "FlowYJunction", "FlowWavyChannel",
    "FlowContraction", "FlowBuoyantPlume", "FlowValidationPoiseuille", "FlowValidationCylinder",
  ];
  for (const name of names) {
    await launchAt(page, `/sim/?preset=${name}`);
    await page.waitForTimeout(1500);
    const { errors, tex } = await page.evaluate(() => {
      const el = document.getElementById("typeset_equation");
      return {
        errors: el.querySelectorAll("mjx-merror").length,
        tex: MathJax.startup.document.getMathItemsWithin(el).map((i) => i.math).join(),
      };
    });
    assert.equal(errors, 0, `${name}: MathJax error in the typeset equations`);
    for (const term of ["A_{u}", "A_{S}", "\\chi &=", "U_{in} &=", "\\sigma &=", "\\eta &="]) {
      assert.ok(tex.includes(term), `${name}: typeset equations lack ${term}`);
    }
    assert.ok(!/\bsc &=|\bxg &=/.test(tex), `${name}: geometry helpers are typeset`);
    assert.equal(
      (tex.match(/\\vnabla \\cdot\\left\[\\left\(\\nu\+\\nu_\{s\} \\sigma\\right\)\\vnabla [uvp]\\right\]/g) || []).length,
      3,
      `${name}: the u, v and p diffusion terms aren't all in divergence form`,
    );
  }
  await page.close();
});

test("flow presets: every one loads without an error", async () => {
  // Regression: FlowYJunction named a substitution du, which the shaders declare, so loading it
  // showed "The name 'du' is already in use" (in a popup, not the console).
  const { getListOfPresetNames } = await import("../../RD/presets.js");
  const names = getListOfPresetNames().filter((n) => n.startsWith("Flow"));
  assert.ok(names.length >= 10, `only found ${names.length} flow presets`);
  const page = await browser.newPage({ viewport: { width: 1400, height: 1200 } });
  const errors = collectErrors(page);
  for (const name of names) {
    await launchAt(page, `/sim/?preset=${name}`);
    await page.waitForTimeout(1000);
    assert.deepEqual(await shownErrors(page), [], `${name} shows an error`);
  }
  assert.deepEqual(errors, []);
  await page.close();
});
