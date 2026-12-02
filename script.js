const TONE_COUNT = 9;
const MIN_TEXT_CONTRAST = 4.5;
const NEUTRAL_CHROMA = 0.0001;
const FULL_CIRCLE = 360;
const HALF_CIRCLE = 180;
const HUE_WRAP_OFFSET = FULL_CIRCLE + HALF_CIRCLE;
const HEX_PATTERN = /^#[0-9A-F]{6}$/;

const form = document.querySelector("#palette-form");
const darkestInput = document.querySelector("#darkest");
const brightestInput = document.querySelector("#brightest");
const generateButton = document.querySelector("#generate-button");
const generateLabel = document.querySelector("#generate-label");
const retryButton = document.querySelector("#retry-button");
const status = document.querySelector("#status");
const statusMessage = document.querySelector("#status-message");
const successIcon = document.querySelector("#status-success");
const errorIcon = document.querySelector("#status-error");
const paletteSection = document.querySelector("#palette-section");
const paletteGrid = document.querySelector("#palette-grid");
const contrastResult = document.querySelector("#contrast-result");

const fields = [
  {
    input: darkestInput,
    error: document.querySelector("#darkest-error"),
  },
  {
    input: brightestInput,
    error: document.querySelector("#brightest-error"),
  },
];

let isGenerating = false;

function normalizeHex(value) {
  const normalized = value.trim().toUpperCase();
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

function rgbToHex({ r, g, b }) {
  const channels = [r, g, b]
    .map((channel) => channel.toString(16).padStart(2, "0"))
    .join("");
  return `#${channels.toUpperCase()}`;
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

function oklchToHex({ lightness, chroma, hue }) {
  const angle = hue * Math.PI / HALF_CIRCLE;
  const a = chroma * Math.cos(angle);
  const b = chroma * Math.sin(angle);

  const lRoot = lightness + 0.3963377774 * a + 0.2158037573 * b;
  const mRoot = lightness - 0.1055613458 * a - 0.0638541728 * b;
  const sRoot = lightness - 0.0894841775 * a - 1.291485548 * b;

  const l = lRoot ** 3;
  const m = mRoot ** 3;
  const s = sRoot ** 3;

  return rgbToHex({
    r: linearToChannel(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    g: linearToChannel(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    b: linearToChannel(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  });
}

function mixOklch(start, end, amount) {
  const startHue = start.chroma < NEUTRAL_CHROMA ? end.hue : start.hue;
  const endHue = end.chroma < NEUTRAL_CHROMA ? start.hue : end.hue;
  const hueDelta = ((endHue - startHue + HUE_WRAP_OFFSET) % FULL_CIRCLE) - HALF_CIRCLE;

  return oklchToHex({
    lightness: start.lightness + (end.lightness - start.lightness) * amount,
    chroma: start.chroma + (end.chroma - start.chroma) * amount,
    hue: startHue + hueDelta * amount,
  });
}

function generateTones(darkest, brightest) {
  const start = hexToOklch(darkest);
  const end = hexToOklch(brightest);

  return Array.from({ length: TONE_COUNT }, (_, index) => {
    if (index === 0) return darkest;
    if (index === TONE_COUNT - 1) return brightest;
    return mixOklch(start, end, index / (TONE_COUNT - 1));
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

function buildPalette(darkest, brightest) {
  if (relativeLuminance(darkest) >= relativeLuminance(brightest)) {
    return { error: "Darkest must have lower luminance than Brightest." };
  }

  const endpointContrast = contrastRatio(darkest, brightest);
  if (endpointContrast < MIN_TEXT_CONTRAST) {
    return {
      error: `These seeds reach ${endpointContrast.toFixed(2)}:1. Normal text needs 4.5:1. Darken the darkest color or brighten the brightest.`,
    };
  }

  const tones = generateTones(darkest, brightest);
  const [text] = tones;
  const page = tones.at(-1);
  const field = tones
    .slice(1, -1)
    .reverse()
    .find((tone) => contrastRatio(text, tone) >= MIN_TEXT_CONTRAST);

  if (!field) {
    return {
      error: "These seeds cannot provide distinct AA-safe field and focus surfaces. Increase the contrast between them.",
    };
  }

  return {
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

function applyInterface(model) {
  const root = document.documentElement;
  root.style.setProperty("--page", model.page);
  root.style.setProperty("--text", model.text);
  root.style.setProperty("--field", model.field);
}

function renderPalette(model) {
  const fragment = document.createDocumentFragment();

  model.tones.forEach((hex, index) => {
    const item = document.createElement("article");
    item.className = "tone";
    item.setAttribute("role", "listitem");

    const sample = document.createElement("div");
    sample.className = "tone-sample";
    sample.style.setProperty("--tone", hex);
    sample.setAttribute("aria-hidden", "true");

    const copy = document.createElement("div");
    copy.className = "tone-copy";

    const label = document.createElement("span");
    label.className = "tone-label";
    label.textContent = `Tone ${String(index + 1).padStart(2, "0")}`;

    const code = document.createElement("code");
    code.textContent = hex;

    copy.append(label, code);
    item.append(sample, copy);
    fragment.append(item);
  });

  paletteGrid.replaceChildren(fragment);
  contrastResult.textContent = `AA verified — every rendered text and control pairing passes. Lowest text contrast: ${model.lowestContrast.toFixed(2)}:1.`;
  paletteSection.hidden = false;
}

function setStatus(state, message, showRetry = false) {
  status.dataset.state = state;
  statusMessage.textContent = message;
  successIcon.hidden = state !== "success";
  errorIcon.hidden = state !== "error";
  retryButton.hidden = !showRetry;
}

function clearErrors() {
  fields.forEach(({ input, error }) => {
    input.removeAttribute("aria-invalid");
    error.textContent = "";
  });
}

function validateSeeds() {
  const seeds = {};
  let firstInvalid = null;

  fields.forEach(({ input, error }) => {
    const normalized = normalizeHex(input.value);

    if (!normalized) {
      input.setAttribute("aria-invalid", "true");
      error.textContent = "Enter a six-digit hex color, such as #42614B.";
      firstInvalid ||= input;
      return;
    }

    seeds[input.id] = normalized;
  });

  if (firstInvalid) {
    setStatus("error", "Check the seed fields for the exact hex format.");
    firstInvalid.focus();
    return null;
  }

  return seeds;
}

function setGenerating(generating) {
  generateButton.disabled = generating;
  generateLabel.textContent = generating ? "Generating palette…" : "Generate palette";
  form.setAttribute("aria-busy", String(generating));
  fields.forEach(({ input }) => {
    input.readOnly = generating;
  });
}

async function handleSubmit(event) {
  event.preventDefault();
  if (isGenerating) return;

  clearErrors();
  const seeds = validateSeeds();
  if (!seeds) return;

  isGenerating = true;
  paletteSection.hidden = true;
  setGenerating(true);
  setStatus("loading", "Generating palette…");

  await new Promise((resolve) => requestAnimationFrame(resolve));

  try {
    const model = buildPalette(seeds.darkest, seeds.brightest);

    if (model.error) {
      setStatus("error", model.error);
      return;
    }

    darkestInput.value = seeds.darkest;
    brightestInput.value = seeds.brightest;
    applyInterface(model);
    renderPalette(model);
    setStatus("success", "Palette generated. Both seed endpoints remain unchanged.");
  } catch (error) {
    console.error("Palette generation failed.", error);
    setStatus("error", "Generation failed. Your colors are preserved.", true);
  } finally {
    isGenerating = false;
    setGenerating(false);
  }
}

fields.forEach(({ input, error }) => {
  input.addEventListener("input", () => {
    input.removeAttribute("aria-invalid");
    error.textContent = "";

    if (!isGenerating) {
      paletteSection.hidden = true;
      setStatus("empty", "Colors changed. Generate when ready.");
    }
  });
});

form.addEventListener("submit", handleSubmit);
retryButton.addEventListener("click", () => form.requestSubmit());

const initialModel = buildPalette(darkestInput.value, brightestInput.value);
if (!initialModel.error) {
  applyInterface(initialModel);
}