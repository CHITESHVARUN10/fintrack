import { indiaDateKey } from '../lib/format'
import { useState } from 'react'
import { FinanceCover } from '../components/ledger/FinanceCover'
import { Icon } from '../components/ui/Icon'
import { reportService, type ReportKind, type ReportFormat } from '../services/api'
import './budget-report.css'

const reportTypes: { icon: string; title: string; desc: string; kind: ReportKind }[] = [
  {
    icon: 'groups',
    title: 'Family Report',
    desc: 'Household spending by member, category, vendor and payment mode.',
    kind: 'family',
  },
  {
    icon: 'calendar_month',
    title: 'Monthly Summary',
    desc: 'Income, obligations & expenses for one month.',
    kind: 'monthly',
  },
  {
    icon: 'event_repeat',
    title: 'Annual Summary',
    desc: 'Full-year income, obligations & trends.',
    kind: 'annual',
  },
  {
    icon: 'pie_chart',
    title: 'Category Breakdown',
    desc: 'Spending by category over a date range.',
    kind: 'category',
  },
  {
    icon: 'account_balance',
    title: 'Tax Summary',
    desc: 'Deductions, liabilities and tax regime comparison.',
    kind: 'tax',
  },
]

function triggerDownload(blob: Blob, filename: string) {
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.URL.revokeObjectURL(url)
}

function buildParams(kind: ReportKind, from: string, to: string): Record<string, string | number> {
  const p: Record<string, string | number> = { year: Number(from.slice(0, 4)) }
  if (kind === 'monthly') p.month = Number(from.slice(5, 7))
  if (kind === 'category' || kind === 'family') {
    p.from = from
    p.to = to
  }
  return p
}

function buildFilename(kind: ReportKind, from: string, to: string, format: ReportFormat) {
  const year = from.slice(0, 4)
  const ext = format === 'pdf' ? 'pdf' : 'xlsx'
  if (kind === 'family') return `family-report-${from}-to-${to}.${ext}`
  if (kind === 'monthly') return `monthly-report-${year}-${from.slice(5, 7)}.${ext}`
  if (kind === 'annual') return `annual-report-${year}.${ext}`
  if (kind === 'tax') return `tax-summary-${year}.pdf`
  return `expense-report-${from}-to-${to}.${ext}`
}

interface GeneratedReport {
  title: string
  filename: string
  range: string
  format: ReportFormat
  generatedAt: string
  kind: ReportKind
  params: Record<string, string | number>
}

async function fetchReport(kind: ReportKind, params: Record<string, string | number>, format: ReportFormat) {
  return reportService.download(kind, params, format)
}

export function Reports() {
  const [format, setFormat] = useState<'PDF' | 'EXCEL'>('PDF')
  const [selected, setSelected] = useState(0)
  const [month, setMonth] = useState(() => indiaDateKey(new Date()).slice(0, 7))
  const [year, setYear] = useState(() => indiaDateKey(new Date()).slice(0, 4))
  const [rangeStart, setRangeStart] = useState(() => indiaDateKey(new Date()).slice(0, 8) + '01')
  const [to, setTo] = useState(() => indiaDateKey(new Date()))
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Session-only log of what this tab actually downloaded. Nothing is
  // persisted by the backend, so this mirrors the real action and is cleared
  // on reload rather than inventing stored history.
  const [history, setHistory] = useState<GeneratedReport[]>([])

  const active = reportTypes[selected]
  const kind = active.kind
  const usesRange = kind === 'category' || kind === 'family'
  const from = usesRange ? rangeStart : kind === 'monthly' ? month : year
  // Tax reports are PDF only.
  const effectiveFormat: ReportFormat = kind === 'tax' ? 'pdf' : format === 'PDF' ? 'pdf' : 'excel'
  const formatLocked = kind === 'tax'

  const handleGenerate = async () => {
    if (!from || (usesRange && !to)) {
      setError(usesRange ? 'Choose a start date and an end date.' : 'Choose a start date for this report.')
      return
    }
    if (usesRange && from > to) {
      setError('The end date must be on or after the start date.')
      return
    }
    setError(null)
    setLoading(true)
    try {
      const params = buildParams(kind, from, to)
      const filename = buildFilename(kind, from, to, effectiveFormat)
      const blob = await fetchReport(kind, params, effectiveFormat)
      triggerDownload(blob, filename)
      setHistory((prev) => [
        {
          title: active.title,
          filename,
          range: usesRange ? `${from} → ${to}` : from,
          format: effectiveFormat,
          generatedAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
          kind,
          params,
        },
        ...prev,
      ].slice(0, 5))
    } catch {
      setError('Could not generate the report. Please check the date range and try again.')
    } finally {
      setLoading(false)
    }
  }

  // Re-runs the stored request, so the button always reproduces the file it
  // is attached to rather than whatever is currently selected above.
  const handleRedownload = async (entry: GeneratedReport) => {
    setError(null)
    setLoading(true)
    try {
      const blob = await fetchReport(entry.kind, entry.params, entry.format)
      triggerDownload(blob, entry.filename)
    } catch {
      setError(`Could not re-download ${entry.filename}. Please try again.`)
    } finally {
      setLoading(false)
    }
  }

  return <div className="finance-view reports-view">
    <FinanceCover page="reports" title="Reports" detail="Download a snapshot of your finances as a PDF or Excel file." />
    <div className="report-workspace">
      <section className="finance-panel report-library" aria-label="Report type">
        {reportTypes.map((report, index) =>
          <button key={report.kind} type="button" aria-pressed={index === selected}
            onClick={() => { setSelected(index); setError(null) }}>
            <Icon name={report.icon} />
            <span><strong>{report.title}</strong><small>{report.desc}</small></span>
            <span className="report-radio" aria-hidden="true" />
          </button>
        )}
      </section>
      <form className="finance-panel report-builder" onSubmit={event => { event.preventDefault(); void handleGenerate() }}>
        <h2 key={kind}>{active.title}</h2>
        {usesRange ? <div className="report-range">
          <label className="finance-field">FROM<input type="date" value={rangeStart} onChange={e => setRangeStart(e.target.value)} /></label>
          <label className="finance-field">TO<input type="date" value={to} onChange={e => setTo(e.target.value)} /></label>
        </div> : kind === 'monthly'
          ? <label className="finance-field">Month<input type="month" value={month} required pattern="[0-9]{4}-(0[1-9]|1[0-2])" placeholder="YYYY-MM" onChange={e => setMonth(e.target.value)} /></label>
          : <label className="finance-field">Year<input type="number" min="1000" max="9999" required value={year} onChange={e => setYear(e.target.value)} /></label>}
        <fieldset className="finance-field">
          <legend>File format</legend>
          <div className="finance-choice">
            <button type="button" onClick={() => setFormat('PDF')} aria-pressed={effectiveFormat === 'pdf'}>PDF</button>
            <button type="button" onClick={() => setFormat('EXCEL')} disabled={formatLocked} aria-pressed={effectiveFormat === 'excel'}>Excel</button>
          </div>
          {formatLocked && <p className="finance-muted">Tax summaries are available as PDF only.</p>}
        </fieldset>
        <div className="report-filename">
          <Icon name="description" />
          <span>{from && (!usesRange || to) ? buildFilename(kind, from, to, effectiveFormat) : 'Choose a reporting period'}</span>
        </div>
        <button type="submit" className="finance-btn" disabled={loading}>
          <Icon name="download" />{loading ? 'Generating…' : 'Generate report'}
        </button>
      </form>
    </div>
    {error && <div className="finance-panel" role="alert">{error}</div>}
    <section className="finance-panel report-history">
      <h2>Recent downloads</h2>
      <p className="finance-muted">This tab keeps your last five downloads until you reload. Downloading again uses your current data.</p>
      {history.map((report, index) => <div key={index} className="finance-split">
        <div><strong>{report.title} · {report.format.toUpperCase()}</strong>
          <p className="finance-muted">{report.filename} · {report.range} · {report.generatedAt}</p></div>
        <button type="button" className="finance-btn secondary" onClick={() => handleRedownload(report)} disabled={loading}>Download again</button>
      </div>)}
    </section>
  </div>
}
