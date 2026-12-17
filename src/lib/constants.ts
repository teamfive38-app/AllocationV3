export const ASSETS = [
  'Action US',
  'Action EU',
  'Action Emerging',
  'Metaux Or',
  'Obligations',
  'Cash',
] as const

export type Asset = (typeof ASSETS)[number]
export type AssetMap = Record<Asset, number>

/** Libellés affichés (les clés internes restent celles de la V2 pour la compatibilité d'import). */
export const ASSET_LABELS: Record<Asset, string> = {
  'Action US': 'Actions US',
  'Action EU': 'Actions Europe',
  'Action Emerging': 'Actions émergentes',
  'Metaux Or': 'Or',
  Obligations: 'Obligations',
  Cash: 'Cash',
}

export const ACCOUNT_TYPES = ['CTO', 'PEA', 'PEE', 'PER', 'AV', 'LIVRET', 'Autre'] as const
export type AccountType = (typeof ACCOUNT_TYPES)[number]

export interface Broker {
  id: number
  name: string
  type: AccountType
  assets: AssetMap
}

export const emptyAssets = (): AssetMap =>
  Object.fromEntries(ASSETS.map((a) => [a, 0])) as AssetMap

const broker = (id: number, name: string, type: AccountType): Broker => ({
  id,
  name,
  type,
  assets: emptyAssets(),
})

export const DEFAULT_BROKERS: Broker[] = [
  broker(1, 'Scalable', 'CTO'),
  broker(2, 'CM PEA', 'PEA'),
  broker(3, 'PER', 'PER'),
  broker(4, 'Livret Retraite', 'LIVRET'),
  broker(5, 'Assurance Vie CM', 'AV'),
  broker(6, 'Assurance Vie (Autre)', 'AV'),
  broker(7, 'PEE SG BD', 'PEE'),
  broker(8, 'PEE SG Patheon', 'PEE'),
  broker(9, 'Boursorama', 'CTO'),
]

export const DEFAULT_TARGETS: AssetMap = {
  'Action US': 35,
  'Action EU': 15,
  'Action Emerging': 15,
  'Metaux Or': 15,
  Obligations: 10,
  Cash: 10,
}

export const DEFAULT_TOLERANCE = 100
export const DEFAULT_YEARS = 5
export const SIMULATIONS = 2500
export const SEED = 42
export const JUSTETF_CHECKED_ON = '2026-07-06'

export const RISK_GROUPS: { id: string; label: string; hint: string; assets: Asset[] }[] = [
  { id: 'risk', label: 'Actions', hint: 'Moteur de croissance, volatil', assets: ['Action US', 'Action EU', 'Action Emerging'] },
  { id: 'defensive', label: 'Défensif', hint: 'Cash et obligations', assets: ['Cash', 'Obligations'] },
  { id: 'alternative', label: 'Alternatif', hint: 'Or physique', assets: ['Metaux Or'] },
]

export interface Proxy {
  assetType: Asset
  proxyName: string
  isin: string
  totalReturn5y: number
  annualizedVolatility5y: number
  url: string
}

export const PROXIES: Proxy[] = [
  { assetType: 'Action US', proxyName: 'iShares Core S&P 500 UCITS ETF USD (Acc)', isin: 'IE00B5BMR087', totalReturn5y: 0.8865, annualizedVolatility5y: 0.175, url: 'https://www.justetf.com/en/etf-profile.html?isin=IE00B5BMR087' },
  { assetType: 'Action EU', proxyName: 'iShares STOXX Europe 600 UCITS ETF (DE)', isin: 'DE0002635307', totalReturn5y: 0.623, annualizedVolatility5y: 0.139, url: 'https://www.justetf.com/en/etf-profile.html?isin=DE0002635307' },
  { assetType: 'Action Emerging', proxyName: 'iShares Core MSCI Emerging Markets IMI UCITS ETF (Acc)', isin: 'IE00BKM4GZ66', totalReturn5y: 0.4552, annualizedVolatility5y: 0.1552, url: 'https://www.justetf.com/en/etf-profile.html?isin=IE00BKM4GZ66' },
  { assetType: 'Metaux Or', proxyName: 'iShares Physical Gold ETC', isin: 'IE00B4ND3602', totalReturn5y: 1.3624, annualizedVolatility5y: 0.1706, url: 'https://www.justetf.com/en/etf-profile.html?isin=IE00B4ND3602' },
  { assetType: 'Obligations', proxyName: 'iShares EUR Aggregate Bond ESG SRI UCITS ETF EUR (Dist)', isin: 'IE00B3DKXQ41', totalReturn5y: -0.0885, annualizedVolatility5y: 0.0536, url: 'https://www.justetf.com/en/etf-profile.html?isin=IE00B3DKXQ41' },
  { assetType: 'Cash', proxyName: 'Xtrackers II EUR Overnight Rate Swap UCITS ETF 1C', isin: 'LU0290358497', totalReturn5y: 0.1037, annualizedVolatility5y: 0.0015, url: 'https://www.justetf.com/en/etf-profile.html?isin=LU0290358497' },
]

/** Hypothèse de modèle interne (identique à la V2). Ordre = ASSETS. */
export const CORRELATION: number[][] = [
  [1, 0.85, 0.75, 0.1, 0.2, 0],
  [0.85, 1, 0.75, 0.1, 0.25, 0],
  [0.75, 0.75, 1, 0.2, 0.2, 0],
  [0.1, 0.1, 0.2, 1, 0.3, 0],
  [0.2, 0.25, 0.2, 0.3, 1, 0.1],
  [0, 0, 0, 0, 0.1, 1],
]
