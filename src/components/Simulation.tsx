import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import type { Portfolio } from '../hooks/usePortfolio'
import { ASSETS, ASSET_LABELS, JUSTETF_CHECKED_ON, SEED, SIMULATIONS } from '../lib/constants'
import { formatCompactEur, formatEur, formatPct } from '../lib/format'
import { PROXY_STATS, annualize, normalizeWeights, simulate, type SimulationResult } from '../lib/montecarlo'
import { AmountInput, Panel, assetVar } from './ui'

const EXAMPLE_AMOUNT = 10_000

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(720)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(280, Math.floor(e.contentRect.width))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, width] as const
}

const niceMax = (v: number) => {
  if (v <= 0) return 1
  const p = Math.pow(10, Math.floor(Math.log10(v)))
  const m = v / p
  const step = m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10
  return step * p
}

function Chart({ current, target, amount, years }: { current: SimulationResult; target: SimulationResult; amount: number; years: number }) {
  const [wrapRef, width] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const height = 300
  const pad = { top: 12, right: 12, bottom: 28, left: 64 }
  const iw = width - pad.left - pad.right
  const ih = height - pad.top - pad.bottom
  const yMax = niceMax(Math.max(...current.p95, ...target.p95) * amount)
  const x = (i: number) => pad.left + (years === 0 ? 0 : (i / years) * iw)
  const y = (v: number) => pad.top + ih - (v / yMax) * ih
  const line = (vals: number[]) => vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v * amount).toFixed(1)}`).join(' ')
  const band = (hi: number[], lo: number[]) =>
    `${line(hi)} ${lo
      .map((_, k) => {
        const i = lo.length - 1 - k
        return `L${x(i).toFixed(1)},${y(lo[i] * amount).toFixed(1)}`
      })
      .join(' ')} Z`
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * yMax)
  const labelEvery = years > 15 ? 5 : years > 8 ? 2 : 1

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - rect.left) / rect.width) * width
    const i = Math.round(((px - pad.left) / iw) * years)
    setHover(Math.max(0, Math.min(years, i)))
  }

  const tipLeft = hover !== null ? Math.min(Math.max(x(hover) - 110, 0), width - 220) : 0

  return (
    <div className="chart" ref={wrapRef}>
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Projection sur ${years} ans : médiane actuelle ${formatEur(current.medFinal * amount)}, médiane cible ${formatEur(target.medFinal * amount)}`}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line className="grid-line" x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} />
            <text className="axis-label" x={pad.left - 8} y={y(t) + 4} textAnchor="end">
              {formatCompactEur(t)}
            </text>
          </g>
        ))}
        {Array.from({ length: years + 1 }, (_, i) =>
          i % labelEvery === 0 || i === years ? (
            <text key={i} className="axis-label" x={x(i)} y={height - 8} textAnchor={i === 0 ? 'start' : i === years ? 'end' : 'middle'}>
              {i === 0 ? 'Départ' : `An ${i}`}
            </text>
          ) : null,
        )}
        <path className="band band-current" d={band(current.p95, current.p5)} />
        <path className="band band-target" d={band(target.p95, target.p5)} />
        <path className="median median-current" d={line(current.med)} />
        <path className="median median-target" d={line(target.med)} />
        {hover !== null ? (
          <g>
            <line className="hover-line" x1={x(hover)} x2={x(hover)} y1={pad.top} y2={pad.top + ih} />
            <circle className="dot-current" cx={x(hover)} cy={y(current.med[hover] * amount)} r={4} />
            <circle className="dot-target" cx={x(hover)} cy={y(target.med[hover] * amount)} r={4} />
          </g>
        ) : null}
      </svg>
      {hover !== null ? (
        <div className="tooltip" style={{ left: tipLeft }}>
          <p className="tooltip-title">{hover === 0 ? 'Départ' : `Fin de l’année ${hover}`}</p>
          <p>
            <span className="key key-current" /> Actuel <strong className="num">{formatEur(current.med[hover] * amount)}</strong>
          </p>
          <p className="tooltip-range num">
            {formatEur(current.p5[hover] * amount)} – {formatEur(current.p95[hover] * amount)}
          </p>
          <p>
            <span className="key key-target" /> Cible <strong className="num">{formatEur(target.med[hover] * amount)}</strong>
          </p>
          <p className="tooltip-range num">
            {formatEur(target.p5[hover] * amount)} – {formatEur(target.p95[hover] * amount)}
          </p>
        </div>
      ) : null}
    </div>
  )
}

export function Simulation({ portfolio }: { portfolio: Portfolio }) {
  const { state, rows, total, piloted, update } = portfolio
  const years = state.simYears
  const [yearsDraft, setYearsDraft] = useState(String(years))

  const currentRaw = useMemo(() => rows.map((r) => r.current), [rows])
  const targetRaw = useMemo(() => rows.map((r) => r.targetPct), [rows])
  const currentW = useMemo(() => normalizeWeights(currentRaw, targetRaw), [currentRaw, targetRaw])
  const targetW = useMemo(() => normalizeWeights(targetRaw), [targetRaw])

  // La simulation dépend des poids et de l'horizon, pas du montant (résultats en multiple).
  const currentKey = currentW.map((w) => w.toFixed(4)).join('|')
  const targetKey = targetW.map((w) => w.toFixed(4)).join('|')
  const current = useMemo(() => simulate(currentW, years, SIMULATIONS, SEED), [currentKey, years])
  const target = useMemo(() => simulate(targetW, years, SIMULATIONS, SEED), [targetKey, years])

  const autoAmount = total || piloted
  const amount = state.simAmountOverride ?? autoAmount
  const shownAmount = amount > 0 ? amount : EXAMPLE_AMOUNT
  const isExample = amount <= 0

  const commitYears = (raw: string) => {
    const n = Math.round(Number(raw))
    const v = Number.isFinite(n) && n > 0 ? Math.min(30, n) : years
    setYearsDraft(String(v))
    update({ simYears: v })
  }

  const stats = [
    {
      label: 'Médiane, allocation actuelle',
      value: formatEur(current.medFinal * shownAmount),
      foot: `${formatPct(annualize(current.medFinal, years))} / an · P5 ${formatEur(current.p5Final * shownAmount)}`,
      tone: 'current',
    },
    {
      label: 'Médiane, allocation cible',
      value: formatEur(target.medFinal * shownAmount),
      foot: `${formatPct(annualize(target.medFinal, years))} / an · P5 ${formatEur(target.p5Final * shownAmount)}`,
      tone: 'target',
    },
    { label: 'Probabilité de perte', value: `${formatPct(current.probaPerte)} → ${formatPct(target.probaPerte)}`, foot: 'actuel → cible, à l’horizon' },
    { label: 'Drawdown médian', value: `${formatPct(current.ddMedian)} → ${formatPct(target.ddMedian)}`, foot: 'pire baisse depuis un sommet' },
  ]

  return (
    <div className="stack">
      <Panel
        title={`Projection Monte Carlo sur ${years} an${years > 1 ? 's' : ''}`}
        description="Compare l’allocation actuelle et l’allocation cible sur les mêmes scénarios de marché."
      >
        <div className="sim-controls">
          <div className="field">
            <label htmlFor="sim-amount">Montant initial</label>
            <div className="field-row">
              <AmountInput
                id="sim-amount"
                className="amount-lg"
                value={amount}
                label="Montant initial en euros"
                onChange={(v) => update({ simAmountOverride: v })}
              />
              {state.simAmountOverride !== null ? (
                <button type="button" className="btn btn-quiet" onClick={() => update({ simAmountOverride: null })}>
                  <RotateCcw size={16} aria-hidden="true" /> Patrimoine réel
                </button>
              ) : null}
            </div>
            {isExample ? <p className="field-help">Aucun montant : résultats affichés pour {formatEur(EXAMPLE_AMOUNT)} à titre d’exemple.</p> : null}
          </div>
          <div className="field field-narrow">
            <label htmlFor="sim-years">Horizon (années)</label>
            <span className="amount amount-lg">
              <input
                id="sim-years"
                type="number"
                min={1}
                max={30}
                step={1}
                value={yearsDraft}
                onChange={(e) => {
                  setYearsDraft(e.target.value)
                  const n = Math.round(Number(e.target.value))
                  if (n >= 1 && n <= 30) update({ simYears: n })
                }}
                onBlur={(e) => commitYears(e.target.value)}
              />
              <span className="amount-suffix" aria-hidden="true">
                ans
              </span>
            </span>
          </div>
        </div>

        <dl className="stats">
          {stats.map((s) => (
            <div key={s.label} className="stat">
              <dt>
                {s.tone ? <span className={`key key-${s.tone}`} aria-hidden="true" /> : null}
                {s.label}
              </dt>
              <dd className="num">{s.value}</dd>
              <dd className="stat-foot num">{s.foot}</dd>
            </div>
          ))}
        </dl>

        <div className="chart-legend">
          <span>
            <span className="key key-current" /> Actuel, médiane
          </span>
          <span>
            <span className="key key-target key-dashed" /> Cible, médiane
          </span>
          <span>
            <span className="key key-band" /> Zones : 90 % des scénarios (P5 à P95)
          </span>
        </div>
        <Chart current={current} target={target} amount={shownAmount} years={years} />
      </Panel>

      <div className="grid-2">
        <Panel title="Poids comparés">
          <table className="weights-table">
            <thead>
              <tr>
                <th scope="col">Classe</th>
                <th scope="col" className="r">Actuel</th>
                <th scope="col" className="r">Cible</th>
              </tr>
            </thead>
            <tbody>
              {ASSETS.map((a, i) => (
                <tr key={a}>
                  <th scope="row">
                    <span className="asset-name">
                      <span className="swatch" style={{ background: assetVar(a) }} aria-hidden="true" />
                      {ASSET_LABELS[a]}
                    </span>
                  </th>
                  <td className="r num">{formatPct(currentW[i])}</td>
                  <td className="r num muted">{formatPct(targetW[i])}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {total === 0 ? <p className="field-help">Sans montant saisi, l’allocation actuelle reprend les poids cibles.</p> : null}
        </Panel>

        <Panel title="Hypothèses">
          <ul className="assumptions">
            <li>{SIMULATIONS.toLocaleString('fr-FR')} trajectoires, pas mensuel, rebalancement annuel, mêmes tirages pour les deux allocations.</li>
            <li>Rendements et volatilités calibrés sur les performances 5 ans des proxies justETF vérifiés le {new Date(JUSTETF_CHECKED_ON).toLocaleDateString('fr-FR')}.</li>
            <li>La matrice de corrélation est une hypothèse de modèle interne, distincte des chiffres justETF.</li>
            <li>Les performances passées ne préjugent pas des performances futures.</li>
          </ul>
        </Panel>
      </div>

      <Panel title="Sources justETF">
        <div className="table-scroll">
          <table className="sources-table">
            <thead>
              <tr>
                <th scope="col">Classe</th>
                <th scope="col">Proxy</th>
                <th scope="col" className="r">Perf. 5 ans</th>
                <th scope="col" className="r">Rend. annualisé</th>
                <th scope="col" className="r">Vol. 5 ans</th>
              </tr>
            </thead>
            <tbody>
              {PROXY_STATS.map((p) => (
                <tr key={p.isin}>
                  <th scope="row">{ASSET_LABELS[p.assetType]}</th>
                  <td>
                    <a href={p.url} target="_blank" rel="noreferrer">
                      {p.proxyName}
                    </a>
                    <span className="sub">{p.isin}</span>
                  </td>
                  <td className="r num">{formatPct(p.totalReturn5y)}</td>
                  <td className="r num">{formatPct(p.annualReturn)}</td>
                  <td className="r num">{formatPct(p.annualizedVolatility5y)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  )
}
