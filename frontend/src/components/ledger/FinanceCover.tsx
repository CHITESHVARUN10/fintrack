import type { ReactNode } from 'react'
import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/plus-jakarta-sans'
import './finance-cover.css'

const prints = {
  income: <g transform="rotate(-7 70 48)">
    <path d="M34 60 46 7h48l10 53Z" fill="#ff926d" />
    <path d="M20 31 79 6l20 45-59 25Z" fill="#b8a3fc" />
    <path d="M35 15h71v49H35Z" fill="#ade8bf" />
    <path d="M43 29q7 0 7-7h40q0 7 8 7v20H43Z" strokeWidth="2" />
    <circle cx="70" cy="39" r="14" fill="#ffdf38" />
    <path d="M65 32h11m-11 5h11m-5-5q7 9-6 9l9 7" strokeWidth="2.1" />
    <path d="M22 36 70 60l48-24v46H22Z" fill="#fffdf5" />
    <path d="M22 82 58 54m60 28L82 54" />
    <circle cx="70" cy="61" r="9" fill="#ff926d" />
  </g>,
  investments: <g>
    <path d="M25 82h93" />
    <path d="M32 82V61h17v21" fill="#ff9875" />
    <path d="M59 82V48h17v34" fill="#c5afff" />
    <path d="M86 82V33h17v49" fill="#ade8bf" />
    <path d="M27 44 55 16l15 8L96 8l-1-6 21 2-5 21-6-7-34 21-14-8-22 22Z" fill="#ffdf38" />
    <circle cx="103" cy="66" r="17" fill="#ffdf38" />
    <path d="M97 57h13m-13 5h13m-6-5q7 11-7 11l11 8" strokeWidth="2.4" />
  </g>,
  imports: <g transform="rotate(-7 70 48)">
    <path d="M22 31V18q0-6 6-6h27l9 9h43q7 0 7 8v46H22Z" fill="#ff956b" />
    <path d="M39 55V6h46l13 13v35Z" fill="#fffdf5" />
    <path d="M85 6v13h13M49 18h22M49 28h36" />
    <path d="M18 39h102l-6 42H25Z" fill="#ffdf38" />
    <circle cx="70" cy="58" r="17" fill="#b8a3fc" />
    <path d="M70 68V48m-8 8 8-8 8 8" />
  </g>,
  transactions: <g transform="rotate(-8 70 48)">
    <rect x="28" y="19" width="72" height="58" rx="6" fill="#aeebc0" transform="rotate(-12 64 48)" />
    <path d="M44 7h59v77l-10-6-10 6-10-6-10 6-10-6-9 6Z" fill="#fffdf5" />
    <path d="M55 21h37M55 34h17m11 0h9M55 44h11m17 0h9M55 56h37" />
    <circle cx="98" cy="66" r="17" fill="#ffdf38" />
    <path d="m90 66 6 6 10-12" strokeWidth="4" />
  </g>,
  vendors: <g>
    <path d="M32 32h77v50H32Z" fill="#fffdf5" />
    <path d="M42 51h24v31H42Zm34 0h24v20H76Z" fill="#b4dafa" />
    <path d="m30 13-9 21q0 19 20 8 10 11 20 0 10 11 20 0 10 11 20 0 19 11 19-8l-10-21Z" fill="#ff8765" />
    <path d="m41 42 5-29h16l-1 29q-10 11-20 0Zm40 0-3-29h16l7 29q-10 11-20 0Z" fill="#ffdf38" />
    <path d="M21 34h99M60 67v2M24 82h94" />
  </g>,
  subscriptions: <g transform="rotate(8 70 48)">
    <rect x="29" y="15" width="81" height="66" rx="7" fill="#fffdf5" />
    <path d="M29 36V22q0-7 7-7h67q7 0 7 7v14Z" fill="#b296fd" />
    <path d="M48 7v17M91 7v17" strokeWidth="6" />
    <path d="M42 49h5m11 0h5m11 0h5M42 62h5m11 0h5" />
    <circle cx="99" cy="65" r="22" fill="#ade8bf" />
    <path d="M88 64a11 11 0 0 1 20-6m1-6v8h-8m9 6a11 11 0 0 1-20 6m-1 6v-8h8" />
  </g>,
  overview: <g transform="rotate(-10 72 48)">
    <path fill="#b69bff" d="M24 29 95 14q9-1 9 6v54H24Z" />
    <path fill="#ade8bf" d="M35 40 46 6l56 18-8 22Z" />
    <path d="M50 25l4-10 35 11-3 10" />
    <rect x="21" y="30" width="90" height="53" rx="9" fill="#ff926d" />
    <path d="M28 39h74v35H28Z" strokeDasharray="4 5" strokeWidth="1.7" />
    <rect x="83" y="47" width="33" height="20" rx="6" fill="#fffdf5" />
    <circle cx="93" cy="57" r="3" fill="currentColor" />
  </g>,
  family: <g>
    <path fill="#fffdf5" d="M30 40v42h78V39L69 9Z" />
    <path fill="#ff946f" d="M17 42 69 3l53 39-7 9-46-34-46 34Z" />
    <path fill="#b69bff" d="M43 82V54q11-16 22 0v28Z" />
    <path fill="#ffdf38" d="M77 47h20v20H77Z" />
    <path d="M87 47v20m-10-10h20M20 82h100" />
    <circle cx="58" cy="65" r="1" />
  </g>,
  budgets: <g transform="rotate(-9 70 45)">
    <circle cx="67" cy="48" r="40" fill="#ff926d" />
    <circle cx="67" cy="48" r="29" fill="#fffdf5" />
    <circle cx="67" cy="48" r="17" fill="#ffdf38" />
    <path d="m67 48 42-31" strokeWidth="5" />
    <path fill="#ade8bf" d="m96 26 4-16 22-7-3 12 12 3-17 11Z" />
  </g>,
  reports: <g transform="rotate(8 70 45)">
    <path d="M28 14h66v73H28Z" fill="#b69bff" transform="rotate(-18 60 52)" />
    <path d="M40 6h51l16 16v61H40Z" fill="#fffdf5" />
    <path d="M91 6v16h16M52 21h23m-23 9h17M50 71h47" />
    <path d="M53 71V54h11v17m4 0V44h11v27m4 0V36h11v35" fill="#ffdf38" />
  </g>,
}

export function FinanceCover({ page, title, detail, children }: {
  page: keyof typeof prints
  title: string
  detail: ReactNode
  children?: ReactNode
}) {
  return <header className={`finance-cover finance-cover--${page}`}>
    <div className="finance-cover-band">
      <div><h1>{title}</h1><div className="finance-detail">{detail}</div></div>
      <svg viewBox="0 0 142 96" aria-hidden="true" stroke="currentColor" strokeWidth="3.2"
        strokeLinejoin="round" strokeLinecap="round" fill="none">
        <ellipse cx="73" cy="87" rx="47" ry="4" fill="currentColor" stroke="none" />
        <g className="finance-print">{prints[page]}</g>
        <path d="m15 17 2 7 6 2-6 2-2 7-2-7-6-2 6-2ZM127 53l2 7 6 2-6 2-2 7-2-7-6-2 6-2Z" fill="currentColor" strokeWidth="1" />
      </svg>
    </div>
    {children}
  </header>
}

export function FinanceMetric({ label, value, note }: { label: string; value: ReactNode; note?: ReactNode }) {
  return <div className="finance-metric">
    <span>{label}</span>
    <strong>{value}</strong>
    {note && <small>{note}</small>}
  </div>
}
