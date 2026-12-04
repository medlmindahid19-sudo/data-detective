import useApi from '../hooks/useApi'
import { Err, fmt } from '../components/ui'

const ACTION = { analyse: 'Analyse', correction: 'Correction acceptée', a_verifier: 'Laissée à vérifier', validate: 'Validée', ignore: 'Ignorée' }

export default function History() {
  const { data, error } = useApi('/history/')
  if (!data) return <Err>{error}</Err>
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">Historique et traçabilité</h1>
      <div className="card overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="text-slate-400">
              {['Date', 'Utilisateur', 'Action', 'Colonne', 'Ancienne', 'Nouvelle', 'Détail', 'Motif'].map((h) => (
                <th key={h} className="p-2 font-semibold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((l) => (
              <tr key={l.id} className="border-t border-slate-200/80 dark:border-white/[0.06]">
                <td className="p-2 whitespace-nowrap text-slate-400">{fmt(l.created_at)}</td>
                <td className="p-2 text-slate-700 dark:text-slate-200">{l.user_email}</td>
                <td className="p-2 font-medium text-slate-900 dark:text-white">{ACTION[l.action] || l.action}</td>
                <td className="p-2 text-slate-700 dark:text-slate-300">{l.column}</td>
                <td className="p-2 text-slate-400">{l.old_value}</td>
                <td className="p-2 text-slate-400">{l.new_value}</td>
                <td className="p-2 text-slate-700 dark:text-slate-200">{l.detail}</td>
                <td className="p-2 text-slate-400">{l.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.length === 0 && <p className="p-3 text-sm text-slate-400">Aucune action enregistrée.</p>}
      </div>
    </div>
  )
}
