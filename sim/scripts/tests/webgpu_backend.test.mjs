import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

test("WebGPUBackend.whenReady waits for every batch of builds, without spinning", () => {
  const script = fileURLToPath(new URL("./fixtures/webgpu_build_batches.mjs", import.meta.url));
  const result = spawnSync(process.execPath, [script], { timeout: 5000, encoding: "utf8" });
  assert.equal(result.signal, null, "whenReady() didn't return (timed out)");
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), { slowDone: true, compiling: 0 });
});

test("WebGPUBackend: if only the blocked timestep kernel fails to build, steps are unblocked", async () => {
  globalThis.GPUBufferUsage ??= new Proxy({}, { get: () => 1 });
  globalThis.GPUTextureUsage ??= new Proxy({}, { get: () => 1 });
  globalThis.GPUShaderStage ??= new Proxy({}, { get: () => 1 });
  const { WebGPUBackend } = await import("../RD/webgpu/webgpu_backend.js");
  const stub = () => ({ destroy() {}, createView() { return {}; } });
  const device = new Proxy(
    {
      queue: { writeBuffer() {}, writeTexture() {}, submit() {} },
      limits: { maxComputeWorkgroupStorageSize: 32768 },
    },
    { get: (target, key) => (key in target ? target[key] : () => stub()) },
  );
  const backend = new WebGPUBackend(device);
  const compiled = [];
  backend.compile = async (label, code, formats) => {
    if (label.includes("blocked")) throw new Error("too many registers");
    compiled.push(label);
    return { pipeline: { label }, formats, G: formats.length };
  };
  const errors = [];
  backend.onBuildError = (kind, error) => errors.push(kind);
  backend.setSimulation({
    numGroups: 1,
    formats: ["r32float"],
    clamp: [[true, false]],
    paramNames: [],
    minX: "0.0",
    minY: "0.0",
    twoD: false,
    timescales: "vec4(1.0, 1.0, 1.0, 1.0)",
    timescalesGroup1: "vec4(1.0, 1.0, 1.0, 1.0)",
    bot: Object.fromEntries(["FE", "AB2", "Mid1", "Mid2", "RK41", "RK42", "RK43", "RK44"].map((t) => [t, ""])),
    middle: "float LDuuU = (uvwqR.r+uvwqL.r-2.0*uvwq.r)/(dx*dx); result = vec4(LDuuU, 0.0, 0.0, 0.0); }",
  });
  await backend.whenReady();
  assert.deepEqual(errors, []);
  assert.ok(!backend.failedBuilds.has("simulation"));
  assert.ok(backend.pipelines.FE);
  assert.equal(backend.pipelines.FEBlocked, null);
});

test("WebGPUBackend builds only the current scheme's pipelines, and others once they're used", async () => {
  globalThis.GPUBufferUsage ??= new Proxy({}, { get: () => 1 });
  globalThis.GPUTextureUsage ??= new Proxy({}, { get: () => 1 });
  globalThis.GPUShaderStage ??= new Proxy({}, { get: () => 1 });
  const { WebGPUBackend } = await import("../RD/webgpu/webgpu_backend.js");
  const stub = () => ({ destroy() {}, createView() { return {}; } });
  const device = new Proxy(
    {
      queue: { writeBuffer() {}, writeTexture() {}, submit() {} },
      limits: { maxComputeWorkgroupStorageSize: 32768 },
    },
    { get: (target, key) => (key in target ? target[key] : () => stub()) },
  );
  const backend = new WebGPUBackend(device);
  let compiled = [];
  let fail = false;
  backend.compile = async (label, code, formats) => {
    if (fail) throw new Error("no");
    compiled.push(label.replace("timestep ", ""));
    return { pipeline: { label }, formats, G: formats.length };
  };
  const built = async () => {
    await backend.whenReady();
    const labels = compiled.sort();
    compiled = [];
    return labels;
  };
  const parts = {
    numGroups: 1,
    formats: ["r32float"],
    clamp: [[true, false]],
    paramNames: [],
    minX: "0.0",
    minY: "0.0",
    twoD: true,
    timescales: "vec4(1.0, 1.0, 1.0, 1.0)",
    timescalesGroup1: "vec4(1.0, 1.0, 1.0, 1.0)",
    bot: Object.fromEntries(["FE", "AB2", "Mid1", "Mid2", "RK41", "RK42", "RK43", "RK44"].map((t) => [t, ""])),
    middle: "result = vec4(0.0, 0.0, 0.0, 0.0); }",
  };
  backend.resize(4, 4, 1);
  backend.setSimulation(parts, "Euler");
  assert.deepEqual(await built(), ["FE"]);
  assert.ok(backend.isReady());
  // Changing scheme builds what it needs, and isn't ready until then.
  backend.setScheme("RK4");
  assert.ok(!backend.isReady());
  assert.deepEqual(await built(), ["RK41", "RK42", "RK43", "RK44"]);
  assert.ok(backend.isReady());
  // Changing back reuses what's built.
  backend.setScheme("Euler");
  assert.ok(backend.isReady());
  assert.deepEqual(await built(), []);
  // A scheme changed while building supersedes it.
  backend.setSimulation({ ...parts }, "Euler");
  backend.setScheme("Mid");
  assert.deepEqual(await built(), ["Mid1", "Mid2"]);
  assert.ok(backend.isReady());
  // Pipelines of the simulation before aren't used.
  assert.ok(!backend.pipelines.FE && !backend.pipelines.RK41);
  backend.setScheme("Euler");
  assert.deepEqual(await built(), ["FE"]);
  // A failed build leaves nothing to run, and changing scheme tries again.
  fail = true;
  backend.setScheme("AB2");
  await built();
  assert.ok(!backend.isReady() && !backend.pipelines.FE);
  fail = false;
  backend.setScheme("Euler");
  assert.deepEqual(await built(), ["FE"]);
  assert.ok(backend.isReady());
});

test("WebGPUBackend, when eager, compiles each distinct kernel once, as soon as it's requested", async () => {
  globalThis.GPUBufferUsage ??= new Proxy({}, { get: () => 1 });
  globalThis.GPUTextureUsage ??= new Proxy({}, { get: () => 1 });
  globalThis.GPUShaderStage ??= new Proxy({}, { get: () => 1 });
  const { WebGPUBackend } = await import("../RD/webgpu/webgpu_backend.js");
  const stub = () => ({ destroy() {}, createView() { return {}; } });
  const requested = [];
  let failing = null;
  const device = new Proxy(
    {
      queue: { writeBuffer() {}, writeTexture() {}, submit() {} },
      limits: { maxComputeWorkgroupStorageSize: 32768 },
      createShaderModule: ({ label }) => ({
        getCompilationInfo: async () => ({
          messages: label == failing ? [{ type: "error", lineNum: 1, linePos: 2, message: "unresolved value 'zzz'" }] : [],
        }),
      }),
      createComputePipelineAsync: async ({ label }) => {
        requested.push(label);
        if (label == failing) throw new Error("invalid module");
        return { label };
      },
    },
    { get: (target, key) => (key in target ? target[key] : () => stub()) },
  );
  const backend = new WebGPUBackend(device);
  const errors = [];
  backend.onBuildError = (kind, error) => errors.push([kind, error.message]);
  const parts = {
    numGroups: 1,
    formats: ["r32float"],
    clamp: [[true, false]],
    paramNames: [],
    minX: "0.0",
    minY: "0.0",
    twoD: true,
    timescales: "vec4(1.0, 1.0, 1.0, 1.0)",
    timescalesGroup1: "vec4(1.0, 1.0, 1.0, 1.0)",
    bot: { FE: "" },
    middle: "result = vec4(0.0, 0.0, 0.0, 0.0); }",
    body: "float u = 0.0; float v = 0.0; float w = 0.0; float q = 0.0;",
  };
  backend.resize(4, 4, 1);
  backend.eager = true;
  backend.setSimulation(parts, "Euler");
  backend.setClear(parts);
  // Requested before the task ends.
  assert.deepEqual(requested, ["timestep FE", "clear"]);
  backend.setSimulation({ ...parts }, "Euler");
  backend.eager = false;
  await backend.whenReady();
  assert.deepEqual(requested, ["timestep FE", "clear"]);
  assert.ok(backend.isReady() && backend.canClear());
  assert.equal(backend.earlyKernels.size, 0);
  // Later builds wait for the end of the task, as before.
  backend.setSimulation({ ...parts }, "Euler");
  assert.equal(requested.length, 2);
  await backend.whenReady();
  assert.equal(requested.length, 3);
  // In 1D, the blocked kernel is started early too, and used.
  requested.length = 0;
  backend.eager = true;
  backend.setSimulation({ ...parts, twoD: false }, "Euler");
  backend.eager = false;
  assert.deepEqual(requested, ["timestep FE", "timestep FE (blocked)"]);
  await backend.whenReady();
  assert.equal(requested.length, 2);
  assert.ok(backend.pipelines.FEBlocked.plan);
  // A kernel that fails early is reported once, with the compiler's own message.
  failing = "timestep FE";
  backend.eager = true;
  backend.setSimulation({ ...parts }, "Euler");
  backend.eager = false;
  await backend.whenReady();
  assert.equal(errors.length, 1);
  assert.equal(errors[0][0], "simulation");
  assert.match(errors[0][1], /unresolved value 'zzz'/);
  assert.ok(!backend.isReady());
});

test("WebGPUBackend.setParams submits work already recorded before writing new values", async () => {
  globalThis.GPUBufferUsage ??= new Proxy({}, { get: () => 1 });
  globalThis.GPUTextureUsage ??= new Proxy({}, { get: () => 1 });
  globalThis.GPUShaderStage ??= new Proxy({}, { get: () => 1 });
  const { WebGPUBackend } = await import("../RD/webgpu/webgpu_backend.js");
  const log = [];
  const stub = (label) => ({ label, destroy() {}, createView() { return {}; }, size: 16 });
  const device = new Proxy(
    {
      queue: {
        writeBuffer: (buffer) => log.push(`write ${buffer.label}`),
        writeTexture() {},
        submit: () => log.push("submit"),
      },
      limits: {},
      createBuffer: ({ label }) => stub(label),
      createCommandEncoder: () => ({ finish: () => ({}) }),
    },
    { get: (target, key) => (key in target ? target[key] : () => stub()) },
  );
  const backend = new WebGPUBackend(device);
  backend.getEncoder(); // Stands for passes recorded with the current parameters.
  log.length = 0;
  backend.setParams([1, 2]);
  assert.deepEqual(log, ["submit", "write params"]);
});

test("WebGPUBackend.compile reports a pipeline that can't be created, without error scopes", async () => {
  globalThis.GPUBufferUsage ??= new Proxy({}, { get: () => 1 });
  globalThis.GPUTextureUsage ??= new Proxy({}, { get: () => 1 });
  globalThis.GPUShaderStage ??= new Proxy({}, { get: () => 1 });
  const { WebGPUBackend } = await import("../RD/webgpu/webgpu_backend.js");
  const stub = () => ({ destroy() {}, createView() { return {}; } });
  let scopes = 0;
  const device = new Proxy(
    {
      queue: { writeBuffer() {}, writeTexture() {}, submit() {} },
      limits: {},
      createShaderModule: () => ({ getCompilationInfo: async () => ({ messages: [] }) }),
      createComputePipelineAsync: async () => {
        throw new Error("workgroup storage exceeds the limit");
      },
      pushErrorScope: () => scopes++,
      popErrorScope: async () => (scopes--, null),
    },
    { get: (target, key) => (key in target ? target[key] : () => stub()) },
  );
  const backend = new WebGPUBackend(device);
  await assert.rejects(backend.compile("test", "", ["r32float"]), /workgroup storage exceeds the limit/);
  assert.equal(scopes, 0);
});

test("undefinedName: finds the undefined name in each browser's WGSL compiler messages", async () => {
  globalThis.GPUBufferUsage ??= new Proxy({}, { get: () => 1 });
  globalThis.GPUTextureUsage ??= new Proxy({}, { get: () => 1 });
  globalThis.GPUShaderStage ??= new Proxy({}, { get: () => 1 });
  const { undefinedName } = await import("../RD/webgpu/webgpu_backend.js");
  assert.equal(undefinedName("WGSL compilation failed for timestep FE:\n223:29 unresolved value 'zzz'"), "zzz");
  assert.equal(undefinedName("12:5 unresolved identifier 'k'"), "k");
  assert.equal(undefinedName("no definition in scope for identifier: `alpha`"), "alpha");
  assert.equal(undefinedName("unresolved call target 'foo'"), null);
  assert.equal(undefinedName("type mismatch"), null);
});

test("WebGPUBackend can draw the first frame before the timestepping and brush are built", async () => {
  globalThis.GPUBufferUsage ??= new Proxy({}, { get: () => 1 });
  globalThis.GPUTextureUsage ??= new Proxy({}, { get: () => 1 });
  globalThis.GPUShaderStage ??= new Proxy({}, { get: () => 1 });
  const { WebGPUBackend } = await import("../RD/webgpu/webgpu_backend.js");
  const stub = () => ({ destroy() {}, createView() { return {}; } });
  const device = new Proxy(
    { queue: { writeBuffer() {}, writeTexture() {}, submit() {} }, limits: {} },
    { get: (target, key) => (key in target ? target[key] : () => stub()) },
  );
  const backend = new WebGPUBackend(device);
  backend.resize(4, 4, 1);
  const started = [];
  const finish = {};
  const kernel = { formats: backend.formats };
  const request = (kind, name = kind) =>
    backend.requestBuild(kind, () => {
      started.push(kind);
      return new Promise((resolve) => {
        finish[kind] = () => resolve(() => (backend.pipelines[name] = kernel));
      });
    });
  const seen = [];
  backend.onInstalled = () => seen.push([backend.canClear(), backend.isReady()]);
  const tick = () => new Promise((resolve) => setTimeout(resolve));
  request("draw");
  request("simulation", "FE");
  request("clear");
  request("display");
  await tick();
  assert.deepEqual(started, ["simulation", "clear", "display"]);
  finish.clear();
  await tick();
  assert.deepEqual(seen, []);
  finish.display();
  await tick();
  assert.deepEqual(seen, [[true, false]]);
  finish.simulation();
  await tick();
  // It can run without waiting for the brush.
  assert.ok(backend.isReady() && !backend.pipelines.draw);
  finish.draw();
  await backend.whenReady();
  assert.ok(backend.pipelines.draw);
});
