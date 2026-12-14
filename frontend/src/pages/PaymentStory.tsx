import { useRef, useSyncExternalStore } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { Link } from 'react-router-dom'

const compact = window.matchMedia('(max-width: 800px), (max-height: 610px)')
function subscribeToLayout(update: () => void) {
  compact.addEventListener('change', update)
  return () => compact.removeEventListener('change', update)
}

const steps = [
  {
    title: 'Start with a payment.',
    copy: 'Paid ₹480 for lunch? Add it by hand or upload a UPI screenshot. For a whole month at once, import a bank statement.',
    link: 'How to import payments', guide: 'import',
  },
  {
    title: 'Give it a category.',
    copy: 'Check the restaurant, amount and date. File lunch under Dining and merge any duplicate that came in with your statement.',
    link: 'Review a transaction', guide: 'transactions',
  },
  {
    title: 'See the whole month.',
    copy: 'That ₹480 brings June’s spending to ₹12,480. Compare categories, then download a monthly report as a PDF or spreadsheet.',
    link: 'Explore reports', guide: 'reports',
  },
]

function Step({ index }: { index: number }) {
  const section = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: section, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, .36, .64, 1], [50, 0, 0, -50])
  const opacity = useTransform(scrollYProgress, [0, .32, .68, 1], [.15, 1, 1, .15])
  const step = steps[index]
  return <div className="payment-step" ref={section}>
    <motion.div style={reduce ? undefined : { y, opacity }}>
      <h2>{step.title}</h2>
      <p>{step.copy}</p>
      <Link to={`/docs#${step.guide}`}>{step.link} ↗</Link>
    </motion.div>
  </div>
}

export function PaymentStory() {
  const section = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: section, offset: ['start center', 'end center'] })
  const stage = useRef<HTMLDivElement>(null)
  const { scrollYProgress: stageProgress } = useScroll({ target: stage, offset: ['start end', 'center center'] })
  // On phones the receipt scrolls with the page. Complete its print cycle
  // as it enters the screen, before the reader reaches the text below it.
  const isCompact = useSyncExternalStore(subscribeToLayout, () => compact.matches)
  const printProgress = isCompact ? stageProgress : scrollYProgress
  const arrival = useTransform(stageProgress, [0, 1], [55, 0])
  const rotation = useTransform(scrollYProgress, [0, .43, .75, 1], [-5, 3, -3, 0])
  const stamp = useTransform(printProgress, [.29, .38], [0, 1])
  const stampScale = useTransform(printProgress, [.29, .38, .41], [2, .92, 1])
  const report = useTransform(printProgress, [.55, .72], [0, 1])
  const feed = useTransform(printProgress, [.52, .72], ['-100%', '0%'])

  return <section className="payment-story" id="how-it-works" ref={section} aria-label="How it works">
    <div className="payment-stage" ref={stage} aria-hidden="true">
      <motion.div className="payment-slip" style={reduce ? undefined : { rotate: rotation, y: arrival }}>
        <div className="payment-ticket">
          <div className="ticket-brand">FinStack</div>
          <div className="ticket-row"><span>14 Jun</span><span>UPI</span></div>
          <div className="ticket-row"><b>Corner Café</b><b>₹480</b></div>
          <motion.div className="ticket-stamp" style={reduce ? undefined : { opacity: stamp, scale: stampScale }}>
            ✓ Dining
          </motion.div>
          <div className="ticket-barcode" />
        </div>
        <div className="ticket-extension">
          <motion.div style={reduce ? undefined : { y: feed }}>
            <div className="ticket-row"><span>June total</span><b>₹12,480</b></div>
            <div className="ticket-chart">
              <motion.div style={reduce ? undefined : { scaleX: report }} />
            </div>
            <div className="ticket-row"><span>Dining</span><span>₹2,480</span></div>
            <div className="ticket-row"><span>Other expenses</span><span>₹10,000</span></div>
          </motion.div>
        </div>
      </motion.div>
    </div>
    <div>{steps.map((step, index) => <Step key={step.guide} index={index} />)}</div>
  </section>
}
