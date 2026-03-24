import { useLocation } from 'react-router-dom'
import { Search } from 'lucide-react'

const titles: Record<string, string> = {
  '/chat': 'Chat',
  '/automation': 'Automation',
  '/agent': 'Agent',
  '/databases': 'Databases',
  '/settings': 'Settings',
}

export function Topbar() {
  const { pathname } = useLocation()
  const title = titles[pathname] || 'AI Hub'

  return (
    <header className="h-14 border-b border-border-subtle flex items-center justify-between px-5 shrink-0">
      <h1 className="text-sm font-semibold text-text-primary">{title}</h1>
      <button className="flex items-center gap-2 h-8 px-3 bg-bg-elevated border border-border-default rounded-[var(--radius-md)] text-xs text-text-tertiary hover:text-text-secondary transition-colors">
        <Search size={14} />
        <span>Search</span>
        <kbd className="ml-4 text-[10px] text-text-tertiary bg-bg-tertiary px-1.5 py-0.5 rounded">
          Cmd+K
        </kbd>
      </button>
    </header>
  )
}
