/**
 * The export buttons for VisualPDE Research in "Developer tools", with a stand-in for the
 * research hub that follows the same protocol as its import page.
 */
import { test, before, after, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import http from "node:http";
import { chromium } from "playwright";
import { ensureServerRunning } from "./server.mjs";
import { launchAt, ensureOpen, collectErrors } from "./gui-helpers.mjs";

const IMPORT_PAGE = `<script>
  addEventListener("message", ({ source, origin, data }) => {
    if (source !== opener || data?.type !== "visualpdeResearchSpec") return;
    window.received = data.spec;
    source.postMessage({ type: "visualpdeResearchReceived" }, origin);
  });
  opener.postMessage({ type: "visualpdeResearchReady" }, "*");
</script>`;

let browser, page, errors, hub, hubPort, stopServer;

before(async () => {
  stopServer = await ensureServerRunning();
  browser = await chromium.launch();
  hub = http.createServer((req, res) => {
    res.setHeader("Content-Type", "text/html");
    res.end(IMPORT_PAGE);
  });
  await new Promise((resolve) => hub.listen(0, "127.0.0.1", resolve));
  hubPort = hub.address().port;
});

after(async () => {
  await browser?.close();
  hub?.close();
  stopServer?.();
});

beforeEach(async () => {
  page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  errors = collectErrors(page);
});

afterEach(async () => {
  await page.context().close();
  assert.deepEqual(errors, []);
});

async function openDevTools(query) {
  await launchAt(page, "/sim/" + query);
  await page.locator("#settings").click();
  await ensureOpen(page, "More...");
  await ensureOpen(page, "Developer tools");
}

async function readDownload(download) {
  return JSON.parse(await fs.readFile(await download.path(), "utf8"));
}

test("the buttons are hidden by default", async () => {
  await openDevTools("?preset=GrayScott");
  assert.equal(await page.locator("#dev_buttons button").first().isVisible(), true);
  assert.equal(await page.locator("#researchSpecButton, #openInHubButton").count(), 0);
});

test("Research spec downloads the simulation, with the images it uses", async () => {
  await openDevTools("?preset=Alan&research");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.locator("#researchSpecButton").click(),
  ]);
  assert.equal(download.suggestedFilename(), "Turing-on-Turing.json");
  const spec = await readDownload(download);
  assert.deepEqual(Object.keys(spec.images), ["I_T"]);
  assert.match(spec.images.I_T, /^data:image\/png;base64,.{1000}/);
  assert.ok(!Number.isNaN(Date.parse(spec.provenance.exportedAt)));
});

test("Open in hub sends the simulation to the hub, and remembers its port", async () => {
  await openDevTools(`?preset=GrayScott&research&hubPort=${hubPort}`);
  const [tab] = await Promise.all([
    page.waitForEvent("popup"),
    page.locator("#openInHubButton").click(),
  ]);
  await tab.waitForFunction(() => window.received);
  const spec = await tab.evaluate(() => window.received);
  assert.deepEqual(
    spec.species.map((s) => s.name),
    ["u", "v"],
  );

  let downloads = 0;
  page.on("download", () => downloads++);
  await page.waitForTimeout(8500);
  assert.equal(downloads, 0, "the hub took the simulation, so it shouldn't be downloaded");

  await openDevTools("?preset=GrayScott&research");
  const [again] = await Promise.all([
    page.waitForEvent("popup"),
    page.locator("#openInHubButton").click(),
  ]);
  await again.waitForFunction(() => window.received);
});

test("without a hub, the simulation is downloaded once, with the reason", async () => {
  // Port 1 is never a hub.
  await openDevTools("?preset=GrayScott&research&hubPort=1");
  await page.context().route("http://127.0.0.1:1/**", (route) => route.abort());
  const messages = [];
  page.on("dialog", (dialog) => {
    messages.push(dialog.message());
    dialog.accept();
  });
  let downloads = 0;
  page.on("download", () => downloads++);
  // The second click cancels the first attempt.
  await page.locator("#openInHubButton").click();
  await page.locator("#openInHubButton").click();
  await page.waitForEvent("download", { timeout: 12000 });
  await page.waitForTimeout(1000);
  assert.equal(downloads, 1);
  assert.equal(messages.length, 1);
  assert.match(messages[0], /couldn't reach .* port 1\..*downloaded/);
});
