import { useConfirmation } from '../hooks/useConfirmation'
import type { Budget } from '../types/api'
import { amountInPaise, formatCurrency } from '../lib/format'
import { toApiError } from '../lib/apiError'
import { useState } from 'react'
import { useAsync } from '../hooks/useAsync'
import { apiClient } from '../services/apiClient'
import { LedgerEmpty, LedgerLoading, LedgerNotice } from '../components/ledger/LedgerShell'

import { FinanceCover, FinanceMetric } from '../components/ledger/FinanceCover'
import './budget-report.css'

function titleCase(value: string) {
  return value.slice(0, 1) + value.slice(1).toLowerCase()
}

function money(paise?: number) {
  return formatCurrency((paise ?? 0) / 100)
}

export function Budgets() {
  const confirmAction = useConfirmation()

  const [form, setForm] = useState({ scope:'FAMILY', category:'', period:'MONTHLY', amount:'' })
  const [err, setErr] = useState<string|null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [deletingId, setDeletingId] = useState<string|null>(null)

  const [editing, setEditing] = useState(false)
  const [revision, setRevision] = useState(0)
  const { data, loading, error: loadError } = useAsync(async () => {
    const response = await apiClient.get<Budget[] | { items: Budget[] }>('/budgets')
    return Array.isArray(response.data) ? response.data : response.data.items
  }, [revision])
  const items = data ?? []
  const reload = () => setRevision(previous => previous + 1)

  async function submit(e: React.FormEvent){
    e.preventDefault(); setErr(null); setMessage('')
    const amountPaise = amountInPaise(form.amount)
    if (!amountPaise) { setErr('Enter a budget amount greater than ₹0.'); return }
    setBusy(true)
    try {
      await apiClient.post('/budgets', { scope: form.scope, category: form.category || undefined, period: form.period, amountPaise })
      setMessage('Budget saved.')
      setEditing(false)
      reload()
      setForm({ scope:'FAMILY', category:'', period:'MONTHLY', amount:'' })
    } catch (caught: unknown) {
      const ex = toApiError(caught)
      setErr(ex.response?.data?.error || ex.message)
    } finally { setBusy(false) }
  }

  async function removeBudget(item: Budget) {
    if (!(await confirmAction(`Delete the ${item.scope.toLowerCase()}${item.category ? ` · ${item.category}` : ''} budget?`, 'Your transactions will stay in the ledger.'))) return
    setErr(null)
    setMessage('')
    setDeletingId(item._id)
    try {
      await apiClient.delete(`/budgets/${item._id}`)
      setMessage('Budget deleted.')
      reload()
    } catch (caught: unknown) {
      const ex = toApiError(caught)
      setErr(ex.response?.data?.error || ex.message || 'Delete failed')
    } finally { setDeletingId(null) }
  }

  const families = items.filter(item => item.scope === 'FAMILY')
  const [chosen, setChosen] = useState('')
  const familyBudget = families.find(b => b._id === chosen) ?? families[0]
  const totalCapPaise = familyBudget?.amountPaise || 0
  const spentPaise = familyBudget?.spentPaise || 0
  const headroomPaise = totalCapPaise - spentPaise
  const nearLimit = items.filter((b) => (b.amountPaise || 0) > 0 && (b.spentPaise || 0) / b.amountPaise >= 0.7).length

  const showForm = editing || (!items.length && !loading && !loadError)

  return <div className="finance-view budgets-view">
    <FinanceCover page="budgets" title="Budgets" detail="Track spending against your family, category and member limits.">
      {!loading && !loadError && <div className="finance-metrics">
        <FinanceMetric label={headroomPaise < 0 ? 'Over budget' : 'Family budget left'}
          value={familyBudget ? money(Math.abs(headroomPaise)) : '—'} note={familyBudget ? titleCase(familyBudget.period) : 'No family budget'} />
        <FinanceMetric label="Family limit" value={familyBudget ? money(totalCapPaise) : '—'} />
        <FinanceMetric label="Family spending" value={familyBudget ? money(spentPaise) : '—'} note="Actual expenditure" />
        <FinanceMetric label="At least 70% used" value={nearLimit} note={`Across ${items.length} budgets`} />
      </div>}
      <div className="finance-rail">
        {families.length > 1 ? <label className="finance-field">Family budget
          <select value={familyBudget._id} onChange={event => setChosen(event.target.value)}>
            {families.map(item => <option key={item._id} value={item._id}>{titleCase(item.period)} · {money(item.amountPaise)}</option>)}
          </select>
        </label> : <span>{items.length} active {items.length === 1 ? 'budget' : 'budgets'}</span>}
        {items.length > 0 && <button type="button" className="finance-btn" aria-expanded={showForm}
          onClick={() => setEditing(!editing)}>{showForm ? 'Close form' : '+ New budget'}</button>}
      </div>
    </FinanceCover>
    {loadError && <LedgerNotice tone="error">Could not load budgets. <button className="finance-link" onClick={reload}>Retry</button></LedgerNotice>}
    {message && <LedgerNotice>{message}</LedgerNotice>}
    {err && <LedgerNotice tone="error">{err}</LedgerNotice>}
    {loading && <LedgerLoading />}
    {showForm && <form className="finance-panel" onSubmit={submit}>
      <h2>New budget</h2>
      <fieldset className="budget-fields" disabled={busy}>
        <label className="finance-field">Scope
          <select value={form.scope} onChange={event => {
            const scope = event.target.value
            setForm({ ...form, scope, category: scope === 'CATEGORY' ? form.category : '' })
          }}>
            <option value="FAMILY">Family</option><option value="CATEGORY">Category</option><option value="MEMBER">Member</option>
          </select>
        </label>
        {form.scope === 'CATEGORY' && <label className="finance-field">Category
          <input value={form.category} required onChange={event => setForm({ ...form, category: event.target.value })} placeholder="Groceries" />
        </label>}
        <label className="finance-field">Period
          <select value={form.period} onChange={event => setForm({ ...form, period: event.target.value })}>
            <option value="WEEKLY">Weekly</option><option value="MONTHLY">Monthly</option><option value="YEARLY">Yearly</option>
          </select>
        </label>
        <label className="finance-field">Limit (₹)
          <input type="number" min="0.01" step="0.01" required value={form.amount} placeholder="10,000"
            onChange={event => setForm({ ...form, amount: event.target.value })} />
        </label>
        <button type="submit" className="finance-btn">{busy ? 'Saving…' : 'Save budget'}</button>
      </fieldset>
    </form>}
    {!loading && !loadError && !items.length && <LedgerEmpty title="No budgets yet">Save a limit to track your spending here.</LedgerEmpty>}
    {!loading && !loadError && items.length > 0 && <section className="budget-list" aria-label="Budget details">
      {items.map(item => {
        const spent = item.spentPaise || 0
        const left = item.amountPaise - spent
        const used = item.amountPaise > 0 ? spent / item.amountPaise : 0
        return <article className="finance-panel" key={item._id}>
          <div className="finance-split">
            <div><h2>{item.category || titleCase(item.scope)}</h2>
              <p className="finance-muted">{item.category && titleCase(item.scope) + ' · '}{titleCase(item.period)}</p>
            </div>
            <button className="budget-delete" type="button" disabled={loading || !!deletingId}
              aria-label={`Delete ${item.category || item.scope} budget`} onClick={() => removeBudget(item)}>
              {deletingId === item._id ? 'Deleting…' : 'Delete'}
            </button>
          </div>
          <div className="finance-split"><strong>{money(Math.abs(left))} {left < 0 ? 'over' : 'left'}</strong>
            <span>{Math.round(used * 100)}% used</span></div>
          <div className="budget-usage" aria-hidden="true">
            <span style={{ width: `${Math.min(100, used * 100)}%`, background: used >= 1 ? '#ff8866' : used >= .7 ? '#ffdf38' : '#80cfaa' }} />
          </div>
          <div className="finance-split finance-muted"><span>Spent {money(spent)}</span><span>Limit {money(item.amountPaise)}</span></div>
        </article>
      })}
    </section>}
  </div>
}
