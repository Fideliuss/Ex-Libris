// Nombres à la française, sans zéros inutiles après la virgule.
export function formatNumber(value, digits = 0) {
  return value.toLocaleString('fr-FR', { maximumFractionDigits: digits })
}

export function plural(count, word) {
  return `${formatNumber(count)} ${word}${count > 1 ? 's' : ''}`
}
