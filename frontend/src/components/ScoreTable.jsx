import { CRIT_LABEL, WEIGHTS } from './ui'
// Détail du calcul du score : Σ (poids × critère) ÷ Σ poids des critères évalués.
export default function ScoreTable({ criteria, weights = WEIGHTS, highlight }) {
  const ev = Object.keys(weights).filter((k) => criteria[k] != null), sw = ev.reduce((s, k) => s + weights[k], 0) || 1
  const part = (k) => (weights[k] * criteria[k]) / sw
  return (
    <div className="overflow-x-auto"><table className="w-full text-left text-xs">
      <thead><tr className="opacity-60"><th className="p-2">Critère</th><th className="p-2">Valeur</th><th className="p-2">Poids</th><th className="p-2">Contribution au score</th></tr></thead>
      <tbody>
        {Object.keys(weights).map((k) => criteria[k] == null
          ? <tr key={k} className="border-t border-white/10 opacity-60"><td className="p-2">{CRIT_LABEL[k]}</td><td className="p-2" colSpan={3}>non évalué (hors score)</td></tr>
          : <tr key={k} className={`border-t border-white/10 ${k === highlight ? 'bg-blue-500/10' : ''}`}><td className="p-2">{CRIT_LABEL[k]}{k === highlight && ' ← critère concerné'}</td><td className="p-2">{criteria[k]} %</td><td className="p-2">{Math.round(weights[k] * 100)} %</td><td className="p-2">{part(k).toFixed(1)}</td></tr>)}
        {criteria.exactitude == null && <tr className="border-t border-white/10 opacity-60"><td className="p-2">{CRIT_LABEL.exactitude}</td><td className="p-2" colSpan={3}>non vérifiable : aucune référence externe (hors score)</td></tr>}
        <tr className="border-t border-white/20 font-semibold"><td className="p-2" colSpan={3}>Score</td><td className="p-2">{ev.reduce((s, k) => s + part(k), 0).toFixed(1)} / 100</td></tr>
      </tbody></table></div>
  )
}
