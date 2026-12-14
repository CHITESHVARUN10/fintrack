import type { PointerEvent } from 'react'
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from 'framer-motion'
import { Euler, Matrix4 } from 'three'

const ink = '#171610'
const digits = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg']
const segments = ['M3 0H20', 'M23 3V19', 'M23 25V41', 'M20 44H3', 'M0 41V25', 'M0 19V3', 'M3 22H20']
const keyLabels = ['AC', '%', '÷', '×', '7', '8', '9', '−', '4', '5', '6', '+', '1', '2', '3', '=', '0', '.']

function Display() {
  return <g transform="translate(-126 -157)">
    <rect width="252" height="83" rx="12" fill={ink} />
    <rect x="4" y="7" width="244" height="73" rx="9" fill="#cef4bc" />
    <path d="M40 9h23L25 78H9ZM70 9h9L41 78h-9Z" fill="white" opacity=".45" stroke="none" />
    <g fill="none" strokeWidth="4.5">
      <path d="M23 29h23M23 37h23M26 29c17 0 17 17-2 17l16 16" />
      <g transform="translate(54 22) skewX(-5)">
        {[1, 2, 4, 8, 0].map((digit, i) =>
          <g key={i} transform={`translate(${i * 33 + (i > 1 ? 10 : 0)} 0)`}>
            {segments.map((d, j) => <path key={d} d={d} opacity={digits[digit].includes('abcdefg'[j]) ? 1 : .055} />)}
          </g>
        )}
        <path d="M65 41l-3 8" />
      </g>
    </g>
  </g>
}

function Keypad() {
  return keyLabels.map((label, i) => {
    const wide = label === '0'
    const height = label === '=' ? 78 : 32
    const width = wide ? 121 : 55
    const x = -126 + (label === '.' ? 2 : i % 4) * 66
    const y = -51 + Math.floor(i / 4) * 46
    const fill = label === 'AC' ? '#ff7656' : label === '=' ? '#ffdb38'
      : i % 4 === 3 || i < 4 ? '#e5dcff' : '#fffdf4'
    return <g key={label} transform={`translate(${x} ${y})`} strokeWidth="3">
      <rect x="-3" y="2" rx="8" width={width + 3} height={height + 6} fill={ink} />
      <g className={label === '=' ? 'print-key' : undefined}>
        <rect rx="8" width={width} height={height} fill={fill} />
        <text x={width / 2} y={height / 2} dy=".36em" textAnchor="middle" stroke="none" fill={ink}
          fontFamily="Arial, sans-serif" fontWeight="bold" fontSize={label === 'AC' ? 18 : 24}>{label}</text>
      </g>
    </g>
  })
}

function Receipt({ progress }: { progress: MotionValue<number> }) {
  const feed = useTransform(progress, [0, .22], [0, -87])
  return <g>
    <rect x="-103" y="-185" width="206" height="10" rx="5" fill={ink} />
    <clipPath id="paper-slot"><path d="M-150 -180H160V-420H-150Z" /></clipPath>
    <g clipPath="url(#paper-slot)">
      <motion.g style={{ y: feed }}>
        <g className="calculator-ticket">
          <path d={`M-91 -78V-301${'l7 -7 7 7'.repeat(13)}V-78Z`} fill="#fffef6" />
          <path d="M-87 -230H88V-90H-87Z" fill="url(#register-dots)" opacity=".22" stroke="none" />
          <g strokeWidth="3.5" fill="none">
            <path d="M-70 -280h85m-85 14h54m-54 14h67M41 -280h29m-19 14h19m-25 14h25" />
            <path d="M-72 -237H72M-72 -181H72" strokeDasharray="4 6" strokeWidth="2" />
            {Array.from({ length: 34 }, (_, i) => <path key={i} d={`M${-67 + i * 4} -224v26`} strokeWidth={[2, 1, 4, 2, 3, 1, 1][i % 7]} />)}
          </g>
          <g fill={ink} stroke="none" fontFamily="monospace" fontSize="17" fontWeight="bold">
            <text x="-70" y="-151">Total</text><text x="70" y="-151" textAnchor="end">₹12,480</text>
          </g>
          <path d="M-70 -129h50m-50 16h108" />
        </g>
      </motion.g>
    </g>
  </g>
}

function Coin() {
  return <g stroke={ink} strokeWidth="4" fill="#ffdc40" strokeLinejoin="round">
    <ellipse cx="12" rx="49" ry="59" fill="#fa9d28" />
    {[-48, -36, -24, -12, 0, 12, 24, 36, 48].map(y => {
      const edge = 49 * Math.sqrt(1 - (y / 59) ** 2)
      return <path key={y} d={`M${edge} ${y}h12`} strokeWidth="2.5" />
    })}
    <ellipse rx="49" ry="59" />
    <ellipse rx="39" ry="48" fill="#ffe775" strokeWidth="2.5" />
    <path d="M-17 -24H18M-17 -10H18M-12 -24C10 -24 12 4 -15 4L10 29" strokeWidth="7" fill="none" />
    <path d="M-29 -23Q-21 -39 -4 -42" stroke="#fffef2" strokeWidth="5" strokeLinecap="round" fill="none" />
  </g>
}

// Project the faces onto the page with an orthographic camera. SVG keeps the
// printed outlines sharp at every size, including on devices without WebGL.
function project(rotation: Matrix4, depth: number) {
  const m = rotation.elements
  return `matrix(${m[0]},${m[1]},${m[4]},${m[5]},${m[8] * depth},${m[9] * depth})`
}

export function Calculator({ progress }: { progress: MotionValue<number> }) {
  const reduce = useReducedMotion()
  const cursorX = useMotionValue(0)
  const cursorY = useMotionValue(0)
  const x = useSpring(cursorX, { stiffness: 120, damping: 20 })
  const y = useSpring(cursorY, { stiffness: 120, damping: 20 })
  const rotation = useTransform(() => new Matrix4().makeRotationFromEuler(new Euler(
    .37 + y.get() * .19 + progress.get() * .45,
    .34 + x.get() * .2 - progress.get() * .45,
    .27 + progress.get() * .38, 'ZXY',
  )))
  const back = useTransform(rotation, matrix => project(matrix, -46))
  const middle = useTransform(rotation, matrix => project(matrix, -23))
  const face = useTransform(rotation, matrix => project(matrix, 0))
  const keys = useTransform(rotation, matrix => project(matrix, 8))
  const drop = useTransform(progress, [0, 1], [0, 65])
  const shadow = useTransform(progress, [0, .35], [1, 0])
  const rise = useTransform(progress, [0, 1], [0, -180])
  const spin = useTransform(progress, [0, 1], [0, 145])

  function tilt(event: PointerEvent<SVGSVGElement>) {
    if (reduce || event.pointerType !== 'mouse') return
    const rect = event.currentTarget.getBoundingClientRect()
    cursorX.set((event.clientX - rect.left) / rect.width - .5)
    cursorY.set((event.clientY - rect.top) / rect.height - .5)
  }

  return <svg className="ledger-art" viewBox="0 0 640 590" role="img"
    aria-label="A lavender calculator printing a receipt for ₹12,480, surrounded by rupee coins"
    onPointerMove={tilt} onPointerLeave={() => { cursorX.set(0); cursorY.set(0) }}>
    <defs>
      <pattern id="register-dots" width="5" height="5" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r="1.1" fill={ink} />
      </pattern>
      <path id="register-spark" d="M0 -28Q4 -4 23 0Q4 4 0 28Q-4 4 -23 0Q-4 -4 0 -28Z" />
    </defs>
    <g stroke="currentColor" fill="none" strokeWidth="2.5" strokeDasharray="7 9">
      <path d="M91 434C-58 413 66 300 271 217S683 103 597 229Q543 301 446 344" />
    </g>
    <motion.ellipse cx="314" cy="567" rx="153" ry="13" fill="currentColor" style={{ opacity: shadow }} />
    <motion.g style={{ y: drop }}>
      <g transform="translate(322 310)" stroke={ink} strokeWidth="4" strokeLinejoin="round">
        <g className="calculator-body">
          <motion.g style={{ transform: back }}>
            <rect x="-155" y="-194" width="310" height="392" rx="30" fill="#8260c6" />
          </motion.g>
          <motion.g style={{ transform: middle }}>
            <rect x="-155" y="-194" width="310" height="392" rx="30" fill="#9071d8" />
            <rect x="-155" y="-194" width="310" height="392" rx="30" fill="url(#register-dots)" stroke="none" opacity=".45" />
          </motion.g>
          <motion.g style={{ transform: face }}>
            <rect x="-155" y="-194" width="310" height="392" rx="30" fill="#bca2ff" />
            <path d="M-146 65v-226q0-24 24-24h10m224 0h12q22 0 22 24v32" stroke="#e1d3ff" strokeWidth="5" strokeLinecap="round" fill="none" />
            <Receipt progress={progress} />
            <Display />
          </motion.g>
          <motion.g style={{ transform: keys }}><Keypad /></motion.g>
        </g>
      </g>
    </motion.g>
    <motion.g style={{ y: rise }}>
      <g transform="translate(102 388) rotate(-22) scale(1.19)">
        <motion.g style={{ rotate: spin }}><g className="orbit-coin"><Coin /></g></motion.g>
      </g>
    </motion.g>
    <g transform="translate(543 106) rotate(32) scale(.84)">
      <motion.g style={{ rotate: spin, y: drop }}><g className="orbit-coin"><Coin /></g></motion.g>
    </g>
    <g fill="currentColor">
      <use href="#register-spark" transform="translate(114 192)" />
      <use href="#register-spark" transform="translate(145 158) scale(.5)" />
      <use href="#register-spark" transform="translate(529 422) scale(.8)" />
    </g>
    <g stroke="currentColor" strokeWidth="5" fill="none" strokeLinecap="round">
      <path d="M531 288l43 -11M533 306l29 6M518 268l17 -19" />
      <path className="calculator-squiggle" d="M26 156C60 96 124 78 131 102C139 133 74 120 103 80Q126 46 219 67M202 46L222 67L197 82" strokeWidth="3.5" />
    </g>
  </svg>
}
