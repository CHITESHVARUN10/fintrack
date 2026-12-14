import { FinanceCover } from '../components/ledger/FinanceCover'
import './records.css'
import './money.css'
import type { ImportResult } from '../types/api'
import { formatCurrency, indiaDateKey } from '../lib/format'
import { toApiError } from '../lib/apiError'
import { useEffect, useState, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { importService } from '../services/api'
import { apiClient } from '../services/apiClient'
import { Icon } from '../components/ui/Icon'
import { useAuth } from '../context/AuthContext'
import { LedgerEmpty, LedgerNotice, LedgerOverlay } from '../components/ledger/LedgerShell'

type HistoryItem = { batchId: string; fileName?: string; source: string; total: number; created: number; reconciled: number; pendingReview: number; deduped: number; failed: number; status: string; createdAt: string; createdBy?: { name: string; email: string } }

function SuccessOverlay({ show, summary, partial, onClose, onView }: { show: boolean; summary?: string; partial?: boolean; onClose: () => void; onView: () => void }) {
  if (!show) return null
  return (
    <LedgerOverlay onClose={onClose} label={partial ? 'Import partially complete' : 'Import successful'}>
      <div className="led-modal led-modal-sm">
        <div className="led-modal-body" style={{ alignItems: 'center', padding: '32px 26px 28px', gap: 14 }}>
          <div className="led-success-circle">
            <Icon name="check" className="text-4xl" />
          </div>
          <h2 className="led-success-title">{partial ? 'Import partially complete' : 'Import successful'}</h2>
          {summary && <p className="led-success-summary">{summary}</p>}
          <div className="led-row" style={{ gap: 10, marginTop: 8, width: '100%', justifyContent: 'center' }}>
            <button onClick={onView} className="led-btn">View Transactions</button>
            <button onClick={onClose} className="led-btn led-btn-white">Close</button>
          </div>
        </div>
      </div>
    </LedgerOverlay>
  )
}

function statusClass(status: string) {
  if (status === 'success') return 'led-tag led-tag-green'
  if (status === 'partial') return 'led-tag led-tag-yellow'
  return 'led-tag led-tag-red'
}

export function ImportPage() {
  const nav = useNavigate()
  const { user } = useAuth()
  const hasNoFamily = !user?.familyAccountId
  const [bankResult, setBankResult] = useState<ImportResult | null>(null)
  const [shotResult, setShotResult] = useState<ImportResult | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [busy, setBusy] = useState<'bank' | 'shot' | null>(null)
  const [success, setSuccess] = useState<{ msg: string; from?: string; to?: string; partial?: boolean } | null>(null)

  const [historyState, setHistoryState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [source, setSource] = useState('all')
  const request = useRef(0)
  function loadHistory() {
    const version = ++request.current
    return apiClient.get<{ batches: HistoryItem[] }>('/imports/history').then(response => {
      if (version !== request.current) return
      if (!Array.isArray(response.data.batches)) throw new Error('Missing import history')
      setHistory(response.data.batches)
      setHistoryState('ready')
    }).catch(() => {
      if (version === request.current) setHistoryState('error')
    })
  }
  useEffect(() => { if (!hasNoFamily) void loadHistory() }, [hasNoFamily])
  const recent = history.filter(batch => source === 'all' || batch.source === source)

  function selectedFile(input: HTMLInputElement) {
    const file = input.files?.[0]
    if (file && file.size > 15 * 1024 * 1024) {
      setErr('Choose a file up to 15 MB.')
      input.value = ''
      return
    }
    return file
  }

  async function onBank(e: React.ChangeEvent<HTMLInputElement>) {
    const f = selectedFile(e.currentTarget); if (!f) return
    setSource('all'); setErr(null); setBankResult(null); setBusy('bank')
    try {
      const r = { ...await importService.bank(f), fileName: f.name }
      setBankResult(r)
      loadHistory()
      if (r.status === 'duplicate_file') { setErr(r.message || `Already imported — ${r.batch?.total||''} rows on ${r.batch?.createdAt||''}`); setBankResult(r); return }
      if (r.status === 'failed') { setErr(`${f.name}: ${r.message || 'No transactions could be imported. Check the statement format and choose the file again.'}`); return }
      if (r.total > 0 && (r.status === 'success' || r.status === 'partial')) {
        const s = r.summary || { created: 0, reconciled: 0, pendingReview: 0, deduped: 0, failed: 0 }
        const msg = `Imported ${r.total} ${r.total === 1 ? 'row' : 'rows'} • ${s.created} new • ${s.reconciled} reconciled • ${s.deduped} deduped${s.pendingReview ? ` • ${s.pendingReview} pending review` : ''}`
        setSuccess({ msg: s.failed ? `${msg} • ${s.failed} failed` : msg, from: r.periodFrom ? indiaDateKey(new Date(r.periodFrom)) : undefined, to: r.periodTo ? indiaDateKey(new Date(r.periodTo)) : undefined, partial: r.status === 'partial' })
      }
    } catch (caught: unknown) { const ex = toApiError(caught); setErr(ex.response?.data?.error || ex.response?.data?.message || ex.message) }
    finally { setBusy(null); (e.target as HTMLInputElement).value = '' }
  }

  async function onShot(e: React.ChangeEvent<HTMLInputElement>) {
    const f = selectedFile(e.currentTarget); if (!f) return
    setSource('all'); setErr(null); setShotResult(null); setBusy('shot')
    try {
      const r = { ...await importService.screenshot(f), fileName: f.name }
      setShotResult(r)
      loadHistory()
      if (r.status === 'duplicate_file') { setErr(r.message || 'Already imported'); setShotResult(r); return }
      if (r.status === 'success') setSuccess({ msg: 'Screenshot processed.' })
      else setErr(`${f.name}: ${r.message || 'Could not read this screenshot. Choose another image and try again.'}`)
    } catch (caught: unknown) { const ex = toApiError(caught); setErr(ex.response?.data?.error || ex.message) }
    finally { setBusy(null); (e.target as HTMLInputElement).value = '' }
  }

  return (
    <div className="finance-view led-page records import-view">
      <FinanceCover page="imports" title="Import transactions" detail="Add a bank statement or a UPI screenshot to your ledger.">
        <div className="finance-rail">
          <span>Up to 15 MB per file · FinStack checks for duplicates.</span>
          <Link to="/transactions">View transactions →</Link>
        </div>
      </FinanceCover>
      {hasNoFamily && (
        <div className="led-banner">
          <div className="led-row" style={{ minWidth: 0 }}>
            <Icon name="group_add" />
            <span className="led-banner-title">You need a family to import. Create a new family or join one, then try again.</span>
          </div>
          <Link to="/settings#family" className="led-btn led-btn-white led-btn-sm">Create / Join Family</Link>
        </div>
      )}
      {err && (
        <LedgerNotice tone="error">
          <span className="led-notice-mark">!</span>
          <span>{err}</span>
        </LedgerNotice>
      )}

      <div className="upload-options">
        <div className="led-card led-upload-card">
          <div>
            <h2><Icon name="description" /> Bank statement</h2>
            <p className="led-page-sub" style={{ marginTop: 8 }}>
              Choose a CSV or Excel file with date, description and amount columns. Include Dr / Cr if your bank uses it.
            </p>
          </div>
          <div>
            <label className={`led-file-btn${busy || hasNoFamily ? ' led-file-btn-disabled' : ''}`}>
              {hasNoFamily ? 'Create a family first' : busy === 'bank' ? 'Importing…' : 'Choose File'}
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={onBank}
                className="sr-only"
                disabled={busy !== null || hasNoFamily}
              />
            </label>
            {bankResult && (
              <div>
                <div className="led-result-head">
                  File: {bankResult.fileName || '—'} <span className={statusClass(bankResult.status)}>{bankResult.status.replace('_', ' ')}</span>
                </div>
                {bankResult.summary && (
                  <div className="led-tiny" style={{ marginBottom: 4 }}>
                    new {bankResult.summary.created} • reconciled {bankResult.summary.reconciled} • pending {bankResult.summary.pendingReview} • deduped {bankResult.summary.deduped} • failed {bankResult.summary.failed}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="led-card led-upload-card">
          <div>
            <h2><Icon name="image" /> UPI screenshot</h2>
            <p className="led-page-sub" style={{ marginTop: 8 }}>
              Choose a payment screenshot. Gemini reads the amount, date and UPI details from the image.
            </p>
          </div>
          <div>
            <label className={`led-file-btn led-file-btn-white${busy || hasNoFamily ? ' led-file-btn-disabled' : ''}`}>
              {hasNoFamily ? 'Create a family first' : busy === 'shot' ? 'Extracting…' : 'Choose Image'}
              <input
                type="file"
                accept="image/*"
                onChange={onShot}
                className="sr-only"
                disabled={busy !== null || hasNoFamily}
              />
            </label>
            {shotResult && (
              <div>
                <div className="led-result-head">
                  {shotResult.fileName || 'Screenshot'} <span className={statusClass(shotResult.status)}>{shotResult.status.replace('_', ' ')}</span>
                </div>
                {shotResult.parsed && <p>{formatCurrency(shotResult.parsed.amountPaise / 100)}{shotResult.parsed.recipient?.name ? ` · ${shotResult.parsed.recipient.name}` : ''}</p>}
              </div>
            )}
          </div>
        </div>
      </div>

      {!hasNoFamily && <section className="finance-panel import-log">
        <div className="finance-split">
          <h2>Recent imports</h2>
          <div className="finance-choice" role="group" aria-label="Import source">
            {Object.entries({ all: 'All', BANK_STATEMENT: 'Bank', SCREENSHOT: 'Screenshots' }).map(([key, label]) =>
              <button key={key} aria-pressed={source === key} onClick={() => setSource(key)}>{label}</button>
            )}
          </div>
        </div>
        {historyState === 'loading' ? <p role="status">Loading history…</p>
          : historyState === 'error' ? <LedgerNotice tone="error">Could not load history. <button className="finance-link" onClick={loadHistory}>Retry</button></LedgerNotice>
          : recent.length === 0 ? <LedgerEmpty title={history.length ? 'No matching imports' : 'No imports yet'}>
            {history.length ? 'Choose All to see recent uploads.' : 'Your files will appear here after you import them.'}
          </LedgerEmpty> : recent.map(h => (
            <details key={h.batchId}>
              <summary>
                <span>
                  <strong>{h.fileName || h.batchId.slice(0, 8)}</strong>
                  <small>{h.source === 'BANK_STATEMENT' ? 'Bank' : 'Screenshot'} · {new Date(h.createdAt).toLocaleString('en-IN')} · {h.createdBy?.name || '—'}</small>
                </span>
                <span>{h.total} {h.total === 1 ? 'row' : 'rows'} · {h.created} new · {h.deduped} duplicates</span>
                <span className={statusClass(h.status)}>{h.status}</span>
                <Icon name="expand_more" />
              </summary>
              <p>{h.reconciled} reconciled · {h.pendingReview} pending review · {h.failed} failed</p>
            </details>
          ))}
      </section>}

      <SuccessOverlay
        show={!!success}
        summary={success?.msg}
        partial={success?.partial}
        onClose={() => setSuccess(null)}
        onView={() => {
          const params = new URLSearchParams()
          if (success?.from) params.set('from', success.from)
          if (success?.to) params.set('to', success.to)
          nav(params.size ? `/transactions?${params}` : '/transactions')
          setSuccess(null)
        }}
      />
    </div>
  )
}
