import { useId } from 'react'

// Jauge en demi-cercle (0–100) : zones rouge / orange / jaune / vert alignées sur les seuils du verdict (60 et 85).
const SEGMENTS = [
  [0, 40, '#991b1b', '#ef4444'],
  [40, 60, '#ea580c', '#f97316'],
  [60, 85, '#eab308', '#fde047'],
  [85, 100, '#15803d', '#22c55e'],
]
const TICKS = [0, 20, 40, 60, 85, 100]
const CX = 140
const CY = 126
const RO = 98
const RI = 64

const pt = (r, v) => {
  const a = Math.PI * (1 - v / 100)
  return [CX + r * Math.cos(a), CY - r * Math.sin(a)]
}

const arc = (a, b) => {
  const [x1, y1] = pt(RO, a)
  const [x2, y2] = pt(RO, b)
  const [x3, y3] = pt(RI, b)
  const [x4, y4] = pt(RI, a)
  return `M${x1} ${y1} A${RO} ${RO} 0 0 1 ${x2} ${y2} L${x3} ${y3} A${RI} ${RI} 0 0 0 ${x4} ${y4}Z`
}

export default function SemiGauge({ score, className = '' }) {
  const uid = useId().replace(/:/g, '')
  const v = Math.max(0, Math.min(100, Number(score) || 0))
  const a = Math.PI * (1 - v / 100)
  const [tx, ty] = pt(91, v)
  const [bx, by] = pt(48, v)
  const dx = Math.cos(a + Math.PI / 2) * 4.5
  const dy = -Math.sin(a + Math.PI / 2) * 4.5
  const b1 = [bx + dx, by + dy]
  const b2 = [bx - dx, by - dy]

  return (
    <svg
      viewBox="0 0 280 156"
      className={`mx-auto w-full max-w-[300px] ${className}`}
      role="img"
      aria-label={`Score de qualité : ${Math.round(v)} sur 100`}
    >
      <defs>
        <radialGradient id={`${uid}-halo`} cx="50%" cy="78%" r="60%">
          <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.26" />
          <stop offset="65%" stopColor="#1e3a8a" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#0b1224" stopOpacity="0" />
        </radialGradient>
        <filter id={`${uid}-needle-glow`} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="0" stdDeviation="2.2" floodColor="#ffffff" floodOpacity="0.65" />
        </filter>
        {SEGMENTS.map(([from, , c1, c2]) => (
          <linearGradient key={from} id={`${uid}-seg-${from}`} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={c1} />
            <stop offset="100%" stopColor={c2} />
          </linearGradient>
        ))}
      </defs>

      <circle cx={CX} cy={CY - 8} r="92" fill={`url(#${uid}-halo)`} />

      {SEGMENTS.map(([from, to]) => (
        <path key={from} d={arc(from + 0.7, to - 0.7)} fill={`url(#${uid}-seg-${from})`} />
      ))}

      {TICKS.map((t) => {
        const [ox, oy] = pt(RO + 3, t)
        const [ix, iy] = pt(RI - 2, t)
        const [lx, ly] = pt(RO + 12, t)
        return (
          <g key={t}>
            {t > 0 && t < 100 && (
              <line x1={ix} y1={iy} x2={ox} y2={oy} stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
            )}
            <text x={lx} y={ly + 3} textAnchor="middle" fontSize="9" className="fill-slate-400 dark:fill-slate-400">
              {t}
            </text>
          </g>
        )
      })}

      <polygon
        points={`${tx},${ty} ${b1.join(',')} ${b2.join(',')}`}
        fill="#ffffff"
        filter={`url(#${uid}-needle-glow)`}
        style={{ transition: 'all .7s cubic-bezier(.22,1,.36,1)' }}
      />

      <text
        x={CX}
        y={118}
        textAnchor="middle"
        fontSize="38"
        fontWeight="800"
        className="fill-slate-900 dark:fill-white"
        style={{ fontVariantNumeric: 'tabular-nums' }}
      >
        {Math.round(v)}
      </text>
      <text x="58" y="146" textAnchor="middle" fontSize="11" fontWeight="600" fill="#fb7185">
        Faible
      </text>
      <text x="222" y="146" textAnchor="middle" fontSize="11" fontWeight="600" fill="#4ade80">
        Excellent
      </text>
    </svg>
  )
}
