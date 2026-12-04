import { useId } from 'react'
import { Link } from 'react-router-dom'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowDown, ArrowUp, BarChart2, Download, FileSpreadsheet, RefreshCw } from 'lucide-react'
import { TOOLTIP } from './ui'

export const compactNum = new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 })
export const sumBy = (arr, fn) => arr.reduce((s, x) => s + (Number(fn(x)) || 0), 0)
export const shortDay = (d) => new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })

export const rankBy = (anomalies, key, label = (k) => k) =>
  Object.entries(anomalies.reduce((m, x) => ({ ...m, [x[key]]: (m[x[key]] || 0) + x.count }), {}))
    .sort((p, q) => q[1] - p[1])
    .slice(0, 4)
    .map(([k, n]) => ({ label: label(k), n }))

const DOTS = [
  'bg-purple-500 shadow-[0_0_8px_rgba(168,85,247,0.7)]',
  'bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.7)]',
  'bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.7)]',
  'bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,0.7)]',
]

export const CRIT_BARS = [
  ['completude', 'Complétude', 'bg-amber-400'],
  ['unicite', 'Unicité', 'bg-blue-500'],
  ['validite', 'Validité', 'bg-rose-500'],
  ['coherence', 'Cohérence', 'bg-emerald-500'],
]

export const Panel = ({ title, right, children, className = '' }) => (
  <section className={`card ${className}`}>
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 className="text-[15px] font-semibold tracking-tight text-slate-900 dark:text-slate-100">{title}</h2>
      {right}
    </div>
    {children}
  </section>
)

export const MiniIconBadge = ({ icon: Icon = BarChart2, label }) => (
  <span
    className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 bg-slate-100 text-slate-500 dark:border-white/10 dark:bg-[#0b1224] dark:text-slate-400"
    title={label}
    aria-hidden="true"
  >
    <Icon size={12} />
  </span>
)

export function ShareList({ rows, empty = 'Aucune anomalie.' }) {
  if (!rows.length) return <p className="text-sm text-slate-400">{empty}</p>
  const total = sumBy(rows, (r) => r.n) || 1
  return (
    <ul>
      {rows.map((r, i) => (
        <li key={r.label} className="flex items-center justify-between gap-3 border-t border-slate-200/80 py-2.5 text-sm first:border-0 dark:border-white/[0.06]">
          <span className="flex min-w-0 items-center gap-2.5">
            <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${DOTS[i % DOTS.length]}`} />
            <span className="truncate text-slate-700 dark:text-slate-200">{r.label}</span>
          </span>
          <b className="font-semibold tabular-nums text-slate-900 dark:text-white">{Math.round((100 * r.n) / total)}%</b>
        </li>
      ))}
    </ul>
  )
}

export function InsightList({ items }) {
  return (
    <ul>
      {items.map(([dotCls, text]) => (
        <li key={text} className="flex items-start gap-3 border-t border-slate-200/80 py-2.5 text-[13px] leading-snug text-slate-700 first:border-0 dark:border-white/[0.06] dark:text-slate-200">
          <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${dotCls}`} />
          <span>{text}</span>
        </li>
      ))}
    </ul>
  )
}

export function GradientBarChart({ data, xKey, yKey, seriesLabel = 'Anomalies', tooltipTitle }) {
  const uid = useId().replace(/:/g, '')
  const max = Math.max(1, ...data.map((d) => Number(d[yKey]) || 0))
  const fillFor = (v) => {
    const r = v / max
    if (r >= 0.66) return `url(#${uid}-high)`
    if (r >= 0.33) return `url(#${uid}-mid)`
    return `url(#${uid}-low)`
  }

  return (
    <ResponsiveContainer height={190}>
      <BarChart data={data} margin={{ top: 6, right: 6, left: -16, bottom: 0 }}>
        <defs>
          <linearGradient id={`${uid}-low`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>
          <linearGradient id={`${uid}-mid`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fb923c" />
            <stop offset="100%" stopColor="#ea580c" />
          </linearGradient>
          <linearGradient id={`${uid}-high`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f87171" />
            <stop offset="100%" stopColor="#dc2626" />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="#94a3b8" strokeOpacity={0.12} />
        <XAxis
          dataKey={xKey}
          interval={0}
          fontSize={10}
          tick={{ fill: '#94a3b8' }}
          tickFormatter={(v) => (String(v).length > 10 ? `${String(v).slice(0, 9)}…` : v)}
          axisLine={false}
          tickLine={false}
        />
        <YAxis allowDecimals={false} fontSize={10} tick={{ fill: '#94a3b8' }} axisLine={false} tickLine={false} />
        <Tooltip
          {...TOOLTIP}
          formatter={(v) => [v, seriesLabel]}
          labelFormatter={(l, p) => (tooltipTitle ? tooltipTitle(l, p) : l)}
        />
        <Bar dataKey={yKey} radius={[3, 3, 0, 0]} maxBarSize={22}>
          {data.map((entry, idx) => (
            <Cell key={idx} fill={fillFor(Number(entry[yKey]) || 0)} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

export function ExecutiveReportCard({ analysis, history, onPdf, actionLink, onRerun }) {
  const uid = useId().replace(/:/g, '')
  const chartData = history.length > 1
    ? history
    : CRIT_BARS.filter(([k]) => analysis.criteria[k] != null).map(([k, l]) => ({ d: l.slice(0, 5), s: analysis.criteria[k] }))

  return (
    <Panel title="Rapport exécutif" right={<MiniIconBadge icon={FileSpreadsheet} label="Synthèse PDF" />}>
      <div className="card-sub relative overflow-hidden p-3">
        <div className="pointer-events-none absolute inset-y-2 right-2 w-[46%] opacity-80" aria-hidden="true">
          <ResponsiveContainer height={72}>
            <LineChart data={chartData}>
              <Line type="monotone" dataKey="s" stroke="#60a5fa" strokeWidth={1.6} dot={{ r: 2, fill: '#93c5fd', strokeWidth: 0 }} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
          <div className="mt-1 space-y-1.5 px-2">
            <div className="h-1 w-full rounded bg-blue-500/50" />
            <div className="h-1 w-4/5 rounded bg-rose-500/50" />
            <div className="h-1 w-3/5 rounded bg-amber-400/50" />
          </div>
        </div>

        <div className="relative z-10 w-[70%] rounded-lg border border-slate-300/70 bg-white/95 p-2.5 shadow-[0_14px_28px_rgba(2,6,23,0.45)] dark:border-white/15 dark:bg-gradient-to-br dark:from-[#1b294f] dark:via-[#141f3f] dark:to-[#0c142a]">
          <p className="truncate text-[10px] font-bold uppercase tracking-wider text-slate-900 dark:text-white">
            Rapport d’analyse #{analysis.id}
          </p>
          <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">{analysis.dataset_name}</p>
          <div className="mt-1.5" role="img" aria-label="Courbe du score qualité">
            <ResponsiveContainer height={76}>
              <AreaChart data={chartData} margin={{ top: 4, right: 2, left: 2, bottom: 0 }}>
                <defs>
                  <linearGradient id={`${uid}-area`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.65} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.04} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="d" hide />
                <YAxis domain={[(min) => Math.max(0, Math.floor(min - 8)), 100]} hide />
                <Tooltip {...TOOLTIP} formatter={(v) => [`${v}/100`, 'Score']} />
                <Area type="monotone" dataKey="s" stroke="#60a5fa" strokeWidth={2} fill={`url(#${uid}-area)`} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <ul className="mt-3 space-y-2">
        {CRIT_BARS.filter(([k]) => analysis.criteria[k] != null).map(([k, l, c]) => (
          <li key={k} className="text-xs">
            <div className="mb-1 flex justify-between text-slate-500 dark:text-slate-400">
              <span>{l}</span>
              <span className="font-semibold tabular-nums text-slate-700 dark:text-slate-200">{analysis.criteria[k]} %</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-white/[0.08]">
              <div className={`h-full rounded-full ${c}`} style={{ width: `${analysis.criteria[k]}%` }} />
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-3.5 flex flex-wrap gap-2">
        {actionLink && (
          <Link to={actionLink} className="btn-ghost flex-1 justify-center">
            Ouvrir l’analyse
          </Link>
        )}
        {onRerun && (
          <button type="button" className="btn-ghost flex-1 justify-center" onClick={onRerun}>
            <RefreshCw size={13} />
            Ré-analyser
          </button>
        )}
        <button type="button" className="btn !py-1.5 !text-xs" onClick={onPdf}>
          <Download size={13} />
          PDF
        </button>
      </div>
    </Panel>
  )
}

export const MetricCard = ({ label, value, trend, unit = 'pts', sub }) => (
  <div className="card flex items-center justify-between gap-2 !p-4">
    <div>
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-0.5 text-2xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white">{value}</p>
    </div>
    {trend != null ? (
      <span className={`flex items-center gap-1 text-base font-bold tabular-nums ${trend >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
        {trend >= 0 ? <ArrowUp size={15} /> : <ArrowDown size={15} />}
        {Math.abs(trend)} {unit}
      </span>
    ) : sub ? (
      <span className="text-xs font-medium text-slate-400">{sub}</span>
    ) : null}
  </div>
)
