import {
  ACCOUNT_TYPES,
  ASSETS,
  DEFAULT_TARGETS,
  DEFAULT_TOLERANCE,
  DEFAULT_YEARS,
  type AssetMap,
  type Broker,
} from './constants'

export const STORAGE_KEY = 'allocation-v3:state'

export interface PortfolioState {
  brokers: Broker[]
  targets: AssetMap
  /** null = la base pilotée suit le patrimoine réel. */
  pilotedOverride: number | null
  tolerance: number
  simYears: number
  /** null = la simulation part du patrimoine réel. */
  simAmountOverride: number | null
  savedAt: string | null
  /** false tant que l'assistant de démarrage n'a pas été terminé. */
  onboarded: boolean
}

export const defaultState = (): PortfolioState => ({
  brokers: [],
  targets: { ...DEFAULT_TARGETS },
  pilotedOverride: null,
  tolerance: DEFAULT_TOLERANCE,
  simYears: DEFAULT_YEARS,
  simAmountOverride: null,
  savedAt: null,
  onboarded: false,
})

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

/** Migre les anciennes clés (Ester → Cash, LA → LIVRET) comme le faisait la V2. */
const migrateAssets = (raw: unknown): AssetMap | null => {
  if (!raw || typeof raw !== 'object') return null
  const a = { ...(raw as Record<string, unknown>) }
  if (!isNum(a.Cash) && isNum(a.Ester)) a.Cash = a.Ester
  delete a.Ester
  return ASSETS.every((k) => isNum(a[k])) ? (Object.fromEntries(ASSETS.map((k) => [k, a[k] as number])) as AssetMap) : null
}

const migrateBrokers = (raw: unknown): Broker[] | null => {
  if (!Array.isArray(raw)) return null
  const out: Broker[] = []
  for (const b of raw) {
    if (!b || typeof b !== 'object') return null
    const type = b.type === 'LA' ? 'LIVRET' : b.type
    const assets = migrateAssets(b.assets)
    if (!isNum(b.id) || typeof b.name !== 'string' || !ACCOUNT_TYPES.includes(type) || !assets) return null
    out.push({ id: b.id, name: b.name, type, assets })
  }
  return out
}

export const totalOf = (brokers: Broker[]) =>
  brokers.reduce((s, b) => s + ASSETS.reduce((t, a) => t + b.assets[a], 0), 0)

/**
 * Accepte un export V2 (brokerData / targets / pilotedValue / actionTolerance)
 * ou un export V3 (version: 3). Lève une erreur lisible si le fichier est invalide.
 */
export function parseImport(json: unknown): PortfolioState {
  if (!json || typeof json !== 'object') throw new Error('Fichier illisible : ce n’est pas un export de portefeuille.')
  const d = json as Record<string, unknown>
  const brokers = migrateBrokers(d.brokers ?? d.brokerData)
  const targets = migrateAssets(d.targets)
  if (!brokers) throw new Error('Import refusé : la liste des comptes est invalide.')
  if (!targets) throw new Error('Import refusé : les cibles d’allocation sont invalides.')

  const base = defaultState()
  let pilotedOverride: number | null = null
  if (d.version === 3) {
    pilotedOverride = isNum(d.pilotedOverride) ? d.pilotedOverride : null
  } else if (isNum(d.pilotedValue) && d.pilotedValue !== totalOf(brokers)) {
    pilotedOverride = d.pilotedValue
  }
  const tol = d.tolerance ?? d.actionTolerance
  return {
    ...base,
    brokers,
    targets,
    pilotedOverride,
    tolerance: isNum(tol) && tol >= 0 ? tol : DEFAULT_TOLERANCE,
    simYears: isNum(d.simYears) ? Math.min(30, Math.max(1, Math.round(d.simYears))) : DEFAULT_YEARS,
    simAmountOverride: isNum(d.simAmountOverride) ? d.simAmountOverride : null,
    onboarded: true,
  }
}

/** Lit un fichier d'export choisi par l'utilisateur (V2 ou V3). */
export async function importFile(file: File): Promise<PortfolioState> {
  let json: unknown
  try {
    json = JSON.parse(await file.text())
  } catch {
    throw new Error('Fichier illisible : JSON invalide.')
  }
  return parseImport(json)
}

export function loadState(): PortfolioState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState()
    const parsed = JSON.parse(raw)
    return {
      ...parseImport({ ...parsed, version: 3 }),
      savedAt: parsed.savedAt ?? null,
      // Les sauvegardes antérieures à l'assistant viennent d'un usage réel.
      onboarded: parsed.onboarded !== false,
    }
  } catch {
    return defaultState()
  }
}

export function saveState(state: PortfolioState): string | null {
  const savedAt = new Date().toISOString()
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, version: 3, savedAt }))
    return savedAt
  } catch {
    return null
  }
}

export const exportPayload = (state: PortfolioState) => ({
  version: 3,
  exportedAt: new Date().toISOString(),
  ...state,
  savedAt: undefined,
  onboarded: undefined,
})
