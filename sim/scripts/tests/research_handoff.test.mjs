import { test, beforeEach, afterEach, mock } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_HUB_PORT, hubPort, openInHub } from "../RD/research_handoff.js";

const SPEC = { title: "A model" };
const ORIGIN = "http://127.0.0.1:9000";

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
    open(url) {
      const tab = { url, sent: [], postMessage: (data, origin) => tab.sent.push({ data, origin }) };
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
  assert.equal(tab.url, ORIGIN + "/import.html");
  assert.deepEqual(tab.sent, []);
  say("visualpdeResearchReady", tab);
  assert.deepEqual(tab.sent, [
    { data: { type: "visualpdeResearchSpec", spec: SPEC }, origin: ORIGIN },
  ]);
  say("visualpdeResearchReceived", tab);
  mock.timers.tick(10000);
  assert.deepEqual(failures, []);
  assert.equal(listeners.size, 0);
});

test("openInHub: ignores other tabs and origins", () => {
  openInHub(SPEC, 9000, () => {});
  const [tab] = tabs;
  say("visualpdeResearchReady", {});
  say("visualpdeResearchReady", tab, "https://example.com");
  assert.deepEqual(tab.sent, []);
});

test("openInHub: fails once if the hub doesn't take the specification in time", () => {
  const failures = [];
  openInHub(SPEC, 9000, (reason) => failures.push(reason));
  say("visualpdeResearchReady", tabs[0]);
  mock.timers.tick(7999);
  assert.equal(failures.length, 0);
  mock.timers.tick(20000);
  assert.equal(failures.length, 1);
  assert.match(failures[0], /port 9000/);
});

test("openInHub: fails straight away if the tab is blocked", () => {
  window.open = () => null;
  const failures = [];
  openInHub(SPEC, 9000, (reason) => failures.push(reason));
  assert.match(failures[0], /blocked/);
});

test("openInHub: a second attempt cancels the first", () => {
  const failures = [];
  openInHub(SPEC, 9000, () => failures.push("first"));
  openInHub(SPEC, 9000, () => failures.push("second"));
  say("visualpdeResearchReady", tabs[0]);
  assert.deepEqual(tabs[0].sent, []);
  mock.timers.tick(10000);
  assert.deepEqual(failures, ["second"]);
});
