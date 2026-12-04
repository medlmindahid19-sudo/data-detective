import { Link } from 'react-router-dom'
import { Download } from 'lucide-react'
import useApi from '../hooks/useApi'
import { downloadPdf } from '../services/api'
import { Badge, Err, VERDICT, fmt } from '../components/ui'

export default function Reports() {
  const { data, error } = useApi('/analyses/')
  if (!data) return <Err>{error}</Err>
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">Rapports</h1>
      {data.length === 0 && <div className="card text-sm text-slate-400">Aucun rapport : lancez d’abord une analyse.</div>}
      <div className="space-y-3">
        {data.map((a) => (
          <div key={a.id} className="card flex flex-wrap items-center justify-between gap-3">
            <div>
              <Link to={`/analysis/${a.id}`} className="font-semibold text-slate-900 hover:text-blue-400 dark:text-white">
                {a.dataset_name}
              </Link>
              <p className="text-xs text-slate-500 dark:text-slate-400">Analyse n°{a.id} · {fmt(a.created_at)}</p>
            </div>
            <div className="flex items-center gap-3">
              <Badge cls={`border ${VERDICT[a.verdict][1]}`}>{Math.round(a.score)}/100</Badge>
              <button className="btn" onClick={() => downloadPdf(a.id)}><Download size={14} />PDF</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
