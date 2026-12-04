import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { UploadCloud } from 'lucide-react'
import api, { errMsg } from '../services/api'
import { Err, Stat } from '../components/ui'

export default function Upload() {
  const go = useNavigate()
  const [ds, setDs] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const send = async (file) => {
    if (!file) return
    setErr('')
    setBusy(true)
    const fd = new FormData()
    fd.append('file', file)
    try {
      setDs((await api.post('/datasets/', fd)).data)
    } catch (e) {
      setErr(errMsg(e))
      setDs(null)
    }
    setBusy(false)
  }
  const run = async () => {
    setBusy(true)
    try {
      go(`/analysis/${(await api.post(`/datasets/${ds.id}/analyze/`)).data.id}`)
    } catch (e) {
      setErr(errMsg(e))
      setBusy(false)
    }
  }
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">Importer un fichier</h1>
      <label className="card flex cursor-pointer flex-col items-center gap-2 !border-dashed py-12 text-center transition hover:!border-blue-500/60">
        <UploadCloud size={28} className="text-blue-400" />
        <span className="font-semibold text-slate-900 dark:text-white">{busy ? 'Traitement…' : 'Choisir un fichier CSV ou Excel'}</span>
        <span className="text-xs text-slate-500 dark:text-slate-400">.csv, .xlsx, .xls — 10 Mo maximum</span>
        <input type="file" accept=".csv,.xlsx,.xls" className="sr-only" onChange={(e) => send(e.target.files[0])} />
      </label>
      <Err>{err}</Err>
      {ds && (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Stat label="Fichier" value={<span className="text-base">{ds.name}</span>} />
            <Stat label="Lignes" value={ds.n_rows} />
            <Stat label="Colonnes" value={ds.n_cols} />
          </div>
          <div className="card overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-slate-400">
                  {ds.columns.map((c) => <th key={c} className="p-2 font-semibold">{c}</th>)}
                </tr>
              </thead>
              <tbody>
                {ds.preview.map((r, i) => (
                  <tr key={i} className="border-t border-slate-200/80 dark:border-white/[0.06]">
                    {ds.columns.map((c) => <td key={c} className="p-2 text-slate-700 dark:text-slate-200">{r[c]}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button className="btn" disabled={busy} onClick={run}>Lancer l’enquête</button>
        </>
      )}
    </div>
  )
}
