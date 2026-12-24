// research_handoff.js
//
// Sends a research specification (see research_export.js) to a VisualPDE Research hub, a small
// web server on the user's computer. A https page can't fetch from it, so the specification travels
// by postMessage, to the hub's own tab if this page is linked to it, and otherwise to a new tab,
// which opens the hub's import page and becomes a hub.

export const DEFAULT_HUB_PORT = 8737;
const PORT_KEY = "researchHubPort";
// The name that the hub gives its tab.
const HUB_WINDOW = "visualpdeResearchHub";
// Says how to open the hub, and offers to try again.
const HELP_PAGE = "/research-hub/";
const TIMEOUT_MS = 2500;

let cancelPrevious = () => {};

/**
 * The port to look for the hub on: the one given, which is remembered, or else the last one.
 * @param {string|null} given - The value of ?hubPort=, if any.
 * @returns {number}
 */
export function hubPort(given) {
  if (isPort(given)) localStorage.setItem(PORT_KEY, given);
  const stored = localStorage.getItem(PORT_KEY);
  return isPort(stored) ? Number(stored) : DEFAULT_HUB_PORT;
}

function isPort(str) {
  return /^\d+$/.test(str ?? "") && Number(str) >= 1 && Number(str) <= 65535;
}

/**
 * Opens a specification in the hub. Call this directly from a click, or the browser may block
 * a new tab. Calling it again cancels an earlier attempt that hasn't finished. If no hub answers,
 * the tab shows a page that says how to open one.
 * @param {Object} spec
 * @param {number} port
 * @param {(reason: string) => void} onBlocked - Called if the browser blocks the new tab.
 */
export function openInHub(spec, port, onBlocked) {
  cancelPrevious();
  const origin = `http://127.0.0.1:${port}`;
  // Without an address, this shows a linked tab of that name as it is, or else opens a blank one.
  const tab = window.open("", HUB_WINDOW);
  if (!tab) {
    onBlocked("Your browser blocked the new tab for the VisualPDE Research hub.");
    return;
  }

  let timer;
  const wait = (then) => {
    clearTimeout(timer);
    timer = setTimeout(then, TIMEOUT_MS);
  };
  const openImportPage = () => {
    tab.location = origin + "/import.html";
    wait(() => (tab.location = HELP_PAGE));
  };
  const stop = () => {
    clearTimeout(timer);
    window.removeEventListener("message", onMessage);
  };
  const onMessage = (event) => {
    if (event.source !== tab) return;
    if (event.origin === window.location.origin && event.data?.type === "visualpdeResearchRetry") {
      openImportPage();
    }
    if (event.origin !== origin) return;
    if (event.data?.type === "visualpdeResearchReady") {
      clearTimeout(timer);
      tab.postMessage({ type: "visualpdeResearchSpec", spec }, origin);
    } else if (event.data?.type === "visualpdeResearchReceived") {
      stop();
    }
  };
  window.addEventListener("message", onMessage);
  cancelPrevious = stop;

  if (isOurs(tab)) {
    openImportPage();
  } else {
    tab.postMessage({ type: "visualpdeResearchOffer" }, origin);
    wait(openImportPage);
  }
}

/** Whether a tab is blank or shows a page of this site, as only those can be read. */
function isOurs(tab) {
  try {
    return Boolean(tab.location.href);
  } catch {
    return false;
  }
}
