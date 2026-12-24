/**
 * Checks that WebGPU draws nothing to the canvas until it can draw the simulation: any
 * earlier frame would cover the loading image with a flash of the background colour.
 *
 * Usage: node --test first-frame.test.mjs
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { ensureServerRunning, BASE_URL } from "./server.mjs";
import { GPU_ARGS, newSimContext } from "./browser-helpers.mjs";

let browser, stopServer;

before(async () => {
  stopServer = await ensureServerRunning();
  browser = await chromium.launch({ args: GPU_ARGS });
});

after(async () => {
  await browser?.close();
  stopServer?.();
});

for (const [name, query] of [
  ["a plane", "preset=GrayScott"],
  ["a paused plane", "preset=GrayScott&runningOnLoad=false"],
  ["an automatic colour range", "preset=GrayScott&autoSetColourRange=true"],
  ["a line plot", "preset=LocalVsGlobalCarryingCapacity"],
  ["a paused line plot", "preset=LocalVsGlobalCarryingCapacity&runningOnLoad=false"],
]) {
  test(`the first frame of ${name} is of the simulation`, async (t) => {
    const context = await newSimContext(browser);
    await context.addInitScript(() => {
      // The number of indexed draws in each render pass to the canvas.
      window.canvasPasses = [];
      if (!window.GPUCanvasContext) return;
      let toCanvas = false;
      const getTexture = GPUCanvasContext.prototype.getCurrentTexture;
      GPUCanvasContext.prototype.getCurrentTexture = function () {
        toCanvas = true;
        return getTexture.call(this);
      };
      const begin = GPUCommandEncoder.prototype.beginRenderPass;
      GPUCommandEncoder.prototype.beginRenderPass = function (descriptor) {
        const pass = begin.call(this, descriptor);
        if (toCanvas) {
          pass.canvasIndex = window.canvasPasses.push(0) - 1;
          toCanvas = false;
        }
        return pass;
      };
      const draw = GPURenderPassEncoder.prototype.drawIndexed;
      GPURenderPassEncoder.prototype.drawIndexed = function (...args) {
        if (this.canvasIndex != undefined) window.canvasPasses[this.canvasIndex]++;
        return draw.apply(this, args);
      };
    });
    try {
      const page = await context.newPage();
      await page.goto(`${BASE_URL}/sim/?${query}&backend=webgpu`);
      await page.waitForFunction(() => window.canvasPasses.length > 0, null, {
        timeout: 20000,
      }).catch(() => {});
      const passes = await page.evaluate(() => window.canvasPasses);
      if (!passes.length && !(await page.evaluate(() => !!navigator.gpu))) {
        t.skip("WebGPU isn't available");
        return;
      }
      assert.ok(passes.length, "nothing was drawn");
      assert.ok(passes.every((draws) => draws > 0), `draws in each pass: ${passes.slice(0, 10)}`);
    } finally {
      await context.close();
    }
  });
}
