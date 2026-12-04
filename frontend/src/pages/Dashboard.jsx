import { Link } from 'react-router-dom'
import { BarChart3, Grid, Layers, Sparkles } from 'lucide-react'
import useApi from '../hooks/useApi'
import SemiGauge from '../components/SemiGauge'
import Heatmap from '../components/Heatmap'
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
  sumBy,
} from '../components/DashboardWidgets'
import { Err, RULE, Stat, VERDICT } from '../components/ui'
import { downloadPdf } from '../services/api'

const Loading = () => <p className="py-4 text-sm text-slate-400">Chargement…</p>

export default function Dashboard() {
  const { data, error } = useApi('/analyses/')
  const { data: files } = useApi('/datasets/')
  const last = data?.[0]
  const { data: detail } = useApi(last ? `/analyses/${last.id}/` : null)

  if (!data) return <Err>{error}</Err>
  if (!last) {
    return (
      <div className="card py-12 text-center">
        <h1 className="sr-only">Tableau de bord</h1>
        <p className="text-slate-400">Aucune analyse pour l’instant.</p>
        <Link to="/upload" className="btn mt-4">Importer un fichier</Link>
      </div>
    )
  }

  const prev = data[1]
  const chrono = [...data].reverse()
  const bars = chrono.slice(-24).map((a) => ({ d: shortDay(a.created_at), n: a.stats.anomalies, name: a.dataset_name }))
  const history = chrono.slice(-12).map((a) => ({ d: shortDay(a.created_at), s: a.score }))
  const anomalies = detail?.anomalies
  const byRule = anomalies && rankBy(anomalies, 'rule', (k) => RULE[k])
  const byCol = anomalies && rankBy(anomalies, 'column')
  const critical = anomalies ? anomalies.filter((x) => x.severity === 'high').length : 0
  const dScore = prev ? +(last.score - prev.score).toFixed(1) : null
  const dComp =
    prev && last.criteria.completude != null && prev.criteria.completude != null
      ? +(last.criteria.completude - prev.criteria.completude).toFixed(1)
      : null

  const insights = [
    [
      prev ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.7)]' : 'bg-blue-400 shadow-[0_0_8px_rgba(96,165,250,0.7)]',
      prev
        ? `Score ${dScore >= 0 ? 'en hausse' : 'en baisse'} : ${prev.score} → ${last.score} depuis l’analyse précédente.`
        : `Première analyse : score de ${last.score}/100 (${VERDICT[last.verdict][0].toLowerCase()}).`,
    ],
  ]
  if (anomalies) {
    insights.push([
      'bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.7)]',
      byCol[0]
        ? `Colonne la plus touchée : « ${byCol[0].label} » (${byCol[0].n} ligne(s) concernée(s)).`
        : 'Aucune anomalie détectée dans la dernière analyse.',
    ])
    insights.push([
      'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.7)]',
      critical ? `${critical} anomalie(s) critique(s) à traiter en priorité.` : 'Aucune anomalie critique.',
    ])
  }
  const [vl, vc] = VERDICT[last.verdict]

  return (
    <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-12">
      <h1 className="sr-only">Tableau de bord</h1>

      {/* Colonne gauche : indicateurs, anomalies dans le temps, carte de chaleur */}
      <div className="space-y-3.5 xl:col-span-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Stat label="Fichiers importés" value={files ? files.length : '—'} />
          <Stat label="Lignes analysées" value={compactNum.format(sumBy(data, (a) => a.stats.rows))} />
          <Stat label="Anomalies détectées" value={sumBy(data, (a) => a.stats.anomalies)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Stat center label="Doublons détectés" value={sumBy(data, (a) => a.stats.duplicates)} />
          <Stat center label="Analyses réalisées" value={data.length} />
        </div>
        <Panel title="Détection d’anomalies" right={<MiniIconBadge icon={BarChart3} label="Historique des anomalies" />}>
          <div role="img" aria-label="Nombre d'anomalies par analyse">
            <GradientBarChart
              data={bars}
              xKey="d"
              yKey="n"
              tooltipTitle={(l, p) => `${l}${p[0] ? ' · ' + p[0].payload.name : ''}`}
            />
          </div>
        </Panel>
        <Panel title="Carte des anomalies (colonnes × règles)" right={<MiniIconBadge icon={Grid} label="Matrice colonnes × règles" />}>
          {anomalies ? <Heatmap anomalies={anomalies} /> : <Loading />}
        </Panel>
      </div>

      {/* Colonne centrale : score, répartition par règle, synthèse */}
      <div className="space-y-3.5 xl:col-span-4">
        <Panel title="Score de qualité des données">
          <SemiGauge score={last.score} />
          <div className="mt-2 text-center">
            <span className={`inline-block rounded-full border px-3 py-1 text-xs font-semibold ${vc}`}>{vl}</span>
          </div>
        </Panel>
        <Panel title="Anomalies par règle" right={<MiniIconBadge icon={Layers} label="Répartition par règle" />}>
          {byRule ? <ShareList rows={byRule} /> : <Loading />}
        </Panel>
        <Panel title="Synthèse" right={<MiniIconBadge icon={Sparkles} label="Points clés" />}>
          <InsightList items={insights} />
          {!anomalies && <Loading />}
        </Panel>
      </div>

      {/* Colonne droite : colonnes touchées, rapport, tendances */}
      <div className="space-y-3.5 md:col-span-2 xl:col-span-3">
        <Panel title="Colonnes les plus touchées">
          {byCol ? <ShareList rows={byCol} /> : <Loading />}
        </Panel>
        <ExecutiveReportCard
          analysis={last}
          history={history}
          onPdf={() => downloadPdf(last.id)}
          actionLink={`/analysis/${last.id}`}
        />
        <MetricCard label="Dernier score" value={`${last.score}/100`} trend={dScore} />
        <MetricCard
          label="Complétude"
          value={last.criteria.completude != null ? `${last.criteria.completude} %` : '—'}
          trend={dComp}
          unit="pt"
        />
      </div>
    </div>
  )
}
