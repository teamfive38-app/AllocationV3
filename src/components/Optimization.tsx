import { ArrowRight, Banknote, Coins, Euro, Gem, Globe, Landmark, ShieldCheck, Star, TrendingUp, type LucideIcon } from 'lucide-react'
import type { AllocationRow, Portfolio } from '../hooks/usePortfolio'
import { ASSET_LABELS, RISK_GROUPS, type Asset, type Broker } from '../lib/constants'
import { formatEur } from '../lib/format'
import { Panel, balanceOf, type Balance } from './ui'

const PILLAR_ICONS: Record<string, LucideIcon> = {
  risk: TrendingUp,
  defensive: ShieldCheck,
  alternative: Gem,
}

const ASSET_ICONS: Record<Asset, LucideIcon> = {
  'Action US': Star,
  'Action EU': Euro,
  'Action Emerging': Globe,
  'Metaux Or': Coins,
  Obligations: Landmark,
  Cash: Banknote,
}

const pct = (v: number) => `${v.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`
const share = (part: number, whole: number) => (whole > 0 ? (part / whole) * 100 : 0)
const signed = (v: number) => (v === 0 ? formatEur(0) : `${v > 0 ? '+' : '−'} ${formatEur(Math.abs(v))}`)
const list = (names: string[]) => (names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} et ${names[names.length - 1]}`)

interface Line {
  row: AllocationRow
  status: Balance
  /** Montant à acheter (+) ou vendre (−) ; 0 si dans la tolérance. */
  move: number
  after: number
}

/** Comptes qui détiennent la classe, du plus gros au plus petit. */
function holders(brokers: Broker[], asset: Asset) {
  const held = brokers.filter((b) => b.assets[asset] > 0).sort((a, b) => b.assets[asset] - a.assets[asset])
  if (held.length === 0) return 'Aucun compte'
  const shown = held.slice(0, 3).map((b) => `${b.name} ${formatEur(b.assets[asset])}`)
  return `Détenu : ${shown.join(' · ')}${held.length > 3 ? ` · +${held.length - 3}` : ''}`
}

function pillarNote(lines: Line[]) {
  const over = lines.filter((l) => l.status === 'over').map((l) => ASSET_LABELS[l.row.asset])
  const under = lines.filter((l) => l.status === 'under').map((l) => ASSET_LABELS[l.row.asset])
  if (over.length && under.length) return `Arbitrage interne : alléger ${list(over)} pour renforcer ${list(under)}.`
  if (under.length) return `À renforcer avec l’apport ou l’excédent des autres piliers.`
  if (over.length) return `Excédent à réallouer vers les autres piliers.`
  return 'Pilier à l’équilibre : aucune opération.'
}

export function Optimization({ portfolio, onEdit }: { portfolio: Portfolio; onEdit: () => void }) {
  const { rows, state, total, piloted } = portfolio
  const tol = state.tolerance

  const lines: Line[] = rows.map((row) => {
    const status = balanceOf(row.diff, tol)
    const move = status === 'ok' ? 0 : -row.diff
    return { row, status, move, after: row.current + move }
  })
  const byAsset = Object.fromEntries(lines.map((l) => [l.row.asset, l])) as Record<Asset, Line>
  const totalAfter = lines.reduce((s, l) => s + l.after, 0)
  const toBuy = lines.reduce((s, l) => s + Math.max(0, l.move), 0)
  const toSell = lines.reduce((s, l) => s + Math.max(0, -l.move), 0)
  const contribution = piloted - total

  return (
    <Panel
      title="Plan d’action"
      description={
        <>
          Arbitrages pour rejoindre la cible appliquée à la base pilotée de {formatEur(piloted)}, pilier par pilier. Les écarts
          inférieurs à {formatEur(tol)} sont considérés comme équilibrés.
        </>
      }
    >
      {total === 0 ? (
        <div className="inline-empty">
          <p>Aucun montant saisi : le plan d’action apparaîtra dès que le portefeuille sera renseigné.</p>
          <button type="button" className="btn btn-quiet" onClick={onEdit}>
            Saisir mes montants <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      ) : (
        <>
          <dl className="plan-summary">
            <div>
              <dt>À renforcer</dt>
              <dd className="num tone-under">{formatEur(toBuy)}</dd>
            </div>
            <div>
              <dt>À alléger</dt>
              <dd className="num tone-over">{formatEur(toSell)}</dd>
            </div>
            <div>
              <dt>{contribution >= 0 ? 'Apport prévu' : 'Retrait prévu'}</dt>
              <dd className="num">{formatEur(Math.abs(contribution))}</dd>
            </div>
          </dl>

          <div className="pillars">
            {RISK_GROUPS.map((g) => {
              const gl = g.assets.map((a) => byAsset[a])
              const Icon = PILLAR_ICONS[g.id] ?? TrendingUp
              const targetPct = g.assets.reduce((s, a) => s + (state.targets[a] || 0), 0)
              const held = gl.reduce((s, l) => s + l.row.current, 0)
              const after = gl.reduce((s, l) => s + l.after, 0)
              const net = gl.reduce((s, l) => s + l.move, 0)
              return (
                <article key={g.id} className={`pillar pillar-${g.id}`} aria-labelledby={`pillar-${g.id}`}>
                  <header className="pillar-head">
                    <Icon size={22} aria-hidden="true" />
                    <p className="pillar-target num">{targetPct.toLocaleString('fr-FR')} %</p>
                    <h3 id={`pillar-${g.id}`}>{g.label}</h3>
                    <p className="pillar-hint">{g.hint}</p>
                  </header>

                  <dl className="pillar-stats">
                    <div>
                      <dt>Actuel</dt>
                      <dd className="num">{pct(share(held, total))}</dd>
                    </div>
                    <div>
                      <dt>Après arbitrage</dt>
                      <dd className="num">{pct(share(after, totalAfter))}</dd>
                    </div>
                    <div>
                      <dt>Détenu</dt>
                      <dd className="num">{formatEur(held)}</dd>
                    </div>
                    <div>
                      <dt>{net < 0 ? 'À dégager' : 'À investir'}</dt>
                      <dd className={`num pillar-net ${net > 0 ? 'is-in' : net < 0 ? 'is-out' : ''}`}>{signed(net)}</dd>
                    </div>
                  </dl>

                  <ul className="pillar-lines">
                    {gl.map((l) => {
                      const AIcon = ASSET_ICONS[l.row.asset]
                      const now = share(l.row.current, held)
                      const next = share(l.after, after)
                      const goal = share(state.targets[l.row.asset] || 0, targetPct)
                      return (
                        <li key={l.row.asset} className={`pline is-${l.status}`}>
                          <span className="pline-icon" aria-hidden="true">
                            <AIcon size={16} />
                          </span>
                          <div className="pline-body">
                            <div className="pline-head">
                              <span className="pline-name">{ASSET_LABELS[l.row.asset]}</span>
                              {l.status === 'ok' ? (
                                <span className="pline-move is-ok">équilibré</span>
                              ) : (
                                <span className={`pline-move is-${l.status}`}>
                                  <span className="visually-hidden">{l.status === 'under' ? 'Renforcer de ' : 'Alléger de '}</span>
                                  {signed(l.move)}
                                </span>
                              )}
                            </div>
                            <div className="pline-bar" aria-hidden="true">
                              <span className="pline-fill" style={{ width: `${Math.min(100, now)}%` }} />
                              <span className="pline-target" style={{ left: `${Math.min(100, goal)}%` }} />
                            </div>
                            <p className="pline-figures num">
                              <span>{formatEur(l.row.current)}</span> · <span>{pct(now)} → {pct(next)}</span> · <span>cible {pct(goal)}</span>
                            </p>
                            <p className="pline-note">{holders(state.brokers, l.row.asset)}</p>
                          </div>
                        </li>
                      )
                    })}
                  </ul>

                  <p className="pillar-foot">{pillarNote(gl)}</p>
                </article>
              )
            })}
          </div>

          <p className="legend-note">
            Les pourcentages des lignes sont exprimés au sein du pilier : part actuelle → part après arbitrage · cible. Le trait vertical
            marque la cible.
          </p>
        </>
      )}
    </Panel>
  )
}
