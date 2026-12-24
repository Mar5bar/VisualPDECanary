import { test, beforeEach, afterEach, mock } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_HUB_PORT, hubPort, openInHub } from "../RD/research_handoff.js";

const SPEC = { title: "A model" };
const ORIGIN = "http://127.0.0.1:9000";

const IMPORT_PAGE = ORIGIN + "/import.html";
const SITE = "https://visualpde.com";

function newTab(location) {
  const tab = { location, sent: [], postMessage: (data, origin) => tab.sent.push({ data, origin }) };
  return tab;
}

// A tab that shows a page of another site, whose address can't be read.
function foreignTab() {
  const location = {
    get href() {
      throw new Error("SecurityError");
    },
  };
  const tab = newTab(location);
  window.open = () => tab;
  return tab;
}

const types = (tab) => tab.sent.map(({ data }) => data.type);

// A stand-in for the page's window, which records the tabs it opens and what they're sent.
let listeners, tabs, stored;
mock.timers.enable({ apis: ["setTimeout"] });
beforeEach(() => {
  listeners = new Set();
  tabs = [];
  stored = new Map();
  globalThis.localStorage = {
    getItem: (key) => stored.get(key) ?? null,
    setItem: (key, value) => stored.set(key, value),
  };
  globalThis.window = {
    location: { origin: SITE },
    open(url, name) {
      assert.deepEqual([url, name], ["", "visualpdeResearchHub"]);
      const tab = newTab({ href: "about:blank" });
      tabs.push(tab);
      return tab;
    },
    addEventListener: (_, listener) => listeners.add(listener),
    removeEventListener: (_, listener) => listeners.delete(listener),
  };
});

// Lets any attempt still waiting time out, as the module remembers it between tests.
afterEach(() => mock.timers.tick(10000));

function say(type, source, origin = ORIGIN) {
  for (const listener of listeners) listener({ data: { type }, source, origin });
}

test("hubPort: remembers the last valid port", () => {
  assert.equal(hubPort(null), DEFAULT_HUB_PORT);
  assert.equal(hubPort("9000"), 9000);
  assert.equal(hubPort(null), 9000);
  for (const bad of ["", "0", "65536", "80@example.com", "1e3"]) assert.equal(hubPort(bad), 9000);
});

test("openInHub: sends the specification once the hub's tab is ready", () => {
  const failures = [];
  openInHub(SPEC, 9000, (reason) => failures.push(reason));
  const [tab] = tabs;
  assert.equal(tab.location, IMPORT_PAGE);
  assert.deepEqual(tab.sent, []);
  say("visualpdeResearchReady", tab);
  assert.deepEqual(tab.sent, [
    { data: { type: "visualpdeResearchSpec", spec: SPEC }, origin: ORIGIN },
  ]);
  say("visualpdeResearchReceived", tab);
  mock.timers.tick(10000);
  assert.deepEqual(failures, []);
  assert.equal(tab.location, IMPORT_PAGE);
  assert.equal(listeners.size, 0);
});

test("openInHub: ignores other tabs and origins", () => {
  openInHub(SPEC, 9000, () => {});
  const [tab] = tabs;
  say("visualpdeResearchReady", {});
  say("visualpdeResearchReady", tab, "https://example.com");
  assert.deepEqual(tab.sent, []);
});

test("openInHub: offers the specification to a hub that is already open", () => {
  const tab = foreignTab();
  openInHub(SPEC, 9000, () => {});
  const { location } = tab;
  assert.deepEqual(types(tab), ["visualpdeResearchOffer"]);
  say("visualpdeResearchReady", tab);
  assert.deepEqual(types(tab), ["visualpdeResearchOffer", "visualpdeResearchSpec"]);
  say("visualpdeResearchReceived", tab);
  mock.timers.tick(10000);
  assert.equal(tab.location, location, "the hub's tab stays where it is");
});

test("openInHub: opens the import page if a tab with the hub's name doesn't answer", () => {
  const tab = foreignTab();
  openInHub(SPEC, 9000, () => {});
  mock.timers.tick(2500);
  assert.equal(tab.location, IMPORT_PAGE);
});

test("openInHub: leaves the tab alone once the hub has answered, however slow it is", () => {
  openInHub(SPEC, 9000, () => {});
  const [tab] = tabs;
  say("visualpdeResearchReady", tab);
  mock.timers.tick(60000);
  assert.equal(tab.location, IMPORT_PAGE);
});

test("openInHub: says how to open the hub if it doesn't answer, and tries again when asked", () => {
  openInHub(SPEC, 9000, () => {});
  const [tab] = tabs;
  mock.timers.tick(2499);
  assert.equal(tab.location, IMPORT_PAGE);
  mock.timers.tick(1);
  assert.equal(tab.location, "/research-hub/");
  say("visualpdeResearchRetry", tab, "https://example.com");
  assert.equal(tab.location, "/research-hub/");
  say("visualpdeResearchRetry", tab, SITE);
  assert.equal(tab.location, IMPORT_PAGE);
  say("visualpdeResearchReady", tab);
  assert.deepEqual(types(tab), ["visualpdeResearchSpec"]);
  say("visualpdeResearchReceived", tab);
  mock.timers.tick(10000);
  assert.equal(tab.location, IMPORT_PAGE);
});

test("openInHub: fails straight away if the tab is blocked", () => {
  window.open = () => null;
  const failures = [];
  openInHub(SPEC, 9000, (reason) => failures.push(reason));
  assert.match(failures[0], /blocked/);
});

test("openInHub: a second attempt cancels the first", () => {
  openInHub({ title: "First" }, 9000, () => {});
  openInHub(SPEC, 9000, () => {});
  assert.equal(listeners.size, 1);
  say("visualpdeResearchReady", tabs[0]);
  assert.deepEqual(tabs[0].sent, []);
  mock.timers.tick(10000);
  assert.equal(tabs[0].location, IMPORT_PAGE);
});
