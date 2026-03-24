import { NavLink } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  MessageSquare,
  Workflow,
  Bot,
  Database,
  Settings,
  PanelLeftClose,
  PanelLeft,
  Sparkles,
} from 'lucide-react'
import { useAppStore } from '../../store/app'

const navItems = [
  { to: '/chat', icon: MessageSquare, label: 'Chat' },
  { to: '/automation', icon: Workflow, label: 'Automation' },
  { to: '/agent', icon: Bot, label: 'Agent' },
  { to: '/databases', icon: Database, label: 'Databases' },
]

const labelVariants = {
  open: { opacity: 1, width: 'auto', marginLeft: 10, transition: { duration: 0.2, delay: 0.05 } },
  closed: { opacity: 0, width: 0, marginLeft: 0, transition: { duration: 0.15 } },
}

function SidebarLabel({ children, collapsed }: { children: string; collapsed: boolean }) {
  return (
    <motion.span
      variants={labelVariants}
      animate={collapsed ? 'closed' : 'open'}
      className="whitespace-nowrap overflow-hidden text-sm"
    >
      {children}
    </motion.span>
  )
}

export function Sidebar() {
  const { sidebarCollapsed, toggleSidebar } = useAppStore()

  return (
    <motion.aside
      animate={{ width: sidebarCollapsed ? 56 : 220 }}
      transition={{ type: 'spring', stiffness: 350, damping: 30 }}
      className="h-full bg-bg-secondary border-r border-border-default flex flex-col shrink-0 overflow-hidden"
    >
      {/* Logo */}
      <div className="h-14 flex items-center px-3.5 border-b border-border-subtle">
        <div className="w-8 h-8 rounded-[var(--radius-md)] bg-accent-primary flex items-center justify-center shrink-0">
          <Sparkles size={18} className="text-white" />
        </div>
        <SidebarLabel collapsed={sidebarCollapsed}>AI Hub</SidebarLabel>
      </div>

      {/* Navigation */}
      <nav className="flex-1 flex flex-col gap-1 p-2 mt-2">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            title={sidebarCollapsed ? label : undefined}
            className={({ isActive }) =>
              `flex items-center h-9 px-2.5 rounded-[var(--radius-md)] transition-colors ${
                sidebarCollapsed ? 'justify-center' : ''
              } ${
                isActive
                  ? 'bg-accent-subtle text-text-accent'
                  : 'text-text-secondary hover:text-text-primary hover:bg-bg-hover'
              }`
            }
          >
            <Icon size={18} className="shrink-0" />
            <SidebarLabel collapsed={sidebarCollapsed}>{label}</SidebarLabel>
          </NavLink>
        ))}
      </nav>

      {/* Bottom */}
      <div className="p-2 border-t border-border-subtle flex flex-col gap-1">
        <NavLink
          to="/settings"
          title={sidebarCollapsed ? 'Settings' : undefined}
          className={({ isActive }) =>
            `flex items-center h-9 px-2.5 rounded-[var(--radius-md)] transition-colors ${
              sidebarCollapsed ? 'justify-center' : ''
            } ${
              isActive
                ? 'bg-accent-subtle text-text-accent'
                : 'text-text-secondary hover:text-text-primary hover:bg-bg-hover'
            }`
          }
        >
          <Settings size={18} className="shrink-0" />
          <SidebarLabel collapsed={sidebarCollapsed}>Settings</SidebarLabel>
        </NavLink>
        <button
          onClick={toggleSidebar}
          title={sidebarCollapsed ? 'Expand' : 'Collapse'}
          className={`flex items-center h-9 px-2.5 rounded-[var(--radius-md)] text-text-tertiary hover:text-text-primary hover:bg-bg-hover transition-colors w-full cursor-pointer ${
            sidebarCollapsed ? 'justify-center' : ''
          }`}
        >
          <motion.div
            animate={{ rotate: sidebarCollapsed ? 180 : 0 }}
            transition={{ duration: 0.2 }}
          >
            <PanelLeftClose size={18} />
          </motion.div>
          <SidebarLabel collapsed={sidebarCollapsed}>Collapse</SidebarLabel>
        </button>
      </div>
    </motion.aside>
  )
}
