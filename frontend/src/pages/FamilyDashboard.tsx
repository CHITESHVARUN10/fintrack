import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import type { FamilyAnalytics } from '../types/api'
import { LoadingBlock } from '../components/ui/PageHeader'
import { analyticsService } from '../services/api'
import { apiClient } from '../services/apiClient'
import { formatCurrency, indiaDateKey } from '../lib/format'
import { AreaTrend } from '../components/charts/ChartKit'
import { compactINR } from '../components/charts/chartTheme'
import { TickDonut, VerticalBars } from '../components/family/WorkspaceCharts'
import { CATEGORY_SERIES, LINE_COLORS, MODE_COLORS } from '../components/family/workspaceTheme'
import './family-workspace.css'
import { FinanceCover, FinanceMetric } from '../components/ledger/FinanceCover'
import './family-dashboard.css'

const MODES = ['UPI', 'BANK', 'CASH', 'CARD', 'OTHER'] as const

function todayISO() {
  return indiaDateKey(new Date())
}

function monthStartISO() {
  return todayISO().slice(0, 8) + '01'
}

function calendarMonth(month: string) {
  const start = new Date(month + '-01T00:00:00Z')
  const end = new Date(start)
  end.setUTCMonth(end.getUTCMonth() + 1, 0)
  return { from: start.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10) }
}

function quickRange(preset: string) {
  const to = todayISO()
  const start = new Date(to + 'T00:00:00Z')
  if (preset === 'Last month') {
    start.setUTCDate(0)
    return calendarMonth(start.toISOString().slice(0, 7))
  }
  if (preset === 'Month to date') return { from: to.slice(0, 8) + '01', to }
  start.setUTCDate(start.getUTCDate() - (preset === 'Last 7 days' ? 6 : 29))
  return { from: start.toISOString().slice(0, 10), to }
}

const periodDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
function displayDate(value: string) {
  return periodDate.format(new Date(value + 'T00:00:00Z'))
}

function shortDayLabel(iso: string) {
  return iso.slice(5)
}

export function FamilyDashboard() {
  const { user, members } = useAuth()
  const familyId = user?.familyAccountId
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [from, setFrom] = useState(monthStartISO)
  const [to, setTo] = useState(todayISO)
  // Chips express exclusion (a filter is active only when it is unchecked),
  // so an empty selection means "everything" and the UI stays honest after a
  // reset. The request only sends a parameter when something is excluded.
  const [excludedMembers, setExcludedMembers] = useState<string[]>([])
  const [excludedModes, setExcludedModes] = useState<string[]>([])
  const [category, setCategory] = useState('')
  const [categoryOptions, setCategoryOptions] = useState<string[]>([])
  const [request, setRequest] = useState<Record<string, string>>(() => ({ from: monthStartISO(), to: todayISO() }))
  const [data, setData] = useState<FamilyAnalytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!familyId) return
    const controller = new AbortController()
    apiClient.get('/recipients/categories', { signal: controller.signal })
      .then(({ data }) => setCategoryOptions(data.categories || []))
      .catch(() => {})
    return () => controller.abort()
  }, [familyId])

  const memberOptions = useMemo(() => {
    if (members.length) {
      return members.map((m) => ({ id: m.id, name: m.name || m.email || 'Member' }))
    }
    return (data?.byMember || []).map((m) => ({
      id: m.memberId,
      name: m.name || m.memberName || 'Member',
    }))
  }, [members, data])

  useEffect(() => {
    if (!familyId) return
    let current = true
    analyticsService.family(request).then(result => {
      if (current) setData(result)
    }).catch(() => {
      if (current) {
        setData(null)
        setError('Could not load family analytics. Apply the filters to try again.')
      }
    }).finally(() => {
      if (current) setLoading(false)
    })
    return () => { current = false }
  }, [familyId, request])

  const chooseRange = (range: { from: string; to: string }) => {
    setFrom(range.from)
    setTo(range.to)
  }

  const allowedMembers = memberOptions.filter(member => !excludedMembers.includes(member.id))
  const allowedModes = MODES.filter(mode => !excludedModes.includes(mode))
  const validation = from && to && from > to ? 'Choose an end date on or after the start date.'
    : from && to && (Date.parse(to) - Date.parse(from)) / 86400000 > 365 ? 'Choose a range of up to one year.'
    : !allowedModes.length ? 'Select at least one payment mode.'
    : memberOptions.length && !allowedMembers.length ? 'Select at least one member.' : ''

  const fetchRange = (params: Record<string, string>) => {
    setLoading(true)
    setError(null)
    setRequest(params)
  }

  const load = () => {
    if (validation) return
    const params: Record<string, string> = {}
    if (from) params.from = from
    if (to) params.to = to
    if (category) params.categories = category
    if (excludedMembers.length && allowedMembers.length) params.members = allowedMembers.map(member => member.id).join(',')
    if (excludedModes.length) params.modes = allowedModes.join(',')
    fetchRange(params)
    setFiltersOpen(false)
  }

  const reset = () => {
    const range = quickRange('Month to date')
    chooseRange(range)
    setCategory('')
    setExcludedMembers([])
    setExcludedModes([])
    fetchRange(range)
    setFiltersOpen(false)
  }

  const month = from && calendarMonth(from.slice(0, 7)).from === from && calendarMonth(from.slice(0, 7)).to === to
    ? from.slice(0, 7) : ''
  const categories = Array.from(new Set([...categoryOptions, ...(data?.byCategory || []).map(row => row.category), category])).filter(Boolean).sort()
  const reportPeriod = request.from && request.to ? displayDate(request.from) + ' – ' + displayDate(request.to)
    : request.from ? 'From ' + displayDate(request.from) : request.to ? 'Through ' + displayDate(request.to) : 'All dates'

  const summary = data?.summary
  const totalSpend = (summary?.actualExpenditurePaise || 0) / 100

  const memberSlices = useMemo(
    () => (data?.byMemberShare || []).map((m) => ({ label: m.name || m.memberName || 'Member', value: m.spend })),
    [data],
  )
  const categorySlices = useMemo(
    () => (data?.byCategoryShare || data?.byCategory || []).map((c) => ({ label: c.category, value: c.spend })),
    [data],
  )
  const vendorSlices = useMemo(
    () => (data?.byVendorShare || data?.topVendors || []).map((v) => ({ label: v.vendor, value: v.spend })),
    [data],
  )
  const modeSlices = useMemo(
    () =>
      (data?.byModeShare || data?.byMode || []).map((m) => ({
        label: m.mode,
        value: m.spend,
        color: MODE_COLORS[m.mode] ?? undefined,
      })),
    [data],
  )

  const memberBars = useMemo(
    () =>
      (data?.byMember || []).map((m, i) => ({
        label: m.name || m.memberName || 'Member',
        value: m.spend,
        color: CATEGORY_SERIES[i % CATEGORY_SERIES.length],
      })),
    [data],
  )

  // Heatmap tiers use the range's own quantiles, so the scale adapts to the
  // data instead of hardcoding rupee brackets.
  const heatBands = useMemo(() => {
    const vals = (data?.heatmap || [])
      .map((h) => h.spendPaise)
      .filter((v) => v > 0)
      .sort((a, b) => a - b)
    const q = (pct: number) => {
      if (!vals.length) return 0
      const idx = Math.ceil(pct * vals.length) - 1
      return vals[Math.max(0, Math.min(vals.length - 1, idx))]
    }
    return { q20: q(0.2), q40: q(0.4), q60: q(0.6), q80: q(0.8) }
  }, [data])

  const highestDate = data?.highestDay?.date
  const singleMonth = data?.monthlyArea?.length === 1 ? data.monthlyArea[0] : null

  if (!familyId) return (
    <div className="fw-page family-report finance-view">
      <FinanceCover page="family" title="Family dashboard" detail="Household spending" />
      <div className="fw-card fw-stack">
        <p>Create or join a family to see shared spending.</p>
        <Link to="/settings#family">Create or join a family</Link>
      </div>
    </div>
  )

  return (
    <div className="fw-page family-report finance-view">
      <FinanceCover page="family" title="Family dashboard" detail={reportPeriod}>
        {data && !loading && <div className="finance-metrics">
          <FinanceMetric label="Actual spend" value={formatCurrency(totalSpend)}
            note={data.expenseCount == null ? `${data.totalCount} total transactions` : `${data.expenseCount} ${data.expenseCount === 1 ? 'expense' : 'expenses'}`} />
          <FinanceMetric label="Daily average" value={formatCurrency(data.avgDaily || 0)} note="Per day in this period" />
          <FinanceMetric label="Transfers" value={formatCurrency((summary?.internalTransfersPaise || 0) / 100)} note="Excluded from spending" />
          <FinanceMetric label="Highest day" value={data.highestDay && data.highestDay.spendPaise > 0 ? formatCurrency(data.highestDay.spend) : '—'}
            note={data.highestDay && data.highestDay.spendPaise > 0 ? displayDate(data.highestDay.date) : 'No spending'} />
        </div>}
        <div className="finance-rail">
          <span>{[
            request.members ? memberOptions.filter(m => request.members.split(',').includes(m.id)).map(m => m.name).join(', ') : 'All members',
            request.categories || 'All categories', request.modes?.split(',').join(', ') || 'All payment modes',
          ].join(' · ')}</span>
          <button type="button" className="finance-btn" aria-expanded={filtersOpen} aria-controls="family-filters"
            onClick={() => setFiltersOpen(open => !open)}>{filtersOpen ? 'Hide filters' : 'Report filters'} {filtersOpen ? '−' : '+'}</button>
        </div>
      </FinanceCover>

      {error && (
        <div className="fw-status fw-status--error" role="alert">
          {error}
        </div>
      )}

      <div className="fw-flow">
        <section hidden={!filtersOpen} id="family-filters" className="fw-card family-controls" aria-label="Dashboard filters">
          <div className="family-period-bar"><h2>Reporting period</h2>
            <div className="family-presets">{['Month to date', 'Last month', 'Last 7 days', 'Last 30 days'].map(preset => {
              const range = quickRange(preset)
              return <button key={preset} type="button" aria-pressed={range.from === from && range.to === to}
                onClick={() => chooseRange(range)}>{preset}</button>
            })}</div>
          </div>
          <div className="family-dates">
          <label className="fw-field"><span className="fw-label">Specific month</span>
            <input type="month" className="fw-input fw-mono" value={month} onChange={event => {
              if (!event.target.value) chooseRange({ from: '', to: '' })
              else if (event.target.validity.valid) chooseRange(calendarMonth(event.target.value))
            }} /></label>
          <label className="fw-field fw-field--date">
            <span className="fw-label">From</span>
            <input className="fw-input fw-mono" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className="fw-field fw-field--date">
            <span className="fw-label">To</span>
            <input className="fw-input fw-mono" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>

          <label className="fw-field"><span id="family-category-label" className="fw-label">Category</span>
            <select className="fw-input" aria-labelledby="family-category-label" value={category} onChange={event => setCategory(event.target.value)}>
              <option value="">All categories</option>{categories.map(name => <option key={name}>{name}</option>)}
            </select></label>
          </div>
          <div className="family-breakdowns"><div className="fw-field" style={{ flex: '1 1 220px' }}>
            <span className="fw-label">Members</span>
            <div className="fw-chips">
              {memberOptions.length === 0 && (
                <span className="fw-muted" style={{ fontSize: 12 }}>
                  No household members found
                </span>
              )}
              {memberOptions.map((m) => {
                const active = !excludedMembers.includes(m.id)
                return (
                  <button
                    key={m.id}
                    aria-label={m.name}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setExcludedMembers((prev) =>
                        active ? [...prev, m.id] : prev.filter((x) => x !== m.id),
                      )
                    }
                    className={`fw-chip${active ? ' is-active' : ''}`}
                  >
                    {m.name}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="fw-field" style={{ flex: '1 1 260px' }}>
            <span className="fw-label">Payment mode</span>
            <div className="fw-chips">
              {MODES.map((mode) => {
                const active = !excludedModes.includes(mode)
                return (
                  <button
                    key={mode}
                    aria-label={mode}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setExcludedModes((prev) => (active ? [...prev, mode] : prev.filter((x) => x !== mode)))
                    }
                    className={`fw-chip${active ? ' is-active' : ''}`}
                  >
                    {mode}
                  </button>
                )
              })}
            </div>
          </div>

          </div>
          <div className="family-apply">
          {validation && <p role="status">{validation}</p>}
          <div className="fw-filterbar__actions">
            <button type="button" className="fw-btn" onClick={load} disabled={loading || !!validation}>
              {loading ? 'Loading…' : 'Apply filters'}
            </button>
            <button type="button" className="fw-btn fw-btn--white" onClick={reset} disabled={loading}>
              Reset
            </button>
          </div></div>
        </section>

        <p className="finance-muted">
          Other members’ spending appears for months they have shared. <Link className="finance-link" to="/settings#sharing">Manage month sharing</Link>
        </p>

        {loading && <LoadingBlock label="Loading family analytics…" />}

        {data && !loading && (
          <>
            <div className="fw-card fw-stack">
              <div className="fw-split">
                <h2 className="fw-card-title">
                  Monthly income and expenses
                </h2>
                <div className="fw-legend">
                  <span className="fw-legend-item">
                    <span className="fw-swatch" style={{ background: 'var(--nb-teal)' }} />
                    Income
                  </span>
                  <span className="fw-legend-item">
                    <span className="fw-swatch" style={{ background: 'var(--nb-pink)' }} />
                    Expense
                  </span>
                </div>
              </div>
              {(data.monthlyArea || []).length === 0 ? (
                <div className="fw-empty">No monthly data in this range.</div>
              ) : singleMonth ? (
                <div className="family-comparison">
                  {(['income', 'expense'] as const).map(key => {
                    const maximum = Math.max(singleMonth.income, singleMonth.expense, 1)
                    return <div key={key}>
                      <div className="finance-split">
                        <span>{key === 'income' ? 'Income' : 'Expense'} · {singleMonth.month}</span>
                        <strong>{formatCurrency(singleMonth[key])}</strong>
                      </div>
                      <div className="family-track" aria-hidden="true">
                        <div style={{ width: `${singleMonth[key] / maximum * 100}%`, background: LINE_COLORS[key] }} />
                      </div>
                    </div>
                  })}
                </div>
              ) : (
                <AreaTrend
                  data={data.monthlyArea}
                  xKey="month"
                  height={240}
                  legend={false}
                  series={[
                    { key: 'income', name: 'Income', color: LINE_COLORS.income, fill: 'var(--nb-teal)' },
                    { key: 'expense', name: 'Expense', color: LINE_COLORS.expense, fill: 'var(--nb-pink)' },
                  ]}
                  valueFormat={compactINR}
                />
              )}
            </div>

            <div className="fw-grid-3">
              <div className="fw-card fw-stack" style={{ gap: 8 }}>
                <h2 className="fw-card-title">Member share</h2>
                <TickDonut
                  slices={memberSlices}
                  total={totalSpend}
                  centerLabel="Spent"
                  emptyLabel="No member spend in this range."
                  footer={`Total ${formatCurrency(totalSpend)} shared across ${memberSlices.filter((m) => m.value > 0).length} member${memberSlices.filter((m) => m.value > 0).length === 1 ? '' : 's'}`}
                />
              </div>

              <div className="fw-card fw-stack" style={{ gap: 8 }}>
                <h2 className="fw-card-title">Category share</h2>
                <TickDonut
                  slices={categorySlices}
                  total={totalSpend}
                  centerLabel="Spent"
                  emptyLabel="No category spend in this range."
                />
              </div>

              <div className="fw-card fw-stack" style={{ gap: 8 }}>
                <h2 className="fw-card-title">Vendor share</h2>
                <TickDonut
                  slices={vendorSlices}
                  total={totalSpend}
                  centerLabel="Spent"
                  emptyLabel="No vendor spend in this range."
                />
              </div>
            </div>

            <div className="fw-grid-2">
              <div className="fw-card fw-stack">
                <div className="fw-split">
                  <h2 className="fw-card-title">Spend over time</h2>
                  {data.highestDay && data.highestDay.spendPaise > 0 && (
                    <span className="fw-tag fw-tag--accent">
                      PEAK {shortDayLabel(data.highestDay.date)} · {formatCurrency(data.highestDay.spend)}
                    </span>
                  )}
                </div>
                {(data.timeSeries || []).length === 0 ? (
                  <div className="fw-empty">No spend in range.</div>
                ) : (
                  <AreaTrend
                    data={data.timeSeries}
                    xKey="date"
                    height={230}
                    legend={false}
                    series={[{ key: 'spend', name: 'Spend', color: LINE_COLORS.spend, fill: 'var(--nb-yellow)' }]}
                    valueFormat={compactINR}
                  />
                )}
              </div>

              <div className="fw-card fw-stack">
                <h2 className="fw-card-title">By category</h2>
                {categorySlices.length === 0 ? (
                  <div className="fw-empty">No category data in this range.</div>
                ) : (
                  <div className="fw-stack" style={{ gap: 13 }}>
                    {categorySlices
                      .slice()
                      .sort((a, b) => b.value - a.value)
                      .map((c) => {
                        const max = Math.max(1, ...categorySlices.map((s) => s.value))
                        return (
                          <div key={c.label} className="fw-catbar">
                            <div className="fw-catbar__meta">
                              <span>{c.label}</span>
                              <span>{compactINR(c.value)}</span>
                            </div>
                            <div className="fw-catbar__track">
                              <div
                                className="fw-catbar__fill"
                                style={{ width: `${Math.round((c.value / max) * 100)}%` }}
                              />
                            </div>
                          </div>
                        )
                      })}
                  </div>
                )}
              </div>
            </div>

            <div className="fw-grid-2">
              <div className="fw-card">
                <h2 className="fw-card-title" style={{ marginBottom: 10 }}>
                  By member
                </h2>
                <VerticalBars data={memberBars} height={220} />
              </div>

              <div className="fw-card fw-stack" style={{ gap: 10 }}>
                <h2 className="fw-card-title">Top vendors</h2>
                {(data.topVendors || []).length === 0 ? (
                  <div className="fw-empty">No vendors in this range.</div>
                ) : (
                  data.topVendors.slice(0, 8).map((v, i) => (
                    <div key={v.vendor} className="fw-ranked">
                      <span>
                        {i + 1}. {v.vendor}
                      </span>
                      <span>
                        {formatCurrency(v.spend)} <span className="fw-ranked__muted">×{v.count}</span>
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="fw-grid-2">
              <div className="fw-card fw-stack" style={{ gap: 8 }}>
                <h2 className="fw-card-title">By mode</h2>
                <TickDonut
                  slices={modeSlices}
                  total={totalSpend}
                  centerLabel="Spent"
                  legendColumns={3}
                  emptyLabel="No mode data in this range."
                />
              </div>

              <div className="fw-card fw-stack" style={{ gap: 10 }}>
                <h2 className="fw-card-title">Top vendors by member</h2>
                {(data.byMemberByVendor || []).length === 0 ? (
                  <div className="fw-empty">No member-vendor pairs in this range.</div>
                ) : (
                  data.byMemberByVendor.slice(0, 8).map((r) => (
                    <div key={`${r.memberId}-${r.vendor}`} className="fw-ranked">
                      <span>
                        {r.memberName} → {r.vendor}
                      </span>
                      <span>
                        {formatCurrency(r.spend)} <span className="fw-ranked__muted">×{r.count}</span>
                      </span>
                    </div>
                  ))
                )}
                <p className="fw-muted" style={{ fontSize: 11 }}>
                  Shows how much each user spent on each vendor.
                </p>
              </div>
            </div>

            <div className="fw-card">
              <div className="fw-split">
                <h2 className="fw-card-title">
                  Daily heatmap
                </h2>
                <span className="fw-mono" style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-secondary)' }}>
                  darker = higher spend
                </span>
              </div>

              {(data.heatmap || []).length === 0 ? (
                <div className="fw-empty">No days in this range.</div>
              ) : (
                <>
                  <div className="fw-heat">
                    {data.heatmap.map((h) => {
                      const v = h.spendPaise
                      const { q20, q40, q60 } = heatBands
                      const level = v === 0 ? 0 : v <= q20 ? 1 : v <= q40 ? 2 : v <= q60 ? 3 : 4
                      return (
                        <button
                          key={h.date}
                          type="button"
                          className={`fw-heat__cell lvl-${level}`}
                          title={`${h.date}: ${v ? formatCurrency(h.spend) : 'no spend'}${h.date === highestDate && v > 0 ? ' — highest day' : ''}`}
                          aria-label={`${h.date}: ${v ? formatCurrency(h.spend) : 'no spend'}`}
                        >
                          <span className="fw-heat__day">{shortDayLabel(h.date)}</span>
                          <span className="fw-heat__amt">{v ? compactINR(h.spend) : '—'}</span>
                        </button>
                      )
                    })}
                  </div>

                  <div className="fw-scale">
                    <span>SCALE</span>
                    <span className="fw-swatch" style={{ background: 'var(--bg-card)' }} /> 0
                    <span className="fw-swatch" style={{ background: 'var(--heat-2)' }} />
                    <span className="fw-swatch" style={{ background: 'var(--heat-3)' }} />
                    <span className="fw-swatch" style={{ background: 'var(--heat-4)' }} />
                    <span className="fw-swatch" style={{ background: 'var(--heat-6)' }} /> max
                    <span className="fw-muted" style={{ fontSize: 11, marginLeft: 'auto' }}>
                      Empty days shown at the lowest step — not gaps
                    </span>
                  </div>
                </>
              )}
            </div>
          </>
        )}

        {!data && !loading && !error && (
          <div className="fw-card">
            <div className="fw-empty">
              No family analytics yet. Apply a range once your household has transactions.
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
