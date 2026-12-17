import { useRef, useState } from 'react'
import { Download, Plus, Trash2, Upload } from 'lucide-react'
import type { Portfolio } from '../hooks/usePortfolio'
import { ACCOUNT_TYPES, ASSETS, ASSET_LABELS, type AccountType, type Broker } from '../lib/constants'
import { formatEur } from '../lib/format'
import { exportPayload, parseImport } from '../lib/storage'
import { AmountInput, Panel, assetVar, balanceOf } from './ui'

type Notice = { tone: 'info' | 'error'; text: string; undo?: { broker: Broker; index: number } }

const downloadBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function PortfolioEditor({ portfolio }: { portfolio: Portfolio }) {
  const { state, rows, total, piloted, setAmount, setBroker, addBroker, removeBroker, restoreBroker, replaceAll } = portfolio
  const [notice, setNotice] = useState<Notice | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const rowByAsset = Object.fromEntries(rows.map((r) => [r.asset, r]))

  const onExport = async () => {
    const filename = `portfolio-2026-v3-${new Date().toISOString().slice(0, 10)}.json`
    const blob = new Blob([JSON.stringify(exportPayload(state), null, 2)], { type: 'application/json' })
    try {
      if ('showSaveFilePicker' in window) {
        // API File System Access (Chrome, Edge) : choix de l'emplacement.
        const handle = await (window as unknown as { showSaveFilePicker: (o: object) => Promise<FileSystemFileHandle> }).showSaveFilePicker({
          suggestedName: filename,
          types: [{ description: 'JSON', accept: { 'application/json': ['.json'] } }],
        })
        const w = await handle.createWritable()
        await w.write(blob)
        await w.close()
        setNotice({ tone: 'info', text: 'Export enregistré.' })
        return
      }
      downloadBlob(blob, filename)
      setNotice({ tone: 'info', text: `Export téléchargé : ${filename}` })
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return
      setNotice({ tone: 'error', text: 'L’export a échoué dans ce navigateur.' })
    }
  }

  const onImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const next = parseImport(JSON.parse(await file.text()))
      replaceAll(next)
      setNotice({ tone: 'info', text: `Import réussi : ${file.name} (${next.brokers.length} comptes).` })
    } catch (err) {
      setNotice({ tone: 'error', text: err instanceof SyntaxError ? 'Fichier illisible : JSON invalide.' : (err as Error).message })
    }
  }

  const onRemove = (b: Broker, index: number) => {
    removeBroker(b.id)
    setNotice({ tone: 'info', text: `Compte « ${b.name} » supprimé.`, undo: { broker: b, index } })
  }

  return (
    <Panel
      title="Comptes et montants"
      description="Saisissez la valeur actuelle de chaque classe d’actifs par compte. Tout est enregistré automatiquement."
      actions={
        <>
          <button type="button" className="btn btn-quiet" onClick={() => fileRef.current?.click()}>
            <Upload size={16} aria-hidden="true" /> Importer
          </button>
          <button type="button" className="btn btn-quiet" onClick={onExport}>
            <Download size={16} aria-hidden="true" /> Exporter
          </button>
          <button type="button" className="btn btn-primary" onClick={addBroker}>
            <Plus size={16} aria-hidden="true" /> Ajouter un compte
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" onChange={onImport} hidden />
        </>
      }
    >
      {notice ? (
        <div className={`notice notice-${notice.tone}`} role={notice.tone === 'error' ? 'alert' : 'status'}>
          <span>{notice.text}</span>
          {notice.undo ? (
            <button
              type="button"
              className="link-btn"
              onClick={() => {
                restoreBroker(notice.undo!.broker, notice.undo!.index)
                setNotice(null)
              }}
            >
              Annuler
            </button>
          ) : null}
          <button type="button" className="link-btn muted" onClick={() => setNotice(null)} aria-label="Fermer le message">
            Fermer
          </button>
        </div>
      ) : null}

      <div className="table-scroll editor-scroll">
        <table className="editor">
          <colgroup>
            <col className="c-name" />
            <col className="c-type" />
            {ASSETS.map((a) => (
              <col key={a} />
            ))}
            <col className="c-total" />
            <col className="c-del" />
          </colgroup>
          <thead>
            <tr>
              <th scope="col" className="sticky-col">Compte</th>
              <th scope="col">Type</th>
              {ASSETS.map((a) => (
                <th scope="col" key={a} className="r">
                  <span className="th-asset" title={ASSET_LABELS[a]}>
                    <span className="swatch" style={{ background: assetVar(a) }} aria-hidden="true" />
                    {ASSET_LABELS[a]}
                  </span>
                </th>
              ))}
              <th scope="col" className="r">Total</th>
              <th scope="col">
                <span className="visually-hidden">Supprimer</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {state.brokers.map((b, i) => {
              const sum = ASSETS.reduce((s, a) => s + b.assets[a], 0)
              return (
                <tr key={b.id}>
                  <th scope="row" className="sticky-col">
                    <input
                      className="name-input"
                      type="text"
                      value={b.name}
                      aria-label="Nom du compte"
                      onChange={(e) => setBroker(b.id, { name: e.target.value })}
                    />
                  </th>
                  <td>
                    <select
                      className="select"
                      value={b.type}
                      aria-label={`Type de compte pour ${b.name}`}
                      onChange={(e) => setBroker(b.id, { type: e.target.value as AccountType })}
                    >
                      {ACCOUNT_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </td>
                  {ASSETS.map((a) => (
                    <td key={a}>
                      <AmountInput
                        value={b.assets[a]}
                        onChange={(v) => setAmount(b.id, a, v)}
                        label={`${ASSET_LABELS[a]} pour ${b.name}, en euros`}
                      />
                    </td>
                  ))}
                  <td className="r num strong">{formatEur(sum)}</td>
                  <td className="r">
                    <button type="button" className="icon-btn" onClick={() => onRemove(b, i)} aria-label={`Supprimer ${b.name}`} title={`Supprimer ${b.name}`}>
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr className="foot-total">
              <th scope="row" className="sticky-col">Total réel</th>
              <td />
              {ASSETS.map((a) => (
                <td key={a} className={`r num delta-${balanceOf(rowByAsset[a].diff, state.tolerance)}`}>
                  {formatEur(rowByAsset[a].current)}
                </td>
              ))}
              <td className="r num strong">{formatEur(total)}</td>
              <td />
            </tr>
            <tr className="foot-target">
              <th scope="row" className="sticky-col">Objectif</th>
              <td />
              {ASSETS.map((a) => (
                <td key={a} className="r num muted">
                  {formatEur(rowByAsset[a].target)}
                </td>
              ))}
              <td className="r num muted">{formatEur(piloted)}</td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
      {state.brokers.length === 0 ? (
        <p className="inline-empty">Aucun compte. Ajoutez-en un ou importez un export de la V2 ou de la V3.</p>
      ) : null}
    </Panel>
  )
}
