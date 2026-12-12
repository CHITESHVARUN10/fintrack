import { useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { PublicAccountLink } from '../components/layout/PublicAccountLink'
import { LedgerStack } from './LedgerStack'
import './landing.css'

const chapters = [
  {
    title: 'Income', color: '#ffea57', icon: 'M19 5 5 19M5 7v12h12',
    copy: 'Track your salary and freelance work. Match each payment to the source you expected it from.',
    entries: [['Salary', 75000], ['Freelance project', 12000], ['Interest', 1000]],
    total: 'Income received',
  },
  {
    title: 'Expenses', color: '#ff916e', icon: 'M5 19 19 5M7 5h12v12',
    copy: 'Import a bank statement or add a UPI payment. Find it later by merchant, category or date.',
    entries: [['Rent', 18000], ['Groceries', 6400], ['Subscriptions', 1200]],
    total: 'Total spent',
  },
  {
    title: 'Investments', color: '#c1adff', icon: 'M2 18 9 11 13 15 22 5M15 5h7v7',
    copy: 'See the value of your holdings and link purchases and dividends to your transactions.',
    entries: [['Index fund', 40000], ['Equity fund', 30000], ['Debt fund', 15000]],
    total: 'Portfolio value',
  },
] as const

const familyMonths = [
  { month: 'April', expenses: [10500, 6800, 4200] },
  { month: 'May', expenses: [11700, 8500, 5900] },
  { month: 'June', expenses: [9200, 7300, 4500] },
]
const familyCategories = ['Groceries', 'Bills', 'Transport']
const budget = 30000
const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })
const capabilities = ['Income tracking', 'Daily expenses', 'Investments', 'Family budgets', 'Subscriptions', 'Reports']

function Arrow({ down = false }: { down?: boolean }) {
  return <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24"
    style={{ transform: down ? 'rotate(90deg)' : undefined }} fill="none" stroke="currentColor" strokeWidth="2.4">
    <path d="M3 12h17m-7-7 7 7-7 7" />
  </svg>
}

function Brand() {
  return <Link to="/" className="ledger-brand" aria-label="FinStack home">
    <img src="/finstack-logo.png" alt="" width="35" height="35" />FinStack
  </Link>
}

function SampleLedger() {
  const [active, setActive] = useState(0)
  const chapter = chapters[active]
  const total = chapter.entries.reduce((sum, [, amount]) => sum + amount, 0)
  const section = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: section, offset: ['start end', 'center center'] })
  const angle = useTransform(scrollYProgress, [0, 1], [8, 0])
  const lift = useTransform(scrollYProgress, [0, 1], [65, 0])

  return <section className="ledger-features" id="features" ref={section}>
    <div>
      <h2>Inside the stack.</h2>
      <div className="ledger-options">
        {chapters.map((item, index) => <button key={item.title} type="button"
          aria-pressed={index === active} aria-controls="sample-ledger"
          onClick={() => setActive(index)} style={{ '--chapter': item.color } as CSSProperties}>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d={item.icon} /></svg>
          {item.title}
          <Arrow />
        </button>)}
      </div>
      <p className="ledger-copy">{chapter.copy}</p>
    </div>
    <motion.div className="ledger-sheet" id="sample-ledger" aria-live="polite" aria-atomic="true"
      style={{ rotate: reduce ? 0 : angle, y: reduce ? 0 : lift }}>
      <div className="ledger-sheet-head" style={{ backgroundColor: chapter.color }}>
        <h3>{chapter.title}</h3><span>Sample ledger</span>
      </div>
      <div key={active} className="ledger-paper">
        <span>{chapter.total}</span>
        <strong>{rupees.format(total)}</strong>
        <div className="ledger-composition" aria-hidden="true">
          {chapter.entries.map(([name, value]) => <i key={name} style={{ flex: value }} />)}
        </div>
        <dl>{chapter.entries.map(([name, value]) =>
          <div key={name}><dt>{name}</dt><dd>{rupees.format(value)}</dd></div>
        )}</dl>
      </div>
    </motion.div>
  </section>
}

function HouseholdBudget() {
  const [active, setActive] = useState(2)
  const { expenses } = familyMonths[active]
  const spent = expenses.reduce((sum, value) => sum + value, 0)
  const section = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: section, offset: ['start end', 'center center'] })
  const reveal = useTransform(scrollYProgress, [0, 1], [.2, 1])

  return <section className="ledger-family" ref={section} id="family">
    <div>
      <h2>Your family<br />budget.</h2>
      <p>See how much is left for the month. Each person chooses which months to share and which payments to keep private.</p>
      <PublicAccountLink className="ledger-primary" signup><Arrow /></PublicAccountLink>
    </div>
    <figure className="ledger-budget">
      <figcaption>Sample family budget</figcaption>
      <div className="ledger-months" role="group" aria-label="Budget month">
        {familyMonths.map(({ month }, index) =>
          <button type="button" key={month} aria-pressed={index === active} onClick={() => setActive(index)}>{month}</button>
        )}
      </div>
      <div aria-live="polite" aria-atomic="true">
        <div className="ledger-balance"><strong>{rupees.format(budget - spent)}</strong> left of {rupees.format(budget)}</div>
        <div className="ledger-budget-track" aria-hidden="true">
          <motion.div style={{ scaleX: reduce ? 1 : reveal }}>
            {expenses.map((value, index) => <i key={familyCategories[index]} style={{ width: `${value / budget * 100}%` }} />)}
          </motion.div>
        </div>
        <dl>
          {expenses.map((value, index) => <div key={familyCategories[index]}>
            <dt>{familyCategories[index]}</dt><dd>{rupees.format(value)}</dd>
          </div>)}
          <div className="ledger-total"><dt>Total spent</dt><dd>{rupees.format(spent)}</dd></div>
        </dl>
      </div>
    </figure>
  </section>
}

export function Landing() {
  const hero = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: hero, offset: ['start start', 'end start'] })
  const progress = useTransform(scrollYProgress, value => reduce ? 0 : value)
  const strip = useTransform(progress, [0, 1], ['0%', '-11%'])

  return <div className="ledger-page">
    <header className="ledger-nav">
      <Brand />
      <nav aria-label="Main navigation">
        <a href="#features">Features</a><a href="#family">For families</a>
        <Link to="/docs">Docs</Link><Link to="/privacy">Privacy</Link>
      </nav>
      <PublicAccountLink className="ledger-login"><Arrow /></PublicAccountLink>
    </header>
    <main>
      <section className="ledger-hero" ref={hero}>
        <div className="ledger-intro">
          <h1>Every rupee,<br />in its <span>place.<svg viewBox="0 0 240 20" preserveAspectRatio="none" aria-hidden="true">
            <path d="M2 13Q78 -3 238 5L233 13Q92 6 4 20Z" fill="#a993ef" />
          </svg></span></h1>
          <p>Track income, everyday spending and investments. Share a budget with your family and choose what stays private.</p>
          <div className="ledger-actions">
            <PublicAccountLink className="ledger-primary" signup><Arrow /></PublicAccountLink>
            <a href="#features">Try the demo <Arrow down /></a>
          </div>
        </div>
        <div className="ledger-figure"><LedgerStack progress={progress} /></div>
      </section>
      <div className="ledger-strip" aria-hidden="true">
        <motion.div style={{ x: strip }}>{[...capabilities, ...capabilities].map((name, i) =>
          <span key={i}><b>✳</b>{name}</span>
        )}</motion.div>
      </div>
      <SampleLedger />
      <HouseholdBudget />
    </main>
    <footer className="ledger-footer">
      <Brand /><span>© 2026 FinStack Inc.</span>
      <nav aria-label="Footer"><Link to="/docs">Docs</Link><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link></nav>
    </footer>
  </div>
}
