const eur = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
const int = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })
const pct = new Intl.NumberFormat('fr-FR', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 })
const compact = new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 })

export const formatEur = (v: number) => eur.format(Math.round(v))
export const formatInt = (v: number) => int.format(Math.round(v))
export const formatPct = (ratio: number) => pct.format(ratio)
export const formatCompactEur = (v: number) => `${compact.format(v)} €`
export const formatSignedEur = (v: number) => (v > 0 ? '+' : v < 0 ? '−' : '') + eur.format(Math.abs(Math.round(v)))
export const formatPoints = (v: number) =>
  `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} pt`

/** Lit un montant saisi librement ("12 500", "12500,50") et renvoie un entier positif. */
export const parseAmount = (raw: string) => {
  const cleaned = raw.replace(/[\s  €]/g, '').replace(',', '.')
  if (cleaned === '') return 0
  const n = Number.parseFloat(cleaned)
  return Number.isFinite(n) ? Math.max(0, Math.min(99_999_999, Math.round(n))) : 0
}

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
