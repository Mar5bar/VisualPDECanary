// research_handoff.js
//
// Sends a research specification (see research_export.js) to a VisualPDE Research hub, a small
// web server on the user's computer. A https page can't fetch from it, so the hub's import page
// is opened in a new tab, and the specification travels by postMessage.

export const DEFAULT_HUB_PORT = 8737;
const PORT_KEY = "researchHubPort";
const TIMEOUT_MS = 8000;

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
 * the new tab. Calling it again cancels an earlier attempt that hasn't finished.
 * @param {Object} spec
 * @param {number} port
 * @param {(reason: string) => void} onFailure - Called if the hub doesn't take the specification.
 */
export function openInHub(spec, port, onFailure) {
  cancelPrevious();
  const origin = `http://127.0.0.1:${port}`;
  const tab = window.open(origin + "/import.html", "_blank");
  if (!tab) {
    onFailure("Your browser blocked the new tab for the VisualPDE Research hub.");
    return;
  }

  const stop = () => {
    clearTimeout(timer);
    window.removeEventListener("message", onMessage);
  };
  const onMessage = (event) => {
    if (event.source !== tab || event.origin !== origin) return;
    if (event.data?.type === "visualpdeResearchReady") {
      tab.postMessage({ type: "visualpdeResearchSpec", spec }, origin);
    } else if (event.data?.type === "visualpdeResearchReceived") {
      stop();
    }
  };
  const timer = setTimeout(() => {
    stop();
    onFailure(`We couldn't reach a VisualPDE Research hub on port ${port}. Is it running?`);
  }, TIMEOUT_MS);
  window.addEventListener("message", onMessage);
  cancelPrevious = stop;
}
