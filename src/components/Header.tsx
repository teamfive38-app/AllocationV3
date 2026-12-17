import { Check, CloudOff, LoaderCircle } from 'lucide-react'
import type { Portfolio } from '../hooks/usePortfolio'
import { formatDateTime, formatEur, formatSignedEur } from '../lib/format'

export function Header({ portfolio }: { portfolio: Portfolio }) {
  const { total, piloted, state, saveStatus } = portfolio
  const adjusted = state.pilotedOverride !== null
  return (
    <header className="masthead">
      <div className="brand">
        <h1>
          Allocation <span className="version">V3</span>
        </h1>
        <p>Portfolio 2026 · pilotage et simulation</p>
      </div>

      <dl className="figures">
        <div className="figure">
          <dt>Patrimoine réel</dt>
          <dd className="num">{formatEur(total)}</dd>
        </div>
        <div className="figure figure-primary">
          <dt>
            Base pilotée
            {adjusted ? <span className="tag">ajustée</span> : null}
          </dt>
          <dd className="num">{formatEur(piloted)}</dd>
          {adjusted && piloted !== total ? (
            <span className="figure-note num">{formatSignedEur(piloted - total)} vs réel</span>
          ) : null}
        </div>
      </dl>

      <p className="save-status" role="status" aria-live="polite">
        {saveStatus.kind === 'pending' && (
          <>
            <LoaderCircle size={14} className="spin" aria-hidden="true" /> Enregistrement…
          </>
        )}
        {saveStatus.kind === 'saved' && (
          <>
            <Check size={14} aria-hidden="true" /> Enregistré · {formatDateTime(saveStatus.at)}
          </>
        )}
        {saveStatus.kind === 'error' && (
          <>
            <CloudOff size={14} aria-hidden="true" /> Sauvegarde impossible (stockage du navigateur bloqué)
          </>
        )}
        {saveStatus.kind === 'empty' && <>Sauvegarde automatique dans ce navigateur</>}
      </p>
    </header>
  )
}
