import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from 'framer-motion'
import type { PointerEvent } from 'react'

const ink = '#191918'
const layers = [
  { name: 'INVESTMENTS', face: '#b89df7', side: '#906fdf', top: '#d8caff', y: 208 },
  { name: 'EXPENSES', face: '#ff9068', side: '#e66740', top: '#ffb293', y: 119 },
  { name: 'INCOME', face: '#ffdf3e', side: '#f7b935', top: '#ffeb60', y: 30 },
]

function ChartBars() {
  return [32, 59, 47, 89, 125].map((height, i) => {
    const x = 215 + i * 38
    const y = 179 - i * 16
    return <g key={x} transform={`translate(${x} ${y})`} strokeWidth="2.8">
      <path d="M0 0l26 -11 52 6 -32 13 -24 1Z" fill="url(#stack-hatch)" stroke="none" />
      <g className="stack-bar" style={{ animationDelay: `${300 + i * 65}ms` }}>
        <path fill="#fffdf3" d={`M0 0v-${height}l24 10v${height}z`} />
        <path fill={ink} d={`M24 10l20 -9v-${height}l-20 9z`} />
        <path fill="#fffdf3" d={`M0 -${height}l20 -9 24 10 -20 9z`} />
      </g>
    </g>
  })
}

function Rupee() {
  return <g transform="translate(173 103) rotate(-15)" strokeWidth="3">
    <ellipse cx="10" rx="47" ry="55" fill="#ed9f2a" />
    {[-36, -23, -10, 3, 16, 29, 42].map(y => {
      const edge = 47 * Math.sqrt(1 - (y / 55) ** 2)
      return <path key={y} d={`M${edge} ${y}h10`} strokeWidth="2" />
    })}
    <ellipse rx="47" ry="55" fill="#ffda37" />
    <ellipse rx="38" ry="45" fill="#ffed87" strokeWidth="2" />
    <path d="M-16 -23H17M-16 -10H17M-11 -23C10 -23 12 4 -14 4L9 27" strokeWidth="6.5" strokeLinecap="square" fill="none" />
    <path d="M-29 -24Q-21 -39 -3 -40" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" />
  </g>
}

function Plate({ index, progress }: { index: number; progress: MotionValue<number> }) {
  const layer = layers[index]
  const y = useTransform(progress, [0, .72], [0, (1 - index) * 55])
  const x = useTransform(progress, [0, .72], [0, (index - 1) * 35])
  return <motion.g style={{ y, x }}>
    <g transform={`translate(0 ${layer.y})`}>
      <g className="stack-plate" style={{ animationDelay: `${index * 85}ms` }}>
        <path d="M66 138 278 51 508 138 296 227Z" fill={layer.top} />
        {index < 2 && <path d="M101 124 283 73 478 135 300 206Z" fill="url(#stack-hatch)" stroke="none" />}
        <path d="M66 138 296 227V270L66 181Z" fill={layer.face} />
        <path d="M296 227 508 138V181L296 270Z" fill={layer.side} />
        <path d="M296 227 508 138V181L296 270Z" fill="url(#stack-dots)" stroke="none" />
        <g transform="matrix(1 .387 0 1 84 173)" stroke="none" fill={ink} fontFamily="var(--font-mono)" fontWeight="800" fontSize="16">
          <text>{layer.name}</text>
        </g>
        <g transform="matrix(1 -.42 0 1 435 184)" fill={ink} stroke="none">
          {[0, 5, 13, 17, 24, 32, 37, 43, 49].map((offset, i) => <rect key={offset} x={offset} width={i % 2 ? 4 : 2} height="17" />)}
        </g>
        {index === 2 && <>
          <path d="M101 138 279 65 473 138 296 212Z" strokeWidth="1.5" strokeDasharray="5 5" fill="none" />
          <ellipse cx="188" cy="153" rx="55" ry="13" fill={ink} stroke="none" />
          <ChartBars />
          <g className="stack-coin"><Rupee /></g>
        </>}
      </g>
    </g>
  </motion.g>
}

export function LedgerStack({ progress }: { progress: MotionValue<number> }) {
  const reduce = useReducedMotion()
  const lean = useMotionValue(0)
  const angle = useSpring(lean, { stiffness: 110, damping: 18 })
  function tilt(event: PointerEvent<SVGSVGElement>) {
    if (reduce || event.pointerType !== 'mouse') return
    const rect = event.currentTarget.getBoundingClientRect()
    lean.set(((event.clientX - rect.left) / rect.width - .5) * 8)
  }
  return <motion.svg className="ledger-art" viewBox="0 -12 570 544" role="img"
    aria-label="A rupee coin and bar chart on three ledgers for income, expenses and investments"
    onPointerMove={tilt} onPointerLeave={() => lean.set(0)} style={{ rotate: reduce ? 0 : angle }}>
    <defs>
      <pattern id="stack-hatch" width="6" height="6" patternUnits="userSpaceOnUse">
        <path d="M-1 1 1 -1 M0 6 6 0 M5 7 7 5" stroke={ink} strokeWidth="1.5" />
      </pattern>
      <pattern id="stack-dots" width="5" height="5" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r=".8" fill={ink} opacity=".55" />
      </pattern>
      <path id="stack-spark" d="M0 -24Q3 -3 19 0Q3 3 0 24Q-3 3 -19 0Q-3 -3 0 -24Z" />
    </defs>
    <path d="M75 395 293 308 538 404 318 497Z" fill="url(#stack-hatch)" />
    <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="5 5">
      <path d="M66 173V384 M296 245V474 M508 173V384" />
    </g>
    <g stroke={ink} strokeWidth="3.5" strokeLinejoin="round">
      {layers.map((layer, i) => <Plate key={layer.name} index={i} progress={progress} />)}
    </g>
    <g fill="currentColor">
      <use href="#stack-spark" transform="translate(88 78)" />
      <use href="#stack-spark" transform="translate(112 45) scale(.5)" />
      <use href="#stack-spark" transform="translate(539 245) scale(.75)" />
    </g>
    <g stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" fill="none">
      <path className="stack-swoop" d="M436 103C495 109 537 59 504 51C473 43 480 112 553 19M529 25L554 17L550 44" />
    </g>
  </motion.svg>
}
