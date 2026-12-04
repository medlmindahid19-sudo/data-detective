export const VERDICT = {
  reliable: ['Données fiables', 'border-emerald-500/35 bg-emerald-500/10 text-emerald-400'],
  partial: ['Données partiellement fiables', 'border-amber-500/35 bg-amber-500/10 text-amber-400'],
  unreliable: ['Données non fiables', 'border-rose-500/35 bg-rose-500/10 text-rose-400'],
}
export const SEV = {
  high: ['Critique', 'bg-rose-500/15 text-rose-400 border border-rose-500/25'],
  medium: ['Modérée', 'bg-amber-500/15 text-amber-400 border border-amber-500/25'],
  low: ['Faible', 'bg-sky-500/15 text-sky-400 border border-sky-500/25'],
}
export const RULE = {
  missing: 'Valeurs manquantes',
  duplicates: 'Doublons',
  format: 'Format incorrect',
  impossible: 'Valeur impossible',
  outliers: 'Valeur aberrante',
  consistency: 'Incohérence',
}
// Style commun des infobulles Recharts (thème sombre)
export const TOOLTIP = {
  contentStyle: {
    background: '#0b1226',
    border: '1px solid rgba(148,163,184,0.25)',
    borderRadius: 10,
    fontSize: 12,
    color: '#f8fafc',
    boxShadow: '0 10px 25px rgba(0,0,0,0.55)',
  },
  itemStyle: { color: '#f8fafc', fontWeight: 600 },
  labelStyle: { color: '#94a3b8', marginBottom: 2 },
  cursor: { fill: 'rgba(255,255,255,.04)' },
}
// Poids du score : DOIT rester identique à WEIGHTS dans backend/analysis/engine.py
export const WEIGHTS = { completude: 0.3, unicite: 0.2, validite: 0.3, coherence: 0.2 }
export const CRIT_LABEL = {
  completude: 'Complétude',
  unicite: 'Unicité',
  validite: 'Validité',
  coherence: 'Cohérence',
  exactitude: 'Exactitude',
}
export const Badge = ({ cls, children }) => <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}>{children}</span>
export const Stat = ({ label, value, center = false }) => (
  <div className={`card !p-3.5 ${center ? 'text-center' : ''}`}>
    <p className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">{label}</p>
    <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white">{value}</p>
  </div>
)
export const Err = ({ children }) => children ? <p role="alert" className="rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-sm text-rose-400">{children}</p> : null
export const fmt = (d) => new Date(d).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
