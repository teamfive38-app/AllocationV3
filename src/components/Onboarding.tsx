import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Check, CircleCheck, FileUp, Plus, Trash2, TriangleAlert, WalletCards } from 'lucide-react'
import type { Portfolio } from '../hooks/usePortfolio'
import { ACCOUNT_TYPES, ACCOUNT_TYPE_LABELS, ASSETS, ASSET_LABELS, type AccountType } from '../lib/constants'
import { formatEur } from '../lib/format'
import { importFile } from '../lib/storage'
import { AmountInput, AssetName } from './ui'

type Step = 'start' | 'accounts' | 'amounts' | 'targets'

const STEPS: { id: Exclude<Step, 'start'>; label: string }[] = [
  { id: 'accounts', label: 'Comptes' },
  { id: 'amounts', label: 'Montants' },
  { id: 'targets', label: 'Cibles' },
]

export function Onboarding({ portfolio, onDone }: { portfolio: Portfolio; onDone: () => void }) {
  const [step, setStep] = useState<Step>('start')
  const headingRef = useRef<HTMLHeadingElement>(null)
  const firstRender = useRef(true)

  // À chaque étape : retour en haut et focus sur le titre (lecteurs d'écran, clavier).
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    window.scrollTo({ top: 0 })
    headingRef.current?.focus()
  }, [step])

  const finish = () => {
    portfolio.update({ onboarded: true })
    onDone()
  }

  return (
    <div className="onboarding">
      {step !== 'start' ? <Stepper current={step} /> : null}
      {step === 'start' && <StartStep portfolio={portfolio} headingRef={headingRef} onCreate={() => setStep('accounts')} onImported={onDone} onSkip={finish} />}
      {step === 'accounts' && <AccountsStep portfolio={portfolio} headingRef={headingRef} onBack={() => setStep('start')} onNext={() => setStep('amounts')} />}
      {step === 'amounts' && <AmountsStep portfolio={portfolio} headingRef={headingRef} onBack={() => setStep('accounts')} onNext={() => setStep('targets')} />}
      {step === 'targets' && <TargetsStep portfolio={portfolio} headingRef={headingRef} onBack={() => setStep('amounts')} onFinish={finish} />}
    </div>
  )
}

function Stepper({ current }: { current: Exclude<Step, 'start'> }) {
  const index = STEPS.findIndex((s) => s.id === current)
  return (
    <ol className="stepper" aria-label={`Étape ${index + 1} sur ${STEPS.length}`}>
      {STEPS.map((s, i) => {
        const state = i < index ? 'done' : i === index ? 'current' : 'todo'
        return (
          <li key={s.id} className={`stepper-item is-${state}`} aria-current={state === 'current' ? 'step' : undefined}>
            <span className="stepper-dot" aria-hidden="true">
              {state === 'done' ? <Check size={14} strokeWidth={3} /> : i + 1}
            </span>
            <span className="stepper-label">{s.label}</span>
          </li>
        )
      })}
    </ol>
  )
}

type HeadingRef = React.RefObject<HTMLHeadingElement | null>

function StepHead({ headingRef, title, children }: { headingRef: HeadingRef; title: string; children?: React.ReactNode }) {
  return (
    <header className="step-head">
      <h2 ref={headingRef} tabIndex={-1}>
        {title}
      </h2>
      {children ? <p>{children}</p> : null}
    </header>
  )
}

function StepNav({ onBack, next }: { onBack: () => void; next: React.ReactNode }) {
  return (
    <div className="step-nav">
      <button type="button" className="btn btn-quiet" onClick={onBack}>
        <ArrowLeft size={16} aria-hidden="true" /> Retour
      </button>
      {next}
    </div>
  )
}

/* ───────── Accueil : créer ou importer ───────── */

function StartStep({
  portfolio,
  headingRef,
  onCreate,
  onImported,
  onSkip,
}: {
  portfolio: Portfolio
  headingRef: HeadingRef
  onCreate: () => void
  onImported: () => void
  onSkip: () => void
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      portfolio.replaceAll(await importFile(file))
      onImported()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <section className="step step-start">
      <StepHead headingRef={headingRef} title="Bienvenue dans Allocation V3">
        Pour démarrer, décrivez vos comptes ou reprenez une sauvegarde existante. Vos données restent dans ce navigateur.
      </StepHead>

      <div className="choices">
        <button type="button" className="choice choice-primary" onClick={onCreate}>
          <WalletCards size={22} aria-hidden="true" />
          <span className="choice-title">Créer mes comptes</span>
          <span className="choice-desc">Ajoutez vos comptes un par un (PEA, assurance vie, livret…), puis saisissez leurs montants. Trois étapes, deux minutes.</span>
          <span className="choice-go">
            Commencer <ArrowRight size={16} aria-hidden="true" />
          </span>
        </button>
        <button type="button" className="choice" onClick={() => fileRef.current?.click()}>
          <FileUp size={22} aria-hidden="true" />
          <span className="choice-title">Importer une sauvegarde</span>
          <span className="choice-desc">Un fichier .json exporté depuis la V2 (bouton « Exporter ») ou depuis cette V3. Comptes, montants et cibles sont repris.</span>
          <span className="choice-go">
            Choisir un fichier <ArrowRight size={16} aria-hidden="true" />
          </span>
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" onChange={onFile} hidden />
      </div>

      {error ? (
        <div className="notice notice-error" role="alert">
          <span>{error}</span>
        </div>
      ) : null}

      <p className="step-skip">
        <button type="button" className="link-btn muted" onClick={onSkip}>
          Passer et explorer l’application
        </button>
      </p>
    </section>
  )
}

/* ───────── Étape 1 : comptes ───────── */

function AccountsStep({ portfolio, headingRef, onBack, onNext }: { portfolio: Portfolio; headingRef: HeadingRef; onBack: () => void; onNext: () => void }) {
  const { state, addBroker, setBroker, removeBroker } = portfolio
  const [name, setName] = useState('')
  const [type, setType] = useState<AccountType>('PEA')
  const nameRef = useRef<HTMLInputElement>(null)

  const onAdd = (e: FormEvent) => {
    e.preventDefault()
    addBroker({ name: name.trim() || ACCOUNT_TYPE_LABELS[type], type })
    setName('')
    nameRef.current?.focus()
  }

  const count = state.brokers.length

  return (
    <section className="step">
      <StepHead headingRef={headingRef} title="Vos comptes">
        Ajoutez chaque compte que vous détenez, avec son type. Un nom suffit pour le reconnaître : l’établissement ou un surnom.
      </StepHead>

      <form className="add-account" onSubmit={onAdd}>
        <div className="field-inline grow">
          <label htmlFor="new-account-name">Nom du compte</label>
          <input
            ref={nameRef}
            id="new-account-name"
            className="text-input"
            type="text"
            value={name}
            autoComplete="off"
            placeholder="ex. Boursorama, PEA Crédit Mutuel"
            onChange={(e) => setName(e.target.value)}
            autoFocus
          />
        </div>
        <div className="field-inline">
          <label htmlFor="new-account-type">Type</label>
          <select id="new-account-type" className="select select-lg" value={type} onChange={(e) => setType(e.target.value as AccountType)}>
            {ACCOUNT_TYPES.map((t) => (
              <option key={t} value={t}>
                {ACCOUNT_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn btn-primary btn-lg">
          <Plus size={16} aria-hidden="true" /> Ajouter
        </button>
      </form>

      {count === 0 ? (
        <p className="account-empty">Aucun compte pour l’instant. Ajoutez le premier ci-dessus.</p>
      ) : (
        <ul className="account-list" aria-label="Comptes ajoutés">
          {state.brokers.map((b) => (
            <li key={b.id} className="account-item">
              <input
                className="name-input"
                type="text"
                value={b.name}
                aria-label={`Nom du compte ${b.name}`}
                onChange={(e) => setBroker(b.id, { name: e.target.value })}
              />
              <select
                className="select"
                value={b.type}
                aria-label={`Type du compte ${b.name}`}
                onChange={(e) => setBroker(b.id, { type: e.target.value as AccountType })}
              >
                {ACCOUNT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {ACCOUNT_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
              <button type="button" className="icon-btn" onClick={() => removeBroker(b.id)} aria-label={`Retirer ${b.name}`} title={`Retirer ${b.name}`}>
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <StepNav
        onBack={onBack}
        next={
          <button type="button" className="btn btn-primary" onClick={onNext} disabled={count === 0}>
            {count === 0 ? 'Ajoutez un compte pour continuer' : `Continuer avec ${count} compte${count > 1 ? 's' : ''}`}
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        }
      />
    </section>
  )
}

/* ───────── Étape 2 : montants ───────── */

function AmountsStep({ portfolio, headingRef, onBack, onNext }: { portfolio: Portfolio; headingRef: HeadingRef; onBack: () => void; onNext: () => void }) {
  const { state, total, setAmount } = portfolio

  return (
    <section className="step">
      <StepHead headingRef={headingRef} title="Montants par compte">
        Indiquez la valeur actuelle de chaque classe d’actifs. Laissez vide ce que vous ne détenez pas : tout reste modifiable dans l’onglet Portefeuille.
      </StepHead>

      <div className="account-amounts">
        {state.brokers.map((b) => {
          const sum = ASSETS.reduce((s, a) => s + b.assets[a], 0)
          return (
            <fieldset key={b.id} className="account-card">
              <legend>
                <span className="account-card-name">{b.name}</span>
                <span className="type-tag">{ACCOUNT_TYPE_LABELS[b.type]}</span>
              </legend>
              <div className="asset-fields">
                {ASSETS.map((a) => (
                  <div className="asset-field" key={a}>
                    <label htmlFor={`amt-${b.id}-${a}`}>
                      <AssetName asset={a} />
                    </label>
                    <AmountInput id={`amt-${b.id}-${a}`} value={b.assets[a]} onChange={(v) => setAmount(b.id, a, v)} label={`${ASSET_LABELS[a]} pour ${b.name}, en euros`} />
                  </div>
                ))}
              </div>
              <p className="account-card-total">
                Total du compte <strong className="num">{formatEur(sum)}</strong>
              </p>
            </fieldset>
          )
        })}
      </div>

      <p className="grand-total" role="status">
        Patrimoine saisi <strong className="num">{formatEur(total)}</strong>
      </p>

      <StepNav
        onBack={onBack}
        next={
          <button type="button" className="btn btn-primary" onClick={onNext}>
            Continuer <ArrowRight size={16} aria-hidden="true" />
          </button>
        }
      />
    </section>
  )
}

/* ───────── Étape 3 : cibles ───────── */

function TargetsStep({ portfolio, headingRef, onBack, onFinish }: { portfolio: Portfolio; headingRef: HeadingRef; onBack: () => void; onFinish: () => void }) {
  const { state, targetSum, setTarget } = portfolio
  const balanced = Math.abs(targetSum - 100) < 0.001

  return (
    <section className="step">
      <StepHead headingRef={headingRef} title="Allocation visée">
        La répartition que vous souhaitez atteindre. Les valeurs proposées sont celles de la V2 ; ajustez-les si besoin, le total doit faire 100 %.
      </StepHead>

      <div className="targets">
        {ASSETS.map((a) => (
          <div className="target-row" key={a}>
            <label htmlFor={`ob-target-${a}`}>
              <AssetName asset={a} />
            </label>
            <span className="amount amount-pct">
              <input
                id={`ob-target-${a}`}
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

      <StepNav
        onBack={onBack}
        next={
          <button type="button" className="btn btn-primary" onClick={onFinish} disabled={!balanced}>
            Voir mon allocation <ArrowRight size={16} aria-hidden="true" />
          </button>
        }
      />
    </section>
  )
}
