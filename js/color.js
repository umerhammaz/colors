const HEX_CHANNEL_WIDTH = 2;
const HEX_RED_START = 1;
const HEX_GREEN_START = HEX_RED_START + HEX_CHANNEL_WIDTH;
const HEX_BLUE_START = HEX_GREEN_START + HEX_CHANNEL_WIDTH;

const MAX_CHANNEL = 255;
const MIN_CHANNEL = 0;
const LINEAR_RGB_MAX = 1;

const PALETTE_SIZE = 7;
const LAST_PALETTE_INDEX = PALETTE_SIZE - 1;

const MIN_TEXT_CONTRAST = 4.5;
const AAA_TEXT_CONTRAST = 7;

const SRGB_TO_LINEAR_THRESHOLD = 0.04045;
const LINEAR_TO_SRGB_THRESHOLD = 0.0031308;

const SRGB_LINEAR_SLOPE = 12.92;
const SRGB_GAMMA = 2.4;
const SRGB_GAMMA_SCALE = 1.055;
const SRGB_GAMMA_OFFSET = 0.055;

const GAMUT_EPSILON = 1e-7;
const GAMUT_SEARCH_STEPS = 24;

const LUMINANCE_OFFSET = 0.05;

const RELATIVE_LUMINANCE = {
  red: 0.2126,
  green: 0.7152,
  blue: 0.0722
};

const LINEAR_SRGB_TO_LMS = {
  l: { red: 0.4122214708, green: 0.5363325363, blue: 0.0514459929 },
  m: { red: 0.2119034982, green: 0.6806995451, blue: 0.1073969566 },
  s: { red: 0.0883024619, green: 0.2817188376, blue: 0.6299787005 }
};

const LMS_TO_OKLAB = {
  lightness: { l: 0.2104542553, m: 0.7936177850, s: -0.0040720468 },
  a: { l: 1.9779984951, m: -2.4285922050, s: 0.4505937099 },
  b: { l: 0.0259040371, m: 0.7827717662, s: -0.8086757660 }
};

const OKLAB_TO_LMS = {
  l: { lightness: 1, a: 0.3963377774, b: 0.2158037573 },
  m: { lightness: 1, a: -0.1055613458, b: -0.0638541728 },
  s: { lightness: 1, a: -0.0894841775, b: -1.2914855480 }
};

const LMS_TO_LINEAR_SRGB = {
  red: { l: 4.0767416621, m: -3.3077115913, s: 0.2309699292 },
  green: { l: -1.2684380046, m: 2.6097574011, s: -0.3413193965 },
  blue: { l: -0.0041960863, m: -0.7034186147, s: 1.7076147010 }
};

const HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;

export { MIN_TEXT_CONTRAST };

export function parseHex(value) {
  if (typeof value !== "string" || !HEX_PATTERN.test(value)) {
    return null;
  }

  return {
    hex: value.toUpperCase(),
    red: Number.parseInt(value.slice(HEX_RED_START, HEX_GREEN_START), 16),
    green: Number.parseInt(value.slice(HEX_GREEN_START, HEX_BLUE_START), 16),
    blue: Number.parseInt(value.slice(HEX_BLUE_START), 16)
  };
}

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

function srgbToLinear(channel) {
  const normalized = channel / MAX_CHANNEL;

  if (normalized <= SRGB_TO_LINEAR_THRESHOLD) {
    return normalized / SRGB_LINEAR_SLOPE;
  }

  return Math.pow(
    (normalized + SRGB_GAMMA_OFFSET) / SRGB_GAMMA_SCALE,
    SRGB_GAMMA
  );
}

function linearToSrgb(channel) {
  if (channel <= LINEAR_TO_SRGB_THRESHOLD) {
    return SRGB_LINEAR_SLOPE * channel;
  }

  return (
    SRGB_GAMMA_SCALE * Math.pow(channel, 1 / SRGB_GAMMA) -
    SRGB_GAMMA_OFFSET
  );
}

function rgbToOklab(color) {
  const red = srgbToLinear(color.red);
  const green = srgbToLinear(color.green);
  const blue = srgbToLinear(color.blue);

  const l = Math.cbrt(
    LINEAR_SRGB_TO_LMS.l.red * red +
    LINEAR_SRGB_TO_LMS.l.green * green +
    LINEAR_SRGB_TO_LMS.l.blue * blue
  );

  const m = Math.cbrt(
    LINEAR_SRGB_TO_LMS.m.red * red +
    LINEAR_SRGB_TO_LMS.m.green * green +
    LINEAR_SRGB_TO_LMS.m.blue * blue
  );

  const s = Math.cbrt(
    LINEAR_SRGB_TO_LMS.s.red * red +
    LINEAR_SRGB_TO_LMS.s.green * green +
    LINEAR_SRGB_TO_LMS.s.blue * blue
  );

  return {
    L:
      LMS_TO_OKLAB.lightness.l * l +
      LMS_TO_OKLAB.lightness.m * m +
      LMS_TO_OKLAB.lightness.s * s,
    a:
      LMS_TO_OKLAB.a.l * l +
      LMS_TO_OKLAB.a.m * m +
      LMS_TO_OKLAB.a.s * s,
    b:
      LMS_TO_OKLAB.b.l * l +
      LMS_TO_OKLAB.b.m * m +
      LMS_TO_OKLAB.b.s * s
  };
}

function oklabToLinearRgb(lab) {
  const lRoot =
    OKLAB_TO_LMS.l.lightness * lab.L +
    OKLAB_TO_LMS.l.a * lab.a +
    OKLAB_TO_LMS.l.b * lab.b;

  const mRoot =
    OKLAB_TO_LMS.m.lightness * lab.L +
    OKLAB_TO_LMS.m.a * lab.a +
    OKLAB_TO_LMS.m.b * lab.b;

  const sRoot =
    OKLAB_TO_LMS.s.lightness * lab.L +
    OKLAB_TO_LMS.s.a * lab.a +
    OKLAB_TO_LMS.s.b * lab.b;

  const l = lRoot * lRoot * lRoot;
  const m = mRoot * mRoot * mRoot;
  const s = sRoot * sRoot * sRoot;

  return {
    red:
      LMS_TO_LINEAR_SRGB.red.l * l +
      LMS_TO_LINEAR_SRGB.red.m * m +
      LMS_TO_LINEAR_SRGB.red.s * s,
    green:
      LMS_TO_LINEAR_SRGB.green.l * l +
      LMS_TO_LINEAR_SRGB.green.m * m +
      LMS_TO_LINEAR_SRGB.green.s * s,
    blue:
      LMS_TO_LINEAR_SRGB.blue.l * l +
      LMS_TO_LINEAR_SRGB.blue.m * m +
      LMS_TO_LINEAR_SRGB.blue.s * s
  };
}

function isInSrgbGamut(color) {
  return Object.values(color).every(
    channel =>
      channel >= MIN_CHANNEL - GAMUT_EPSILON &&
      channel <= LINEAR_RGB_MAX + GAMUT_EPSILON
  );
}

function clampLinearRgb(color) {
  return {
    red: clamp(color.red, MIN_CHANNEL, LINEAR_RGB_MAX),
    green: clamp(color.green, MIN_CHANNEL, LINEAR_RGB_MAX),
    blue: clamp(color.blue, MIN_CHANNEL, LINEAR_RGB_MAX)
  };
}

function mapToSrgbGamut(lab) {
  const direct = oklabToLinearRgb(lab);

  if (isInSrgbGamut(direct)) {
    return clampLinearRgb(direct);
  }

  const chroma = Math.hypot(lab.a, lab.b);

  if (chroma <= GAMUT_EPSILON) {
    return clampLinearRgb(direct);
  }

  const directionA = lab.a / chroma;
  const directionB = lab.b / chroma;

  let lowerChroma = MIN_CHANNEL;
  let upperChroma = chroma;

  let best = oklabToLinearRgb({
    L: lab.L,
    a: MIN_CHANNEL,
    b: MIN_CHANNEL
  });

  for (let step = 0; step < GAMUT_SEARCH_STEPS; step += 1) {
    const candidateChroma = (lowerChroma + upperChroma) / 2;

    const candidate = oklabToLinearRgb({
      L: lab.L,
      a: directionA * candidateChroma,
      b: directionB * candidateChroma
    });

    if (isInSrgbGamut(candidate)) {
      lowerChroma = candidateChroma;
      best = candidate;
    } else {
      upperChroma = candidateChroma;
    }
  }

  return clampLinearRgb(best);
}

function linearRgbToHex(color) {
  const toHex = channel =>
    Math.round(clamp(linearToSrgb(channel), MIN_CHANNEL, LINEAR_RGB_MAX) * MAX_CHANNEL)
      .toString(16)
      .padStart(HEX_CHANNEL_WIDTH, "0")
      .toUpperCase();

  return `#${toHex(color.red)}${toHex(color.green)}${toHex(color.blue)}`;
}

export function hasCorrectLightnessOrder(darkestHex, brightestHex) {
  const darkest = parseHex(darkestHex);
  const brightest = parseHex(brightestHex);

  if (!darkest || !brightest) {
    return false;
  }

  return rgbToOklab(darkest).L < rgbToOklab(brightest).L;
}

function relativeLuminance(color) {
  return (
    RELATIVE_LUMINANCE.red * srgbToLinear(color.red) +
    RELATIVE_LUMINANCE.green * srgbToLinear(color.green) +
    RELATIVE_LUMINANCE.blue * srgbToLinear(color.blue)
  );
}

export function contrastRatio(firstHex, secondHex) {
  const first = parseHex(firstHex);
  const second = parseHex(secondHex);

  if (!first || !second) {
    throw new TypeError("Contrast calculation requires valid HEX colors.");
  }

  const firstLuminance = relativeLuminance(first);
  const secondLuminance = relativeLuminance(second);

  const lighter = Math.max(firstLuminance, secondLuminance);
  const darker = Math.min(firstLuminance, secondLuminance);

  return (
    (lighter + LUMINANCE_OFFSET) /
    (darker + LUMINANCE_OFFSET)
  );
}

export function interpolatePalette(darkestHex, brightestHex) {
  const darkest = parseHex(darkestHex);
  const brightest = parseHex(brightestHex);

  if (!darkest || !brightest) {
    throw new TypeError("Palette generation requires valid HEX colors.");
  }

  const darkestLab = rgbToOklab(darkest);
  const brightestLab = rgbToOklab(brightest);

  return Array.from({ length: PALETTE_SIZE }, (_, index) => {
    if (index === 0) {
      return darkest.hex;
    }

    if (index === LAST_PALETTE_INDEX) {
      return brightest.hex;
    }

    const progress = index / LAST_PALETTE_INDEX;

    const interpolated = {
      L: darkestLab.L + (brightestLab.L - darkestLab.L) * progress,
      a: darkestLab.a + (brightestLab.a - darkestLab.a) * progress,
      b: darkestLab.b + (brightestLab.b - darkestLab.b) * progress
    };

    return linearRgbToHex(mapToSrgbGamut(interpolated));
  });
}