// research_export.js
//
// Converts a simulation's options into a VisualPDE Research problem specification: a
// language-neutral description of the PDE system that the VisualPDE Research codes solve. The
// format is defined in spec/ in the VisualPDE Research repository, and SPEC_VERSION must change
// together with the schema there.
//
// This module doesn't touch the page, so it can be tested in Node. Whatever only the page knows
// (the canvas's aspect ratio, the images' pixels) is passed in.

import { containsDerivatives } from "./derivatives.js";
import { parseNamedDefinition } from "./expressions.js";

export const SPEC_VERSION = "0.1.4";

const MAX_SEED = 4294967294;

const SCHEMES = {
  Euler: "forwardEuler",
  AB2: "adamsBashforth2",
  Mid: "midpoint",
  RK4: "rungeKutta4",
};

const DEFAULT_SPECIES = ["u", "v", "w", "q", "u5", "u6", "u7", "u8"];

// How each of the spec's extensions looks in an expression, in the order that they're listed.
const FEATURE_PATTERNS = {
  random: /\bRANDN?(_[1-4])?\b/,
  whiteNoise: /\bWhiteNoise(_[1-4])?\b/,
  images: /\bI_[ST][RGBA]?\b/,
  integral: /\bInt\s*\(/,
  nonLocal: /\w\s*\[/,
  gridSpacing: /\bd[xy]\b/,
  timeStep: /\bdt\b/,
};

// The functions that the research codes know. The web also passes any other GLSL function through
// to its shaders, such as dot and length.
const KNOWN_FUNCTIONS = new Set(
  (
    "sin cos tan asin acos atan exp log sqrt sinh cosh tanh abs sign floor ceil min max mod " +
    "pow fract clamp smoothstep step mix round trunc exp2 log2 inversesqrt asinh acosh atanh " +
    "H ind Bump Gauss Int " +
    "I_S I_SR I_SG I_SB I_SA I_T I_TR I_TG I_TB I_TA"
  ).split(" "),
);

/**
 * Converts options to a problem specification.
 * @param {Object} rawOptions - A complete set of options, such as the live simulation's or those
 *   from getResolvedPreset(). Not modified.
 * @param {Object} [context]
 * @param {Object<string, string>} [context.images] - PNG data URIs of the images "I_S" and "I_T".
 *   Any that the simulation doesn't use are left out.
 * @param {number} [context.aspectRatio] - The canvas's height divided by its width.
 * @param {number} [context.domainScaleFactor] - The factor that ?sf= scales the domain by.
 * @param {Object} [context.savedState] - The state that the simulation resets to, if it isn't given
 *   by the initial conditions (see convertSavedState).
 * @param {string|null} [context.exportedAt] - When the export was made, as an ISO 8601 string.
 * @returns {Object} The specification.
 */
export function exportResearchSpec(
  rawOptions,
  { images = {}, aspectRatio = 1, domainScaleFactor = 1, savedState, exportedAt = null } = {},
) {
  const options = normaliseOptions(rawOptions);
  const dimension = options.dimension;
  const names = speciesNames(options);
  const { domain, discretisation, wholeSteps } = convertDomain(
    options,
    aspectRatio,
    domainScaleFactor,
  );
  const spec = {
    specVersion: SPEC_VERSION,
    title: options.simTitle || options.preset || "Untitled",
    domain,
    discretisation,
    parameters: convertParameters(options.kineticParams),
    substitutions: Object.fromEntries(
      definitions(options.expressions).map(({ name, rhs }) => [name, rhs]),
    ),
    species: names.map((name, ind) => ({
      name,
      kind: isAlgebraic(options, ind) ? "algebraic" : "dynamic",
      timescale: expression(options["timescale_" + (ind + 1)], "1"),
      reaction: expression(options["reactionStr_" + (ind + 1)]),
      initialCondition: expression(options["initCond_" + (ind + 1)]),
      boundaryConditions: convertBoundaryConditions(options, ind),
    })),
    diffusion: names.map((_, i) =>
      names.map((_, j) => convertDiffusion(options, i, j)),
    ),
    time: {
      start: 0,
      end: options.autoPause ? numberOrExpression(options.autoPauseAt) : null,
    },
    outputs: {
      plot: expression(options.whatToPlot, names[0]),
      colourmap: options.colourmap,
      flipColourmap: !!options.flippedColourmap,
      colourRange: options.autoSetColourRange
        ? "auto"
        : [options.minColourValue, options.maxColourValue].map(numberOrExpression),
    },
  };

  const features = findFeatures(spec, names);
  if (options.initialState || savedState) features.push("initialStateFile");
  if (savedState) {
    const dynamic = names.filter((_, ind) => !isAlgebraic(options, ind));
    spec.initialState = convertSavedState(savedState, dynamic, dimension);
  }
  if (options.setSeed && features.some((f) => /^(random|whiteNoise)/.test(f))) {
    spec.random = { seed: validSeed(options.randSeed) };
  }
  const usedImages = usedImageNames(spec).filter((name) => images[name]);
  if (usedImages.length) {
    spec.images = Object.fromEntries(usedImages.map((name) => [name, images[name]]));
  }
  spec.features = features;
  spec.provenance = {
    source: "visualpde",
    preset: options.preset ?? null,
    parent: options.parent ?? null,
    web: { timesteppingScheme: SCHEMES[options.timesteppingScheme], dt: Number(options.dt) },
    exportedAt,
  };
  spec._warnings = findWarnings(options, spec, wholeSteps);
  return spec;
}

/**
 * The names of the images, of "I_S" and "I_T", that a specification's expressions use, including
 * the one it plots.
 * @param {Object} spec
 * @returns {string[]}
 */
export function usedImageNames(spec) {
  const all = [...expressionsOf(spec).map(({ text }) => text), spec.outputs.plot];
  return ["I_S", "I_T"].filter((name) =>
    all.some((text) => new RegExp(`\\b${name}[RGBA]?\\b`).test(text)),
  );
}

// Resolves deprecated options, the active view's settings and the number of algebraic species
// as main.js does when it loads a simulation.
function normaliseOptions(rawOptions) {
  const options = { ...rawOptions };
  if (options.oneDimensional) options.dimension = 1;
  options.dimension = Number(options.dimension);
  options.numSpecies = Number(options.numSpecies);

  const legacyAlgebraic = ["algebraicV", "algebraicW", "algebraicQ"].filter((key) =>
    Object.hasOwn(options, key),
  ).length;
  options.numAlgebraicSpecies = Math.min(
    Number(options.numAlgebraicSpecies) || legacyAlgebraic,
    options.numSpecies - 1,
  );
  // Algebraic species are only available with cross-diffusion.
  options.crossDiffusion ||= options.numAlgebraicSpecies > 0;

  const views = options.views ?? [];
  const activeView = views[Math.min(options.activeViewInd ?? 0, views.length - 1)];
  return Object.assign(options, activeView);
}

// The names in use. As in main.js, unnamed species have placeholder names, and unusable names
// are all replaced with the defaults.
function speciesNames(options) {
  const given = (options.speciesNames.match(/\w+/g) ?? []).slice(0, options.numSpecies);
  const usable =
    given.length > 0 &&
    given.every((name) => /^[a-zA-Z]\w*$/.test(name)) &&
    new Set(given).size == given.length;
  return Array.from({ length: options.numSpecies }, (_, i) =>
    usable ? (given[i] ?? "VARIABLE" + (i + 1)) : DEFAULT_SPECIES[i],
  );
}

// The last numAlgebraicSpecies species are the algebraic ones.
function isAlgebraic(options, ind) {
  return ind >= options.numSpecies - options.numAlgebraicSpecies;
}

function expression(value, fallback = "0") {
  return String(value ?? "").trim() || fallback;
}

function numberOrExpression(value) {
  const text = expression(value);
  return Number.isFinite(Number(text)) ? Number(text) : text;
}

function definitions(str) {
  return (str ?? "")
    .split(";")
    .map(parseNamedDefinition)
    .filter((definition) => definition?.rhs);
}

// Reads parameters written as "a = 1", "a = 1 in [0, 2]" or "a = 1 in [0, 0.1, 2]".
function convertParameters(kineticParams) {
  const parameters = {};
  for (const { name, rhs } of definitions(kineticParams)) {
    const match = rhs.match(/^(.*?)\s*\bin\b\s*[[(](.*)[\])]\s*$/);
    parameters[name] = { value: match ? match[1] : rhs.replace(/\s*\bin\b.*$/, "") };
    const range = match?.[2].split(",").map(Number);
    if (!range || range.length < 2 || !range.every(Number.isFinite)) continue;
    const ends = [range[0], range.at(-1)].sort((a, b) => a - b);
    parameters[name].range = {
      min: ends[0],
      ...(range.length == 3 && { step: range[1] }),
      max: ends[1],
    };
  }
  return parameters;
}

// The domain's largest side has length domainScale, and the canvas's shape gives the other.
function convertDomain(options, aspectRatio, domainScaleFactor) {
  const scale = numberOrExpression(options.domainScale);
  const sides =
    options.dimension == 1
      ? [1]
      : aspectRatio >= 1
        ? [1 / aspectRatio, 1]
        : [1, aspectRatio];
  const lengths = sides.map((side) => multiply(scale, side * domainScaleFactor));
  const bounds = lengths.map((length, axis) => {
    const start = numberOrExpression([options.minX, options.minY][axis]);
    return typeof start == "number" && typeof length == "number"
      ? [start, start + length]
      : [start, `(${start})+(${length})`];
  });

  const domain = { dimension: options.dimension, shape: "box", bounds };
  if (options.domainViaIndicatorFun) {
    domain.shape = "mask";
    domain.mask = { indicator: expression(options.domainIndicatorFun) };
  }

  const spacing = numberOrExpression(options.spatialStep);
  const discretisation = { method: "finiteDifference", spacing };
  let wholeSteps = true;
  if (typeof spacing == "number" && bounds.flat().every((end) => typeof end == "number")) {
    const steps = lengths.map((length) => length / spacing);
    discretisation.webPoints = steps.map((n) => Math.max(1, Math.floor(n)));
    wholeSteps = steps.every((n) => Math.abs(n - Math.round(n)) < 1e-9 * n);
  }
  return { domain, discretisation, wholeSteps };
}

function multiply(value, factor) {
  if (typeof value == "number") return value * factor;
  return factor == 1 ? value : `(${value})*${factor}`;
}

// "a; b" gives the coefficients in x and y separately.
function convertDiffusion(options, i, j) {
  if (i != j && !options.crossDiffusion) return "0";
  if (i == j && isAlgebraic(options, i)) return "0";
  const parts = expression(options[`diffusionStr_${i + 1}_${j + 1}`])
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean);
  return options.dimension > 1 && parts.length > 1 ? parts.slice(0, 2) : (parts[0] ?? "0");
}

function convertBoundaryConditions(options, ind) {
  const i = ind + 1;
  const type = options["boundaryConditions_" + i];
  const axes =
    options.dimension == 1
      ? [["left", "right"]]
      : [
          ["left", "right"],
          ["top", "bottom"],
        ];
  let condition = { type: "periodic" };
  if (type != "combo" && type != "periodic") {
    condition = { type, value: expression(options[`${type}Str_${i}`]) };
  } else if (type == "periodic" && options.domainViaIndicatorFun) {
    // The web sets a periodic species to zero outside such a domain.
    condition = { type: "dirichlet", value: "0" };
  }
  const conditions = Object.fromEntries(axes.flat().map((side) => [side, condition]));
  if (type != "combo") return conditions;

  // For combinations, "Left: Dirichlet = 0; Right: Neumann = 1;". The last condition given for
  // a side wins.
  const given = (options["comboStr_" + i] + ";").matchAll(
    /(Left|Right|Top|Bottom)\s*:\s*(Neumann|Robin|Dirichlet|Ghost)\s*=([^;]*);/gi,
  );
  for (const [, side, kind, value] of given) {
    if (side.toLowerCase() in conditions) {
      conditions[side.toLowerCase()] = { type: kind.toLowerCase(), value: expression(value) };
    }
  }
  // Only a whole axis can be periodic. When one side has another condition, the web clamps the
  // other to the values at its edge (see clampSpeciesToEdgeShader), so nothing flows through it.
  for (const axis of axes) {
    const periodic = axis.filter((side) => conditions[side].type == "periodic");
    if (periodic.length == 1) conditions[periodic[0]] = { type: "neumann", value: "0" };
  }
  return conditions;
}

/**
 * Reads the simulation's nodes from a saved state, which may have another size and shape.
 * @param {Object} saved
 * @param {number} saved.width - The number of nodes in the state across the domain.
 * @param {number} saved.height - And up it.
 * @param {Float32Array[]} saved.data - The RGBA values of species 1 to 4, then of 5 to 8, with the
 *   lowest row first.
 * @param {number[]} saved.repeat - The fractions of the state's sides that the domain covers.
 * @param {number[]} saved.offset - Where on the state the domain's lowest corner is.
 * @param {number[]} saved.points - The simulation's numbers of nodes in x and y.
 * @param {string[]} names - The species to read, which are the first ones.
 * @param {number} dimension
 */
function convertSavedState({ width, height, data, repeat, offset, points }, names, dimension) {
  const [columns, rows] = [points[0], dimension == 1 ? 1 : points[1]];
  // The two nearest nodes of the state to one of the simulation's, and the weight of the second.
  const between = (k, count, size, axis) => {
    const position = ((k + 0.5) / count) * repeat[axis] * size + offset[axis] * size - 0.5;
    const held = Math.min(Math.max(position, 0), size - 1);
    const low = Math.floor(held);
    return [low, Math.min(low + 1, size - 1), held - low];
  };
  const values = names.map((name, ind) => {
    const at = (i, j) => data[ind >> 2][4 * (j * width + i) + (ind % 4)];
    const out = new Float32Array(columns * rows);
    for (let row = 0; row < rows; row++) {
      const [j0, j1, v] = between(row, rows, height, 1);
      for (let column = 0; column < columns; column++) {
        const [i0, i1, w] = between(column, columns, width, 0);
        out[row * columns + column] =
          (1 - v) * ((1 - w) * at(i0, j0) + w * at(i1, j0)) +
          v * ((1 - w) * at(i0, j1) + w * at(i1, j1));
      }
    }
    return [name, toBase64(out)];
  });
  return { points: points.slice(0, dimension), values: Object.fromEntries(values) };
}

function toBase64(floats) {
  const bytes = new Uint8Array(floats.buffer);
  let text = "";
  // In parts, as a function can't take too many arguments.
  for (let i = 0; i < bytes.length; i += 0x8000) {
    text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(text);
}

// Every expression that defines the problem, and whether it's an initial condition.
function expressionsOf(spec) {
  const texts = [
    spec.domain.mask?.indicator,
    ...Object.values(spec.substitutions),
    ...spec.diffusion.flat(2),
    ...spec.species.flatMap((s) => [
      s.timescale,
      s.reaction,
      ...Object.values(s.boundaryConditions).map(({ value }) => value),
    ]),
  ];
  return [
    ...texts.filter((text) => text != undefined).map((text) => ({ text, initial: false })),
    ...spec.species.map((s) => ({ text: s.initialCondition, initial: true })),
  ];
}

// The extensions a problem uses. One used only in initial conditions is listed as such.
function findFeatures(spec, names) {
  const all = expressionsOf(spec);
  const species = names.join("|");
  const tests = Object.entries(FEATURE_PATTERNS).map(([name, pattern]) => [
    name,
    (text) => pattern.test(text),
  ]);
  const oneSided = new RegExp(`\\b(${species})_[xy][fb]\\b`);
  const secondOrder = new RegExp(`\\b(${species})_[xy][fb]2\\b`);
  tests.push(["oneSidedDerivative", (text) => oneSided.test(text)]);
  tests.push(["secondOrderOneSidedDerivative", (text) => secondOrder.test(text)]);

  const features = [];
  for (const [name, test] of tests) {
    const uses = all.filter(({ text }) => test(text));
    if (uses.some(({ initial }) => !initial)) features.push(name);
    else if (uses.length) features.push(name + "InInitialCondition");
  }
  // Derivatives of whole expressions, such as (D*u_x)_x, and those such as u_xy.
  if (all.some(({ text }) => containsDerivatives(text, { species: names }))) {
    features.push("expressionDerivative");
  }
  // The spec doesn't define these, but listing them lets codes refuse them by name.
  if (all.some(({ text }) => unknownFunctions(text).length)) features.push("webFunctions");
  const types = spec.species.flatMap((s) =>
    Object.values(s.boundaryConditions).map(({ type }) => type),
  );
  if (types.includes("ghost")) features.push("ghostBCs");
  return features;
}

function unknownFunctions(text) {
  return [...text.matchAll(/\b([a-zA-Z]\w*)\s*\(/g)]
    .map((match) => match[1])
    .filter((name) => !KNOWN_FUNCTIONS.has(name));
}

function validSeed(seed) {
  return Math.min(Math.max(Math.round(Number(seed)) || 1, 1), MAX_SEED);
}

function findWarnings(options, spec, wholeSteps) {
  const warnings = [];
  if (!wholeSteps) {
    warnings.push(
      "The domain is not a whole number of grid steps, so the web simulates a slightly smaller domain (webPoints × spacing) than the one exported.",
    );
  }
  if (options.automataMode) {
    warnings.push("Cellular automata mode has no PDE interpretation and is not supported.");
  }
  if (options.initialState && !spec.initialState) {
    warnings.push("The initial state is loaded from a file, which is not exported.");
  }
  const functions = expressionsOf(spec).flatMap(({ text }) => unknownFunctions(text));
  if (functions.length) {
    warnings.push(
      `Uses functions that the research codes do not know: ${[...new Set(functions)].join(", ")}.`,
    );
  }
  return warnings;
}
