import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import api, { errMsg } from '../services/api'
import { Err } from '../components/ui'

export default function Auth({ mode }) {
  const reg = mode === 'register'
  const go = useNavigate()
  const [f, setF] = useState({ name: '', email: '', password: '' })
  const [err, setErr] = useState('')
  const submit = async (e) => {
    e.preventDefault()
    setErr('')
    try {
      const { data } = await api.post(reg ? '/auth/register/' : '/auth/login/', f)
      localStorage.setItem('token', data.token)
      go('/dashboard')
    } catch (x) {
      setErr(errMsg(x))
    }
  }
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#050814] bg-[radial-gradient(900px_480px_at_50%_0%,rgba(45,96,224,0.16),transparent_60%)] p-4">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-3.5 !p-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-blue-400">
          <Search size={16} />
          Data Detective
        </div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">{reg ? 'Créer un compte' : 'Se connecter'}</h1>
        <Err>{err}</Err>
        {reg && <input className="input" placeholder="Nom" value={f.name} onChange={set('name')} />}
        <input className="input" type="email" required placeholder="E-mail" value={f.email} onChange={set('email')} />
        <input className="input" type="password" required minLength={8} placeholder="Mot de passe (8 caractères min.)" value={f.password} onChange={set('password')} />
        <button className="btn w-full justify-center !py-2.5">{reg ? 'Créer mon compte' : 'Se connecter'}</button>
        <p className="text-center text-sm text-slate-400">
          {reg ? <Link to="/login" className="hover:text-white">J’ai déjà un compte</Link> : <Link to="/register" className="hover:text-white">Créer un compte</Link>}
        </p>
      </form>
    </div>
  )
}
