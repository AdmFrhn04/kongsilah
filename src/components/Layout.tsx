import { NavLink, Outlet, Link } from 'react-router-dom'
import { ChartColumn, House, Plus, Settings, Users, type LucideIcon } from 'lucide-react'
import { useT } from '../i18n'

function Tab({ to, icon: I, label }: { to: string; icon: LucideIcon; label: string }) {
  return (
    <NavLink
      to={to}
      end
      className={({ isActive }) =>
        `flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${isActive ? 'text-ink' : 'text-muted'}`
      }
    >
      {({ isActive }) => (
        <>
          <I size={22} strokeWidth={isActive ? 2.5 : 2} aria-hidden />
          {label}
        </>
      )}
    </NavLink>
  )
}

export function Layout() {
  const { t } = useT()
  return (
    <div className="mx-auto min-h-screen max-w-[480px] px-4 pb-28">
      <Outlet />
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 backdrop-blur pb-safe">
        <div className="mx-auto flex max-w-[480px] items-center px-2">
          <Tab to="/" icon={House} label={t('nav.home')} />
          <Tab to="/groups" icon={Users} label={t('nav.groups')} />
          <Link
            to="/new"
            aria-label={t('nav.new')}
            className="-mt-7 mx-1 grid h-16 w-16 shrink-0 place-items-center rounded-full border-4 border-base bg-kunyit text-[#1C2B4A] shadow-md"
          >
            <Plus size={30} strokeWidth={3} />
          </Link>
          <Tab to="/stats" icon={ChartColumn} label={t('nav.stats')} />
          <Tab to="/settings" icon={Settings} label={t('nav.settings')} />
        </div>
      </nav>
    </div>
  )
}
