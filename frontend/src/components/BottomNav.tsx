import { Link, useLocation } from 'react-router-dom';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: 'blur_on' },
  { to: '/chat', label: 'Chat', icon: 'forum' },
  { to: '/tasks', label: 'Daily', icon: 'insights' },
  { to: '/notes', label: 'Notes', icon: 'sticky_note_2' },
  { to: '/knowledge', label: 'Library', icon: 'folder_open' },
] as const;

export function BottomNav() {
  const { pathname } = useLocation();

  return (
    <nav
      aria-label="Primary navigation"
      className="sticky bottom-0 z-20 mx-page-margin mb-[max(0.5rem,env(safe-area-inset-bottom))] rounded-full bg-surface-container/92 backdrop-blur-md border border-outline-variant px-gutter-xs py-gutter-xs grid grid-cols-5 gap-gutter-xs shadow-[0_8px_24px_rgba(0,0,0,0.22)]"
    >
      {NAV_ITEMS.map((item) => {
        const active = pathname === item.to;
        return (
          <Link
            key={item.to}
            to={item.to}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-full py-1.5 transition-colors duration-state-change ${
              active
                ? 'bg-surface-container-highest text-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {item.icon}
            </span>
            <span className="font-label text-[11px] leading-none">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
