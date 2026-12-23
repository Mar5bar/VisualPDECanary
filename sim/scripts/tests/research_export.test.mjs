import { test } from "node:test";
import assert from "node:assert/strict";
import { getListOfPresetNames, getResolvedPreset } from "../RD/presets.js";
import { exportResearchSpec, usedImageNames } from "../RD/research_export.js";

const PNG = "data:image/png;base64,AAAA";

/** The specification of the default preset, with the given options changed. */
function convert(options = {}, context) {
  return exportResearchSpec({ ...getResolvedPreset("default"), ...options }, context);
}

const presetSpec = (name) => exportResearchSpec(getResolvedPreset(name));

test("every preset converts to a complete specification", () => {
  for (const name of getListOfPresetNames()) {
    const spec = presetSpec(name);
    const n = spec.species.length;
    assert.ok(n >= 1, name);
    assert.equal(spec.diffusion.length, n, name);
    assert.ok(spec.diffusion.every((row) => row.length == n), name);
    assert.ok(spec.provenance.web.timesteppingScheme, name);
    assert.ok(spec.provenance.web.dt > 0, name);
    assert.doesNotMatch(JSON.stringify(spec), /undefined|NaN|\bnull,null\b/, name);
  }
});

test("the options aren't modified", () => {
  const options = getResolvedPreset("floodingOxford");
  const before = structuredClone(options);
  exportResearchSpec(options);
  assert.deepEqual(options, before);
});

test("species: unnamed ones get placeholders, and unusable names the defaults", () => {
  const names = (speciesNames, numSpecies) =>
    convert({ speciesNames, numSpecies }).species.map((s) => s.name);
  assert.deepEqual(names("a b c", 2), ["a", "b"]);
  assert.deepEqual(names("a", 2), ["a", "VARIABLE2"]);
  assert.deepEqual(names("2u v", 2), ["u", "v"]);
  assert.deepEqual(names("a a", 2), ["u", "v"]);
});

test("species: the last ones are algebraic, and have no diffusion of their own", () => {
  const options = { numSpecies: 3, diffusionStr_1_3: "D", diffusionStr_3_3: "5" };
  const spec = convert({ ...options, numAlgebraicSpecies: 1 });
  assert.deepEqual(
    spec.species.map((s) => s.kind),
    ["dynamic", "dynamic", "algebraic"],
  );
  assert.equal(spec.diffusion[2][2], "0");
  // Algebraic species need cross-diffusion, so it's on, but not otherwise.
  assert.equal(spec.diffusion[0][2], "D");
  assert.equal(convert(options).diffusion[0][2], "0");
  // The deprecated options, as in old links.
  assert.equal(convert({ ...options, algebraicW: true }).species[2].kind, "algebraic");
});

test("parameters: values and ranges", () => {
  const { parameters } = convert({
    kineticParams: "a = 0.10 in [0, 2];b=2*a in [1, 0.1, 3]; sinh_0 = 1;c = 3",
  });
  assert.deepEqual(parameters, {
    a: { value: "0.10", range: { min: 0, max: 2 } },
    b: { value: "2*a", range: { min: 1, step: 0.1, max: 3 } },
    sinh_0: { value: "1" },
    c: { value: "3" },
  });
});

test("substitutions are kept as they're written", () => {
  assert.deepEqual(convert({ expressions: "k = u^2; r=k+1;" }).substitutions, {
    k: "u^2",
    r: "k+1",
  });
});

test("domain: the canvas's shape and ?sf= set the sides", () => {
  const options = { domainScale: "100", spatialStep: "0.5" };
  assert.deepEqual(convert(options, { aspectRatio: 0.5 }).domain.bounds, [
    [0, 100],
    [0, 50],
  ]);
  const tall = convert(options, { aspectRatio: 2, domainScaleFactor: 0.5 });
  assert.deepEqual(tall.domain.bounds, [
    [0, 25],
    [0, 50],
  ]);
  assert.deepEqual(tall.discretisation.webPoints, [50, 100]);
  const line = convert({ ...options, dimension: 1, minX: "-L_x/2" }, { aspectRatio: 2 });
  assert.deepEqual(line.domain.bounds, [["-L_x/2", "(-L_x/2)+(100)"]]);
  assert.equal(convert({ oneDimensional: true }).domain.dimension, 1);
});

test("domain: warns when the sides aren't a whole number of steps", () => {
  const warns = (spatialStep) =>
    convert({ domainScale: "1", spatialStep })._warnings.some((w) => /whole number/.test(w));
  assert.equal(warns("0.3"), true);
  assert.equal(warns("0.1"), false);
});

test("diffusion: separate coefficients in x and y", () => {
  const options = { numSpecies: 1, diffusionStr_1_1: "D; 2*D" };
  assert.deepEqual(convert(options).diffusion, [[["D", "2*D"]]]);
  assert.deepEqual(convert({ ...options, dimension: 1 }).diffusion, [["D"]]);
});

const sides = (options) =>
  convert({ numSpecies: 1, ...options }).species[0].boundaryConditions;

test("boundary conditions: one type on every side", () => {
  const all = (bc) => ({ left: bc, right: bc, top: bc, bottom: bc });
  assert.deepEqual(sides({}), all({ type: "periodic" }));
  assert.deepEqual(
    sides({ boundaryConditions_1: "robin", robinStr_1: "u-1" }),
    all({ type: "robin", value: "u-1" }),
  );
  // Outside a domain given by an indicator function, the web sets a periodic species to zero.
  assert.deepEqual(
    sides({ domainViaIndicatorFun: true }),
    all({ type: "dirichlet", value: "0" }),
  );
});

test("boundary conditions: combinations", () => {
  const combo = (comboStr_1, more) =>
    sides({ boundaryConditions_1: "combo", comboStr_1, ...more });
  assert.deepEqual(combo("Left: Dirichlet = 1; right : ghost = u"), {
    left: { type: "dirichlet", value: "1" },
    right: { type: "ghost", value: "u" },
    top: { type: "periodic" },
    bottom: { type: "periodic" },
  });
  // The last condition given for a side wins, and an axis can't be periodic at only one end.
  assert.deepEqual(combo("Left: Dirichlet = 0; Left: Neumann = 2;", { dimension: 1 }), {
    left: { type: "neumann", value: "2" },
    right: { type: "neumann", value: "0" },
  });
});

test("no preset is periodic at only one end of an axis", () => {
  for (const name of getListOfPresetNames()) {
    for (const { boundaryConditions: bcs } of presetSpec(name).species) {
      const periodic = (side) => bcs[side]?.type == "periodic";
      assert.equal(periodic("left"), periodic("right"), name);
      assert.equal(periodic("top"), periodic("bottom"), name);
    }
  }
});

test("time and outputs, which come from the active view", () => {
  const spec = convert({
    autoPause: true,
    autoPauseAt: "T",
    activeViewInd: 5,
    views: [
      { whatToPlot: "u" },
      { whatToPlot: "u*v", minColourValue: "-1", maxColourValue: "U", colourmap: "viridis" },
    ],
  });
  assert.equal(spec.time.end, "T");
  assert.equal(convert().time.end, null);
  assert.deepEqual(spec.outputs, {
    plot: "u*v",
    colourmap: "viridis",
    flipColourmap: false,
    colourRange: [-1, "U"],
  });
  assert.equal(convert({ autoSetColourRange: true }).outputs.colourRange, "auto");
});

test("features, and whether they're only in initial conditions", () => {
  const features = (options) => convert(options).features;
  assert.deepEqual(features({}), []);
  assert.deepEqual(features({ initCond_1: "RAND" }), ["randomInInitialCondition"]);
  assert.deepEqual(features({ initCond_1: "I_S", reactionStr_1: "I_TR" }), ["images"]);
  assert.deepEqual(features({ reactionStr_1: "Int(u) + u[x+dx,y]" }), [
    "integral",
    "nonLocal",
    "gridSpacing",
  ]);
  assert.deepEqual(features({ reactionStr_1: "u_xb + WhiteNoise_2" }), [
    "whiteNoise",
    "oneSidedDerivative",
  ]);
  assert.deepEqual(features({ initialState: "./state" }), ["initialStateFile"]);
});

test("features: derivatives, the time step, and functions that the spec doesn't define", () => {
  const features = (reactionStr_1) => convert({ reactionStr_1 }).features;
  assert.deepEqual(features("(u^2)_x"), ["expressionDerivative"]);
  assert.deepEqual(features("u_xy"), ["expressionDerivative"]);
  assert.deepEqual(features("u_xf2"), ["secondOrderOneSidedDerivative"]);
  assert.deepEqual(features("clamp(u, 0, 1) + smoothstep(0, 1, u) + pow(u, 2) + fract(x)"), []);
  assert.deepEqual(features("dot(u, 1)"), ["webFunctions"]);
  assert.deepEqual(features("u/dt + dx"), ["gridSpacing", "timeStep"]);
  assert.deepEqual(features("u_x + v_yy + H(u)*(1 - v) + max(floor(u), tanh (v))"), []);
  assert.match(
    convert({ reactionStr_1: "dot(u,1) + dot(v,1)" })._warnings[0],
    /do not know: dot\.$/,
  );
});

test("seeds: only with setSeed and something random, and always valid", () => {
  const seed = (randSeed, more) =>
    convert({ initCond_1: "RANDN", setSeed: true, randSeed, ...more }).random?.seed;
  assert.equal(seed(7), 7);
  assert.equal(seed(0), 1);
  assert.equal(seed(-3.2), 1);
  assert.equal(seed(1e12), 4294967294);
  assert.equal(seed(7, { setSeed: false }), undefined);
  assert.equal(seed(7, { initCond_1: "1" }), undefined);
});

test("a saved state is read at the simulation's nodes", () => {
  // Two species on 4 x 2 nodes: u = column + 10 row, v = -u.
  const data = new Float32Array(4 * 4 * 2);
  for (let k = 0; k < 8; k++) {
    const u = (k % 4) + 10 * Math.floor(k / 4);
    data.set([u, -u], 4 * k);
  }
  const saved = { width: 4, height: 2, data: [data], repeat: [1, 1], offset: [0, 0] };
  const values = (state, name) => [
    ...new Float32Array(Uint8Array.from(atob(state.values[name]), (c) => c.charCodeAt(0)).buffer),
  ];
  const convertState = (more, options = {}) =>
    convert(options, { savedState: { ...saved, ...more } }).initialState;

  const same = convertState({ points: [4, 2] });
  assert.deepEqual(same.points, [4, 2]);
  assert.deepEqual(values(same, "u"), [0, 1, 2, 3, 10, 11, 12, 13]);
  assert.deepEqual(values(same, "v")[7], -13);
  const cropped = convertState({ points: [2, 2], repeat: [0.5, 1], offset: [0.25, 0] });
  assert.deepEqual(values(cropped, "u"), [1, 2, 11, 12]);
  const finer = convertState({ points: [8, 2] });
  assert.deepEqual(values(finer, "u").slice(0, 4), [0, 0.25, 0.75, 1.25]);
  const line = convertState({ points: [4, 1], height: 1 }, { dimension: 1 });
  assert.deepEqual([line.points, values(line, "u")], [[4], [0, 1, 2, 3]]);

  const spec = convert({ initialState: "./state" }, { savedState: { ...saved, points: [4, 2] } });
  assert.deepEqual(spec.features, ["initialStateFile"]);
  assert.ok(!spec._warnings.some((w) => /initial state/.test(w)));
});

test("images: only those that are used", () => {
  const images = { I_S: PNG, I_T: PNG + "BB" };
  const spec = convert({ reactionStr_1: "I_TB*u" }, { images });
  assert.deepEqual(spec.images, { I_T: images.I_T });
  assert.equal(convert({}, { images }).images, undefined);
  assert.equal(convert({ reactionStr_1: "I_T" }).images, undefined);
  // The hub can plot them, too.
  assert.deepEqual(usedImageNames(convert({ whatToPlot: "u*I_S" })), ["I_S"]);
});

test("warnings: only about what the spec can't describe", () => {
  assert.deepEqual(
    convert({ initCond_1: "RAND", reactionStr_1: "I_S*dx", domainViaIndicatorFun: true })._warnings,
    [],
  );
  assert.match(convert({ initialState: "./state" })._warnings[0], /initial state/);
  assert.match(convert({ automataMode: true })._warnings[0], /Cellular automata/);
});
