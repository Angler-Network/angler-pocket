const RGB = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/
const HEX = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i

/** Skia reads comma-separated rgba(); the theme variables are space-separated rgb(), so rebuild them with an alpha. */
export function withAlpha(color: string, alpha: number): string {
  const rgb = RGB.exec(color)
  if (rgb) return `rgba(${rgb[1]}, ${rgb[2]}, ${rgb[3]}, ${alpha})`
  const hex = HEX.exec(color)
  if (hex)
    return `rgba(${parseInt(hex[1] ?? '0', 16)}, ${parseInt(hex[2] ?? '0', 16)}, ${parseInt(hex[3] ?? '0', 16)}, ${alpha})`
  return color
}
