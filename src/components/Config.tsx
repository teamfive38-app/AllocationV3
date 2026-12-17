import { useState } from 'react'
import { CircleCheck, RotateCcw, TriangleAlert } from 'lucide-react'
import type { Portfolio } from '../hooks/usePortfolio'
import { ASSETS } from '../lib/constants'
import { formatEur } from '../lib/format'
import { AmountInput, AssetName, Panel } from './ui'

export function Config({ portfolio }: { portfolio: Portfolio }) {
  const { state, total, piloted, targetSum, update, setTarget, resetAll } = portfolio
  const [confirmReset, setConfirmReset] = useState(false)
  const balanced = Math.abs(targetSum - 100) < 1e-9

  return (
    <div className="grid-config">
      <div className="stack">
      <Panel title="Base de calcul" description="Montant sur lequel les cibles sont appliquées. Par défaut, il suit le patrimoine réel.">
        <div className="field">
          <label htmlFor="piloted">Base pilotée</label>
          <div className="field-row">
            <AmountInput
              id="piloted"
              className="amount-lg"
              value={piloted}
              label="Base pilotée en euros"
              onChange={(v) => update({ pilotedOverride: v })}
            />
            <button
              type="button"
              className="btn btn-quiet"
              disabled={state.pilotedOverride === null}
              onClick={() => update({ pilotedOverride: null })}
            >
              <RotateCcw size={16} aria-hidden="true" /> Suivre le réel
            </button>
          </div>
          <p className="field-help">
            {state.pilotedOverride === null
              ? 'Synchronisée avec le patrimoine réel.'
              : `Ajustée manuellement (réel : ${formatEur(total)}). Utile pour préparer un apport ou un retrait.`}
          </p>
        </div>

        <div className="field">
          <label htmlFor="tolerance">Seuil d’équilibre</label>
          <AmountInput id="tolerance" className="amount-lg" value={state.tolerance} label="Seuil d’équilibre en euros" onChange={(v) => update({ tolerance: v })} />
          <p className="field-help">En dessous de cet écart, une classe est considérée comme équilibrée dans le plan d’action.</p>
        </div>
      </Panel>

      <Panel title="Données" description="Les données restent dans ce navigateur. Exportez-les depuis l’onglet Portefeuille pour les sauvegarder ailleurs.">
        {confirmReset ? (
          <div className="confirm">
            <p>
              Effacer tous les montants, comptes et réglages de ce navigateur ? <strong>Cette action est définitive</strong> si vous n’avez pas
              d’export.
            </p>
            <div className="confirm-actions">
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  resetAll()
                  setConfirmReset(false)
                }}
              >
                Tout effacer
              </button>
              <button type="button" className="btn btn-quiet" onClick={() => setConfirmReset(false)}>
                Garder mes données
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className="btn btn-quiet btn-danger-quiet" onClick={() => setConfirmReset(true)}>
            Réinitialiser l’application…
          </button>
        )}
      </Panel>
      </div>

      <Panel title="Cibles d’allocation" description="Poids visés pour chaque classe d’actifs. Le total doit faire 100 %.">
        <div className="targets">
          {ASSETS.map((a) => (
            <div className="target-row" key={a}>
              <label htmlFor={`target-${a}`}>
                <AssetName asset={a} />
              </label>
              <span className="amount amount-pct">
                <input
                  id={`target-${a}`}
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={100}
                  step={1}
                  value={state.targets[a]}
                  onChange={(e) => setTarget(a, Math.max(0, Number(e.target.value) || 0))}
                />
                <span className="amount-suffix" aria-hidden="true">
                  %
                </span>
              </span>
            </div>
          ))}
        </div>
        <div className={`target-total ${balanced ? 'is-ok' : 'is-warn'}`} role="status">
          {balanced ? <CircleCheck size={18} aria-hidden="true" /> : <TriangleAlert size={18} aria-hidden="true" />}
          <span>Total de l’allocation</span>
          <strong className="num">{targetSum.toLocaleString('fr-FR')} %</strong>
          {!balanced ? (
            <span className="target-total-hint">
              {targetSum > 100 ? `${(targetSum - 100).toLocaleString('fr-FR')} % de trop` : `il manque ${(100 - targetSum).toLocaleString('fr-FR')} %`}
            </span>
          ) : null}
        </div>
      </Panel>

    </div>
  )
}
