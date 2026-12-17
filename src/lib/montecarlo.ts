import { CORRELATION, PROXIES } from './constants'

/** Rendement annualisé à partir d'un multiple de capital sur n années. */
export const annualize = (multiple: number, years: number) =>
  years > 0 ? Math.pow(multiple, 1 / years) - 1 : 0

const MU = PROXIES.map((p) => annualize(1 + p.totalReturn5y, 5))
const SIGMA = PROXIES.map((p) => p.annualizedVolatility5y)

export const normalizeWeights = (weights: number[], fallback?: number[]) => {
  const sum = weights.reduce((s, w) => s + w, 0)
  if (sum > 0) return weights.map((w) => w / sum)
  if (fallback) {
    const fs = fallback.reduce((s, w) => s + w, 0)
    if (fs > 0) return fallback.map((w) => w / fs)
  }
  return weights.map(() => 1 / weights.length)
}

const cholesky = (m: number[][]) => {
  const n = m.length
  const l = Array.from({ length: n }, () => new Array<number>(n).fill(0))
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = 0
      for (let k = 0; k < j; k++) s += l[i][k] * l[j][k]
      l[i][j] = i === j ? Math.sqrt(Math.max(m[i][i] - s, 0)) : (m[i][j] - s) / l[j][j]
    }
  }
  return l
}

/** PRNG mulberry32 : mêmes tirages pour les deux allocations comparées. */
const mulberry32 = (seed: number) => () => {
  let t = (seed = (seed + 0x6d2b79f5) | 0)
  t = Math.imul(t ^ (t >>> 15), 1 | t)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const boxMuller = (rand: () => number): [number, number] => {
  const u = Math.max(rand(), 1e-12)
  const v = rand()
  const r = Math.sqrt(-2 * Math.log(u))
  return [r * Math.cos(2 * Math.PI * v), r * Math.sin(2 * Math.PI * v)]
}

const percentile = (values: number[], p: number) => {
  const s = [...values].sort((a, b) => a - b)
  const idx = (p / 100) * (s.length - 1)
  const lo = Math.floor(idx)
  const hi = Math.ceil(idx)
  return s[lo] + (s[hi] - s[lo]) * (idx - lo)
}

export interface SimulationResult {
  med: number[]
  p5: number[]
  p95: number[]
  medFinal: number
  p5Final: number
  probaPerte: number
  ddMedian: number
}

/**
 * Monte Carlo log-normal corrélé, pas mensuel, rebalancement annuel.
 * Résultats exprimés en multiple du capital initial (1 = capital de départ).
 */
export function simulate(weights: number[], years: number, simulations: number, seed: number): SimulationResult {
  const n = weights.length
  const months = years * 12
  const dt = 1 / 12
  const cov = SIGMA.map((si, i) => SIGMA.map((sj, j) => si * sj * CORRELATION[i][j] * dt))
  const L = cholesky(cov)
  const drift = MU.map((mu, i) => (mu - 0.5 * SIGMA[i] * SIGMA[i]) * dt)
  const w = normalizeWeights(weights)
  const rand = mulberry32(seed)

  const byYear = Array.from({ length: years + 1 }, () => new Array<number>(simulations))
  const drawdowns = new Array<number>(simulations)
  const z: number[] = new Array(n)

  for (let s = 0; s < simulations; s++) {
    const pos = w.slice()
    let peak = 1
    let dd = 0
    byYear[0][s] = 1
    for (let m = 1; m <= months; m++) {
      for (let k = 0; k < n; k += 2) {
        const [a, b] = boxMuller(rand)
        z[k] = a
        if (k + 1 < n) z[k + 1] = b
      }
      for (let i = 0; i < n; i++) {
        let shock = 0
        for (let j = 0; j <= i; j++) shock += L[i][j] * z[j]
        pos[i] *= Math.exp(drift[i] + shock)
      }
      const total = pos.reduce((acc, v) => acc + v, 0)
      peak = Math.max(peak, total)
      dd = Math.min(dd, total / peak - 1)
      if (m % 12 === 0) {
        byYear[m / 12][s] = total
        for (let i = 0; i < n; i++) pos[i] = total * w[i]
      }
    }
    drawdowns[s] = dd
  }

  const final = byYear[years]
  return {
    med: byYear.map((v) => percentile(v, 50)),
    p5: byYear.map((v) => percentile(v, 5)),
    p95: byYear.map((v) => percentile(v, 95)),
    medFinal: percentile(final, 50),
    p5Final: percentile(final, 5),
    probaPerte: final.filter((v) => v < 1).length / simulations,
    ddMedian: percentile(drawdowns, 50),
  }
}

export const PROXY_STATS = PROXIES.map((p, i) => ({ ...p, annualReturn: MU[i] }))
