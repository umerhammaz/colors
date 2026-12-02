import {
  contrastRatio,
  hasCorrectLightnessOrder,
  interpolatePalette,
  MIN_TEXT_CONTRAST,
  parseHex
} from "./color.js";

const elements = {
  form: document.querySelector("#seed-form"),
  darkestInput: document.querySelector("#darkest-hex"),
  brightestInput: document.querySelector("#brightest-hex"),
  darkestPicker: document.querySelector("#darkest-picker"),
  brightestPicker: document.querySelector("#brightest-picker"),
  darkestError: document.querySelector("#darkest-error"),
  brightestError: document.querySelector("#brightest-error"),
  formStatus: document.querySelector("#form-status"),
  paletteSection: document.querySelector("#palette-section"),
  paletteGrid: document.querySelector("#palette-grid"),
  copyStatus: document.querySelector("#copy-status"),
  contrastResult: document.querySelector("#contrast-result")
};

const fontButtons = document.querySelectorAll(".font-option");

let hasGeneratedPalette = false;

function setFieldError(input, errorElement, message) {
  input.setAttribute("aria-invalid", String(Boolean(message)));
  errorElement.textContent = message;
}

function clearValidation() {
  setFieldError(elements.darkestInput, elements.darkestError, "");
  setFieldError(elements.brightestInput, elements.brightestError, "");
  elements.formStatus.textContent = "";
}

function updateTheme(darkestHex, brightestHex) {
  const root = document.documentElement;

  root.style.setProperty("--seed-dark", darkestHex);
  root.style.setProperty("--seed-bright", brightestHex);
}

function renderPalette(colors) {
  const fragment = document.createDocumentFragment();

  for (const hex of colors) {
    const item = document.createElement("div");
    item.className = "swatch-item";

    const swatch = document.createElement("button");
    swatch.type = "button";
    swatch.className = "swatch";
    swatch.style.backgroundColor = hex;
    swatch.dataset.color = hex;
    swatch.setAttribute("aria-label", `Copy color ${hex}`);

    const focusCue = document.createElement("span");
    focusCue.className = "focus-cue";
    focusCue.textContent = "Focus";
    focusCue.setAttribute("aria-hidden", "true");

    swatch.append(focusCue);

    const hexLabel = document.createElement("output");
    hexLabel.className = "swatch-hex";
    hexLabel.textContent = hex;

    item.append(swatch, hexLabel);
    fragment.append(item);
  }

  elements.paletteGrid.replaceChildren(fragment);
}

function generatePalette() {
  clearValidation();

  const darkest = parseHex(elements.darkestInput.value);
  const brightest = parseHex(elements.brightestInput.value);

  if (!darkest) {
    setFieldError(
      elements.darkestInput,
      elements.darkestError,
      "Enter a valid six-digit HEX color."
    );
    elements.formStatus.textContent = "Correct the darkest color.";
    elements.darkestInput.focus();
    return false;
  }

  if (!brightest) {
    setFieldError(
      elements.brightestInput,
      elements.brightestError,
      "Enter a valid six-digit HEX color."
    );
    elements.formStatus.textContent = "Correct the brightest color.";
    elements.brightestInput.focus();
    return false;
  }

  if (!hasCorrectLightnessOrder(darkest.hex, brightest.hex)) {
    setFieldError(
      elements.darkestInput,
      elements.darkestError,
      "This color is not perceptually darker than the brightest seed."
    );

    setFieldError(
      elements.brightestInput,
      elements.brightestError,
      "Choose a color with greater perceptual lightness."
    );

    elements.formStatus.textContent =
      "The darkest seed must have lower OKLab lightness.";
    return false;
  }

  const ratio = contrastRatio(darkest.hex, brightest.hex);

  if (ratio < MIN_TEXT_CONTRAST) {
    const message =
      `Seed contrast is ${ratio.toFixed(2)}:1. ` +
      "At least 4.5:1 is required for normal text.";

    setFieldError(elements.darkestInput, elements.darkestError, message);
    setFieldError(elements.brightestInput, elements.brightestError, message);
    elements.formStatus.textContent =
      "Choose a pair that meets WCAG AA contrast.";
    return false;
  }

  const colors = interpolatePalette(darkest.hex, brightest.hex);

  updateTheme(darkest.hex, brightest.hex);

  elements.darkestInput.value = darkest.hex;
  elements.brightestInput.value = brightest.hex;
  elements.darkestPicker.value = darkest.hex;
  elements.brightestPicker.value = brightest.hex;

  renderPalette(colors);

  elements.paletteSection.hidden = false;
  elements.copyStatus.textContent = "";

  const contrastLevel = ratio >= 7 ? "AAA" : "AA";

  elements.contrastResult.textContent =
    `WCAG ${contrastLevel} · ${ratio.toFixed(2)}:1`;

  elements.formStatus.textContent = "Palette generated. Contrast verified.";

  hasGeneratedPalette = true;

  return true;
}

elements.form.addEventListener("submit", event => {
  event.preventDefault();
  generatePalette();
});

function handleSeedEdit() {
  clearValidation();

  if (!hasGeneratedPalette) {
    return;
  }

  const darkest = parseHex(elements.darkestInput.value);
  const brightest = parseHex(elements.brightestInput.value);

  if (!darkest || !brightest) {
    elements.formStatus.textContent =
      "Previous valid palette retained while editing.";
    return;
  }

  generatePalette();
}

elements.darkestInput.addEventListener("input", handleSeedEdit);
elements.brightestInput.addEventListener("input", handleSeedEdit);

elements.darkestPicker.addEventListener("input", () => {
  elements.darkestInput.value = elements.darkestPicker.value.toUpperCase();
  handleSeedEdit();
});

elements.brightestPicker.addEventListener("input", () => {
  elements.brightestInput.value = elements.brightestPicker.value.toUpperCase();
  handleSeedEdit();
});

elements.paletteGrid.addEventListener("click", async event => {
  if (!(event.target instanceof Element)) {
    return;
  }

  const swatch = event.target.closest("button[data-color]");

  if (!swatch) {
    return;
  }

  const hex = swatch.dataset.color;

  try {
    if (!window.isSecureContext || !navigator.clipboard?.writeText) {
      throw new Error("Clipboard access unavailable.");
    }

    await navigator.clipboard.writeText(hex);
    elements.copyStatus.textContent = `Copied ${hex}.`;
  } catch {
    elements.copyStatus.textContent =
      `Clipboard unavailable. Select ${hex} below to copy it manually.`;
  }
});

function selectFont(font, selectedButton) {
  document.documentElement.dataset.font = font;

  for (const button of fontButtons) {
    const selected = button === selectedButton;
    button.setAttribute("aria-pressed", String(selected));
  }
}

for (const button of fontButtons) {
  button.addEventListener("click", () => {
    selectFont(button.dataset.font, button);
  });
}