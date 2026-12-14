export const TOKEN_DECIMALS = 6

export function formatMicroUnits(raw, decimals = TOKEN_DECIMALS) {
  if (raw === '' || raw === null || raw === undefined) return '—'
  try {
    const value = BigInt(raw)
    const scale = 10n ** BigInt(decimals)
    const whole = value / scale
    const frac = (value % scale).toString().padStart(decimals, '0').replace(/0+$/, '')
    const formattedWhole = whole.toLocaleString('en-US')
    return frac ? `${formattedWhole}.${frac}` : formattedWhole
  } catch {
    return String(raw)
  }
}

export function parsePositiveUint(input) {
  const trimmed = String(input ?? '').trim()
  if (!/^\d+$/.test(trimmed)) return null
  const val = BigInt(trimmed)
  return val > 0n ? val : null
}

export function isValidStacksAddress(address) {
  const trimmed = String(address ?? '').trim()
  return /^S[TPM][0-9A-Z]{20,45}$/.test(trimmed)
}
