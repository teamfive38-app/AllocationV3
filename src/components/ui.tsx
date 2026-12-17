import { useState, type ReactNode } from 'react'
import { ASSET_LABELS, type Asset } from '../lib/constants'
import { formatInt, parseAmount } from '../lib/format'

export const assetVar = (asset: Asset) => `var(--asset-${asset.replace(/\s+/g, '-').toLowerCase()})`

export function AssetName({ asset }: { asset: Asset }) {
  return (
    <span className="asset-name">
      <span className="swatch" style={{ background: assetVar(asset) }} aria-hidden="true" />
      {ASSET_LABELS[asset]}
    </span>
  )
}

export function Panel({
  title,
  description,
  actions,
  children,
  className = '',
}: {
  title: string
  description?: ReactNode
  actions?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`panel ${className}`}>
      <header className="panel-head">
        <div>
          <h2>{title}</h2>
          {description ? <p className="panel-desc">{description}</p> : null}
        </div>
        {actions ? <div className="panel-actions">{actions}</div> : null}
      </header>
      {children}
    </section>
  )
}

/** Champ montant : brut pendant la saisie, formaté (12 500) au repos. */
export function AmountInput({
  value,
  onChange,
  label,
  id,
  className = '',
  suffix = '€',
}: {
  value: number
  onChange: (v: number) => void
  label: string
  id?: string
  className?: string
  suffix?: string
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const shown = draft ?? (value === 0 ? '' : formatInt(value))
  return (
    <span className={`amount ${className}`}>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        aria-label={label}
        placeholder="0"
        value={shown}
        onFocus={(e) => {
          setDraft(value === 0 ? '' : String(value))
          requestAnimationFrame(() => e.target.select())
        }}
        onChange={(e) => {
          setDraft(e.target.value)
          onChange(parseAmount(e.target.value))
        }}
        onBlur={() => setDraft(null)}
      />
      <span className="amount-suffix" aria-hidden="true">
        {suffix}
      </span>
    </span>
  )
}

export type Balance = 'ok' | 'over' | 'under'
export const balanceOf = (diff: number, tolerance: number): Balance =>
  Math.abs(diff) <= tolerance ? 'ok' : diff > 0 ? 'over' : 'under'
