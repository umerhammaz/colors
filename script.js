const DEFAULT_SETTINGS = {
  darkest: "#42614B",
  brightest: "#F5F5F0",
  steps: 9,
  distribution: "balanced",
  character: "natural",
  format: "hex",
  contrastTarget: "aa",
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
const COLOR_FORMATS = ["hex", "rgb", "hsl"];
const OPTION_LABELS = {
  balanced: "Balanced",
  airy: "Airy",
  grounded: "Grounded",
  natural: "Natural",
  muted: "Muted",
  vivid: "Vivid",
};
const STORAGE_KEY = "balanced-color-studio.palettes.v1";
const HEX_PATTERN = /^#[0-9A-F]{6}$/;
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
const IMAGE_QUANTUM = 24;
const MIN_PIXEL_ALPHA = 200;
const REMIX_ATTEMPTS = 80;

const form = document.querySelector("#palette-form");
const saveButton = document.querySelector("#save-button");
const copyPromptButton = document.querySelector("#copy-prompt-button");
const downloadCssButton = document.querySelector("#download-css-button");
const remixButton = document.querySelector("#remix-button");
const status = document.querySelector("#status");
const statusMessage = document.querySelector("#status-message");
const successIcon = document.querySelector("#status-success");
const errorIcon = document.querySelector("#status-error");
const previewTitle = document.querySelector("#preview-title");
const previewMeta = document.querySelector("#preview-meta");
const previewEmpty = document.querySelector("#preview-empty");
const previewContent = document.querySelector("#preview-content");
const paletteGrid = document.querySelector("#palette-grid");
const contrastResult = document.querySelector("#contrast-result");
const sitePageProof = document.querySelector("#site-page-proof");
const siteControlProof = document.querySelector("#site-control-proof");
const savedList = document.querySelector("#saved-list");
const savedEmpty = document.querySelector("#saved-empty");
const savedCount = document.querySelector("#saved-count");
const clearSavedButton = document.querySelector("#clear-saved-button");
const chooseImageButton = document.querySelector("#choose-image-button");
const imageInput = document.querySelector("#image-input");
const extractButton = document.querySelector("#extract-button");
const removeImageButton = document.querySelector("#remove-image-button");
const imageStatus = document.querySelector("#image-status");
const imageWorkspace = document.querySelector("#image-workspace");
const imageCanvas = document.querySelector("#image-canvas");
const sampleReadout = document.querySelector("#sample-readout");
const targetButtons = [...document.querySelectorAll("[data-target]")];
const imageContext = imageCanvas.getContext("2d", { willReadFrequently: true });

const fields = [
  {
    key: "darkest",
    input: document.querySelector("#darkest"),
    picker: document.querySelector("#darkest-picker"),
    error: document.querySelector("#darkest-error"),
  },
  {
    key: "brightest",
    input: document.querySelector("#brightest"),
    picker: document.querySelector("#brightest-picker"),
    error: document.querySelector("#brightest-error"),
  },
];

const optionControls = {
  steps: document.querySelector("#tone-count"),
  distribution: document.querySelector("#distribution"),
  character: document.querySelector("#character"),
  format: document.querySelector("#color-format"),
  contrastTarget: document.querySelector("#contrast-target"),
};

let currentModel = null;
let previewFrame = 0;
let savedPalettes = loadSavedPalettes();
let imageLoaded = false;
let imageTarget = "darkest";
let imageCursor = { x: 0, y: 0 };

function normalizeHex(value) {
  const normalized = String(value).trim().toUpperCase();
  const withHash = normalized.startsWith("#") ? normalized : `#${normalized}`;
  return HEX_PATTERN.test(withHash) ? withHash : null;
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
    .map((channel) => Math.round(channel).toString(16).padStart(2, "0"))
    .join("");
  return `#${channels.toUpperCase()}`;
}

function channelToLinear(value) {
  const channel = value / 255;
  return channel <= 0.04045
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4;
}

function linearToChannel(value) {
  const clamped = Math.min(1, Math.max(0, value));
  const channel = clamped <= 0.0031308
    ? clamped * 12.92
    : 1.055 * clamped ** (1 / 2.4) - 0.055;
  return Math.round(channel * 255);
}

function hexToOklch(hex) {
  const { r, g, b } = hexToRgb(hex);
  const red = channelToLinear(r);
  const green = channelToLinear(g);
  const blue = channelToLinear(b);

  const l = 0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue;
  const m = 0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue;
  const s = 0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue;

  const lRoot = Math.cbrt(l);
  const mRoot = Math.cbrt(m);
  const sRoot = Math.cbrt(s);
  const a = 1.9779984951 * lRoot - 2.428592205 * mRoot + 0.4505937099 * sRoot;
  const bValue = 0.0259040371 * lRoot + 0.7827717662 * mRoot - 0.808675766 * sRoot;

  return {
    lightness: 0.2104542553 * lRoot + 0.793617785 * mRoot - 0.0040720468 * sRoot,
    chroma: Math.hypot(a, bValue),
    hue: (Math.atan2(bValue, a) * HALF_CIRCLE / Math.PI + FULL_CIRCLE) % FULL_CIRCLE,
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

function distributeAmount(amount, distribution) {
  if (distribution === "airy") return Math.sqrt(amount);
  if (distribution === "grounded") return amount * amount;
  return amount;
}

function mixOklch(start, end, rawAmount, settings) {
  const amount = distributeAmount(rawAmount, settings.distribution);
  const startHue = start.chroma < NEUTRAL_CHROMA ? end.hue : start.hue;
  const endHue = end.chroma < NEUTRAL_CHROMA ? start.hue : end.hue;
  const hueDelta = ((endHue - startHue + HUE_WRAP_OFFSET) % FULL_CIRCLE) - HALF_CIRCLE;
  let chroma = start.chroma + (end.chroma - start.chroma) * amount;

  if (settings.character === "muted") chroma *= MUTED_CHROMA_SCALE;
  if (settings.character === "vivid") {
    chroma += Math.sin(rawAmount * Math.PI) * VIVID_CHROMA_BOOST;
  }

  return oklchToHex({
    lightness: start.lightness + (end.lightness - start.lightness) * amount,
    chroma,
    hue: startHue + hueDelta * amount,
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

function buildPalette(settings) {
  if (!normalizeHex(settings.darkest) || !normalizeHex(settings.brightest)) {
    return { error: "Enter two complete six-digit hex colors." };
  }

  if (relativeLuminance(settings.darkest) >= relativeLuminance(settings.brightest)) {
    return { error: "Darkest must have lower luminance than Brightest." };
  }

  const minimumContrast = CONTRAST_TARGETS[settings.contrastTarget];
  const endpointContrast = contrastRatio(settings.darkest, settings.brightest);

  if (endpointContrast < minimumContrast) {
    return {
      error: `These seeds reach ${endpointContrast.toFixed(2)}:1. ${settings.contrastTarget.toUpperCase()} needs ${minimumContrast}:1 for normal text.`,
    };
  }

  const tones = generateTones(settings);
  const [text] = tones;
  const page = tones.at(-1);
  const field = tones
    .slice(1, -1)
    .reverse()
    .find((tone) => contrastRatio(text, tone) >= minimumContrast);

  if (!field) {
    return {
      error: "These settings cannot provide distinct readable field and focus surfaces. Increase endpoint contrast or change the palette size.",
    };
  }

  return {
    ...settings,
    tones,
    text,
    page,
    field,
    lowestContrast: Math.min(
      contrastRatio(text, page),
      contrastRatio(text, field),
    ),
  };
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
  };
}

function applySettings(settings) {
  fields.forEach(({ key, input, picker }) => {
    input.value = settings[key];
    picker.value = settings[key].toLowerCase();
    input.removeAttribute("aria-invalid");
  });

  optionControls.steps.value = String(settings.steps);
  optionControls.distribution.value = settings.distribution;
  optionControls.character.value = settings.character;
  optionControls.format.value = settings.format;
  optionControls.contrastTarget.value = settings.contrastTarget;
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
  return hex;
}

function renderToneGrid(container, tones, format, compact = false) {
  const fragment = document.createDocumentFragment();

  tones.forEach((hex, index) => {
    const item = document.createElement("article");
    item.className = "tone";
    item.setAttribute("role", "listitem");

    const sample = document.createElement("button");
    const toneNumber = String(index + 1).padStart(2, "0");
    sample.className = "tone-sample";
    sample.type = "button";
    sample.style.setProperty("--tone", hex);
    sample.dataset.copyColor = hex;
    sample.setAttribute("aria-label", `Copy tone ${toneNumber}: ${hex}`);
    sample.title = `Copy ${hex}`;

    item.append(sample);

    if (!compact) {
      const copy = document.createElement("div");
      copy.className = "tone-copy";

      const label = document.createElement("span");
      label.className = "tone-label";
      label.textContent = `Tone ${toneNumber}`;

      const code = document.createElement("code");
      code.textContent = formatColor(hex, format);

      copy.append(label, code);
      item.append(copy);
    }

    fragment.append(item);
  });

  container.replaceChildren(fragment);
}

function setStatus(state, message) {
  status.dataset.state = state;
  statusMessage.textContent = message;
  successIcon.hidden = state !== "success";
  errorIcon.hidden = state !== "error";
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
    error.textContent = "Enter a six-digit hex color, such as #42614B.";
    firstInvalid ||= input;
  });

  firstInvalid?.focus();
  return !firstInvalid;
}

function showPreviewError(message, state = "error") {
  currentModel = null;
  previewContent.hidden = true;
  previewEmpty.hidden = false;
  previewEmpty.textContent = message;
  previewTitle.textContent = "Your palette needs an adjustment.";
  previewMeta.textContent = "Preview paused";
  saveButton.disabled = true;
  copyPromptButton.disabled = true;
  downloadCssButton.disabled = true;
  setStatus(state, message);
}

function updatePreview(showErrors = false) {
  const settings = readSettings();

  if (!settings.darkest || !settings.brightest) {
    if (showErrors) showValidationErrors();
    showPreviewError("Complete both seed fields to resume the live preview.", "empty");
    return null;
  }

  clearErrors();
  const model = buildPalette(settings);

  if (model.error) {
    showPreviewError(model.error);
    return null;
  }

  currentModel = model;
  renderToneGrid(paletteGrid, model.tones, model.format);
  previewEmpty.hidden = true;
  previewContent.hidden = false;
  previewTitle.textContent = `${OPTION_LABELS[model.character]}, ${OPTION_LABELS[model.distribution].toLowerCase()}, ready to verify.`;
  previewMeta.textContent = `${model.steps} tones · ${model.contrastTarget.toUpperCase()} · ${model.format.toUpperCase()}`;
  const endpointContrast = contrastRatio(model.darkest, model.brightest);
  contrastResult.textContent = `${model.darkest} on ${model.brightest}: ${endpointContrast.toFixed(2)}:1 · ${model.contrastTarget.toUpperCase()} normal-text threshold passed.`;
  sitePageProof.textContent = `${SITE_THEME.text} on ${SITE_THEME.page} · ${contrastRatio(SITE_THEME.text, SITE_THEME.page).toFixed(2)}:1`;
  siteControlProof.textContent = `${SITE_THEME.text} on ${SITE_THEME.field} · ${contrastRatio(SITE_THEME.text, SITE_THEME.field).toFixed(2)}:1`;
  saveButton.disabled = false;
  copyPromptButton.disabled = false;
  downloadCssButton.disabled = false;
  setStatus("success", "Live palette updated. Select a swatch to copy, or save this direction.");
  return model;
}

function schedulePreview() {
  cancelAnimationFrame(previewFrame);
  setStatus("loading", "Balancing tones…");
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

function buildPrompt(model, name = "Live palette") {
  const tones = model.tones
    .map((hex, index) => `- Tone ${String(index + 1).padStart(2, "0")}: ${hex}`)
    .join("\n");

  return [
    `Create a refined, responsive digital interface using the "${name}" color system.`,
    "",
    `Darkest seed: ${model.darkest}`,
    `Brightest seed: ${model.brightest}`,
    `Palette size: ${model.steps} tones`,
    `Lightness rhythm: ${OPTION_LABELS[model.distribution]}`,
    `Color character: ${OPTION_LABELS[model.character]}`,
    "",
    "Exact tonal scale:",
    tones,
    "",
    "Interface roles:",
    `- Page background: ${model.page}`,
    `- Primary text and solid actions: ${model.text}`,
    `- Input and secondary-control surface: ${model.field}`,
    "",
    `Measured minimum text contrast: ${model.lowestContrast.toFixed(2)}:1 (${model.contrastTarget.toUpperCase()} target).`,
    "Preserve both endpoint colors exactly. Keep every visible pairing at or above its applicable WCAG contrast threshold.",
    "Use Geist Sans for interface text and Geist Mono for values. Use no borders, outlines, hairlines, glows, decorative textures, emojis, or unrequested ornament.",
    "Build hierarchy through tonal surfaces and generous negative space. Keep reading bare, actions solid, focus states borderless and non-color-only, and motion reduced-motion aware.",
  ].join("\n");
}

function buildCss(model) {
  const toneVariables = model.tones
    .map((hex, index) => `  --color-tone-${String(index + 1).padStart(2, "0")}: ${hex};`)
    .join("\n");

  return [
    ":root {",
    toneVariables,
    `  --color-darkest: ${model.darkest};`,
    `  --color-brightest: ${model.brightest};`,
    `  --color-page: ${model.page};`,
    `  --color-text: ${model.text};`,
    `  --color-field: ${model.field};`,
    "}",
    "",
  ].join("\n");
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
      // The fallback also supports local files and denied clipboard permissions.
    }
  }

  if (!fallbackCopy(text)) throw new Error("Clipboard access is unavailable.");
}

async function copyPrompt(model, name, button) {
  button.disabled = true;

  try {
    await copyText(buildPrompt(model, name));
    setStatus("success", `${name} AI prompt copied with exact colors and design rules.`);
  } catch (error) {
    console.error("Prompt copy failed.", error);
    setStatus("error", "The prompt could not be copied. Check browser clipboard permission and try again.");
  } finally {
    button.disabled = false;
  }
}

function downloadCss(model, name = "Live palette") {
  const blob = new Blob([buildCss(model)], { type: "text/css" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "palette"}.css`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
  setStatus("success", `${name} CSS variables downloaded.`);
}

function randomBetween(minimum, maximum) {
  return minimum + Math.random() * (maximum - minimum);
}

function remixSeeds() {
  const settings = readSettings();
  const target = CONTRAST_TARGETS[settings.contrastTarget] || CONTRAST_TARGETS.aa;

  for (let attempt = 0; attempt < REMIX_ATTEMPTS; attempt += 1) {
    const hue = randomBetween(0, FULL_CIRCLE);
    const darkest = oklchToHex({
      lightness: randomBetween(0.24, 0.48),
      chroma: randomBetween(0.035, 0.13),
      hue,
    });
    const brightest = oklchToHex({
      lightness: randomBetween(0.88, 0.98),
      chroma: randomBetween(0.01, 0.07),
      hue: (hue + randomBetween(20, 170)) % FULL_CIRCLE,
    });

    if (
      relativeLuminance(darkest) < relativeLuminance(brightest)
      && contrastRatio(darkest, brightest) >= target
    ) {
      setSeedValue("darkest", darkest, false);
      setSeedValue("brightest", brightest, false);
      schedulePreview();
      return;
    }
  }

  setStatus("error", "A fresh pair could not reach the selected contrast target. Try AA or adjust one seed.");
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

function createSavedAction(label, action, id) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "action secondary-action compact-action";
  button.textContent = label;
  button.dataset.action = action;
  button.dataset.id = id;
  return button;
}

function renderSavedPalettes() {
  const fragment = document.createDocumentFragment();
  savedCount.textContent = `${savedPalettes.length} saved`;
  savedEmpty.hidden = savedPalettes.length > 0;
  clearSavedButton.hidden = savedPalettes.length === 0;

  savedPalettes.forEach((saved) => {
    const model = buildPalette(saved);
    if (model.error) return;

    const article = document.createElement("article");
    article.className = "saved-palette";

    const heading = document.createElement("div");
    heading.className = "saved-heading";
    const title = document.createElement("h3");
    title.textContent = saved.name;
    const meta = document.createElement("p");
    meta.className = "saved-meta";
    meta.textContent = `${model.steps} tones · ${OPTION_LABELS[model.character]} · ${model.darkest} → ${model.brightest}`;
    heading.append(title, meta);

    const tones = document.createElement("div");
    tones.className = "saved-tones";
    tones.setAttribute("role", "list");
    tones.setAttribute("aria-label", `${saved.name} tones`);
    renderToneGrid(tones, model.tones, "hex", true);

    const actions = document.createElement("div");
    actions.className = "saved-actions";
    actions.append(
      createSavedAction("Load direction", "load", saved.id),
      createSavedAction("Copy AI prompt", "prompt", saved.id),
      createSavedAction("Download CSS", "css", saved.id),
      createSavedAction("Remove", "remove", saved.id),
    );

    article.append(heading, tones, actions);
    fragment.append(article);
  });

  savedList.replaceChildren(fragment);
}

function saveCurrentPalette() {
  const model = commitPreview(true);
  if (!model) return;

  const name = nextPaletteName();
  savedPalettes.unshift({
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    name,
    createdAt: new Date().toISOString(),
    ...settingsFromModel(model),
  });

  const persisted = persistSavedPalettes();
  renderSavedPalettes();
  setStatus(
    persisted ? "success" : "error",
    persisted
      ? `${name} saved. Keep creating—every direction remains in your collection.`
      : `${name} is available for this session, but browser storage is unavailable.`,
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
  setImageStatus("loading", "Reading image locally…");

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
    sampleReadout.textContent = "Select any pixel to use its color.";
    setImageStatus("success", `${file.name} is ready. Pick individual pixels or extract both endpoints automatically.`);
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
  imageCanvas.width = 1;
  imageCanvas.height = 1;
  imageInput.value = "";
  setImageStatus("empty", "Image removed. Your current seed colors are unchanged.");
}

function pixelHex(x, y) {
  const pixel = imageContext.getImageData(x, y, 1, 1).data;
  if (pixel[3] === 0) return null;
  return rgbToHex({ r: pixel[0], g: pixel[1], b: pixel[2] });
}

function updateImageCursorReadout() {
  const hex = pixelHex(imageCursor.x, imageCursor.y);
  sampleReadout.textContent = hex
    ? `x ${imageCursor.x}, y ${imageCursor.y} · ${hex}`
    : "This pixel is transparent. Move to a visible part of the image.";
}

function pickImagePixel(x, y) {
  if (!imageLoaded) return;
  imageCursor = {
    x: Math.max(0, Math.min(imageCanvas.width - 1, x)),
    y: Math.max(0, Math.min(imageCanvas.height - 1, y)),
  };
  const hex = pixelHex(imageCursor.x, imageCursor.y);

  if (!hex) {
    setImageStatus("error", "That pixel is transparent. Select a visible part of the image.");
    return;
  }

  setSeedValue(imageTarget, hex);
  sampleReadout.textContent = `${imageTarget === "darkest" ? "Darkest" : "Brightest"} set to ${hex}.`;
  setImageStatus("success", `${hex} sampled from the image. Your live palette is updating.`);
}

function extractImageEndpoints() {
  if (!imageLoaded) return;
  setImageStatus("loading", "Extracting balanced image endpoints…");

  try {
    const { width, height } = imageCanvas;
    const pixels = imageContext.getImageData(0, 0, width, height).data;
    const step = Math.max(1, Math.floor(Math.sqrt((width * height) / IMAGE_SAMPLE_BUDGET)));
    const buckets = new Map();

    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        const offset = (y * width + x) * 4;
        if (pixels[offset + 3] < MIN_PIXEL_ALPHA) continue;

        const red = pixels[offset];
        const green = pixels[offset + 1];
        const blue = pixels[offset + 2];
        const key = [
          Math.floor(red / IMAGE_QUANTUM),
          Math.floor(green / IMAGE_QUANTUM),
          Math.floor(blue / IMAGE_QUANTUM),
        ].join(":");
        const bucket = buckets.get(key) || { red: 0, green: 0, blue: 0, count: 0 };
        bucket.red += red;
        bucket.green += green;
        bucket.blue += blue;
        bucket.count += 1;
        buckets.set(key, bucket);
      }
    }

    const colors = [...buckets.values()].map((bucket) => {
      const hex = rgbToHex({
        r: bucket.red / bucket.count,
        g: bucket.green / bucket.count,
        b: bucket.blue / bucket.count,
      });
      return { hex, luminance: relativeLuminance(hex) };
    });

    if (colors.length < 2) {
      setImageStatus("error", "This image does not contain enough visible color variation. Pick the seeds manually.");
      return;
    }

    const darkest = colors.reduce((result, color) => (
      color.luminance < result.luminance ? color : result
    ));
    const brightest = colors.reduce((result, color) => (
      color.luminance > result.luminance ? color : result
    ));

    setSeedValue("darkest", darkest.hex, false);
    setSeedValue("brightest", brightest.hex, false);
    schedulePreview();
    setImageStatus("success", `Extracted ${darkest.hex} and ${brightest.hex}. Adjust either seed or sample a pixel for a different direction.`);
  } catch (error) {
    console.error("Image extraction failed.", error);
    setImageStatus("error", "Colors could not be extracted from this image. Try individual pixel selection instead.");
  }
}

fields.forEach(({ key, input, picker, error }) => {
  input.addEventListener("input", () => {
    const hex = normalizeHex(input.value);

    if (hex) {
      input.removeAttribute("aria-invalid");
      error.textContent = "";
      picker.value = hex.toLowerCase();
    } else {
      input.setAttribute("aria-invalid", "true");
      error.textContent = "Enter a six-digit hex color, such as #42614B.";
    }

    schedulePreview();
  });

  input.addEventListener("blur", () => {
    if (normalizeHex(input.value)) return;
    input.setAttribute("aria-invalid", "true");
    error.textContent = "Enter a six-digit hex color, such as #42614B.";
  });

  picker.addEventListener("input", () => {
    setSeedValue(key, picker.value.toUpperCase());
  });
});

Object.values(optionControls).forEach((control) => {
  control.addEventListener("change", schedulePreview);
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  saveCurrentPalette();
});

copyPromptButton.addEventListener("click", async () => {
  const model = commitPreview();
  if (model) await copyPrompt(model, "Live palette", copyPromptButton);
});

downloadCssButton.addEventListener("click", () => {
  const model = commitPreview();
  if (model) downloadCss(model);
});

remixButton.addEventListener("click", remixSeeds);

document.querySelector("main").addEventListener("click", async (event) => {
  const swatch = event.target.closest("[data-copy-color]");
  if (!swatch) return;

  try {
    await copyText(swatch.dataset.copyColor);
    setStatus("success", `${swatch.dataset.copyColor} copied to your clipboard.`);
  } catch (error) {
    console.error("Color copy failed.", error);
    setStatus("error", "The color could not be copied. Check browser clipboard permission and try again.");
  }
});

savedList.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const saved = savedPalettes.find((palette) => palette.id === button.dataset.id);
  if (!saved) return;
  const model = buildPalette(saved);
  if (model.error) return;

  if (button.dataset.action === "load") {
    applySettings(saved);
    commitPreview();
    document.querySelector(".composer").scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
    setStatus("success", `${saved.name} loaded into the live studio. Your saved copy remains untouched.`);
    return;
  }

  if (button.dataset.action === "prompt") {
    await copyPrompt(model, saved.name, button);
    return;
  }

  if (button.dataset.action === "css") {
    downloadCss(model, saved.name);
    return;
  }

  if (button.dataset.action === "remove") {
    if (!window.confirm(`Remove ${saved.name}? This cannot be undone.`)) return;
    savedPalettes = savedPalettes.filter((palette) => palette.id !== saved.id);
    persistSavedPalettes();
    renderSavedPalettes();
    setStatus("success", `${saved.name} removed from your collection.`);
  }
});

clearSavedButton.addEventListener("click", () => {
  if (!window.confirm("Clear every saved palette? This cannot be undone.")) return;
  savedPalettes = [];
  persistSavedPalettes();
  renderSavedPalettes();
  setStatus("success", "Collection cleared. Your live palette is still available.");
});

chooseImageButton.addEventListener("click", () => imageInput.click());
imageInput.addEventListener("change", () => handleImageFile(imageInput.files[0]));
removeImageButton.addEventListener("click", removeImage);
extractButton.addEventListener("click", extractImageEndpoints);

targetButtons.forEach((button) => {
  button.addEventListener("click", () => {
    imageTarget = button.dataset.target;
    targetButtons.forEach((target) => {
      target.setAttribute("aria-pressed", String(target === button));
    });
    sampleReadout.textContent = `Selecting ${imageTarget}. Choose any image pixel.`;
  });
});

imageCanvas.addEventListener("pointerdown", (event) => {
  const bounds = imageCanvas.getBoundingClientRect();
  const x = Math.floor((event.clientX - bounds.left) / bounds.width * imageCanvas.width);
  const y = Math.floor((event.clientY - bounds.top) / bounds.height * imageCanvas.height);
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
    imageCursor.x = Math.max(0, Math.min(imageCanvas.width - 1, imageCursor.x + moves[event.key].x));
    imageCursor.y = Math.max(0, Math.min(imageCanvas.height - 1, imageCursor.y + moves[event.key].y));
    updateImageCursorReadout();
    return;
  }

  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    pickImagePixel(imageCursor.x, imageCursor.y);
  }
});

applySettings(DEFAULT_SETTINGS);
renderSavedPalettes();
updatePreview();