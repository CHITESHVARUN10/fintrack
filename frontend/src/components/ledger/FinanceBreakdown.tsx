import { useState } from 'react'
import { formatCurrency } from '../../lib/format'

type Segment = { key: string; label: string; value: number; color: string }

export function FinanceBreakdown({ title, segments, selected, onChange }: {
  title: string
  segments: Segment[]
  selected: string | null
  onChange: (key: string | null) => void
}) {
  const [preview, setPreview] = useState<string | null>(null)
  const total = segments.reduce((sum, item) => sum + item.value, 0)
  const focus = preview ?? selected
  const share = (value: number) => total > 0 ? value / total * 100 : 0

  return <section className="finance-panel money-mix" aria-label={title}>
    <div className="finance-split">
      <h2>{title}</h2>
      <button className="mix-reset" aria-pressed={!selected} onClick={() => onChange(null)}>Show all</button>
    </div>
    {total > 0 && <div className="mix-track" aria-hidden="true">
      {segments.filter(item => item.value > 0).map(item =>
        <span key={item.key} style={{
          width: `${share(item.value)}%`,
          background: item.color,
          opacity: !focus || item.key === focus ? 1 : .25,
        }} />
      )}
    </div>}
    <div className="mix-legend">
      {segments.map(item => <button key={item.key}
        aria-pressed={item.key === selected}
        onMouseEnter={() => setPreview(item.key)} onMouseLeave={() => setPreview(null)}
        onFocus={() => setPreview(item.key)} onBlur={() => setPreview(null)}
        onClick={() => { setPreview(null); onChange(item.key === selected ? null : item.key) }}>
        <span className="mix-key"><i style={{ background: item.color }} />{item.label}</span>
        <span className="mix-value">{formatCurrency(item.value)} <small>{share(item.value).toFixed(1)}%</small></span>
      </button>)}
    </div>
  </section>
}
