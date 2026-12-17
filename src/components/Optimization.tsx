import { ArrowRight } from 'lucide-react'
import type { Portfolio } from '../hooks/usePortfolio'
import { formatEur, formatSignedEur } from '../lib/format'
import { AssetName, Panel, balanceOf } from './ui'

export function Optimization({ portfolio, onEdit }: { portfolio: Portfolio; onEdit: () => void }) {
  const { rows, state, total, piloted } = portfolio
  const tol = state.tolerance
  const maxAbs = Math.max(1, ...rows.map((r) => Math.abs(r.diff)))
  const toBuy = rows.filter((r) => balanceOf(r.diff, tol) === 'under').reduce((s, r) => s - r.diff, 0)
  const toSell = rows.filter((r) => balanceOf(r.diff, tol) === 'over').reduce((s, r) => s + r.diff, 0)
  const contribution = piloted - total

  return (
    <Panel
      title="Plan d’action"
      description={
        <>
          Montants à déplacer pour rejoindre la cible appliquée à la base pilotée de {formatEur(piloted)}. Les écarts inférieurs
          à {formatEur(tol)} sont considérés comme équilibrés.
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

          <div className="table-scroll">
            <table className="plan-table">
              <thead>
                <tr>
                  <th scope="col">Classe</th>
                  <th scope="col" className="r">Réel</th>
                  <th scope="col" className="r">Cible</th>
                  <th scope="col" className="col-diverge">
                    <span className="diverge-scale">
                      <span>Renforcer</span>
                      <span>Alléger</span>
                    </span>
                  </th>
                  <th scope="col" className="r">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const status = balanceOf(r.diff, tol)
                  const w = (Math.abs(r.diff) / maxAbs) * 50
                  return (
                    <tr key={r.asset}>
                      <th scope="row">
                        <AssetName asset={r.asset} />
                      </th>
                      <td className="r num">{formatEur(r.current)}</td>
                      <td className="r num muted">{formatEur(r.target)}</td>
                      <td className="col-diverge">
                        <div className="diverge" aria-hidden="true">
                          <span className="diverge-axis" />
                          {r.diff !== 0 ? (
                            <span
                              className={`diverge-bar diverge-${status}`}
                              style={r.diff < 0 ? { right: '50%', width: `${w}%` } : { left: '50%', width: `${w}%` }}
                            />
                          ) : null}
                        </div>
                      </td>
                      <td className="r">
                        {status === 'ok' ? (
                          <span className="chip chip-ok">Équilibré</span>
                        ) : (
                          <span className={`action action-${status}`}>
                            <span className="action-verb">{status === 'under' ? 'Renforcer' : 'Alléger'}</span>
                            <span className="num">{formatEur(Math.abs(r.diff))}</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">Total</th>
                  <td className="r num">{formatEur(total)}</td>
                  <td className="r num muted">{formatEur(piloted)}</td>
                  <td />
                  <td className="r num">{formatSignedEur(total - piloted)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      )}
    </Panel>
  )
}
