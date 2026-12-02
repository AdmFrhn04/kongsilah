import { NavLink, Outlet, Link } from 'react-router-dom'
import { useT } from '../i18n'

function Tab({ to, icon, label }: { to: string; icon: string; label: string }) {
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
          <span aria-hidden className={`text-xl transition ${isActive ? '' : 'opacity-60 grayscale'}`}>
            {icon}
          </span>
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
          <Tab to="/" icon="🏠" label={t('nav.home')} />
          <Tab to="/groups" icon="👥" label={t('nav.groups')} />
          <Link
            to="/new"
            aria-label={t('nav.new')}
            className="-mt-7 mx-1 grid h-16 w-16 shrink-0 place-items-center rounded-full border-4 border-base bg-kunyit text-3xl font-black text-[#1C2B4A] shadow-md"
          >
            +
          </Link>
          <Tab to="/stats" icon="📊" label={t('nav.stats')} />
          <Tab to="/settings" icon="⚙️" label={t('nav.settings')} />
        </div>
      </nav>
    </div>
  )
}
