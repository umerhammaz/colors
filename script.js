const DEFAULT_SETTINGS = {
  darkest: "#42614B",
  brightest: "#F5F5F0",
  steps: 9,
  distribution: "balanced",
  character: "natural",
  format: "hex",
  contrastTarget: "aa",
  harmony: "complementary",
  hueShift: 0,
  chromaBoost: 100,
};

const SITE_THEME = {
  page: "#F5F5F0",
  text: "#42614B",
  field: "#E6E9E1",
};

const TONE_COUNTS = [5, 7, 9, 11];
const CONTRAST_TARGETS = { aa: 4.5, aaa: 7 };
const DISTRIBUTIONS = ["balanced", "airy", "grounded"];
const CHARACTERS = ["natural", "muted", "vivid"];
const COLOR_FORMATS = ["hex", "rgb", "hsl", "oklch"];
const HARMONY_MODES = ["complementary", "split", "analogous", "triadic"];
const OPTION_LABELS = {
  balanced: "Balanced",
  airy: "Airy",
  grounded: "Grounded",
  natural: "Natural",
  muted: "Muted",
  vivid: "Vivid",
  complementary: "Complementary",
  split: "Split-complementary",
  analogous: "Analogous",
  triadic: "Triadic",
};

const STORAGE_KEY = "balanced-color-studio.palettes.v1";
const HEX_PATTERN = /^#[0-9A-F]{6}$/;
const SHORT_HEX_PATTERN = /^#[0-9A-F]{3}$/;
const RGB_PATTERN = /^RGB\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/;
const HSL_PATTERN = /^HSL\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(\d{1,3})%\s*,\s*(\d{1,3})%\s*\)$/;
const OKLCH_PATTERN = /^OKLCH\(\s*(\d+(?:\.\d+)?)(%?)\s+(\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s*\)$/;

const NEUTRAL_CHROMA = 0.0001;
const FULL_CIRCLE = 360;
const HALF_CIRCLE = 180;
const HUE_WRAP_OFFSET = FULL_CIRCLE + HALF_CIRCLE;
const GAMUT_ITERATIONS = 18;
const GAMUT_TOLERANCE = 0.00001;
const MUTED_CHROMA_SCALE = 0.72;
const VIVID_CHROMA_BOOST = 0.05;
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const MAX_IMAGE_EDGE = 1600;
const IMAGE_SAMPLE_BUDGET = 12000;
const CLUSTER_COUNT = 6;
const KMEANS_ITERATIONS = 8;
const MIN_PIXEL_ALPHA = 200;
const REMIX_ATTEMPTS = 90;
const MAX_HISTORY = 40;
const SURFACE_MATCH_CONTRAST = 1.12;

const APCA_NORM_BG = 0.56;
const APCA_NORM_TXT = 0.57;
const APCA_REV_BG = 0.65;
const APCA_REV_TXT = 0.62;
const APCA_SCALE = 1.14;
const APCA_CLAMP = 0.022;
const APCA_CLAMP_EXP = 1.414;
const APCA_LO_CLIP = 0.1;
const APCA_LO_OFFSET = 0.027;

const CVD_MATRICES = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
};

const form = document.querySelector("#palette-form");
const saveButton = document.querySelector("#save-button");
const exportOpenButton = document.querySelector("#export-open-button");
const remixButton = document.querySelector("#remix-button");
const swapButton = document.querySelector("#swap-button");
const copyLinkButton = document.querySelector("#copy-link-button");
const undoButton = document.querySelector("#undo-button");
const redoButton = document.querySelector("#redo-button");
const autofixButton = document.querySelector("#autofix-button");
const status = document.querySelector("#status");
const statusMessage = document.querySelector("#status-message");
const successIcon = document.querySelector("#status-success");
const errorIcon = document.querySelector("#status-error");
const previewTitle = document.querySelector("#preview-title");
const previewMeta = document.querySelector("#preview-meta");
const previewEmpty = document.querySelector("#preview-empty");
const previewContent = document.querySelector("#preview-content");
const paletteGrid = document.querySelector("#palette-grid");
const semanticGrid = document.querySelector("#semantic-grid");
const uiSandbox = document.querySelector("#ui-sandbox");
const sandboxMeta = document.querySelector("#sandbox-meta");
const sbMetricContrast = document.querySelector("#sb-metric-contrast");
const sbMetricSurfaces = document.querySelector("#sb-metric-surfaces");
const sbMetricAccent = document.querySelector("#sb-metric-accent");
const sandboxModeButtons = [...document.querySelectorAll("[data-sandbox-mode]")];
const applyDarkTwinButton = document.querySelector("#apply-dark-twin-button");
const cvdSelect = document.querySelector("#cvd-select");
const cvdWarning = document.querySelector("#cvd-warning");
const matrixFilter = document.querySelector("#matrix-filter");
const contrastMatrix = document.querySelector("#contrast-matrix");
const contrastResult = document.querySelector("#contrast-result");
const sitePageProof = document.querySelector("#site-page-proof");
const siteControlProof = document.querySelector("#site-control-proof");
const savedList = document.querySelector("#saved-list");
const savedEmpty = document.querySelector("#saved-empty");
const savedCount = document.querySelector("#saved-count");
const compareToggleButton = document.querySelector("#compare-toggle-button");
const exportCollectionButton = document.querySelector("#export-collection-button");
const importCollectionButton = document.querySelector("#import-collection-button");
const importCollectionInput = document.querySelector("#import-collection-input");
const clearSavedButton = document.querySelector("#clear-saved-button");
const comparePanel = document.querySelector("#compare-panel");
const compareGrid = document.querySelector("#compare-grid");
const imageDropzone = document.querySelector("#image-dropzone");
const chooseImageButton = document.querySelector("#choose-image-button");
const imageInput = document.querySelector("#image-input");
const extractButton = document.querySelector("#extract-button");
const removeImageButton = document.querySelector("#remove-image-button");
const imageStatus = document.querySelector("#image-status");
const imageWorkspace = document.querySelector("#image-workspace");
const dominantColorsList = document.querySelector("#dominant-colors");
const imageCanvas = document.querySelector("#image-canvas");
const imageCursorEl = document.querySelector("#image-cursor");
const imageLoupe = document.querySelector("#image-loupe");
const loupeCanvas = document.querySelector("#loupe-canvas");
const loupeReadout = document.querySelector("#loupe-readout");
const sampleReadout = document.querySelector("#sample-readout");
const targetButtons = [...document.querySelectorAll("[data-target]")];
const imageContext = imageCanvas.getContext("2d", { willReadFrequently: true });
const loupeContext = loupeCanvas.getContext("2d");
const curvePreview = document.querySelector("#curve-preview");

const exportDialog = document.querySelector("#export-dialog");
const exportFormat = document.querySelector("#export-format");
const exportOutput = document.querySelector("#export-output");
const exportCopyButton = document.querySelector("#export-copy-button");
const exportDownloadButton = document.querySelector("#export-download-button");
const exportSvgButton = document.querySelector("#export-svg-button");
const exportPngButton = document.querySelector("#export-png-button");
const exportCloseButton = document.querySelector("#export-close-button");

const toast = document.querySelector("#toast");
const toastMessage = document.querySelector("#toast-message");
const toastAction = document.querySelector("#toast-action");

const fields = [
  {
    key: "darkest",
    input: document.querySelector("#darkest"),
    picker: document.querySelector("#darkest-picker"),
    error: document.querySelector("#darkest-error"),
    lockButton: document.querySelector("#lock-darkest"),
  },
  {
    key: "brightest",
    input: document.querySelector("#brightest"),
    picker: document.querySelector("#brightest-picker"),
    error: document.querySelector("#brightest-error"),
    lockButton: document.querySelector("#lock-brightest"),
  },
];

const optionControls = {
  steps: document.querySelector("#tone-count"),
  distribution: document.querySelector("#distribution"),
  character: document.querySelector("#character"),
  format: document.querySelector("#color-format"),
  contrastTarget: document.querySelector("#contrast-target"),
  harmony: document.querySelector("#harmony-mode"),
  hueShift: document.querySelector("#hue-shift"),
  chromaBoost: document.querySelector("#chroma-boost"),
};

const hueShiftValue = document.querySelector("#hue-shift-value");
const chromaBoostValue = document.querySelector("#chroma-boost-value");

let currentModel = null;
let lastValidModel = null;
let lastInvalidReason = null;
let previewFrame = 0;
let hashTimer = 0;
let toastTimer = 0;
let pendingUndoCallback = null;
let savedPalettes = loadSavedPalettes();
let imageLoaded = false;
let imageTarget = "darkest";
let imageCursor = { x: 0, y: 0 };
let sandboxMode = "light";
let cvdMode = "normal";
let lockedSeeds = { darkest: false, brightest: false };
let historyStack = [];
let historyIndex = -1;
let compareMode = false;
let comparedIds = [];
let activeExportModel = null;
let activeExportName = "Live palette";

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function hexToRgb(hex) {
  return {
    r: Number.parseInt(hex.slice(1, 3), 16),
    g: Number.parseInt(hex.slice(3, 5), 16),
    b: Number.parseInt(hex.slice(5, 7), 16),
  };
}

function rgbToHex({ r, g, b }) {
  const channels = [r, g, b]
    .map((channel) => Math.round(clamp(channel, 0, 255)).toString(16).padStart(2, "0"))
    .join("");
  return `#${channels.toUpperCase()}`;
}

function hslToHex(h, s, l) {
  const hue = ((h % FULL_CIRCLE) + FULL_CIRCLE) % FULL_CIRCLE;
  const sat = clamp(s, 0, 100) / 100;
  const light = clamp(l, 0, 100) / 100;
  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = light - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;

  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  return rgbToHex({
    r: (r + m) * 255,
    g: (g + m) * 255,
    b: (b + m) * 255,
  });
}

function normalizeHex(value) {
  const raw = String(value).trim().toUpperCase();
  if (!raw) return null;

  const withHash = raw.startsWith("#") ? raw : `#${raw}`;
  if (HEX_PATTERN.test(withHash)) return withHash;

  if (SHORT_HEX_PATTERN.test(withHash)) {
    return `#${withHash[1]}${withHash[1]}${withHash[2]}${withHash[2]}${withHash[3]}${withHash[3]}`;
  }

  const rgbMatch = raw.match(RGB_PATTERN);
  if (rgbMatch) {
    return rgbToHex({
      r: Number(rgbMatch[1]),
      g: Number(rgbMatch[2]),
      b: Number(rgbMatch[3]),
    });
  }

  const hslMatch = raw.match(HSL_PATTERN);
  if (hslMatch) {
    return hslToHex(Number(hslMatch[1]), Number(hslMatch[2]), Number(hslMatch[3]));
  }

  const oklchMatch = raw.match(OKLCH_PATTERN);
  if (oklchMatch) {
    const rawL = Number(oklchMatch[1]);
    const lightness = oklchMatch[2] === "%" ? rawL / 100 : rawL;
    return oklchToHex({
      lightness: clamp(lightness, 0, 1),
      chroma: Math.max(0, Number(oklchMatch[3])),
      hue: Number(oklchMatch[4]),
    });
  }

  return null;
}

function channelToLinear(value) {
  const channel = value / 255;
  return channel <= 0.04045
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4;
}

function linearToChannel(value) {
  const clamped = clamp(value, 0, 1);
  const channel = clamped <= 0.0031308
    ? clamped * 12.92
    : 1.055 * clamped ** (1 / 2.4) - 0.055;
  return Math.round(channel * 255);
}

function rgbToOklab({ r, g, b }) {
  const red = channelToLinear(r);
  const green = channelToLinear(g);
  const blue = channelToLinear(b);

  const l = 0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue;
  const m = 0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue;
  const s = 0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue;

  const lRoot = Math.cbrt(l);
  const mRoot = Math.cbrt(m);
  const sRoot = Math.cbrt(s);

  return {
    L: 0.2104542553 * lRoot + 0.793617785 * mRoot - 0.0040720468 * sRoot,
    a: 1.9779984951 * lRoot - 2.428592205 * mRoot + 0.4505937099 * sRoot,
    b: 0.0259040371 * lRoot + 0.7827717662 * mRoot - 0.808675766 * sRoot,
  };
}

function oklabToHex({ L, a, b }) {
  const chroma = Math.hypot(a, b);
  const hue = (Math.atan2(b, a) * HALF_CIRCLE / Math.PI + FULL_CIRCLE) % FULL_CIRCLE;
  return oklchToHex({ lightness: L, chroma, hue });
}

function hexToOklch(hex) {
  const lab = rgbToOklab(hexToRgb(hex));
  return {
    lightness: lab.L,
    chroma: Math.hypot(lab.a, lab.b),
    hue: (Math.atan2(lab.b, lab.a) * HALF_CIRCLE / Math.PI + FULL_CIRCLE) % FULL_CIRCLE,
  };
}

function oklchToLinearRgb({ lightness, chroma, hue }) {
  const angle = hue * Math.PI / HALF_CIRCLE;
  const a = chroma * Math.cos(angle);
  const b = chroma * Math.sin(angle);
  const lRoot = lightness + 0.3963377774 * a + 0.2158037573 * b;
  const mRoot = lightness - 0.1055613458 * a - 0.0638541728 * b;
  const sRoot = lightness - 0.0894841775 * a - 1.291485548 * b;
  const l = lRoot ** 3;
  const m = mRoot ** 3;
  const s = sRoot ** 3;

  return {
    r: 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    g: -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    b: -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  };
}

function isInGamut({ r, g, b }) {
  return [r, g, b].every(
    (channel) => channel >= -GAMUT_TOLERANCE && channel <= 1 + GAMUT_TOLERANCE,
  );
}

function oklchToHex(color) {
  const direct = oklchToLinearRgb(color);
  if (isInGamut(direct)) {
    return rgbToHex({
      r: linearToChannel(direct.r),
      g: linearToChannel(direct.g),
      b: linearToChannel(direct.b),
    });
  }

  let low = 0;
  let high = Math.max(0, color.chroma);
  let fittedChroma = 0;

  for (let iteration = 0; iteration < GAMUT_ITERATIONS; iteration += 1) {
    const chroma = (low + high) / 2;
    const rgb = oklchToLinearRgb({ ...color, chroma });

    if (isInGamut(rgb)) {
      fittedChroma = chroma;
      low = chroma;
    } else {
      high = chroma;
    }
  }

  const rgb = oklchToLinearRgb({ ...color, chroma: fittedChroma });
  return rgbToHex({
    r: linearToChannel(rgb.r),
    g: linearToChannel(rgb.g),
    b: linearToChannel(rgb.b),
  });
}

function simulateVision(hex, mode) {
  if (mode === "normal") return hex;
  const { r, g, b } = hexToRgb(hex);
  const lr = channelToLinear(r);
  const lg = channelToLinear(g);
  const lb = channelToLinear(b);

  if (mode === "achromatopsia") {
    const lum = 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
    const channel = linearToChannel(lum);
    return rgbToHex({ r: channel, g: channel, b: channel });
  }

  const matrix = CVD_MATRICES[mode];
  if (!matrix) return hex;

  return rgbToHex({
    r: linearToChannel(matrix[0][0] * lr + matrix[0][1] * lg + matrix[0][2] * lb),
    g: linearToChannel(matrix[1][0] * lr + matrix[1][1] * lg + matrix[1][2] * lb),
    b: linearToChannel(matrix[2][0] * lr + matrix[2][1] * lg + matrix[2][2] * lb),
  });
}

function relativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  return (
    0.2126 * channelToLinear(r)
    + 0.7152 * channelToLinear(g)
    + 0.0722 * channelToLinear(b)
  );
}

function contrastRatio(first, second) {
  const firstLuminance = relativeLuminance(first);
  const secondLuminance = relativeLuminance(second);
  const lighter = Math.max(firstLuminance, secondLuminance);
  const darker = Math.min(firstLuminance, secondLuminance);
  return (lighter + 0.05) / (darker + 0.05);
}

function apcaContrast(textHex, bgHex) {
  const { r: tr, g: tg, b: tb } = hexToRgb(textHex);
  const { r: br, g: bg, b: bb } = hexToRgb(bgHex);

  let yTxt = 0.2126729 * (tr / 255) ** 2.4
    + 0.7151522 * (tg / 255) ** 2.4
    + 0.0721750 * (tb / 255) ** 2.4;
  let yBg = 0.2126729 * (br / 255) ** 2.4
    + 0.7151522 * (bg / 255) ** 2.4
    + 0.0721750 * (bb / 255) ** 2.4;

  yTxt = yTxt > APCA_CLAMP ? yTxt : yTxt + (APCA_CLAMP - yTxt) ** APCA_CLAMP_EXP;
  yBg = yBg > APCA_CLAMP ? yBg : yBg + (APCA_CLAMP - yBg) ** APCA_CLAMP_EXP;

  if (Math.abs(yBg - yTxt) < 0.0005) return 0;

  let sapc = 0;
  if (yBg > yTxt) {
    sapc = (yBg ** APCA_NORM_BG - yTxt ** APCA_NORM_TXT) * APCA_SCALE;
    return sapc < APCA_LO_CLIP ? 0 : Math.round((sapc - APCA_LO_OFFSET) * 100);
  }

  sapc = (yBg ** APCA_REV_BG - yTxt ** APCA_REV_TXT) * APCA_SCALE;
  return sapc > -APCA_LO_CLIP ? 0 : Math.round(Math.abs(sapc + APCA_LO_OFFSET) * 100);
}

function distributeAmount(amount, distribution) {
  if (distribution === "airy") return Math.sqrt(amount);
  if (distribution === "grounded") return amount * amount;
  return amount;
}

function mixOklch(start, end, rawAmount, settings) {
  const amount = distributeAmount(rawAmount, settings.distribution);
  const bothNeutral = start.chroma < NEUTRAL_CHROMA && end.chroma < NEUTRAL_CHROMA;
  const startHue = start.chroma < NEUTRAL_CHROMA ? end.hue : start.hue;
  const endHue = end.chroma < NEUTRAL_CHROMA ? start.hue : end.hue;
  const hueDelta = ((endHue - startHue + HUE_WRAP_OFFSET) % FULL_CIRCLE) - HALF_CIRCLE;
  const midCurve = Math.sin(rawAmount * Math.PI);
  const boostScale = (settings.chromaBoost ?? 100) / 100;
  let chroma = (start.chroma + (end.chroma - start.chroma) * amount) * (1 + (boostScale - 1) * midCurve);

  if (settings.character === "muted") chroma *= MUTED_CHROMA_SCALE;
  if (settings.character === "vivid" && !bothNeutral) {
    chroma += midCurve * VIVID_CHROMA_BOOST;
  }

  if (bothNeutral) chroma = 0;

  const shift = (settings.hueShift ?? 0) * midCurve;

  return oklchToHex({
    lightness: start.lightness + (end.lightness - start.lightness) * amount,
    chroma: Math.max(0, chroma),
    hue: (startHue + hueDelta * amount + shift + FULL_CIRCLE) % FULL_CIRCLE,
  });
}

function generateTones(settings) {
  const start = hexToOklch(settings.darkest);
  const end = hexToOklch(settings.brightest);

  return Array.from({ length: settings.steps }, (_, index) => {
    if (index === 0) return settings.darkest;
    if (index === settings.steps - 1) return settings.brightest;
    return mixOklch(start, end, index / (settings.steps - 1), settings);
  });
}

function ensureSurfaceContrast(targetHex, surfaceHex, minRatio) {
  if (contrastRatio(targetHex, surfaceHex) >= minRatio) return targetHex;
  const base = hexToOklch(targetHex);
  const surfaceLum = relativeLuminance(surfaceHex);
  const goDarker = surfaceLum > 0.35;
  let best = targetHex;

  for (let step = 1; step <= 40; step += 1) {
    const delta = step * 0.02;
    const lightness = clamp(goDarker ? base.lightness - delta : base.lightness + delta, 0.05, 0.98);
    const candidate = oklchToHex({ ...base, lightness });
    best = candidate;
    if (contrastRatio(candidate, surfaceHex) >= minRatio) return candidate;
  }

  return best;
}

function buildSemanticTokens(settings, surfaceHex) {
  const darkLch = hexToOklch(settings.darkest);
  const brightLch = hexToOklch(settings.brightest);
  const anchorHue = darkLch.chroma >= brightLch.chroma ? darkLch.hue : brightLch.hue;
  const baseChroma = clamp(Math.max(darkLch.chroma, brightLch.chroma, 0.11), 0.11, 0.19);
  const isDarkSurface = relativeLuminance(surfaceHex) < 0.25;
  const targetL = isDarkSurface ? 0.74 : 0.48;

  const offsets = {
    complementary: 180,
    split: 150,
    analogous: 36,
    triadic: 120,
  };
  const accentHue = (anchorHue + (offsets[settings.harmony] ?? 180)) % FULL_CIRCLE;

  const rawDefinitions = [
    { key: "accent", label: "Primary accent", hue: accentHue, chroma: baseChroma },
    { key: "success", label: "Success", hue: 148, chroma: clamp(baseChroma, 0.11, 0.16) },
    { key: "warning", label: "Warning", hue: 72, chroma: clamp(baseChroma, 0.11, 0.16) },
    { key: "danger", label: "Danger", hue: 26, chroma: clamp(baseChroma + 0.02, 0.13, 0.19) },
  ];

  return rawDefinitions.map((def) => {
    const rawHex = oklchToHex({ lightness: targetL, chroma: def.chroma, hue: def.hue });
    const hex = ensureSurfaceContrast(rawHex, surfaceHex, 4.5);
    const ink = contrastRatio("#FFFFFF", hex) >= contrastRatio("#111111", hex) ? "#FFFFFF" : "#111111";
    return {
      key: def.key,
      label: def.label,
      hex,
      ink,
      contrast: contrastRatio(hex, surfaceHex),
    };
  });
}

function buildDarkTwin(settings) {
  const darkLch = hexToOklch(settings.darkest);
  const brightLch = hexToOklch(settings.brightest);
  const targetRatio = CONTRAST_TARGETS[settings.contrastTarget] ?? CONTRAST_TARGETS.aa;

  let deepL = 0.16;
  let lightL = 0.93;
  let deepHex = oklchToHex({
    lightness: deepL,
    chroma: Math.min(darkLch.chroma, 0.032),
    hue: darkLch.hue,
  });
  let lightHex = oklchToHex({
    lightness: lightL,
    chroma: Math.min(brightLch.chroma, 0.028),
    hue: brightLch.hue,
  });

  while (contrastRatio(deepHex, lightHex) < targetRatio && (deepL > 0.06 || lightL < 0.98)) {
    deepL = Math.max(0.06, deepL - 0.02);
    lightL = Math.min(0.98, lightL + 0.015);
    deepHex = oklchToHex({ lightness: deepL, chroma: Math.min(darkLch.chroma, 0.032), hue: darkLch.hue });
    lightHex = oklchToHex({ lightness: lightL, chroma: Math.min(brightLch.chroma, 0.028), hue: brightLch.hue });
  }

  const darkSettings = {
    ...settings,
    darkest: deepHex,
    brightest: lightHex,
  };
  const tones = generateTones(darkSettings);
  const page = tones[0];
  const text = tones.at(-1);
  const interior = tones.slice(1, -1);
  const field = interior.find((tone) => contrastRatio(text, tone) >= targetRatio)
    || interior[0]
    || tones[1];

  return {
    ...darkSettings,
    tones,
    page,
    text,
    field,
    semantics: buildSemanticTokens(darkSettings, page),
  };
}

function buildPalette(settings) {
  if (!normalizeHex(settings.darkest) || !normalizeHex(settings.brightest)) {
    return { error: "Enter two complete six-digit hex colors.", fixable: false };
  }

  if (relativeLuminance(settings.darkest) >= relativeLuminance(settings.brightest)) {
    return {
      error: "Darkest must have lower luminance than Brightest.",
      fixable: true,
    };
  }

  const minimumContrast = CONTRAST_TARGETS[settings.contrastTarget];
  const endpointContrast = contrastRatio(settings.darkest, settings.brightest);

  if (endpointContrast < minimumContrast) {
    return {
      error: `These seeds reach ${endpointContrast.toFixed(2)}:1. ${settings.contrastTarget.toUpperCase()} needs ${minimumContrast}:1 for normal text.`,
      fixable: true,
    };
  }

  const tones = generateTones(settings);
  const [text] = tones;
  const page = tones.at(-1);
  const interior = tones.slice(1, -1);
  const passingField = [...interior]
    .reverse()
    .find((tone) => contrastRatio(text, tone) >= minimumContrast);

  const field = passingField
    || interior.reduce((best, candidate) => (
      contrastRatio(text, candidate) > contrastRatio(text, best) ? candidate : best
    ), interior[0]);

  const darkTwin = buildDarkTwin(settings);
  const semantics = buildSemanticTokens(settings, page);

  return {
    ...settings,
    tones,
    text,
    page,
    field,
    fieldPassedTarget: Boolean(passingField),
    lowestContrast: Math.min(
      contrastRatio(text, page),
      contrastRatio(text, field),
    ),
    darkTwin,
    semantics,
  };
}

function autoFixContrast() {
  const rawDark = normalizeHex(fields[0].input.value) || DEFAULT_SETTINGS.darkest;
  const rawBright = normalizeHex(fields[1].input.value) || DEFAULT_SETTINGS.brightest;
  let darkLch = hexToOklch(rawDark);
  let brightLch = hexToOklch(rawBright);
  const targetRatio = CONTRAST_TARGETS[optionControls.contrastTarget.value] ?? CONTRAST_TARGETS.aa;

  if (darkLch.lightness >= brightLch.lightness) {
    [darkLch, brightLch] = [brightLch, darkLch];
  }

  let fixedDark = oklchToHex(darkLch);
  let fixedBright = oklchToHex(brightLch);

  for (let step = 0; step < 50; step += 1) {
    if (relativeLuminance(fixedDark) < relativeLuminance(fixedBright)
      && contrastRatio(fixedDark, fixedBright) >= targetRatio + 0.08) {
      break;
    }
    darkLch = { ...darkLch, lightness: Math.max(0.05, darkLch.lightness - 0.02) };
    brightLch = { ...brightLch, lightness: Math.min(0.985, brightLch.lightness + 0.02) };
    fixedDark = oklchToHex(darkLch);
    fixedBright = oklchToHex(brightLch);
  }

  pushHistory();
  setSeedValue("darkest", fixedDark, false);
  setSeedValue("brightest", fixedBright, false);
  commitPreview(true);
  showToast(`Seeds adjusted to ${fixedDark} and ${fixedBright} to pass ${optionControls.contrastTarget.value.toUpperCase()}.`);
}

function readSettings() {
  return {
    darkest: normalizeHex(fields[0].input.value),
    brightest: normalizeHex(fields[1].input.value),
    steps: Number(optionControls.steps.value),
    distribution: optionControls.distribution.value,
    character: optionControls.character.value,
    format: optionControls.format.value,
    contrastTarget: optionControls.contrastTarget.value,
    harmony: optionControls.harmony.value,
    hueShift: Number(optionControls.hueShift.value),
    chromaBoost: Number(optionControls.chromaBoost.value),
  };
}

function settingsFromModel(model) {
  return {
    darkest: model.darkest,
    brightest: model.brightest,
    steps: model.steps,
    distribution: model.distribution,
    character: model.character,
    format: model.format,
    contrastTarget: model.contrastTarget,
    harmony: model.harmony || "complementary",
    hueShift: model.hueShift ?? 0,
    chromaBoost: model.chromaBoost ?? 100,
  };
}

function applySettings(settings) {
  const merged = { ...DEFAULT_SETTINGS, ...settings };
  fields.forEach(({ key, input, picker }) => {
    input.value = merged[key];
    picker.value = merged[key].toLowerCase();
    input.removeAttribute("aria-invalid");
  });

  optionControls.steps.value = String(merged.steps);
  optionControls.distribution.value = merged.distribution;
  optionControls.character.value = merged.character;
  optionControls.format.value = merged.format;
  optionControls.contrastTarget.value = merged.contrastTarget;
  optionControls.harmony.value = merged.harmony;
  optionControls.hueShift.value = String(merged.hueShift);
  optionControls.chromaBoost.value = String(merged.chromaBoost);
  updateCurveDisplay();
  clearErrors();
}

function rgbToHsl(hex) {
  const { r, g, b } = hexToRgb(hex);
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const maximum = Math.max(red, green, blue);
  const minimum = Math.min(red, green, blue);
  const delta = maximum - minimum;
  const lightness = (maximum + minimum) / 2;
  let hue = 0;
  let saturation = 0;

  if (delta !== 0) {
    saturation = delta / (1 - Math.abs(2 * lightness - 1));
    if (maximum === red) hue = 60 * (((green - blue) / delta) % 6);
    if (maximum === green) hue = 60 * ((blue - red) / delta + 2);
    if (maximum === blue) hue = 60 * ((red - green) / delta + 4);
    if (hue < 0) hue += FULL_CIRCLE;
  }

  return `hsl(${Math.round(hue)}, ${Math.round(saturation * 100)}%, ${Math.round(lightness * 100)}%)`;
}

function formatColor(hex, format) {
  if (format === "rgb") {
    const { r, g, b } = hexToRgb(hex);
    return `rgb(${r}, ${g}, ${b})`;
  }

  if (format === "hsl") return rgbToHsl(hex);

  if (format === "oklch") {
    const { lightness, chroma, hue } = hexToOklch(hex);
    return `oklch(${(lightness * 100).toFixed(1)}% ${chroma.toFixed(3)} ${Math.round(hue)})`;
  }

  return hex;
}

function toneRoleLabel(index, total, isDarkMode) {
  if (!isDarkMode) {
    if (index === 0) return "Ink";
    if (index === total - 1) return "Page";
    if (index === total - 2) return "Field";
    return "";
  }
  if (index === 0) return "Page";
  if (index === 1) return "Field";
  if (index === total - 1) return "Ink";
  return "";
}

function renderToneGrid(container, tones, format, compact = false, activeMode = "light") {
  const fragment = document.createDocumentFragment();

  tones.forEach((hex, index) => {
    const displayedHex = simulateVision(hex, cvdMode);
    const formattedValue = formatColor(hex, format);
    const item = document.createElement("article");
    item.className = "tone";
    item.setAttribute("role", "listitem");

    const sample = document.createElement("button");
    const toneNumber = String(index + 1).padStart(2, "0");
    sample.className = "tone-sample";
    sample.type = "button";
    sample.style.setProperty("--tone", displayedHex);
    sample.dataset.copyColor = formattedValue;
    sample.setAttribute("aria-label", `Copy tone ${toneNumber}: ${formattedValue}`);
    sample.title = `Copy ${formattedValue}`;

    if (contrastRatio(displayedHex, SITE_THEME.page) < SURFACE_MATCH_CONTRAST) {
      sample.dataset.surfaceMatch = "true";
    }

    item.append(sample);

    if (!compact) {
      const copy = document.createElement("div");
      copy.className = "tone-copy";

      const labelRow = document.createElement("div");
      labelRow.className = "tone-label-row";

      const label = document.createElement("span");
      label.className = "tone-label";
      label.textContent = `Tone ${toneNumber}`;
      labelRow.append(label);

      const roleText = toneRoleLabel(index, tones.length, activeMode === "dark");
      if (roleText) {
        const role = document.createElement("span");
        role.className = "tone-role";
        role.textContent = roleText;
        labelRow.append(role);
      }

      const code = document.createElement("code");
      code.textContent = formattedValue;

      copy.append(labelRow, code);
      item.append(copy);
    }

    fragment.append(item);
  });

  container.replaceChildren(fragment);
}

function renderSemantics(semantics, surfaceHex, format) {
  const fragment = document.createDocumentFragment();

  semantics.forEach((token) => {
    const simHex = simulateVision(token.hex, cvdMode);
    const formatted = formatColor(token.hex, format);

    const card = document.createElement("article");
    card.className = "semantic-card";
    card.setAttribute("role", "listitem");

    const swatch = document.createElement("button");
    swatch.type = "button";
    swatch.className = "semantic-swatch";
    swatch.style.setProperty("--tone", simHex);
    swatch.dataset.copyColor = formatted;
    swatch.setAttribute("aria-label", `Copy ${token.label}: ${formatted}`);
    swatch.title = `Copy ${formatted}`;

    const meta = document.createElement("div");
    meta.className = "semantic-meta";

    const name = document.createElement("span");
    name.className = "semantic-name";
    name.textContent = token.label;

    const value = document.createElement("span");
    value.className = "semantic-value";
    value.textContent = formatted;

    const ratio = document.createElement("span");
    ratio.className = "semantic-contrast";
    ratio.textContent = `${contrastRatio(token.hex, surfaceHex).toFixed(2)}:1 · Lc ${apcaContrast(token.hex, surfaceHex)}`;

    meta.append(name, value, ratio);
    card.append(swatch, meta);
    fragment.append(card);
  });

  semanticGrid.replaceChildren(fragment);
}

function renderSandbox(activeSystem) {
  const simPage = simulateVision(activeSystem.page, cvdMode);
  const simField = simulateVision(activeSystem.field, cvdMode);
  const simText = simulateVision(activeSystem.text, cvdMode);
  const raisedTone = sandboxMode === "dark"
    ? (activeSystem.tones[2] || activeSystem.field)
    : (activeSystem.tones.at(-3) || activeSystem.field);
  const simRaised = simulateVision(raisedTone, cvdMode);

  const accentToken = activeSystem.semantics[0];
  const successToken = activeSystem.semantics[1];
  const warningToken = activeSystem.semantics[2];
  const dangerToken = activeSystem.semantics[3];

  uiSandbox.style.setProperty("--sb-page", simPage);
  uiSandbox.style.setProperty("--sb-surface", simField);
  uiSandbox.style.setProperty("--sb-raised", simRaised);
  uiSandbox.style.setProperty("--sb-ink", simText);
  uiSandbox.style.setProperty("--sb-ink-soft", simText);
  uiSandbox.style.setProperty("--sb-accent", simulateVision(accentToken.hex, cvdMode));
  uiSandbox.style.setProperty("--sb-accent-ink", simulateVision(accentToken.ink, cvdMode));
  uiSandbox.style.setProperty("--sb-success", simulateVision(successToken.hex, cvdMode));
  uiSandbox.style.setProperty("--sb-warning", simulateVision(warningToken.hex, cvdMode));
  uiSandbox.style.setProperty("--sb-danger", simulateVision(dangerToken.hex, cvdMode));

  const mainRatio = contrastRatio(activeSystem.text, activeSystem.page);
  const accentRatio = contrastRatio(accentToken.hex, activeSystem.page);
  sbMetricContrast.textContent = `${mainRatio.toFixed(2)}:1`;
  sbMetricSurfaces.textContent = `${activeSystem.page} / ${activeSystem.field}`;
  sbMetricAccent.textContent = `${accentRatio.toFixed(2)}:1`;
  sandboxMeta.textContent = sandboxMode === "dark"
    ? `Auto dark twin · Ink ${activeSystem.text} on ${activeSystem.page}`
    : `Light system · Ink ${activeSystem.text} on ${activeSystem.page}`;
}

function renderContrastMatrix(tones) {
  const filter = matrixFilter.value;
  const minCriteria = {
    all: { wcag: 0, apca: 0 },
    ui: { wcag: 3, apca: 45 },
    body: { wcag: 4.5, apca: 60 },
    aaa: { wcag: 7, apca: 75 },
  }[filter] || { wcag: 0, apca: 0 };

  const thead = document.createElement("thead");
  const headRow = document.createElement("tr");
  const corner = document.createElement("th");
  corner.textContent = "Ink \\ Bg";
  headRow.append(corner);

  tones.forEach((hex, index) => {
    const th = document.createElement("th");
    const chip = document.createElement("span");
    chip.className = "matrix-chip";
    chip.style.background = hex;
    th.append(chip, `T${String(index + 1).padStart(2, "0")}`);
    headRow.append(th);
  });
  thead.append(headRow);

  const tbody = document.createElement("tbody");
  tones.forEach((fgHex, rowIndex) => {
    const row = document.createElement("tr");
    const rowHeader = document.createElement("th");
    const chip = document.createElement("span");
    chip.className = "matrix-chip";
    chip.style.background = fgHex;
    rowHeader.append(chip, `T${String(rowIndex + 1).padStart(2, "0")}`);
    row.append(rowHeader);

    tones.forEach((bgHex, colIndex) => {
      const cell = document.createElement("td");
      if (rowIndex === colIndex) {
        cell.textContent = "—";
        row.append(cell);
        return;
      }

      const ratio = contrastRatio(fgHex, bgHex);
      const lc = apcaContrast(fgHex, bgHex);
      const passes = ratio >= minCriteria.wcag && lc >= minCriteria.apca;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "matrix-cell-btn";
      btn.style.background = bgHex;
      btn.style.color = fgHex;
      btn.dataset.dimmed = String(!passes);
      btn.dataset.copyColor = `color: ${fgHex}; background: ${bgHex}; /* ${ratio.toFixed(2)}:1, Lc ${lc} */`;
      btn.title = `Copy pair ${fgHex} on ${bgHex}`;

      const ratioSpan = document.createElement("span");
      ratioSpan.textContent = `${ratio.toFixed(1)}:1`;
      const lcSpan = document.createElement("span");
      lcSpan.className = "matrix-lc";
      lcSpan.textContent = `Lc ${lc}`;

      btn.append(ratioSpan, lcSpan);
      cell.append(btn);
      row.append(cell);
    });

    tbody.append(row);
  });

  contrastMatrix.replaceChildren(thead, tbody);
}

function updateCvdDiagnostic(activeSystem, targetRatio) {
  if (cvdMode === "normal") {
    cvdWarning.hidden = true;
    cvdWarning.textContent = "";
    return;
  }

  const simText = simulateVision(activeSystem.text, cvdMode);
  const simPage = simulateVision(activeSystem.page, cvdMode);
  const simContrast = contrastRatio(simText, simPage);

  let minAdjacent = Infinity;
  for (let i = 0; i < activeSystem.tones.length - 1; i += 1) {
    const a = simulateVision(activeSystem.tones[i], cvdMode);
    const b = simulateVision(activeSystem.tones[i + 1], cvdMode);
    minAdjacent = Math.min(minAdjacent, contrastRatio(a, b));
  }

  const issues = [];
  if (simContrast < targetRatio) {
    issues.push(`primary text contrast drops to ${simContrast.toFixed(2)}:1 under ${cvdMode}`);
  }
  if (minAdjacent < 1.06) {
    issues.push("adjacent ramp steps nearly merge");
  }

  if (issues.length > 0) {
    cvdWarning.hidden = false;
    cvdWarning.textContent = `Vision alert (${cvdMode}): ${issues.join("; ")}.`;
  } else {
    cvdWarning.hidden = false;
    cvdWarning.textContent = `Vision check (${cvdMode}): Primary text remains readable at ${simContrast.toFixed(2)}:1.`;
  }
}

function updateCurveDisplay() {
  const shift = Number(optionControls.hueShift.value);
  const boost = Number(optionControls.chromaBoost.value);
  const dist = optionControls.distribution.value;
  hueShiftValue.textContent = `${shift > 0 ? "+" : ""}${shift}°`;
  chromaBoostValue.textContent = `${boost}%`;

  const points = [];
  for (let i = 0; i <= 16; i += 1) {
    const t = i / 16;
    const yNorm = distributeAmount(t, dist);
    const x = 6 + t * 148;
    const y = 50 - yNorm * 42;
    points.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`);
  }

  const chromaPeak = 28 - ((boost - 50) / 100) * 20;
  const chromaPath = `M6,44 Q80,${chromaPeak.toFixed(1)} 154,44`;

  curvePreview.innerHTML = [
    `<path d="${points.join(" ")}" fill="none" stroke="currentColor" stroke-width="2" />`,
    `<path d="${chromaPath}" fill="none" stroke="currentColor" stroke-width="1.25" stroke-dasharray="3 3" opacity="0.65" />`,
  ].join("");
}

function setStatus(state, message, showAutofix = false) {
  status.dataset.state = state;
  statusMessage.textContent = message;
  successIcon.hidden = state !== "success";
  errorIcon.hidden = state !== "error";
  autofixButton.hidden = !showAutofix;
}

function setImageStatus(state, message) {
  imageStatus.dataset.state = state;
  imageStatus.textContent = message;
}

function clearErrors() {
  fields.forEach(({ input, error }) => {
    input.removeAttribute("aria-invalid");
    error.textContent = "";
  });
}

function showValidationErrors() {
  let firstInvalid = null;

  fields.forEach(({ input, error }) => {
    if (normalizeHex(input.value)) return;
    input.setAttribute("aria-invalid", "true");
    error.textContent = "Enter HEX (#42614B), #RGB, rgb(), hsl(), or oklch().";
    firstInvalid ||= input;
  });

  firstInvalid?.focus();
  return !firstInvalid;
}

function showPreviewError(message, state = "error", fixable = false) {
  currentModel = null;
  lastInvalidReason = message;
  saveButton.disabled = true;
  exportOpenButton.disabled = true;
  setStatus(state, message, fixable);

  if (!lastValidModel) {
    previewContent.hidden = true;
    previewEmpty.hidden = false;
    previewEmpty.textContent = message;
    previewTitle.textContent = "Your palette needs an adjustment.";
    previewMeta.textContent = "Preview paused";
  } else {
    previewMeta.textContent = "Showing last valid palette";
  }
}

function updatePreview(showErrors = false) {
  const settings = readSettings();

  if (!settings.darkest || !settings.brightest) {
    if (showErrors) showValidationErrors();
    showPreviewError(
      lastValidModel
        ? "Editing seed — keeping last valid preview until both seeds are complete."
        : "Complete both seed fields to resume the live preview.",
      "empty",
      false,
    );
    return null;
  }

  clearErrors();
  const model = buildPalette(settings);

  if (model.error) {
    showPreviewError(model.error, "error", Boolean(model.fixable));
    return null;
  }

  currentModel = model;
  lastValidModel = model;
  lastInvalidReason = null;

  const activeSystem = sandboxMode === "dark" ? model.darkTwin : model;
  renderToneGrid(paletteGrid, activeSystem.tones, model.format, false, sandboxMode);
  renderSemantics(activeSystem.semantics, activeSystem.page, model.format);
  renderSandbox(activeSystem);
  renderContrastMatrix(activeSystem.tones);

  previewEmpty.hidden = true;
  previewContent.hidden = false;
  previewTitle.textContent = `${OPTION_LABELS[model.character]}, ${OPTION_LABELS[model.distribution].toLowerCase()}, ready to verify.`;
  previewMeta.textContent = `${model.steps} tones · ${model.contrastTarget.toUpperCase()} · ${model.format.toUpperCase()}`;

  const endpointContrast = contrastRatio(activeSystem.darkest, activeSystem.brightest);
  const apcaMain = apcaContrast(activeSystem.text, activeSystem.page);
  contrastResult.textContent = `${activeSystem.text} on ${activeSystem.page}: ${endpointContrast.toFixed(2)}:1 · APCA Lc ${apcaMain} · ${model.contrastTarget.toUpperCase()} normal-text threshold passed.`;
  sitePageProof.textContent = `${SITE_THEME.text} on ${SITE_THEME.page} · ${contrastRatio(SITE_THEME.text, SITE_THEME.page).toFixed(2)}:1`;
  siteControlProof.textContent = `${SITE_THEME.text} on ${SITE_THEME.field} · ${contrastRatio(SITE_THEME.text, SITE_THEME.field).toFixed(2)}:1`;

  const targetRatio = CONTRAST_TARGETS[model.contrastTarget];
  updateCvdDiagnostic(activeSystem, targetRatio);

  saveButton.disabled = false;
  exportOpenButton.disabled = false;
  applyDarkTwinButton.hidden = sandboxMode !== "dark";
  setStatus("success", "Live palette updated. Select any swatch or matrix cell to copy, or export tokens.", false);
  scheduleHashSync(model);
  return model;
}

function schedulePreview() {
  cancelAnimationFrame(previewFrame);
  previewFrame = requestAnimationFrame(() => updatePreview());
}

function commitPreview(showErrors = false) {
  cancelAnimationFrame(previewFrame);
  return updatePreview(showErrors);
}

function setSeedValue(key, hex, shouldSchedule = true) {
  const field = fields.find((entry) => entry.key === key);
  field.input.value = hex;
  field.picker.value = hex.toLowerCase();
  field.input.removeAttribute("aria-invalid");
  field.error.textContent = "";
  if (shouldSchedule) schedulePreview();
}

function pushHistory() {
  const settings = readSettings();
  if (!settings.darkest || !settings.brightest) return;
  const serialized = JSON.stringify(settings);
  if (historyIndex >= 0 && JSON.stringify(historyStack[historyIndex]) === serialized) return;

  historyStack = historyStack.slice(0, historyIndex + 1);
  historyStack.push(settings);
  if (historyStack.length > MAX_HISTORY) historyStack.shift();
  historyIndex = historyStack.length - 1;
  syncHistoryButtons();
}

function syncHistoryButtons() {
  undoButton.disabled = historyIndex <= 0;
  redoButton.disabled = historyIndex >= historyStack.length - 1;
}

function undoHistory() {
  if (historyIndex <= 0) return;
  historyIndex -= 1;
  applySettings(historyStack[historyIndex]);
  commitPreview();
  syncHistoryButtons();
  showToast("Reverted previous change.");
}

function redoHistory() {
  if (historyIndex >= historyStack.length - 1) return;
  historyIndex += 1;
  applySettings(historyStack[historyIndex]);
  commitPreview();
  syncHistoryButtons();
  showToast("Reapplied change.");
}

function swapSeeds() {
  const rawDark = normalizeHex(fields[0].input.value);
  const rawBright = normalizeHex(fields[1].input.value);
  if (!rawDark || !rawBright) return;

  const firstLch = hexToOklch(rawDark);
  const secondLch = hexToOklch(rawBright);
  const nextDark = oklchToHex({
    lightness: Math.min(firstLch.lightness, secondLch.lightness),
    chroma: secondLch.chroma,
    hue: secondLch.hue,
  });
  const nextBright = oklchToHex({
    lightness: Math.max(firstLch.lightness, secondLch.lightness),
    chroma: firstLch.chroma,
    hue: firstLch.hue,
  });

  setSeedValue("darkest", nextDark, false);
  setSeedValue("brightest", nextBright, false);
  pushHistory();
  commitPreview();
  showToast("Swapped seed hues across darkest and brightest endpoints.");
}

function scheduleHashSync(model) {
  clearTimeout(hashTimer);
  hashTimer = setTimeout(() => {
    const params = new URLSearchParams({
      d: model.darkest.slice(1),
      b: model.brightest.slice(1),
      n: String(model.steps),
      dist: model.distribution,
      char: model.character,
      fmt: model.format,
      wcag: model.contrastTarget,
      harm: model.harmony,
      hs: String(model.hueShift),
      cb: String(model.chromaBoost),
    });
    window.history.replaceState(null, "", `#${params.toString()}`);
  }, 180);
}

function restoreFromHash() {
  const rawHash = window.location.hash.replace(/^#/, "");
  if (!rawHash) return null;
  const params = new URLSearchParams(rawHash);
  const d = normalizeHex(params.get("d") || "");
  const b = normalizeHex(params.get("b") || "");
  if (!d || !b) return null;

  const steps = Number(params.get("n"));
  const distribution = params.get("dist");
  const character = params.get("char");
  const format = params.get("fmt");
  const contrastTarget = params.get("wcag");
  const harmony = params.get("harm");
  const hueShift = Number(params.get("hs"));
  const chromaBoost = Number(params.get("cb"));

  return {
    darkest: d,
    brightest: b,
    steps: TONE_COUNTS.includes(steps) ? steps : DEFAULT_SETTINGS.steps,
    distribution: DISTRIBUTIONS.includes(distribution) ? distribution : DEFAULT_SETTINGS.distribution,
    character: CHARACTERS.includes(character) ? character : DEFAULT_SETTINGS.character,
    format: COLOR_FORMATS.includes(format) ? format : DEFAULT_SETTINGS.format,
    contrastTarget: Object.hasOwn(CONTRAST_TARGETS, contrastTarget) ? contrastTarget : DEFAULT_SETTINGS.contrastTarget,
    harmony: HARMONY_MODES.includes(harmony) ? harmony : DEFAULT_SETTINGS.harmony,
    hueShift: Number.isFinite(hueShift) ? clamp(hueShift, -45, 45) : 0,
    chromaBoost: Number.isFinite(chromaBoost) ? clamp(chromaBoost, 50, 150) : 100,
  };
}

function showToast(message, undoCallback = null) {
  clearTimeout(toastTimer);
  toastMessage.textContent = message;
  pendingUndoCallback = undoCallback;
  toastAction.hidden = !undoCallback;
  toast.hidden = false;

  toastTimer = setTimeout(() => {
    toast.hidden = true;
    pendingUndoCallback = null;
  }, undoCallback ? 5500 : 2800);
}

function flashSwatchCopied(element) {
  if (!(element instanceof HTMLElement)) return;
  const existing = element.querySelector(".tone-copied-badge");
  if (existing) existing.remove();

  const badge = document.createElement("span");
  badge.className = "tone-copied-badge";
  badge.textContent = "Copied";
  element.append(badge);
  setTimeout(() => badge.remove(), 1100);
}

function buildPrompt(model, name = "Live palette", stack = "vanilla") {
  const tones = model.tones
    .map((hex, index) => `- Tone ${String(index + 1).padStart(2, "0")}: ${hex} (${formatColor(hex, "oklch")})`)
    .join("\n");
  const semantics = model.semantics
    .map((item) => `- ${item.label}: ${item.hex} (ink: ${item.ink})`)
    .join("\n");

  const stackGuides = {
    vanilla: "Implement using semantic CSS custom properties in `:root` with zero external CSS frameworks.",
    tailwind: "Map all tokens into Tailwind CSS `@theme` variables and apply semantic utility classes consistently.",
    react: "Expose tokens as typed CSS variables in `globals.css` and consume them cleanly across modular React components.",
  };

  return [
    `Create a refined, responsive digital interface using the "${name}" color system.`,
    "",
    `Darkest seed: ${model.darkest}`,
    `Brightest seed: ${model.brightest}`,
    `Palette size: ${model.steps} tones · Rhythm: ${OPTION_LABELS[model.distribution]} · Character: ${OPTION_LABELS[model.character]}`,
    "",
    "Exact tonal scale:",
    tones,
    "",
    "Light mode interface roles:",
    `- Page background: ${model.page}`,
    `- Primary text and solid actions: ${model.text}`,
    `- Input and secondary-control surface: ${model.field}`,
    "",
    "Auto-derived dark mode twin:",
    `- Dark page background: ${model.darkTwin.page}`,
    `- Dark primary text: ${model.darkTwin.text}`,
    `- Dark control surface: ${model.darkTwin.field}`,
    "",
    "Harmonized semantic & status tokens:",
    semantics,
    "",
    `Measured minimum text contrast: ${model.lowestContrast.toFixed(2)}:1 (${model.contrastTarget.toUpperCase()} target).`,
    stackGuides[stack] || stackGuides.vanilla,
    "Preserve both endpoint colors exactly. Keep every visible pairing at or above its applicable WCAG contrast threshold.",
    "Use Geist Sans for interface text and Geist Mono for values. Use no borders, outlines, hairlines, glows, decorative textures, emojis, or unrequested ornament.",
  ].join("\n");
}

function buildExportContent(model, formatKey, name = "Live palette") {
  if (formatKey === "css-oklch") {
    const vars = model.tones
      .map((hex, index) => `  --color-tone-${String(index + 1).padStart(2, "0")}: ${formatColor(hex, "oklch")};`)
      .join("\n");
    return [
      ":root {",
      vars,
      `  --color-page: ${formatColor(model.page, "oklch")};`,
      `  --color-text: ${formatColor(model.text, "oklch")};`,
      `  --color-field: ${formatColor(model.field, "oklch")};`,
      `  --color-accent: ${formatColor(model.semantics[0].hex, "oklch")};`,
      "}",
      "",
    ].join("\n");
  }

  if (formatKey === "tailwind-v4") {
    const vars = model.tones
      .map((hex, index) => `  --color-brand-${(index + 1) * 100}: ${hex};`)
      .join("\n");
    return [
      "@theme {",
      vars,
      `  --color-surface-page: ${model.page};`,
      `  --color-surface-field: ${model.field};`,
      `  --color-ink-primary: ${model.text};`,
      `  --color-accent: ${model.semantics[0].hex};`,
      `  --color-success: ${model.semantics[1].hex};`,
      `  --color-warning: ${model.semantics[2].hex};`,
      `  --color-danger: ${model.semantics[3].hex};`,
      "}",
      "",
    ].join("\n");
  }

  if (formatKey === "tailwind-v3") {
    const scale = model.tones
      .map((hex, index) => `        ${(index + 1) * 100}: "${hex}",`)
      .join("\n");
    return [
      "export default {",
      "  theme: {",
      "    extend: {",
      "      colors: {",
      "        brand: {",
      scale,
      "        },",
      `        page: "${model.page}",`,
      `        field: "${model.field}",`,
      `        ink: "${model.text}",`,
      `        accent: "${model.semantics[0].hex}",`,
      "      },",
      "    },",
      "  },",
      "};",
      "",
    ].join("\n");
  }

  if (formatKey === "w3c-json") {
    const scale = {};
    model.tones.forEach((hex, index) => {
      scale[`tone-${String(index + 1).padStart(2, "0")}`] = { $type: "color", $value: hex };
    });
    const semanticObj = {};
    model.semantics.forEach((item) => {
      semanticObj[item.key] = { $type: "color", $value: item.hex };
    });
    return JSON.stringify({
      $name: name,
      color: {
        scale,
        semantic: {
          page: { $type: "color", $value: model.page },
          field: { $type: "color", $value: model.field },
          text: { $type: "color", $value: model.text },
          ...semanticObj,
        },
        darkTwin: {
          page: { $type: "color", $value: model.darkTwin.page },
          field: { $type: "color", $value: model.darkTwin.field },
          text: { $type: "color", $value: model.darkTwin.text },
        },
      },
    }, null, 2);
  }

  if (formatKey === "figma-json") {
    const variables = [
      ...model.tones.map((hex, index) => ({
        name: `scale/tone-${String(index + 1).padStart(2, "0")}`,
        type: "COLOR",
        valuesByMode: { Light: hex, Dark: model.darkTwin.tones[index] || hex },
      })),
      { name: "semantic/page", type: "COLOR", valuesByMode: { Light: model.page, Dark: model.darkTwin.page } },
      { name: "semantic/field", type: "COLOR", valuesByMode: { Light: model.field, Dark: model.darkTwin.field } },
      { name: "semantic/text", type: "COLOR", valuesByMode: { Light: model.text, Dark: model.darkTwin.text } },
    ];
    return JSON.stringify({ collection: name, modes: ["Light", "Dark"], variables }, null, 2);
  }

  if (formatKey.startsWith("prompt-")) {
    return buildPrompt(model, name, formatKey.replace("prompt-", ""));
  }

  const toneVariables = model.tones
    .map((hex, index) => `  --color-tone-${String(index + 1).padStart(2, "0")}: ${hex};`)
    .join("\n");
  const semanticVariables = model.semantics
    .map((item) => `  --color-${item.key}: ${item.hex};`)
    .join("\n");

  return [
    ":root {",
    toneVariables,
    `  --color-darkest: ${model.darkest};`,
    `  --color-brightest: ${model.brightest};`,
    `  --color-page: ${model.page};`,
    `  --color-text: ${model.text};`,
    `  --color-field: ${model.field};`,
    semanticVariables,
    "}",
    "",
  ].join("\n");
}

function buildSpecimenSvg(model, name) {
  const width = 1200;
  const height = 640;
  const swatchWidth = (width - 120) / model.tones.length;
  const swatches = model.tones.map((hex, index) => {
    const x = 60 + index * swatchWidth;
    return [
      `<rect x="${x.toFixed(1)}" y="190" width="${(swatchWidth - 8).toFixed(1)}" height="280" fill="${hex}" />`,
      `<text x="${x.toFixed(1)}" y="495" font-family="monospace" font-size="13" fill="${model.text}">${hex}</text>`,
    ].join("");
  }).join("");

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `<rect width="${width}" height="${height}" fill="${model.page}" />`,
    `<text x="60" y="82" font-family="sans-serif" font-size="14" font-weight="600" letter-spacing="2" fill="${model.text}">BALANCED COLOR STUDIO</text>`,
    `<text x="60" y="135" font-family="sans-serif" font-size="42" font-weight="500" fill="${model.text}">${name} · ${model.darkest} → ${model.brightest}</text>`,
    swatches,
    `<text x="60" y="575" font-family="monospace" font-size="15" fill="${model.text}">Contrast ${model.lowestContrast.toFixed(2)}:1 (${model.contrastTarget.toUpperCase()}) · ${model.steps} tones · ${OPTION_LABELS[model.character]}</text>`,
    "</svg>",
  ].join("");
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadSpecimenPng(model, name) {
  const svg = buildSpecimenSvg(model, name);
  const svgBlob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(svgBlob);
  const img = new Image();

  img.onload = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 640;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0);
    URL.revokeObjectURL(url);
    canvas.toBlob((pngBlob) => {
      if (pngBlob) triggerDownload(pngBlob, `${slugify(name)}-specimen.png`);
    }, "image/png");
  };
  img.src = url;
}

function slugify(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "palette";
}

function openExportDialog(model, name = "Live palette") {
  activeExportModel = model;
  activeExportName = name;
  exportOutput.value = buildExportContent(model, exportFormat.value, name);
  if (typeof exportDialog.showModal === "function") {
    exportDialog.showModal();
  } else {
    exportDialog.setAttribute("open", "");
  }
}

function fallbackCopy(text) {
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.append(textarea);
  textarea.select();
  const copied = document.execCommand("copy");
  textarea.remove();
  return copied;
}

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Fallback supports local files and restricted clipboard permissions.
    }
  }

  if (!fallbackCopy(text)) throw new Error("Clipboard access is unavailable.");
}

function randomBetween(minimum, maximum) {
  return minimum + Math.random() * (maximum - minimum);
}

function remixSeeds() {
  const settings = readSettings();

  for (let attempt = 0; attempt < REMIX_ATTEMPTS; attempt += 1) {
    const hue = randomBetween(0, FULL_CIRCLE);
    const darkest = lockedSeeds.darkest && settings.darkest
      ? settings.darkest
      : oklchToHex({
        lightness: randomBetween(0.22, 0.46),
        chroma: randomBetween(0.035, 0.13),
        hue,
      });

    const brightest = lockedSeeds.brightest && settings.brightest
      ? settings.brightest
      : oklchToHex({
        lightness: randomBetween(0.89, 0.985),
        chroma: randomBetween(0.01, 0.065),
        hue: (hue + randomBetween(20, 170)) % FULL_CIRCLE,
      });

    const candidate = buildPalette({ ...settings, darkest, brightest });
    if (!candidate.error && candidate.fieldPassedTarget) {
      setSeedValue("darkest", darkest, false);
      setSeedValue("brightest", brightest, false);
      pushHistory();
      commitPreview();
      return;
    }
  }

  setStatus("error", "A fresh pair could not satisfy all locked constraints. Try unlocking a seed or switching to AA.", true);
}

function isStoredPaletteValid(item) {
  return item
    && typeof item.id === "string"
    && typeof item.name === "string"
    && HEX_PATTERN.test(item.darkest)
    && HEX_PATTERN.test(item.brightest)
    && TONE_COUNTS.includes(item.steps)
    && DISTRIBUTIONS.includes(item.distribution)
    && CHARACTERS.includes(item.character)
    && COLOR_FORMATS.includes(item.format)
    && Object.hasOwn(CONTRAST_TARGETS, item.contrastTarget);
}

function loadSavedPalettes() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(stored)) return [];
    return stored.filter(
      (item) => isStoredPaletteValid(item) && !buildPalette(item).error,
    );
  } catch (error) {
    console.warn("Saved palettes could not be restored.", error);
    return [];
  }
}

function persistSavedPalettes() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(savedPalettes));
    return true;
  } catch (error) {
    console.error("Palette storage failed.", error);
    return false;
  }
}

function nextPaletteName() {
  const highest = savedPalettes.reduce((maximum, palette) => {
    const number = Number.parseInt(palette.name.replace("Palette ", ""), 10);
    return Number.isFinite(number) ? Math.max(maximum, number) : maximum;
  }, 0);
  return `Palette ${String(highest + 1).padStart(2, "0")}`;
}

function createSavedAction(label, action, id, pressed = null) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "action secondary-action compact-action";
  button.textContent = label;
  button.dataset.action = action;
  button.dataset.id = id;
  if (pressed !== null) {
    button.setAttribute("aria-pressed", String(pressed));
  }
  return button;
}

function renderComparisonPanel() {
  comparePanel.hidden = !compareMode || comparedIds.length === 0;
  if (comparePanel.hidden) {
    compareGrid.replaceChildren();
    return;
  }

  const fragment = document.createDocumentFragment();
  comparedIds.forEach((id) => {
    const saved = savedPalettes.find((item) => item.id === id);
    if (!saved) return;
    const model = buildPalette(saved);
    if (model.error) return;

    const card = document.createElement("article");
    card.className = "compare-card";
    const title = document.createElement("h4");
    title.textContent = saved.name;
    const meta = document.createElement("p");
    meta.className = "saved-meta";
    meta.textContent = `${model.darkest} → ${model.brightest} · Min contrast ${model.lowestContrast.toFixed(2)}:1 (${model.contrastTarget.toUpperCase()})`;

    const tones = document.createElement("div");
    tones.className = "saved-tones";
    renderToneGrid(tones, model.tones, model.format, true);

    card.append(title, meta, tones);
    fragment.append(card);
  });

  compareGrid.replaceChildren(fragment);
}

function renderSavedPalettes() {
  const fragment = document.createDocumentFragment();
  savedCount.textContent = `${savedPalettes.length} saved`;
  savedEmpty.hidden = savedPalettes.length > 0;
  clearSavedButton.hidden = savedPalettes.length === 0;
  exportCollectionButton.hidden = savedPalettes.length === 0;
  compareToggleButton.disabled = savedPalettes.length < 2;

  comparedIds = comparedIds.filter((id) => savedPalettes.some((p) => p.id === id));
  if (savedPalettes.length < 2) compareMode = false;
  compareToggleButton.setAttribute("aria-pressed", String(compareMode));

  savedPalettes.forEach((saved) => {
    const model = buildPalette(saved);
    if (model.error) return;

    const article = document.createElement("article");
    article.className = "saved-palette";

    const heading = document.createElement("div");
    heading.className = "saved-heading";

    const titleInput = document.createElement("input");
    titleInput.type = "text";
    titleInput.className = "saved-title-input";
    titleInput.value = saved.name;
    titleInput.setAttribute("aria-label", `Rename ${saved.name}`);
    titleInput.addEventListener("change", () => {
      const nextName = titleInput.value.trim();
      if (!nextName) {
        titleInput.value = saved.name;
        return;
      }
      saved.name = nextName;
      persistSavedPalettes();
      renderComparisonPanel();
      showToast(`Renamed to ${nextName}.`);
    });

    const meta = document.createElement("p");
    meta.className = "saved-meta";
    meta.textContent = `${model.steps} tones · ${OPTION_LABELS[model.character]} · ${model.darkest} → ${model.brightest} · ${model.lowestContrast.toFixed(2)}:1`;
    heading.append(titleInput, meta);

    const tones = document.createElement("div");
    tones.className = "saved-tones";
    tones.setAttribute("role", "list");
    tones.setAttribute("aria-label", `${saved.name} tones`);
    renderToneGrid(tones, model.tones, saved.format, true);

    const actions = document.createElement("div");
    actions.className = "saved-actions";
    actions.append(
      createSavedAction("Load direction", "load", saved.id),
      createSavedAction("Export & AI spec", "export", saved.id),
      createSavedAction(
        comparedIds.includes(saved.id) ? "Comparing" : "Compare",
        "compare",
        saved.id,
        comparedIds.includes(saved.id),
      ),
      createSavedAction("Remove", "remove", saved.id),
    );

    article.append(heading, tones, actions);
    fragment.append(article);
  });

  savedList.replaceChildren(fragment);
  renderComparisonPanel();
}

function saveCurrentPalette() {
  const model = commitPreview(true);
  if (!model) return;

  const duplicate = savedPalettes.find((item) => (
    item.darkest === model.darkest
    && item.brightest === model.brightest
    && item.steps === model.steps
    && item.distribution === model.distribution
    && item.character === model.character
    && (item.hueShift ?? 0) === model.hueShift
    && (item.chromaBoost ?? 100) === model.chromaBoost
  ));

  if (duplicate) {
    showToast(`Already saved as "${duplicate.name}".`);
    return;
  }

  const name = nextPaletteName();
  savedPalettes.unshift({
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    name,
    createdAt: new Date().toISOString(),
    ...settingsFromModel(model),
  });

  const persisted = persistSavedPalettes();
  renderSavedPalettes();
  showToast(
    persisted
      ? `${name} saved to your collection.`
      : `${name} saved for this session (storage unavailable).`,
  );
}

function decodeImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };

    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("The browser could not decode this image."));
    };

    image.src = url;
  });
}

function collectSamplePixels() {
  const { width, height } = imageCanvas;
  const pixels = imageContext.getImageData(0, 0, width, height).data;
  const step = Math.max(1, Math.floor(Math.sqrt((width * height) / IMAGE_SAMPLE_BUDGET)));
  const samples = [];

  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const offset = (y * width + x) * 4;
      if (pixels[offset + 3] < MIN_PIXEL_ALPHA) continue;
      const lab = rgbToOklab({
        r: pixels[offset],
        g: pixels[offset + 1],
        b: pixels[offset + 2],
      });
      samples.push(lab);
    }
  }

  return samples;
}

function clusterOklabColors(samples, k = CLUSTER_COUNT) {
  if (samples.length === 0) return [];
  const count = Math.min(k, samples.length);
  const centroids = [{ ...samples[0] }];

  while (centroids.length < count) {
    let farthest = samples[0];
    let maxDist = -1;

    for (let i = 0; i < samples.length; i += 1) {
      const s = samples[i];
      let nearest = Infinity;
      for (let c = 0; c < centroids.length; c += 1) {
        const d = (s.L - centroids[c].L) ** 2 + (s.a - centroids[c].a) ** 2 + (s.b - centroids[c].b) ** 2;
        if (d < nearest) nearest = d;
      }
      if (nearest > maxDist) {
        maxDist = nearest;
        farthest = s;
      }
    }
    centroids.push({ ...farthest });
  }

  let weights = new Array(count).fill(0);

  for (let iter = 0; iter < KMEANS_ITERATIONS; iter += 1) {
    const sums = Array.from({ length: count }, () => ({ L: 0, a: 0, b: 0, count: 0 }));

    for (let i = 0; i < samples.length; i += 1) {
      const s = samples[i];
      let bestIdx = 0;
      let bestDist = Infinity;

      for (let c = 0; c < count; c += 1) {
        const d = (s.L - centroids[c].L) ** 2 + (s.a - centroids[c].a) ** 2 + (s.b - centroids[c].b) ** 2;
        if (d < bestDist) {
          bestDist = d;
          bestIdx = c;
        }
      }

      sums[bestIdx].L += s.L;
      sums[bestIdx].a += s.a;
      sums[bestIdx].b += s.b;
      sums[bestIdx].count += 1;
    }

    for (let c = 0; c < count; c += 1) {
      if (sums[c].count > 0) {
        centroids[c] = {
          L: sums[c].L / sums[c].count,
          a: sums[c].a / sums[c].count,
          b: sums[c].b / sums[c].count,
        };
      }
      weights[c] = sums[c].count;
    }
  }

  const unique = new Map();
  centroids.forEach((lab, idx) => {
    if (weights[idx] === 0) return;
    const hex = oklabToHex(lab);
    const prev = unique.get(hex);
    if (prev) {
      prev.weight += weights[idx];
    } else {
      unique.set(hex, {
        hex,
        luminance: relativeLuminance(hex),
        weight: weights[idx],
      });
    }
  });

  return [...unique.values()].sort((a, b) => b.weight - a.weight);
}

function renderDominantChips(clusters) {
  const fragment = document.createDocumentFragment();

  clusters.forEach((cluster) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "dominant-chip";
    btn.title = `Set ${imageTarget} seed to ${cluster.hex}`;

    const dot = document.createElement("span");
    dot.className = "dominant-dot";
    dot.style.setProperty("--tone", cluster.hex);

    btn.append(dot, cluster.hex);
    btn.addEventListener("click", () => {
      setSeedValue(imageTarget, cluster.hex);
      pushHistory();
      showToast(`${imageTarget === "darkest" ? "Darkest" : "Brightest"} seed set to ${cluster.hex}.`);
    });
    fragment.append(btn);
  });

  dominantColorsList.replaceChildren(fragment);
}

function updateCursorOverlay() {
  if (!imageLoaded || imageCanvas.width === 0 || imageCanvas.height === 0) {
    imageCursorEl.hidden = true;
    return;
  }
  imageCursorEl.hidden = false;
  imageCursorEl.style.left = `${((imageCursor.x + 0.5) / imageCanvas.width) * 100}%`;
  imageCursorEl.style.top = `${((imageCursor.y + 0.5) / imageCanvas.height) * 100}%`;
}

function updateLoupe(x, y, hex) {
  imageLoupe.hidden = false;
  loupeContext.imageSmoothingEnabled = false;
  loupeContext.clearRect(0, 0, 90, 90);
  loupeContext.drawImage(
    imageCanvas,
    clamp(x - 4, 0, Math.max(0, imageCanvas.width - 9)),
    clamp(y - 4, 0, Math.max(0, imageCanvas.height - 9)),
    9,
    9,
    0,
    0,
    90,
    90,
  );
  loupeReadout.textContent = hex || "Transparent";
}

async function handleImageFile(file) {
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    setImageStatus("error", "Choose an image file rather than a document or video.");
    return;
  }

  if (file.size > MAX_IMAGE_BYTES) {
    setImageStatus("error", "Choose an image smaller than 15 MB.");
    return;
  }

  chooseImageButton.disabled = true;
  extractButton.disabled = true;
  setImageStatus("loading", "Analyzing image locally in OKLab…");

  try {
    const image = await decodeImage(file);
    const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(image.naturalWidth, image.naturalHeight));
    imageCanvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    imageCanvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    imageContext.drawImage(image, 0, 0, imageCanvas.width, imageCanvas.height);
    imageCursor = {
      x: Math.floor(imageCanvas.width / 2),
      y: Math.floor(imageCanvas.height / 2),
    };
    imageLoaded = true;
    imageWorkspace.hidden = false;
    removeImageButton.hidden = false;
    extractButton.disabled = false;
    updateCursorOverlay();

    const clusters = clusterOklabColors(collectSamplePixels());
    renderDominantChips(clusters);

    sampleReadout.textContent = "Hover over the image to inspect pixels or select any dominant chip above.";
    setImageStatus("success", `${file.name} ready. Extracted ${clusters.length} dominant clusters.`);
  } catch (error) {
    console.error("Image loading failed.", error);
    imageLoaded = false;
    setImageStatus("error", "This image could not be opened. Try a different JPEG, PNG, or WebP file.");
  } finally {
    chooseImageButton.disabled = false;
    imageInput.value = "";
  }
}

function removeImage() {
  imageLoaded = false;
  imageWorkspace.hidden = true;
  removeImageButton.hidden = true;
  extractButton.disabled = true;
  imageCursorEl.hidden = true;
  imageLoupe.hidden = true;
  dominantColorsList.replaceChildren();
  imageCanvas.width = 1;
  imageCanvas.height = 1;
  imageInput.value = "";
  setImageStatus("empty", "Image removed. Your current seed colors are unchanged.");
}

function pixelHex(x, y) {
  const pixel = imageContext.getImageData(x, y, 1, 1).data;
  if (pixel[3] < MIN_PIXEL_ALPHA) return null;
  return rgbToHex({ r: pixel[0], g: pixel[1], b: pixel[2] });
}

function updateImageCursorReadout() {
  const hex = pixelHex(imageCursor.x, imageCursor.y);
  updateCursorOverlay();
  updateLoupe(imageCursor.x, imageCursor.y, hex);
  sampleReadout.textContent = hex
    ? `x ${imageCursor.x}, y ${imageCursor.y} · ${hex}`
    : "This pixel is transparent. Move to a visible part of the image.";
}

function pickImagePixel(x, y) {
  if (!imageLoaded) return;
  imageCursor = {
    x: clamp(x, 0, imageCanvas.width - 1),
    y: clamp(y, 0, imageCanvas.height - 1),
  };
  updateCursorOverlay();
  const hex = pixelHex(imageCursor.x, imageCursor.y);

  if (!hex) {
    setImageStatus("error", "That pixel is transparent. Select a visible part of the image.");
    return;
  }

  setSeedValue(imageTarget, hex);
  pushHistory();
  sampleReadout.textContent = `${imageTarget === "darkest" ? "Darkest" : "Brightest"} set to ${hex}.`;
  setImageStatus("success", `${hex} sampled from the image. Your live palette is updating.`);
}

function extractImageEndpoints() {
  if (!imageLoaded) return;
  setImageStatus("loading", "Extracting contrast-verified image endpoints…");

  try {
    const clusters = clusterOklabColors(collectSamplePixels(), 8);
    if (clusters.length < 2) {
      setImageStatus("error", "This image lacks enough color variation. Pick seeds manually.");
      return;
    }

    const targetRatio = CONTRAST_TARGETS[optionControls.contrastTarget.value] ?? CONTRAST_TARGETS.aa;
    let bestPair = null;
    let bestScore = -Infinity;

    for (let i = 0; i < clusters.length; i += 1) {
      for (let j = 0; j < clusters.length; j += 1) {
        if (clusters[i].luminance >= clusters[j].luminance) continue;
        const ratio = contrastRatio(clusters[i].hex, clusters[j].hex);
        const passes = ratio >= targetRatio ? 1000 : 0;
        const score = passes + ratio * 12 + Math.log1p(clusters[i].weight + clusters[j].weight);
        if (score > bestScore) {
          bestScore = score;
          bestPair = { darkest: clusters[i].hex, brightest: clusters[j].hex, ratio };
        }
      }
    }

    if (!bestPair) {
      setImageStatus("error", "Could not pair distinct endpoints from this image.");
      return;
    }

    setSeedValue("darkest", bestPair.darkest, false);
    setSeedValue("brightest", bestPair.brightest, false);
    pushHistory();
    commitPreview();
    setImageStatus(
      "success",
      `Extracted ${bestPair.darkest} and ${bestPair.brightest} (${bestPair.ratio.toFixed(2)}:1).`,
    );
  } catch (error) {
    console.error("Image extraction failed.", error);
    setImageStatus("error", "Colors could not be extracted from this image. Try individual pixel selection instead.");
  }
}

fields.forEach(({ key, input, picker, error, lockButton }) => {
  input.addEventListener("input", () => {
    const hex = normalizeHex(input.value);

    if (hex) {
      input.removeAttribute("aria-invalid");
      error.textContent = "";
      picker.value = hex.toLowerCase();
    } else {
      input.setAttribute("aria-invalid", "true");
      error.textContent = "Enter HEX (#42614B), #RGB, rgb(), hsl(), or oklch().";
    }

    schedulePreview();
  });

  input.addEventListener("blur", () => {
    const hex = normalizeHex(input.value);
    if (hex) {
      input.value = hex;
      picker.value = hex.toLowerCase();
      pushHistory();
      return;
    }
    input.setAttribute("aria-invalid", "true");
    error.textContent = "Enter HEX (#42614B), #RGB, rgb(), hsl(), or oklch().";
  });

  picker.addEventListener("input", () => {
    setSeedValue(key, picker.value.toUpperCase());
  });

  picker.addEventListener("change", () => {
    pushHistory();
  });

  lockButton.addEventListener("click", () => {
    lockedSeeds[key] = !lockedSeeds[key];
    lockButton.setAttribute("aria-pressed", String(lockedSeeds[key]));
    lockButton.querySelector("span").textContent = lockedSeeds[key] ? "Locked" : "Unlocked";
  });
});

Object.values(optionControls).forEach((control) => {
  control.addEventListener("input", () => {
    updateCurveDisplay();
    schedulePreview();
  });
  control.addEventListener("change", () => {
    updateCurveDisplay();
    pushHistory();
    commitPreview();
  });
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  saveCurrentPalette();
});

exportOpenButton.addEventListener("click", () => {
  const model = commitPreview();
  if (model) openExportDialog(model, "Live palette");
});

remixButton.addEventListener("click", remixSeeds);
swapButton.addEventListener("click", swapSeeds);
undoButton.addEventListener("click", undoHistory);
redoButton.addEventListener("click", redoHistory);
autofixButton.addEventListener("click", autoFixContrast);

copyLinkButton.addEventListener("click", async () => {
  const model = commitPreview();
  if (!model) return;
  scheduleHashSync(model);
  try {
    await copyText(window.location.href);
    showToast("Shareable palette URL copied to clipboard.");
  } catch {
    showToast("Could not copy URL. Copy it directly from your address bar.");
  }
});

sandboxModeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    sandboxMode = button.dataset.sandboxMode;
    sandboxModeButtons.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn === button));
    });
    commitPreview();
  });
});

applyDarkTwinButton.addEventListener("click", () => {
  const model = commitPreview();
  if (!model) return;
  setSeedValue("darkest", model.darkTwin.darkest, false);
  setSeedValue("brightest", model.darkTwin.brightest, false);
  sandboxMode = "light";
  sandboxModeButtons.forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.sandboxMode === "light"));
  });
  pushHistory();
  commitPreview();
  showToast("Adopted auto dark twin as active studio seeds.");
});

cvdSelect.addEventListener("change", () => {
  cvdMode = cvdSelect.value;
  commitPreview();
});

matrixFilter.addEventListener("change", () => {
  if (lastValidModel) {
    const activeSystem = sandboxMode === "dark" ? lastValidModel.darkTwin : lastValidModel;
    renderContrastMatrix(activeSystem.tones);
  }
});

uiSandbox.addEventListener("click", (event) => {
  const tab = event.target.closest(".sb-tab");
  if (!tab) return;
  uiSandbox.querySelectorAll(".sb-tab").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn === tab));
  });
});

document.querySelector("main").addEventListener("click", async (event) => {
  const swatch = event.target.closest("[data-copy-color]");
  if (!swatch) return;

  const value = swatch.dataset.copyColor;
  try {
    await copyText(value);
    flashSwatchCopied(swatch);
    showToast(`Copied ${value}`);
  } catch (error) {
    console.error("Color copy failed.", error);
    showToast("Clipboard unavailable. Check browser permissions.");
  }
});

savedList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const saved = savedPalettes.find((palette) => palette.id === button.dataset.id);
  if (!saved) return;
  const model = buildPalette(saved);
  if (model.error) return;

  if (button.dataset.action === "load") {
    applySettings(saved);
    pushHistory();
    commitPreview();
    document.querySelector(".composer").scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
    showToast(`${saved.name} loaded into the live studio.`);
    return;
  }

  if (button.dataset.action === "export") {
    openExportDialog(model, saved.name);
    return;
  }

  if (button.dataset.action === "compare") {
    if (comparedIds.includes(saved.id)) {
      comparedIds = comparedIds.filter((id) => id !== saved.id);
    } else {
      if (comparedIds.length >= 2) comparedIds.shift();
      comparedIds.push(saved.id);
    }
    compareMode = comparedIds.length > 0;
    renderSavedPalettes();
    return;
  }

  if (button.dataset.action === "remove") {
    const previous = [...savedPalettes];
    savedPalettes = savedPalettes.filter((palette) => palette.id !== saved.id);
    persistSavedPalettes();
    renderSavedPalettes();
    showToast(`Removed ${saved.name}.`, () => {
      savedPalettes = previous;
      persistSavedPalettes();
      renderSavedPalettes();
      showToast(`Restored ${saved.name}.`);
    });
  }
});

compareToggleButton.addEventListener("click", () => {
  compareMode = !compareMode;
  if (compareMode && comparedIds.length === 0 && savedPalettes.length >= 2) {
    comparedIds = [savedPalettes[0].id, savedPalettes[1].id];
  }
  renderSavedPalettes();
});

exportCollectionButton.addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(savedPalettes, null, 2)], { type: "application/json" });
  triggerDownload(blob, "balanced-color-collection.json");
  showToast("Collection JSON exported.");
});

importCollectionButton.addEventListener("click", () => importCollectionInput.click());

importCollectionInput.addEventListener("change", async () => {
  const file = importCollectionInput.files[0];
  importCollectionInput.value = "";
  if (!file) return;

  try {
    const parsed = JSON.parse(await file.text());
    if (!Array.isArray(parsed)) throw new Error("Invalid format");
    const validItems = parsed.filter((item) => isStoredPaletteValid(item) && !buildPalette(item).error);
    if (validItems.length === 0) {
      showToast("No valid palettes found in that JSON file.");
      return;
    }

    const existingIds = new Set(savedPalettes.map((p) => p.id));
    let importedCount = 0;
    validItems.forEach((item) => {
      const id = existingIds.has(item.id)
        ? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
        : item.id;
      savedPalettes.unshift({ ...item, id });
      importedCount += 1;
    });

    persistSavedPalettes();
    renderSavedPalettes();
    showToast(`Imported ${importedCount} palette${importedCount === 1 ? "" : "s"}.`);
  } catch {
    showToast("Could not parse collection JSON file.");
  }
});

clearSavedButton.addEventListener("click", () => {
  const previous = [...savedPalettes];
  savedPalettes = [];
  persistSavedPalettes();
  renderSavedPalettes();
  showToast("Collection cleared.", () => {
    savedPalettes = previous;
    persistSavedPalettes();
    renderSavedPalettes();
    showToast("Collection restored.");
  });
});

toastAction.addEventListener("click", () => {
  if (typeof pendingUndoCallback === "function") {
    const fn = pendingUndoCallback;
    pendingUndoCallback = null;
    toast.hidden = true;
    fn();
  }
});

exportFormat.addEventListener("change", () => {
  if (activeExportModel) {
    exportOutput.value = buildExportContent(activeExportModel, exportFormat.value, activeExportName);
  }
});

exportCopyButton.addEventListener("click", async () => {
  try {
    await copyText(exportOutput.value);
    showToast("Export output copied to clipboard.");
  } catch {
    showToast("Clipboard unavailable. Select text manually to copy.");
  }
});

exportDownloadButton.addEventListener("click", () => {
  if (!activeExportModel) return;
  const fmt = exportFormat.value;
  const ext = fmt.includes("json") ? "json" : fmt.startsWith("tailwind-v3") ? "js" : fmt.startsWith("prompt-") ? "txt" : "css";
  const blob = new Blob([exportOutput.value], { type: "text/plain;charset=utf-8" });
  triggerDownload(blob, `${slugify(activeExportName)}-${fmt}.${ext}`);
  showToast("Export file downloaded.");
});

exportSvgButton.addEventListener("click", () => {
  if (!activeExportModel) return;
  const svg = buildSpecimenSvg(activeExportModel, activeExportName);
  triggerDownload(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }), `${slugify(activeExportName)}-specimen.svg`);
  showToast("SVG specimen sheet downloaded.");
});

exportPngButton.addEventListener("click", () => {
  if (!activeExportModel) return;
  downloadSpecimenPng(activeExportModel, activeExportName);
  showToast("PNG specimen sheet downloaded.");
});

exportCloseButton.addEventListener("click", () => {
  if (typeof exportDialog.close === "function") {
    exportDialog.close();
  } else {
    exportDialog.removeAttribute("open");
  }
});

chooseImageButton.addEventListener("click", () => imageInput.click());
imageInput.addEventListener("change", () => handleImageFile(imageInput.files[0]));
removeImageButton.addEventListener("click", removeImage);
extractButton.addEventListener("click", extractImageEndpoints);

imageDropzone.addEventListener("dragover", (event) => {
  event.preventDefault();
  imageDropzone.dataset.dragover = "true";
});

imageDropzone.addEventListener("dragleave", () => {
  delete imageDropzone.dataset.dragover;
});

imageDropzone.addEventListener("drop", (event) => {
  event.preventDefault();
  delete imageDropzone.dataset.dragover;
  const file = event.dataTransfer?.files?.[0];
  if (file) handleImageFile(file);
});

window.addEventListener("paste", (event) => {
  const items = event.clipboardData?.items;
  if (!items) return;
  for (const item of items) {
    if (item.type.startsWith("image/")) {
      const file = item.getAsFile();
      if (file) {
        handleImageFile(file);
        break;
      }
    }
  }
});

targetButtons.forEach((button) => {
  button.addEventListener("click", () => {
    imageTarget = button.dataset.target;
    targetButtons.forEach((target) => {
      target.setAttribute("aria-pressed", String(target === button));
    });
    sampleReadout.textContent = `Selecting ${imageTarget}. Choose any image pixel or dominant chip.`;
  });
});

imageCanvas.addEventListener("pointermove", (event) => {
  if (!imageLoaded) return;
  const bounds = imageCanvas.getBoundingClientRect();
  if (bounds.width === 0 || bounds.height === 0) return;
  const x = clamp(Math.floor(((event.clientX - bounds.left) / bounds.width) * imageCanvas.width), 0, imageCanvas.width - 1);
  const y = clamp(Math.floor(((event.clientY - bounds.top) / bounds.height) * imageCanvas.height), 0, imageCanvas.height - 1);
  const hex = pixelHex(x, y);
  updateLoupe(x, y, hex);
  sampleReadout.textContent = hex
    ? `x ${x}, y ${y} · ${hex}`
    : "Transparent pixel";
});

imageCanvas.addEventListener("pointerleave", () => {
  imageLoupe.hidden = true;
});

imageCanvas.addEventListener("pointerdown", (event) => {
  if (event.button !== 0 || !imageLoaded) return;
  const bounds = imageCanvas.getBoundingClientRect();
  if (bounds.width === 0 || bounds.height === 0) return;
  const x = Math.floor(((event.clientX - bounds.left) / bounds.width) * imageCanvas.width);
  const y = Math.floor(((event.clientY - bounds.top) / bounds.height) * imageCanvas.height);
  pickImagePixel(x, y);
});

imageCanvas.addEventListener("keydown", (event) => {
  if (!imageLoaded) return;
  const movement = event.shiftKey ? 10 : 1;
  const moves = {
    ArrowLeft: { x: -movement, y: 0 },
    ArrowRight: { x: movement, y: 0 },
    ArrowUp: { x: 0, y: -movement },
    ArrowDown: { x: 0, y: movement },
  };

  if (moves[event.key]) {
    event.preventDefault();
    imageCursor.x = clamp(imageCursor.x + moves[event.key].x, 0, imageCanvas.width - 1);
    imageCursor.y = clamp(imageCursor.y + moves[event.key].y, 0, imageCanvas.height - 1);
    updateImageCursorReadout();
    return;
  }

  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    pickImagePixel(imageCursor.x, imageCursor.y);
  }
});

window.addEventListener("keydown", (event) => {
  const isMod = event.metaKey || event.ctrlKey;
  if (!isMod) return;
  if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;

  if (event.key.toLowerCase() === "z" && !event.shiftKey) {
    event.preventDefault();
    undoHistory();
  } else if ((event.key.toLowerCase() === "z" && event.shiftKey) || event.key.toLowerCase() === "y") {
    event.preventDefault();
    redoHistory();
  }
});

window.addEventListener("storage", (event) => {
  if (event.key === STORAGE_KEY) {
    savedPalettes = loadSavedPalettes();
    renderSavedPalettes();
  }
});

const initialSettings = restoreFromHash() || DEFAULT_SETTINGS;
applySettings(initialSettings);
pushHistory();
renderSavedPalettes();
updatePreview();
