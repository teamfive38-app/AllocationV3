import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ASSETS, emptyAssets, type AccountType, type Asset, type AssetMap, type Broker } from '../lib/constants'
import { defaultState, loadState, saveState, type PortfolioState } from '../lib/storage'

export interface AllocationRow {
  asset: Asset
  current: number
  target: number
  diff: number
  currentPct: number
  targetPct: number
}

export type SaveStatus = { kind: 'saved'; at: string } | { kind: 'pending' } | { kind: 'error' } | { kind: 'empty' }

export function usePortfolio() {
  const [state, setState] = useState<PortfolioState>(loadState)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>(() =>
    state.savedAt ? { kind: 'saved', at: state.savedAt } : { kind: 'empty' },
  )
  const lastPersisted = useRef(state)

  // Sauvegarde automatique, regroupée pour ne pas écrire à chaque frappe.
  useEffect(() => {
    if (state === lastPersisted.current) return
    lastPersisted.current = state
    setSaveStatus({ kind: 'pending' })
    const t = window.setTimeout(() => {
      const at = saveState(state)
      setSaveStatus(at ? { kind: 'saved', at } : { kind: 'error' })
    }, 400)
    return () => window.clearTimeout(t)
  }, [state])

  const update = useCallback((patch: Partial<PortfolioState>) => setState((s) => ({ ...s, ...patch })), [])

  const totals = useMemo(() => {
    const t = emptyAssets()
    for (const b of state.brokers) for (const a of ASSETS) t[a] += b.assets[a]
    return t
  }, [state.brokers])

  const total = useMemo(() => ASSETS.reduce((s, a) => s + totals[a], 0), [totals])
  const piloted = state.pilotedOverride ?? total
  const targetSum = useMemo(() => ASSETS.reduce((s, a) => s + (state.targets[a] || 0), 0), [state.targets])

  const rows: AllocationRow[] = useMemo(
    () =>
      ASSETS.map((asset) => {
        const current = totals[asset]
        const targetPct = state.targets[asset] || 0
        const target = (targetPct / 100) * piloted
        return {
          asset,
          current,
          target,
          diff: current - target,
          currentPct: total > 0 ? (current / total) * 100 : 0,
          targetPct,
        }
      }),
    [totals, state.targets, piloted, total],
  )

  const setAmount = useCallback((id: number, asset: Asset, value: number) => {
    setState((s) => ({
      ...s,
      brokers: s.brokers.map((b) => (b.id === id ? { ...b, assets: { ...b.assets, [asset]: value } } : b)),
    }))
  }, [])

  const setBroker = useCallback((id: number, patch: { name?: string; type?: AccountType }) => {
    setState((s) => ({ ...s, brokers: s.brokers.map((b) => (b.id === id ? { ...b, ...patch } : b)) }))
  }, [])

  const addBroker = useCallback((init?: { name: string; type: AccountType }) => {
    setState((s) => {
      const id = s.brokers.reduce((m, b) => Math.max(m, b.id), 0) + 1
      const nb: Broker = { id, name: init?.name ?? `Nouveau compte ${id}`, type: init?.type ?? 'Autre', assets: emptyAssets() }
      return { ...s, brokers: [...s.brokers, nb] }
    })
  }, [])

  const removeBroker = useCallback((id: number) => {
    setState((s) => ({ ...s, brokers: s.brokers.filter((b) => b.id !== id) }))
  }, [])

  const restoreBroker = useCallback((broker: Broker, index: number) => {
    setState((s) => {
      const brokers = [...s.brokers]
      brokers.splice(Math.min(index, brokers.length), 0, broker)
      return { ...s, brokers }
    })
  }, [])

  const setTarget = useCallback((asset: Asset, value: number) => {
    setState((s) => ({ ...s, targets: { ...s.targets, [asset]: value } as AssetMap }))
  }, [])

  const replaceAll = useCallback((next: PortfolioState) => setState(next), [])
  const resetAll = useCallback(() => setState(defaultState()), [])

  return {
    state,
    saveStatus,
    totals,
    total,
    piloted,
    targetSum,
    rows,
    update,
    setAmount,
    setBroker,
    addBroker,
    removeBroker,
    restoreBroker,
    setTarget,
    replaceAll,
    resetAll,
  }
}

export type Portfolio = ReturnType<typeof usePortfolio>
