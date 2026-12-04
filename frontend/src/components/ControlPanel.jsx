import { useEffect, useState } from 'react'
import { Check, Flag, Play, X } from 'lucide-react'
import api, { errMsg } from '../services/api'
import ScoreTable from './ScoreTable'
import { CRIT_LABEL, Err, RULE, VERDICT } from './ui'

// Ligne « avant → après » ; sens : 'up' = monter est bon, 'down' = baisser est bon, 'flat' = neutre
const Line = ({ label, a, b, sens = 'flat', unit = '' }) => {
  const d = +(b - a).toFixed(1), col = d === 0 || sens === 'flat' ? 'text-slate-400' : (d > 0) === (sens === 'up') ? 'text-emerald-400' : 'text-rose-400'
  return (<tr className="border-t border-white/[0.07]"><td className="p-2">{label}</td><td className="p-2">{a}{unit}</td><td className="p-2">{b}{unit}</td><td className={`p-2 font-semibold ${col}`}>{d > 0 ? '+' : ''}{d}{unit}</td></tr>)
}
const Step = ({ n, title, children }) => (<section className="space-y-3 border-t border-white/[0.07] pt-4 first:border-0 first:pt-0"><h3 className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white"><span className="grid h-6 w-6 place-items-center rounded-full bg-blue-600 text-xs text-white shadow-[0_0_12px_rgba(37,99,235,0.5)]">{n}</span>{title}</h3>{children}</section>)

// Contrôle de fiabilité d'une anomalie : 1) source + règle  2) rejeu avant/après  3) décision motivée et tracée
export default function ControlPanel({ anomaly: x, onClose, onDone }) {
  const [src, setSrc] = useState(null), [rep, setRep] = useState(null), [reason, setReason] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  useEffect(() => { api.get(`/anomalies/${x.id}/source/`).then((r) => setSrc(r.data)).catch((e) => setErr(errMsg(e))) }, [x.id])
  useEffect(() => { const k = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onClose])
  const play = () => { setBusy(true); setErr(''); api.get(`/anomalies/${x.id}/replay/`).then((r) => setRep(r.data)).catch((e) => setErr(errMsg(e))).finally(() => setBusy(false)) }
  const decide = async (action) => {
    if (reason.trim().length < 3) { setErr('Indiquez le motif de votre décision (3 caractères minimum).'); return }
    setBusy(true); setErr('')
    try { await api.post(`/anomalies/${x.id}/resolve/`, { action, reason }); onDone(action === 'accept' ? "Correction appliquée au fichier : relancez l'analyse pour mettre à jour le score." : 'Anomalie laissée à vérifier. Votre motif est enregistré dans l\'historique.') }
    catch (e) { setErr(errMsg(e)); setBusy(false) }
  }
  const hl = x.column.split(' / ')
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-3 backdrop-blur-[2px]" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="ctl-title" className="card max-h-[92vh] w-full max-w-3xl space-y-5 overflow-y-auto !p-5" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div><h2 id="ctl-title" className="text-lg font-bold text-slate-900 dark:text-white">Peut-on se fier à ce résultat ?</h2>
            <p className="text-sm text-slate-400">{RULE[x.rule]} · colonne « {x.column} » · {x.count} ligne(s){src && <> · score contrôlé : <b className="text-white">{src.result.score}/100</b> ({VERDICT[src.result.verdict][0].toLowerCase()})</>}</p></div>
          <button className="icon-btn shrink-0" onClick={onClose} aria-label="Fermer"><X size={16} /></button>
        </div>
        <Err>{err}</Err>
        {!src && !err && <p className="text-sm text-slate-400">Chargement…</p>}
        {src && (<>
          <Step n="1" title="D'où vient ce résultat ?">
            <p className="text-sm">{src.rule_text}</p>
            <p className="text-xs text-slate-400">{src.score_rule}</p>
            {src.stale && <p className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-400">Le fichier a été modifié depuis l'analyse (score alors affiché : {src.analysis_score}). Les chiffres ci-dessous sont recalculés sur le fichier actuel.</p>}
            <ScoreTable criteria={src.result.criteria} weights={src.weights} highlight={src.criterion} />
            <p className="text-xs font-semibold">Données sources : {src.total_rows} ligne(s) concernée(s){src.total_rows > src.rows.length && `, ${src.rows.length} affichée(s)`}</p>
            <div className="card-sub overflow-x-auto"><table className="w-full text-left text-xs">
              <thead><tr className="text-slate-400"><th className="p-2">Ligne</th>{src.columns.map((c) => <th key={c} className={`p-2 ${hl.includes(c) ? 'text-blue-400' : ''}`}>{c}</th>)}{src.rows.some((r) => r.note) && <th className="p-2">Constat</th>}</tr></thead>
              <tbody>{src.rows.map((r) => (<tr key={r.row} className="border-t border-white/[0.06]"><td className="p-2">{r.row}</td>{src.columns.map((c) => <td key={c} className={`p-2 ${hl.includes(c) ? 'font-semibold text-amber-400' : ''}`}>{r.values[c] || <i className="opacity-50">vide</i>}</td>)}{src.rows.some((q) => q.note) && <td className="p-2 text-amber-400">{r.note}</td>}</tr>))}</tbody></table></div>
          </Step>
          <Step n="2" title="Rejouer le calcul avec la correction">
            {src.proposal ? (<>
              <p className="text-sm">Correction proposée : <b>{src.proposal.label}</b></p>
              {!rep && <button className="btn" onClick={play} disabled={busy}><Play size={14} />Rejouer le calcul</button>}
              {rep && (<div className="card-sub overflow-x-auto"><table className="w-full text-left text-xs">
                <thead><tr className="text-slate-400"><th className="p-2">Résultat</th><th className="p-2">Initial</th><th className="p-2">Estimé après correction</th><th className="p-2">Écart</th></tr></thead>
                <tbody>
                  <Line label="Score de qualité" a={rep.before.score} b={rep.after.score} sens="up" unit="" />
                  <Line label={`${CRIT_LABEL[rep.criterion]} (critère concerné)`} a={rep.before.criteria[rep.criterion] ?? 0} b={rep.after.criteria[rep.criterion] ?? 0} sens="up" unit=" %" />
                  <Line label="Anomalies détectées" a={rep.before.anomalies} b={rep.after.anomalies} sens="down" />
                  <Line label="Lignes dans le fichier" a={rep.before.rows} b={rep.after.rows} />
                  <tr className="border-t border-white/[0.06]"><td className="p-2">Verdict</td><td className="p-2">{VERDICT[rep.before.verdict][0]}</td><td className="p-2" colSpan={2}>{VERDICT[rep.after.verdict][0]}</td></tr>
                </tbody></table></div>)}
              {rep && <p className="text-xs text-slate-400">Estimation recalculée avec les mêmes règles sur une copie : le fichier n'est pas modifié tant que vous n'acceptez pas.</p>}
            </>) : <p className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-sm text-amber-400">Aucune correction automatique sûre : {src.no_proposal_reason} L'anomalie peut être laissée à vérifier.</p>}
          </Step>
          <Step n="3" title="Votre décision">
            <label className="block text-sm">Motif de votre décision (obligatoire)
              <textarea className="input mt-1" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ex. : doublon de saisie confirmé avec le service commercial" aria-required="true" /></label>
            <div className="flex flex-wrap items-center gap-2">
              <button className="btn" disabled={busy || !rep} onClick={() => decide('accept')} title={rep ? '' : "Rejouez d'abord le calcul pour voir l'effet de la correction"}><Check size={14} />Accepter la correction</button>
              <button className="btn-ghost !px-4 !py-2 !text-sm" disabled={busy} onClick={() => decide('to_check')}><Flag size={14} />Laisser à vérifier</button>
              {!rep && src.proposal && <span className="text-xs text-slate-400">Rejouez le calcul pour pouvoir accepter.</span>}
            </div>
            <p className="text-xs text-slate-400">Votre choix et votre motif sont enregistrés dans l'historique et dans le rapport PDF.</p>
          </Step>
        </>)}
      </div>
    </div>
  )
}
