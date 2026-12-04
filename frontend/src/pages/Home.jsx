import { Link } from 'react-router-dom'
import { Search, ShieldCheck, FileSearch, ScrollText } from 'lucide-react'

const FEATURES = [
  [FileSearch, 'Contrôles réels', 'Pandas exécute chaque règle sur votre fichier : manquants, doublons, formats, aberrants, incohérences.'],
  [ShieldCheck, 'Verdict justifié', 'Chaque anomalie cite la règle qui la détecte, et les limites de vérification sont affichées.'],
  [ScrollText, 'Décisions tracées', 'Qui a corrigé quoi, quand, avec les anciennes et nouvelles valeurs.'],
]

export default function Home() {
  return (
    <div className="min-h-screen bg-[#050814] bg-[radial-gradient(1100px_540px_at_50%_-10%,rgba(45,96,224,0.18),transparent_62%)] text-white">
      <header className="mx-auto flex max-w-5xl items-center justify-between p-6">
        <span className="flex items-center gap-2 text-lg font-bold tracking-tight">
          <Search className="text-blue-400" size={20} />
          Data Detective
        </span>
        <nav className="flex gap-2">
          <Link to="/login" className="btn-ghost !border-white/15 !bg-white/[0.04] !text-slate-200 hover:!bg-white/10">Connexion</Link>
          <Link to="/register" className="btn">Créer un compte</Link>
        </nav>
      </header>
      <section className="mx-auto max-w-5xl px-6 py-20">
        <h1 className="max-w-3xl text-4xl font-extrabold leading-tight tracking-tight md:text-6xl">
          Peut-on faire confiance à ce résultat ?
        </h1>
        <p className="mt-6 max-w-xl text-lg text-slate-300">
          Importez un fichier CSV ou Excel. Data Detective enquête, note la qualité sur 100 et rend un verdict que vous pouvez justifier.
        </p>
        <Link to="/register" className="btn mt-8 !px-5 !py-2.5">Lancer une enquête</Link>
        <div className="mt-20 grid gap-4 md:grid-cols-3">
          {FEATURES.map(([Icon, title, desc]) => (
            <div key={title} className="card">
              <Icon className="mb-3 text-blue-400" size={20} />
              <h3 className="font-semibold text-white">{title}</h3>
              <p className="mt-1 text-sm text-slate-300">{desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
