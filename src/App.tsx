import { useEffect, useState } from 'react'
import { Activity, ArrowRightLeft, ChartPie, Settings2, Wallet } from 'lucide-react'
import { usePortfolio } from './hooks/usePortfolio'
import { Header } from './components/Header'
import { Overview } from './components/Overview'
import { PortfolioEditor } from './components/PortfolioEditor'
import { Optimization } from './components/Optimization'
import { Simulation } from './components/Simulation'
import { Config } from './components/Config'
import { Onboarding } from './components/Onboarding'

const TABS = [
  { id: 'summary', label: 'Vue d’ensemble', icon: ChartPie },
  { id: 'portfolio', label: 'Portefeuille', icon: Wallet },
  { id: 'optim', label: 'Plan d’action', icon: ArrowRightLeft },
  { id: 'simulation', label: 'Simulation', icon: Activity },
  { id: 'config', label: 'Réglages', icon: Settings2 },
] as const

export type TabId = (typeof TABS)[number]['id']

const readHash = (): TabId => {
  const h = window.location.hash.slice(1)
  return (TABS.find((t) => t.id === h)?.id ?? 'summary') as TabId
}

export default function App() {
  const portfolio = usePortfolio()
  const [tab, setTab] = useState<TabId>(readHash)

  useEffect(() => {
    const onHash = () => setTab(readHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const go = (id: TabId) => {
    setTab(id)
    history.replaceState(null, '', `#${id}`)
  }

  return (
    <div className="app">
      <Header portfolio={portfolio} />
      {!portfolio.state.onboarded ? (
        <main className="content">
          <Onboarding portfolio={portfolio} onDone={() => go('summary')} />
        </main>
      ) : (
        <>
      <nav className="tabs" aria-label="Sections">
        <div className="tabs-inner">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className="tab"
              aria-current={tab === id ? 'page' : undefined}
              onClick={() => go(id)}
            >
              <Icon size={16} aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </nav>
      <main className="content" key={tab}>
        {tab === 'summary' && <Overview portfolio={portfolio} onEdit={() => go('portfolio')} onPlan={() => go('optim')} />}
        {tab === 'portfolio' && <PortfolioEditor portfolio={portfolio} onSettings={() => go('config')} />}
        {tab === 'optim' && <Optimization portfolio={portfolio} onEdit={() => go('portfolio')} />}
        {tab === 'simulation' && <Simulation portfolio={portfolio} />}
        {tab === 'config' && <Config portfolio={portfolio} />}
      </main>
        </>
      )}
      <footer className="footer">
        Données enregistrées uniquement dans ce navigateur. Outil indicatif, non contractuel, qui ne constitue pas un conseil en investissement.
      </footer>
    </div>
  )
}
