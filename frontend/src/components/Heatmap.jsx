import { Fragment } from 'react'
import { RULE } from './ui'

const SHORT = {
  missing: 'Manquant',
  duplicates: 'Doublon',
  format: 'Format',
  impossible: 'Impossible',
  outliers: 'Aberrant',
  consistency: 'Cohérence',
}
const STOPS = [
  [0, [17, 29, 61]],
  [0.01, [29, 78, 216]],
  [0.28, [56, 189, 248]],
  [0.55, [245, 158, 11]],
  [0.8, [239, 68, 68]],
  [1, [220, 38, 38]],
]
const LEGEND = ['#1d4ed8', '#38bdf8', '#f59e0b', '#dc2626']

const mix = (t) => {
  if (t <= 0) return 'rgb(17,29,61)'
  for (let i = 1; i < STOPS.length; i++) {
    const [t1, c1] = STOPS[i]
    if (t <= t1) {
      const [t0, c0] = STOPS[i - 1]
      const k = (t - t0) / (t1 - t0)
      return `rgb(${c0.map((v, j) => Math.round(v + (c1[j] - v) * k)).join(',')})`
    }
  }
  return 'rgb(220,38,38)'
}

// Carte de chaleur colonnes × règles : chaque case = nombre de lignes en anomalie (données réelles de l'analyse).
export default function Heatmap({ anomalies }) {
  const rules = Object.keys(RULE)
  const totals = anomalies.reduce((m, x) => ({ ...m, [x.column]: (m[x.column] || 0) + x.count }), {})
  const cols = Object.entries(totals).sort((p, q) => q[1] - p[1]).slice(0, 8).map(([c]) => c)
  const cell = (c, r) => anomalies.filter((x) => x.column === c && x.rule === r).reduce((s, x) => s + x.count, 0)
  const max = Math.max(1, ...cols.flatMap((c) => rules.map((r) => cell(c, r))))

  if (!cols.length) {
    return <p className="py-6 text-center text-sm text-slate-400">Aucune anomalie : rien à cartographier.</p>
  }

  return (
    <div className="flex items-stretch gap-3">
      <div className="min-w-0 flex-1 overflow-x-auto">
        <div className="grid gap-[3px]" style={{ gridTemplateColumns: `minmax(68px,104px) repeat(${rules.length}, minmax(34px,1fr))` }}>
          <span />
          {rules.map((r) => (
            <span key={r} className="truncate pb-1 text-center text-[10px] font-medium text-slate-400">
              {SHORT[r]}
            </span>
          ))}
          {cols.map((c) => (
            <Fragment key={c}>
              <span className="truncate self-center pr-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300" title={c}>
                {c}
              </span>
              {rules.map((r) => {
                const n = cell(c, r)
                const t = n / max
                return (
                  <div
                    key={r}
                    title={`${c} · ${RULE[r]} : ${n} ligne(s)`}
                    className="flex h-7 items-center justify-center rounded-[3px] border border-white/[0.04] text-[10px] font-semibold tabular-nums transition-transform hover:scale-[1.04]"
                    style={{
                      background: mix(t),
                      color: n ? (t > 0.2 && t < 0.65 ? '#0f172a' : '#ffffff') : 'transparent',
                    }}
                  >
                    {n || ''}
                  </div>
                )
              })}
            </Fragment>
          ))}
        </div>
      </div>
      <div className="flex flex-col items-center justify-center gap-2 py-1 text-[10px] font-medium text-slate-400" aria-hidden="true">
        <span>Faible</span>
        <div className="flex flex-col gap-1.5">
          {LEGEND.map((col) => (
            <span key={col} className="h-3.5 w-3.5 rounded-[3px] border border-white/10" style={{ background: col }} />
          ))}
        </div>
        <span>Élevé</span>
      </div>
    </div>
  )
}
