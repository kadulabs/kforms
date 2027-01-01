/** `1.500`, `1 500` or `1.234.567,8`. */
const withThousands = /^(-?[1-9]\d{0,2}(?:([.\s])\d{3}(?:\2\d{3})*))(?:,(\d+))?$/

/** The decimals go after a comma or a dot. What is neither of these things stays as it is, to say that it is not a number. */
export function typedNumber(value: unknown, decimals = 0): unknown {
  if (typeof value !== 'string') return value
  const text = value.trim()
  // Where three decimals are accepted, somebody can write `1.125` and mean it.
  const canBeDecimals = decimals > 2 && /^-?\d+\.\d{3}$/.test(text)
  const [, whole, , part = '0'] = (canBeDecimals ? null : withThousands.exec(text)) ?? []
  if (whole) return Number(`${whole.replaceAll(/[.\s]/g, '')}.${part}`)
  return /^-?\d+([.,]\d+)?$/.test(text) ? Number(text.replace(',', '.')) : text
}

/** Somebody can write it also, although it is already there. */
export function withoutUnit(value: unknown, unit = ''): unknown {
  if (typeof value !== 'string' || !unit) return value
  const text = value.trim()
  return text.toLowerCase().endsWith(unit.toLowerCase()) ? text.slice(0, -unit.length) : value
}
