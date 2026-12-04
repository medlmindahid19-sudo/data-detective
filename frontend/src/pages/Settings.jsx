import { useEffect, useState } from 'react'
import api, { errMsg } from '../services/api'
import { Err } from '../components/ui'
export default function Settings() {
  const [me, setMe] = useState(null); const [msg, setMsg] = useState('')
  useEffect(() => { api.get('/auth/me/').then((r) => setMe(r.data)).catch((e) => setMsg(errMsg(e))) }, [])
  const save = async (e) => { e.preventDefault(); try { setMe((await api.patch('/auth/me/', { name: me.name })).data); setMsg('Profil enregistré.') } catch (x) { setMsg(errMsg(x)) } }
  return (
    <div className="space-y-4"><h1 className="text-2xl font-extrabold">Paramètres du compte</h1><Err>{msg}</Err>
      {me && <form onSubmit={save} className="card max-w-md space-y-3"><label className="block text-sm">E-mail<input className="input mt-1 opacity-60" value={me.email} disabled /></label>
        <label className="block text-sm">Nom<input className="input mt-1" value={me.name} onChange={(e) => setMe({ ...me, name: e.target.value })} /></label><button className="btn">Enregistrer</button></form>}
      <p className="text-sm opacity-60">Le thème clair/sombre se change depuis le menu latéral.</p></div>
  )
}
