import { useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { PublicAccountLink } from '../components/layout/PublicAccountLink'
import { LedgerStack } from './LedgerStack'
import { Calculator } from './Calculator'
import { PaymentStory } from './PaymentStory'
import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/plus-jakarta-sans'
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
    entries: [['Groceries', 6800], ['Transport', 3200], ['Dining', 2480]],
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
const capabilities = ['Expense tracking', 'Family budgets', 'Investments', 'Subscriptions', 'Income tracking', 'Reports']

const questions = [
  ['Can I import a bank statement?', 'Yes. Upload a CSV or Excel statement with dates, descriptions and amounts. You can check each import in your history and review potential duplicates in Transactions.'],
  ['What happens to my UPI screenshots?', 'FinStack sends the screenshot to Google Gemini to read payment details like the amount, date and recipient. You can also enter a payment manually or import a bank statement.'],
  ['Who can see my transactions?', 'You choose which months to share with your family. Mark individual transactions as private to keep them out of the shared ledger, even during a shared month.'],
  ['Can I track recurring payments?', 'Yes. Add the amount, billing date and frequency for each subscription. Check upcoming charges on your dashboard and link them to the payments you made.'],
]

function Arrow({ down = false }: { down?: boolean }) {
  return <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24"
    style={{ transform: down ? 'rotate(90deg)' : undefined }} fill="none" stroke="currentColor" strokeWidth="2.4">
    <path d="M3 12h17m-7-7 7 7-7 7" />
  </svg>
}

function Brand() {
  return <Link to="/" className="ledger-brand" aria-label="FinStack home">
    <svg aria-hidden="true" width="42" height="42" viewBox="0 0 44 44" stroke="#171610" strokeWidth="2.6" strokeLinejoin="round">
      {['#ac8aff', '#ff8666', '#ffdf37'].map((color, i) =>
        <path key={color} transform={`translate(0 ${18 - i * 8})`} fill={color} d="M2 11 22 2l20 9v4l-20 9-20-9Z" />
      )}
      <path d="M2 11l20 9 20-9M22 20v4" fill="none" />
    </svg>FinStack
  </Link>
}

function SampleLedger() {
  const [active, setActive] = useState(1)
  const chapter = chapters[active]
  const total = chapter.entries.reduce((sum, [, amount]) => sum + amount, 0)
  const section = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: section, offset: ['start end', 'center center'] })
  const angle = useTransform(scrollYProgress, [0, 1], [8, 0])
  const lift = useTransform(scrollYProgress, [0, 1], [65, 0])

  return <section className="ledger-features" id="features" ref={section}>
    <div>
      <h2>Explore the stack.</h2>
      <div className="ledger-options" role="group" aria-label="Sample ledger type">
        {chapters.map((item, index) => <button key={item.title} type="button"
          aria-pressed={index === active} aria-controls="sample-ledger"
          onClick={() => setActive(index)} style={{ '--chapter': item.color } as CSSProperties}>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d={item.icon} /></svg>
          {item.title}
          <Arrow />
        </button>)}
      </div>
      <p key={active} className="ledger-copy">{chapter.copy}</p>
    </div>
    <motion.div className="ledger-sheet" id="sample-ledger" aria-live="polite" aria-atomic="true"
      style={{ rotate: reduce ? 0 : angle, y: reduce ? 0 : lift }}>
      <div className="ledger-sheet-head" style={{ backgroundColor: chapter.color }}>
        <h3>{chapter.title}</h3><span>June · Sample ledger</span>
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
      <h2>One budget.<br />Your rules.</h2>
      <p>See how much is left for the month. Each person chooses which months to share and which payments to keep private.</p>
      <Link to="/docs#family-dashboard">How month sharing works ↗</Link>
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

function Questions() {
  return <section className="ledger-questions" id="faq">
    <div>
      <h2>Questions?</h2>
      <Link to="/docs">Browse the guides ↗</Link>
    </div>
    <div>{questions.map(([question, answer]) => <details key={question}>
      <summary>{question}</summary>
      <p>{answer}</p>
    </details>)}</div>
  </section>
}

function Hero() {
  const hero = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: hero, offset: ['start start', 'end start'] })
  const progress = useTransform(scrollYProgress, value => reduce ? 0 : value)
  const strip = useTransform(progress, [0, 1], ['0%', '-16%'])
  const exit = useTransform(progress, [0, .75], [0, -85])
  const fade = useTransform(progress, [.08, .45], [1, 0])

  return <>
    <section className="ledger-hero" ref={hero}>
      <motion.div className="ledger-intro" style={{ y: exit }}>
        <motion.h1 style={{ opacity: fade }}>
          <span className="headline-line"><span>Every rupee,</span></span>{' '}
          <span className="headline-line"><span>in its <span className="headline-mark">place.<svg viewBox="0 0 260 35" preserveAspectRatio="none" aria-hidden="true">
            <path d="M5 25Q122 -2 251 10Q156 9 49 28" stroke="#9d78f7" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </svg></span></span></span>
        </motion.h1>
        <p>Track daily spending, manage investments and build a budget with your family.</p>
        <div className="ledger-actions">
          <PublicAccountLink className="ledger-primary" signup><Arrow /></PublicAccountLink>
          <a href="#features">Try the demo <Arrow down /></a>
        </div>
      </motion.div>
      <div className="ledger-figure"><Calculator progress={progress} /></div>
    </section>
    <div className="ledger-strip" aria-hidden="true">
      <motion.div style={{ x: strip }}>{[...capabilities, ...capabilities, ...capabilities].map((name, i) =>
        <span key={i}><b />{name}</span>
      )}</motion.div>
    </div>
  </>
}

function Closing() {
  const section = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: section, offset: ['start end', 'end end'] })
  const progress = useTransform(scrollYProgress, value => reduce ? 0 : (1 - value) * .72)

  return <section className="ledger-close" ref={section}>
    <div>
      <h2>Start your stack.</h2>
      <PublicAccountLink className="ledger-primary" signup><Arrow /></PublicAccountLink>
    </div>
    <div className="ledger-stack"><LedgerStack progress={progress} /></div>
  </section>
}

export function Landing() {
  return <div className="ledger-page">
    <header className="ledger-nav">
      <Brand />
      <nav aria-label="Main navigation">
        <a href="#features">Features</a><a href="#how-it-works">How it works</a>
        <a href="#family">For families</a><Link to="/docs">Docs</Link>
      </nav>
      <PublicAccountLink className="ledger-login"><Arrow /></PublicAccountLink>
    </header>
    <main>
      <Hero />
      <SampleLedger />
      <PaymentStory />
      <HouseholdBudget />
      <Questions />
      <Closing />
    </main>
    <footer className="ledger-footer">
      <Brand /><span>© 2026 FinStack Inc.</span>
      <nav aria-label="Footer"><a href="#faq">FAQ</a><Link to="/docs">Docs</Link><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link></nav>
    </footer>
  </div>
}
