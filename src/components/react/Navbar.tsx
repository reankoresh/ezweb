import ThemeToggle from './ThemeToggle';
import MeniscusTabBar, { type MeniscusItem } from '../ui/meniscus-liquid-tab-bar';

interface NavbarProps {
  isLoggedIn: boolean;
  displayName: string;
  currentPath: string;
  variant?: 'light' | 'overlay';
}

const links: MeniscusItem[] = [
  {
    href: '/',
    label: 'Inicio',
    accent: '#22d3ee',
    icon: (
      <>
        <path d="M3.5 10.6 12 3.9l8.5 6.7" />
        <path d="M5.7 9.2v9.1a1.6 1.6 0 0 0 1.6 1.6h9.4a1.6 1.6 0 0 0 1.6-1.6V9.2" />
        <path d="M9.9 19.9v-4.8a1.2 1.2 0 0 1 1.2-1.2h1.8a1.2 1.2 0 0 1 1.2 1.2v4.8" />
      </>
    ),
  },
  {
    href: '/servicios',
    label: 'Servicios',
    accent: '#38bdf8',
    icon: (
      <>
        <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />
        <path d="m19 15 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z" />
      </>
    ),
  },
  {
    href: '/planes',
    label: 'Planes',
    accent: '#818cf8',
    icon: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M3 10h18M7 15h3" />
      </>
    ),
  },
  {
    href: '/casos',
    label: 'Casos',
    accent: '#a78bfa',
    icon: (
      <>
        <path d="M4 19V5M4 19h17" />
        <path d="m7 15 4-4 3 2 6-7" />
      </>
    ),
  },
  {
    href: '/contacto',
    label: 'Contacto',
    accent: '#c084fc',
    icon: (
      <>
        <path d="M20.3 11.9a7.7 7.7 0 0 1-11.1 6.9l-5 1.4 1.4-4.7A7.7 7.7 0 1 1 20.3 11.9Z" />
        <path d="M8.5 12h.01M12 12h.01M15.5 12h.01" />
      </>
    ),
  },
];

export default function Navbar({
  isLoggedIn,
  displayName,
  currentPath,
  variant = 'light',
}: NavbarProps) {
  const overlay = variant === 'overlay';
  const activeIndex = links.findIndex((link) =>
    link.href === '/' ? currentPath === '/' : currentPath.startsWith(link.href),
  );

  const headerClass = overlay
    ? 'absolute inset-x-0 top-0 z-50 bg-transparent'
    : 'sticky top-0 z-50 border-b border-slate-200/70 bg-white/80 backdrop-blur-md dark:border-slate-800/70 dark:bg-slate-950/80';

  const logoClass = overlay ? 'text-white' : 'text-slate-900 dark:text-white';
  const logoIconClass = overlay
    ? 'bg-transparent text-white'
    : 'bg-gradient-to-br from-brand-600 to-tertiary-500 text-white';

  return (
    <>
    <header className={headerClass}>
      <nav className="container-site flex h-16 items-center justify-between">
        <a href="/" className={`flex items-center gap-0 font-extrabold tracking-tight ${logoClass}`}>
          <span className={`grid size-16 place-items-center rounded-lg text-sm font-black ${logoIconClass}`}>
            <img src="/ezweb-logo.svg" alt="" className="h-10 w-10" />
          </span>
          <span className="-ml-2 font-semibold">ezweb</span>
        </a>

        {/* Desktop */}
        <div className="hidden items-center gap-1 lg:flex">
          {links.map((link) => {
            const active =
              link.href === '/'
                ? currentPath === '/'
                : currentPath.startsWith(link.href);
            const linkClass = overlay
              ? active
                ? 'text-white'
                : 'text-white/70 hover:bg-white/10 hover:text-white'
              : active
                ? 'text-brand-700 dark:text-brand-300'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white';
            return (
              <a key={link.href} href={link.href} className={`rounded-lg px-3 py-2 text-sm font-medium transition ${linkClass}`}>
                {link.label}
              </a>
            );
          })}
        </div>

        <div className="hidden items-center gap-3 lg:flex">
          <ThemeToggle variant={overlay ? 'overlay' : 'light'} />
          {isLoggedIn ? (
            <a href="/dashboard" className={overlay ? 'btn-secondary' : 'btn-primary'}>
              Ir al panel
            </a>
          ) : (
            <a href="/login" className={overlay ? 'btn-secondary' : 'btn-primary'}>
              Login
            </a>
          )}
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle variant={overlay ? 'overlay' : 'light'} />
          {isLoggedIn ? (
            <a href="/dashboard" aria-label={`Ir al panel${displayName ? ` de ${displayName}` : ''}`} className="btn-secondary px-3 py-2 text-xs">
              Panel
            </a>
          ) : (
            <a href="/login" className="btn-secondary px-3 py-2 text-xs">
              Login
            </a>
          )}
        </div>
      </nav>
    </header>
    <div className="fixed inset-x-0 bottom-0 z-[60] flex justify-center border-t border-slate-200/80 bg-white px-4 pt-2 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(15,23,42,0.08)] dark:border-slate-800 dark:bg-slate-950 lg:hidden">
      <MeniscusTabBar
        items={links}
        defaultValue={activeIndex < 0 ? 0 : activeIndex}
      />
    </div>
    </>
  );
}
