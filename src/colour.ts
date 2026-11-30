export const clamp = (n: number, min = 0, max = 255) =>
  Math.max(min, Math.min(max, Math.round(n)))

export function hexToRgb(hex: string) {
  const h = hex.replace("#", "")
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  }
}

export function rgbToHex(r: number, g: number, b: number) {
  return (
    "#" +
    [r, g, b]
      .map((v) => clamp(v).toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  )
}

type HSL = { h: number; s: number; l: number }

function rgbToHsl(hex: string): HSL {
  const { r, g, b } = hexToRgb(hex)
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const delta = max - min
  let h = 0
  let s = 0
  const l = (max + min) / 2

  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1))
    if (max === rn) h = 60 * (((gn - bn) / delta) % 6)
    else if (max === gn) h = 60 * ((bn - rn) / delta + 2)
    else h = 60 * ((rn - gn) / delta + 4)
  }

  return { h: (h + 360) % 360, s, l }
}

function hslToHex(h: number, s: number, l: number) {
  const hue = ((h % 360) + 360) % 360
  const sat = Math.max(0, Math.min(1, s))
  const light = Math.max(0.06, Math.min(0.94, l))
  const c = (1 - Math.abs(2 * light - 1)) * sat
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1))
  const m = light - c / 2
  let rgb: [number, number, number]

  if (hue < 60) rgb = [c, x, 0]
  else if (hue < 120) rgb = [x, c, 0]
  else if (hue < 180) rgb = [0, c, x]
  else if (hue < 240) rgb = [0, x, c]
  else if (hue < 300) rgb = [x, 0, c]
  else rgb = [c, 0, x]

  return rgbToHex(
    (rgb[0] + m) * 255,
    (rgb[1] + m) * 255,
    (rgb[2] + m) * 255
  )
}

export function rotateHue(hex: string, deg: number) {
  const { h, s, l } = rgbToHsl(hex)
  return hslToHex(h + deg, s, l)
}

export function makePalette(seed: string, mode: string, count = 5) {
  const base = rgbToHsl(seed)
  const angleSets: Record<string, number[]> = {
    Analogous: [-42, -21, 0, 21, 42],
    Complementary: [0, 180, 180, 0, 180],
    "Split complementary": [0, 150, 210, 0, 150],
    Triadic: [0, 120, 240, 120, 240],
    Monochromatic: [0, 0, 0, 0, 0],
    "Balanced exploration": [0, 28, 180, 208, 330],
  }

  const angles = angleSets[mode] || angleSets["Balanced exploration"]
  // These variations keep the intended colour relationship while giving
  // repeated hue positions distinct tonal roles instead of duplicate swatches.
  const lightness = [base.l, base.l * 0.72, base.l + (1 - base.l) * 0.58, base.l * 0.88 + 0.08, base.l * 0.58 + 0.2]
  const saturation = [base.s, base.s * 0.88, Math.min(1, base.s * 1.08), base.s * 0.68, Math.min(1, base.s * 0.82 + 0.08)]

  const result: string[] = []
  for (let i = 0; i < count; i++) {
    const angle = angles[i % angles.length]
    let l: number
    let s: number

    if (mode === "Monochromatic") {
      // A true monochromatic scale: one hue, five clearly separated tones.
      const monoStops = [0.22, 0.36, 0.50, 0.66, 0.82]
      l = monoStops[i % monoStops.length]
      s = Math.max(0.12, base.s)
    } else {
      l = lightness[i % lightness.length]
      s = saturation[i % saturation.length]
    }

    let colour = hslToHex(base.h + angle, s, l)

    // Guard against rounding collisions, especially with very pale,
    // very dark or low-saturation starting colours.
    let attempt = 0
    while (result.includes(colour) && attempt < 12) {
      attempt++
      const adjustedLightness = Math.max(
        0.08,
        Math.min(0.92, l + (attempt % 2 ? 1 : -1) * 0.035 * Math.ceil(attempt / 2))
      )
      const adjustedHue = base.h + angle + (mode === "Monochromatic" ? 0 : attempt * 2.5)
      colour = hslToHex(adjustedHue, Math.max(0.12, s), adjustedLightness)
    }
    result.push(colour)
  }

  return result
}

export function extractColours(canvas: HTMLCanvasElement, count = 6) {
  const ctx = canvas.getContext("2d")
  if (!ctx) return []
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const buckets = new Map<string, number>()

  for (let i = 0; i < data.length; i += 16) {
    if (data[i + 3] < 180) continue
    const r = Math.round(data[i] / 32) * 32
    const g = Math.round(data[i + 1] / 32) * 32
    const b = Math.round(data[i + 2] / 32) * 32
    const key = rgbToHex(r, g, b)
    buckets.set(key, (buckets.get(key) || 0) + 1)
  }

  return [...buckets.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, count)
    .map((x) => x[0])
}
