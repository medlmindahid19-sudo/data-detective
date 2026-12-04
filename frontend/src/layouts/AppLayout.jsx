import { useEffect, useState } from 'react'
import { NavLink, Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Upload, History, FileText, Settings, Search, Sun, Moon, LogOut, Menu, X } from 'lucide-react'

const nav = [
  ['/dashboard', 'Tableau de bord', LayoutDashboard],
  ['/upload', 'Importer', Upload],
  ['/history', 'Historique', History],
  ['/reports', 'Rapports', FileText],
  ['/settings', 'Paramètres', Settings],
]

const PAGE_TITLES = {
  '/dashboard': 'Vue d’ensemble des données',
  '/upload': 'Importer un fichier',
  '/history': 'Historique et traçabilité',
  '/reports': 'Rapports',
  '/settings': 'Paramètres',
}

export default function AppLayout() {
  const go = useNavigate()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])
  const toggle = () => {
    const d = document.documentElement.classList.toggle('dark')
    localStorage.setItem('theme', d ? 'dark' : 'light')
  }
  const sectionLabel = PAGE_TITLES[pathname] || (pathname.startsWith('/analysis/') ? 'Analyse qualité' : 'Data Detective')

  return (
    <div className="min-h-screen p-2 sm:p-4 lg:p-5">
      <div className="mx-auto max-w-[1520px] rounded-2xl border border-slate-300 bg-slate-100 shadow-xl dark:border-slate-400/[0.15] dark:bg-gradient-to-b dark:from-[#0e1529] dark:to-[#090e1c] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_32px_90px_rgba(0,0,0,0.78)]">
        <header className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-white/[0.07] md:px-5">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={() => setOpen(true)} className="icon-btn shrink-0" aria-label="Ouvrir le menu" aria-expanded={open}>
              <Menu size={16} />
            </button>
            <Link to="/dashboard" className="flex items-center gap-2 text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100 shrink-0">
              <Search className="text-blue-400" size={18} />
              <span>Data Detective</span>
            </Link>
            <span className="hidden text-xs text-slate-400 sm:inline-block">/</span>
            <span className="hidden truncate text-xs font-medium text-slate-500 dark:text-slate-400 sm:inline-block">{sectionLabel}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link to="/upload" className="hidden sm:inline-flex btn-ghost !py-1.5" title="Importer un fichier">
              <Upload size={13} />
              Importer
            </Link>
            <button onClick={toggle} className="icon-btn" aria-label="Changer de thème" title="Changer de thème">
              <Sun size={15} className="hidden dark:block" />
              <Moon size={15} className="dark:hidden" />
            </button>
            <Link to="/settings" className="icon-btn" aria-label="Paramètres" title="Paramètres">
              <Settings size={15} />
            </Link>
            <button onClick={() => { localStorage.removeItem('token'); go('/') }} className="icon-btn" aria-label="Se déconnecter" title="Se déconnecter">
              <LogOut size={15} />
            </button>
          </div>
        </header>
        <main className="p-3.5 md:p-4"><Outlet /></main>
      </div>
      {open && (
        <>
          <div className="fixed inset-0 z-40 bg-black/70 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <aside className="fixed left-0 top-0 z-50 flex h-full w-64 flex-col gap-1 border-r border-white/10 bg-[#0b1123] p-5 text-slate-200 shadow-2xl" aria-label="Navigation">
            <div className="mb-6 flex items-center justify-between font-bold text-white">
              <span className="flex items-center gap-2"><Search className="text-blue-400" size={18} />Data Detective</span>
              <button onClick={() => setOpen(false)} className="icon-btn" aria-label="Fermer le menu"><X size={15} /></button>
            </div>
            {nav.map(([to, label, Icon]) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setOpen(false)}
                className={({ isActive }) => `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-blue-600 text-white shadow-[0_6px_18px_-6px_rgba(37,99,235,0.6)]' : 'text-slate-300 hover:bg-white/[0.07] hover:text-white'}`}
              >
                <Icon size={16} />{label}
              </NavLink>
            ))}
          </aside>
        </>
      )}
    </div>
  )
}
