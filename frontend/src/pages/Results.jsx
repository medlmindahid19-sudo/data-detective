import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { BarChart3, Download, Grid, Layers, RefreshCw, Search, ShieldCheck, Sparkles } from 'lucide-react'
import api, { downloadPdf, errMsg } from '../services/api'
import useApi from '../hooks/useApi'
import SemiGauge from '../components/SemiGauge'
import Heatmap from '../components/Heatmap'
import ControlPanel from '../components/ControlPanel'
import ScoreTable from '../components/ScoreTable'
import {
  ExecutiveReportCard,
  GradientBarChart,
  InsightList,
  MetricCard,
  MiniIconBadge,
  Panel,
  ShareList,
  compactNum,
  rankBy,
  shortDay,
} from '../components/DashboardWidgets'
import { Badge, CRIT_LABEL, Err, RULE, SEV, Stat, VERDICT, fmt } from '../components/ui'

const STATUS = { open: '', validated: 'Validée', ignored: 'Ignorée', corrected: 'Correction acceptée', to_check: 'À vérifier' }
const STATUS_CLS = {
  corrected: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25',
  to_check: 'bg-amber-500/15 text-amber-400 border border-amber-500/25',
  validated: 'bg-blue-500/15 text-blue-400 border border-blue-500/25',
  ignored: 'bg-blue-500/15 text-blue-400 border border-blue-500/25',
}

export default function Results() {
  const { id } = useParams()
  const go = useNavigate()
  const { data: a, error, reload } = useApi(`/analyses/${id}/`)
  const { data: all } = useApi('/analyses/')
  const [invest, setInvest] = useState(false)
  const [filter, setFilter] = useState('all')
  const [msg, setMsg] = useState('')
  const [ctl, setCtl] = useState(null)

  if (!a) return <Err>{error}</Err>

  const rerun = async () => {
    try {
      const { data } = await api.post(`/datasets/${a.dataset}/analyze/`)
      go(`/analysis/${data.id}`)
    } catch (e) {
      setMsg(errMsg(e))
    }
  }

  const crit = Object.entries(a.criteria)
    .filter(([, v]) => v !== null)
    .map(([k, v]) => ({ col: CRIT_LABEL[k] || k, n: v }))

  const colBars = Object.values(
    a.anomalies.reduce((m, x) => {
      ;(m[x.column] ||= { col: x.column, n: 0 }).n += x.count
      return m
    }, {}),
  )
    .sort((p, q) => q.n - p.n)
    .slice(0, 8)

  const byRule = rankBy(a.anomalies, 'rule', (k) => RULE[k])
  const byCol = rankBy(a.anomalies, 'column')
  const list = [...a.anomalies]
    .sort((p, q) => ['high', 'medium', 'low'].indexOf(p.severity) - ['high', 'medium', 'low'].indexOf(q.severity))
    .filter((x) => filter === 'all' || x.severity === filter)

  const [vl, vc] = VERDICT[a.verdict]
  const critical = a.anomalies.filter((x) => x.severity === 'high').length
  const sameDataset = (all || []).filter((x) => x.dataset === a.dataset)
  const chrono = [...sameDataset].reverse()
  const history = chrono.slice(-12).map((x) => ({ d: shortDay(x.created_at), s: x.score }))
  const idxInDataset = sameDataset.findIndex((x) => x.id === a.id)
  const prev = idxInDataset >= 0 ? sameDataset[idxInDataset + 1] : null
  const dScore = prev ? +(a.score - prev.score).toFixed(1) : null

  const insights = [
    [
      prev ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.7)]' : 'bg-blue-400 shadow-[0_0_8px_rgba(96,165,250,0.7)]',
      prev
        ? `Évolution depuis l’analyse #${prev.id} : ${prev.score} → ${a.score}/100 (${dScore >= 0 ? '+' : ''}${dScore} pts).`
        : `${vl} : score ${a.score}/100 évalué sur ${a.stats.rules_executed.length} famille(s) de règles.`,
    ],
    [
      'bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.7)]',
      byCol[0]
        ? `Colonne la plus touchée : « ${byCol[0].label} » (${byCol[0].n} ligne(s) concernée(s)).`
        : 'Aucune anomalie détectée sur les colonnes analysées.',
    ],
    [
      'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.7)]',
      critical
        ? `${critical} anomalie(s) critique(s) à contrôler en priorité.`
        : 'Aucune anomalie critique détectée dans ce fichier.',
    ],
  ]

  const Actions = ({ x }) => (
    <div className="flex flex-wrap items-center gap-2">
      {x.status !== 'open' && <Badge cls={STATUS_CLS[x.status]}>{STATUS[x.status]}</Badge>}
      {x.reason && <span className="text-xs text-slate-400">Motif : {x.reason}</span>}
      {x.status !== 'corrected' && (
        <button className="btn-ghost" onClick={() => setCtl(x)}>
          <ShieldCheck size={14} />
          {x.status === 'to_check' ? 'Reprendre le contrôle' : 'Contrôler ce résultat'}
        </button>
      )}
    </div>
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">{a.dataset_name}</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Analyse n°{a.id} · {fmt(a.created_at)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button className="btn-ghost" onClick={() => setInvest(!invest)}>
            <Search size={13} />
            {invest ? 'Vue analytique' : 'Mode Investigation'}
          </button>
          <button className="btn-ghost" onClick={rerun}>
            <RefreshCw size={13} />
            Ré-analyser
          </button>
          <button className="btn" onClick={() => downloadPdf(a.id)}>
            <Download size={14} />
            Rapport PDF
          </button>
        </div>
      </div>

      <Err>{msg}</Err>

      {!invest ? (
        <>
          <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-12">
            {/* Colonne gauche : KPIs, histogramme par colonne/critère, carte de chaleur */}
            <div className="space-y-3.5 xl:col-span-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <Stat label="Lignes analysées" value={compactNum.format(a.stats.rows)} />
                <Stat label="Anomalies détectées" value={a.stats.anomalies} />
                <Stat label="Données manquantes" value={`${a.stats.missing_pct} %`} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Stat center label="Doublons détectés" value={a.stats.duplicates} />
                <Stat center label="Colonnes analysées" value={a.stats.cols} />
              </div>
              <Panel
                title={colBars.length ? 'Détection d’anomalies par colonne' : 'Score par critère'}
                right={<MiniIconBadge icon={BarChart3} label="Distribution" />}
              >
                <div role="img" aria-label={colBars.length ? 'Anomalies par colonne' : 'Score par critère'}>
                  <GradientBarChart
                    data={colBars.length ? colBars : crit}
                    xKey="col"
                    yKey="n"
                    seriesLabel={colBars.length ? 'Lignes en anomalie' : 'Score (%)'}
                  />
                </div>
              </Panel>
              <Panel title="Carte des anomalies (colonnes × règles)" right={<MiniIconBadge icon={Grid} label="Matrice colonnes × règles" />}>
                <Heatmap anomalies={a.anomalies} />
              </Panel>
            </div>

            {/* Colonne centrale : jauge de qualité, répartition par règle, synthèse */}
            <div className="space-y-3.5 xl:col-span-4">
              <Panel title="Score de qualité des données">
                <SemiGauge score={a.score} />
                <div className="mt-2 text-center">
                  <span className={`inline-block rounded-full border px-3 py-1 text-xs font-semibold ${vc}`}>{vl}</span>
                </div>
              </Panel>
              <Panel title="Anomalies par règle" right={<MiniIconBadge icon={Layers} label="Répartition par règle" />}>
                <ShareList rows={byRule} />
              </Panel>
              <Panel title="Synthèse de l’enquête" right={<MiniIconBadge icon={Sparkles} label="Points clés" />}>
                <InsightList items={insights} />
              </Panel>
            </div>

            {/* Colonne droite : colonnes les plus touchées, rapport exécutif, indicateurs clés */}
            <div className="space-y-3.5 md:col-span-2 xl:col-span-3">
              <Panel title="Colonnes les plus touchées">
                <ShareList rows={byCol} />
              </Panel>
              <ExecutiveReportCard
                analysis={a}
                history={history}
                onPdf={() => downloadPdf(a.id)}
                onRerun={rerun}
              />
              <MetricCard
                label="Score de qualité"
                value={`${a.score}/100`}
                trend={dScore}
                sub={!dScore ? `${a.stats.rules_executed.length} règles` : undefined}
              />
              <MetricCard
                label="Complétude"
                value={a.criteria.completude != null ? `${a.criteria.completude} %` : '—'}
                sub="Poids 30 %"
              />
            </div>
          </div>

          <details className="card">
            <summary className="cursor-pointer text-sm font-semibold text-slate-900 dark:text-slate-100">
              Comment ce score est-il calculé ?
            </summary>
            <div className="mt-3 space-y-2">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Score = Σ (poids × critère) ÷ Σ poids des critères évalués. Chaque anomalie ci-dessous peut être contrôlée : données sources, effet d’une correction, décision motivée.
              </p>
              <ScoreTable criteria={a.criteria} />
            </div>
          </details>

          <section className="card">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold text-slate-900 dark:text-slate-100">Exploration des anomalies</h2>
              <select className="input !w-auto" value={filter} onChange={(e) => setFilter(e.target.value)}>
                <option value="all">Toutes les gravités</option>
                <option value="high">Critique</option>
                <option value="medium">Modérée</option>
                <option value="low">Faible</option>
              </select>
            </div>
            {list.length === 0 && <p className="text-sm text-slate-400">Aucune anomalie pour ce filtre.</p>}
            {list.map((x) => (
              <div key={x.id} className="space-y-1.5 border-t border-slate-200/80 py-3.5 first:border-0 dark:border-white/[0.06]">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge cls={SEV[x.severity][1]}>{SEV[x.severity][0]}</Badge>
                  <b className="text-sm text-slate-900 dark:text-white">{RULE[x.rule]}</b>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    colonne « {x.column} » · {x.count} ligne(s)
                  </span>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-200">{x.description}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Recommandation : {x.recommendation}</p>
                <p className="text-xs text-slate-400 dark:text-slate-500">
                  Lignes (fichier) : {x.rows.slice(0, 12).join(', ')}
                  {x.rows.length > 12 ? '…' : ''}
                </p>
                <Actions x={x} />
              </div>
            ))}
          </section>
        </>
      ) : (
        <div className="space-y-3.5">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Dossier d’enquête</h2>
          {list.length === 0 && <div className="card text-sm text-slate-400">Aucun indice : aucune règle exécutée n’a détecté d’anomalie.</div>}
          {list.map((x, i) => (
            <div key={x.id} className="card border-l-4 border-l-blue-500">
              <div className="flex items-center gap-2">
                <b className="text-slate-900 dark:text-white">Indice {i + 1}</b>
                <Badge cls={SEV[x.severity][1]}>{SEV[x.severity][0]}</Badge>
              </div>
              <p className="mt-2 text-sm text-slate-700 dark:text-slate-200">{x.description}</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Règle appliquée : {RULE[x.rule]} · Colonne : {x.column}. Piste : {x.recommendation}
              </p>
              <div className="mt-2.5">
                <Actions x={x} />
              </div>
            </div>
          ))}
          <div className={`rounded-2xl border p-5 ${vc}`}>
            <p className="text-xs opacity-80">Verdict</p>
            <p className="text-2xl font-extrabold">{vl}</p>
            <p className="mt-2 text-sm text-slate-700 dark:text-slate-200">
              Score {a.score}/100 calculé sur {a.stats.rules_executed.length} familles de règles : {a.stats.rules_executed.join(', ')}.
            </p>
            <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">Limites de vérification</p>
            <ul className="list-disc pl-5 text-sm text-slate-700 dark:text-slate-200">
              {a.limits.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {ctl && (
        <ControlPanel
          anomaly={ctl}
          onClose={() => setCtl(null)}
          onDone={(m) => {
            setCtl(null)
            setMsg(m)
            reload()
          }}
        />
      )}
    </div>
  )
}
