// backend_select.js
//
// Decides whether the simulator runs on WebGL or WebGPU, and sets up the WebGPU device.
//
// The choice is "webgl", "webgpu" or "auto" (WebGPU if it's available). It comes from, in
// order of precedence: a request to use WebGL for one page load (made when a simulation
// uses something WebGPU doesn't support yet), a ?backend= URL parameter (for testing; never
// written into share links), being embedded in another page (which means WebGL), this session's fallback flag (set if WebGPU failed, so a reload
// doesn't retry it), and the WebGPU toggle's setting stored in localStorage.

export const BACKEND_STORAGE_KEY = "backend";
const FALLBACK_SESSION_KEY = "backendFallback";
const ONCE_SESSION_KEY = "backendWebGLOnce";

// Why this page load is on WebGL, if it was asked to be (see requestWebGLOnce).
let webGLOnceReason = null;

// The default while WebGPU support is being rolled out.
const DEFAULT_CHOICE = "webgl";

function safeStorage(storage, action) {
  try {
    return action(window[storage]);
  } catch {
    return null;
  }
}

/** Returns the user's stored choice: "webgl", "webgpu" or "auto". */
export function storedBackendChoice() {
  const stored = safeStorage("localStorage", (s) =>
    s.getItem(BACKEND_STORAGE_KEY),
  );
  return ["webgl", "webgpu", "auto"].includes(stored) ? stored : DEFAULT_CHOICE;
}

/** Stores the user's choice, which takes effect on the next page load. */
export function storeBackendChoice(choice) {
  safeStorage("localStorage", (s) => s.setItem(BACKEND_STORAGE_KEY, choice));
  safeStorage("sessionStorage", (s) => s.removeItem(FALLBACK_SESSION_KEY));
}

/** Records that WebGPU failed, so that this session sticks to WebGL. */
export function recordWebGPUFailure(reason) {
  safeStorage("sessionStorage", (s) =>
    s.setItem(FALLBACK_SESSION_KEY, String(reason)),
  );
}

/** Asks for the next page load to use WebGL, e.g. for a feature WebGPU lacks. */
export function requestWebGLOnce(reason) {
  safeStorage("sessionStorage", (s) =>
    s.setItem(ONCE_SESSION_KEY, String(reason)),
  );
}

/** Why this page is on WebGL rather than WebGPU, if it fell back. */
export function webGPUFailureReason() {
  return (
    webGLOnceReason ??
    safeStorage("sessionStorage", (s) => s.getItem(FALLBACK_SESSION_KEY))
  );
}

/**
 * Whether to try WebGPU on this page load.
 * @param {URLSearchParams} params
 */
export function shouldTryWebGPU(params) {
  webGLOnceReason = safeStorage("sessionStorage", (s) => {
    const reason = s.getItem(ONCE_SESSION_KEY);
    s.removeItem(ONCE_SESSION_KEY);
    return reason;
  });
  if (webGLOnceReason) return false;
  const fromURL = params.get("backend");
  if (fromURL == "webgl") return false;
  if (fromURL == "webgpu" || fromURL == "auto") return true;
  // Embedded simulations otherwise use WebGL, which loads more smoothly within a page, whatever
  // the visitor has chosen for the simulator itself.
  if (window.self !== window.top) return false;
  if (webGPUFailureReason()) return false;
  return storedBackendChoice() != "webgl";
}

/**
 * Requests a WebGPU device with the limits the simulator needs, or throws explaining why
 * WebGPU can't be used. Buffer and texture sizes are requested at the adapter's maximum,
 * since they cap the grid size.
 * @param {Object} [options]
 * @param {boolean} [options.minimalLimits] - For testing: request only WebGPU's default
 *   limits, which every device supports, as a low-powered device might offer.
 * @returns {Promise<{device: GPUDevice, adapterInfo: Object}>}
 */
export async function createWebGPUDevice({ minimalLimits = false } = {}) {
  if (!navigator.gpu) throw new Error("This browser doesn't support WebGPU.");
  // Usually requested already, while the scripts loaded (see sim.html).
  const adapter =
    (await window.earlyGPUAdapter?.catch(() => null)) ??
    (await navigator.gpu.requestAdapter({
      powerPreference: "high-performance",
    }));
  if (!adapter) throw new Error("No WebGPU adapter is available.");
  const STORAGE_BUFFERS_NEEDED = 6;
  if (adapter.limits.maxStorageBuffersPerShaderStage < STORAGE_BUFFERS_NEEDED) {
    throw new Error("The WebGPU adapter supports too few storage buffers.");
  }
  const device = await adapter.requestDevice({
    // To time each frame on the GPU, for pacing (see WebGPUBackend.beginFrameTimer).
    requiredFeatures: adapter.features.has("timestamp-query")
      ? ["timestamp-query"]
      : [],
    requiredLimits: minimalLimits
      ? {}
      : {
          maxStorageBufferBindingSize:
            adapter.limits.maxStorageBufferBindingSize,
          maxBufferSize: adapter.limits.maxBufferSize,
          // Caps the grid size and images, as WebGL's MAX_TEXTURE_SIZE does.
          maxTextureDimension2D: adapter.limits.maxTextureDimension2D,
          maxStorageBuffersPerShaderStage: STORAGE_BUFFERS_NEEDED,
          // As much workgroup memory as there is, for the tiles of temporally blocked timesteps
          // (see sim_wgsl.js's blockingPlan).
          maxComputeWorkgroupStorageSize:
            adapter.limits.maxComputeWorkgroupStorageSize,
        },
  });
  const info = adapter.info ?? {};
  return {
    device,
    adapterInfo: {
      vendor: info.vendor,
      architecture: info.architecture,
      description: info.description,
    },
  };
}
