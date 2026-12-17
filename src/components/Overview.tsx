import { ArrowRight, Wallet } from 'lucide-react'
import type { Portfolio } from '../hooks/usePortfolio'
import { ASSET_LABELS, RISK_GROUPS } from '../lib/constants'
import { formatEur, formatPoints, formatSignedEur } from '../lib/format'
import { AssetName, Panel, assetVar, balanceOf } from './ui'

function CompositionBar({ label, parts }: { label: string; parts: { key: string; pct: number; color: string; title: string }[] }) {
  return (
    <div className="composition-row">
      <span className="composition-label">{label}</span>
      <div className="composition-bar" role="img" aria-label={`${label} : ${parts.map((p) => p.title).join(', ')}`}>
        {parts
          .filter((p) => p.pct > 0)
          .map((p) => (
            <span key={p.key} style={{ flexGrow: p.pct, background: p.color }} title={p.title} />
          ))}
      </div>
    </div>
  )
}

export function Overview({ portfolio, onEdit, onPlan }: { portfolio: Portfolio; onEdit: () => void; onPlan: () => void }) {
  const { rows, total, piloted, state, totals } = portfolio

  if (total === 0) {
    return (
      <div className="empty">
        <Wallet size={28} aria-hidden="true" />
        <h2>Commencez par saisir vos montants</h2>
        <p>
          Renseignez la valeur de chaque classe d’actifs, compte par compte. La vue d’ensemble compare ensuite votre
          allocation réelle aux cibles ({rows.map((r) => `${ASSET_LABELS[r.asset]} ${r.targetPct} %`).join(', ')}).
        </p>
        <button type="button" className="btn btn-primary" onClick={onEdit}>
          Saisir mes montants <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    )
  }

  const offTarget = rows.filter((r) => balanceOf(r.diff, state.tolerance) !== 'ok')
  const maxPct = Math.max(50, ...rows.map((r) => Math.max(r.currentPct, r.targetPct)))

  return (
    <div className="grid-overview">
      <Panel
        title="Allocation réelle vs cible"
        description={`Part de chaque classe dans le patrimoine réel, comparée à la cible appliquée à la base pilotée (${formatEur(piloted)}).`}
        className="span-2"
      >
        <div className="composition">
          <CompositionBar
            label="Réel"
            parts={rows.map((r) => ({ key: r.asset, pct: r.currentPct, color: assetVar(r.asset), title: `${ASSET_LABELS[r.asset]} ${r.currentPct.toFixed(1)} %` }))}
          />
          <CompositionBar
            label="Cible"
            parts={rows.map((r) => ({ key: r.asset, pct: r.targetPct, color: assetVar(r.asset), title: `${ASSET_LABELS[r.asset]} ${r.targetPct} %` }))}
          />
        </div>

        <table className="alloc-table">
          <thead>
            <tr>
              <th scope="col">Classe</th>
              <th scope="col" className="col-bar">
                <span className="visually-hidden">Comparaison</span>
              </th>
              <th scope="col" className="r">Réel</th>
              <th scope="col" className="r">Cible</th>
              <th scope="col" className="r">Écart</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const status = balanceOf(r.diff, state.tolerance)
              return (
                <tr key={r.asset}>
                  <th scope="row">
                    <AssetName asset={r.asset} />
                  </th>
                  <td className="col-bar">
                    <div className="meter" aria-hidden="true">
                      <span className="meter-fill" style={{ width: `${(r.currentPct / maxPct) * 100}%`, background: assetVar(r.asset) }} />
                      <span className="meter-target" style={{ left: `${(r.targetPct / maxPct) * 100}%` }} />
                    </div>
                  </td>
                  <td className="r num">
                    {r.currentPct.toFixed(1)} %<span className="sub">{formatEur(r.current)}</span>
                  </td>
                  <td className="r num muted">{r.targetPct} %</td>
                  <td className={`r num delta delta-${status}`}>
                    {formatPoints(r.currentPct - r.targetPct)}
                    <span className="sub">{formatSignedEur(r.diff)}</span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <p className="legend-note">
          <span className="meter-target-legend" aria-hidden="true" /> repère de cible · écarts en € calculés sur la base pilotée, tolérance ±
          {formatEur(state.tolerance)}
        </p>
      </Panel>

      <div className="stack">
        <Panel title="Par profil de risque">
          <ul className="risk-list">
            {RISK_GROUPS.map((g) => {
              const current = g.assets.reduce((s, a) => s + totals[a], 0)
              const targetPct = g.assets.reduce((s, a) => s + (state.targets[a] || 0), 0)
              const currentPct = total > 0 ? (current / total) * 100 : 0
              const targetVal = (targetPct / 100) * piloted
              return (
                <li key={g.id} className="risk-item">
                  <div className="risk-head">
                    <span className="risk-label">{g.label}</span>
                    <span className="num risk-pct">
                      {currentPct.toFixed(1)} %<span className="muted"> / {targetPct} %</span>
                    </span>
                  </div>
                  <div className="risk-bar" aria-hidden="true">
                    {g.assets.map((a) => (
                      <span key={a} style={{ width: `${total > 0 ? (totals[a] / total) * 100 : 0}%`, background: assetVar(a) }} />
                    ))}
                    <span className="meter-target" style={{ left: `${targetPct}%` }} />
                  </div>
                  <p className="risk-foot num">
                    {formatEur(current)} <span className="muted">· objectif {formatEur(targetVal)}</span>
                  </p>
                  <p className="risk-hint">{g.hint}</p>
                </li>
              )
            })}
          </ul>
        </Panel>

        <div className={`callout ${offTarget.length ? 'callout-warn' : 'callout-ok'}`}>
          {offTarget.length ? (
            <>
              <p>
                <strong>
                  {offTarget.length} classe{offTarget.length > 1 ? 's' : ''} hors tolérance
                </strong>{' '}
                : {offTarget.map((r) => ASSET_LABELS[r.asset]).join(', ')}.
              </p>
              <button type="button" className="btn btn-quiet" onClick={onPlan}>
                Voir le plan d’action <ArrowRight size={16} aria-hidden="true" />
              </button>
            </>
          ) : (
            <p>
              <strong>Portefeuille équilibré.</strong> Chaque classe est à moins de {formatEur(state.tolerance)} de sa cible.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
