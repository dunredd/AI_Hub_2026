import { useState, useEffect, useRef, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search,
  MessageSquare,
  Workflow,
  Bot,
  Database,
  Settings,
  Plus,
  ArrowRight,
} from 'lucide-react'

interface Command {
  id: string
  label: string
  description: string
  icon: React.ReactNode
  action: () => void
  category: string
}

export function CommandPalette() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()

  const commands: Command[] = useMemo(
    () => [
      {
        id: 'nav-chat',
        label: 'Go to Chat',
        description: 'Open the chat interface',
        icon: <MessageSquare size={16} />,
        action: () => navigate('/chat'),
        category: 'Navigation',
      },
      {
        id: 'nav-automation',
        label: 'Go to Automation',
        description: 'Open the workflow builder',
        icon: <Workflow size={16} />,
        action: () => navigate('/automation'),
        category: 'Navigation',
      },
      {
        id: 'nav-agent',
        label: 'Go to Agents',
        description: 'Manage autonomous agents',
        icon: <Bot size={16} />,
        action: () => navigate('/agent'),
        category: 'Navigation',
      },
      {
        id: 'nav-databases',
        label: 'Go to Databases',
        description: 'Manage your knowledge bases',
        icon: <Database size={16} />,
        action: () => navigate('/databases'),
        category: 'Navigation',
      },
      {
        id: 'nav-settings',
        label: 'Go to Settings',
        description: 'Configure preferences',
        icon: <Settings size={16} />,
        action: () => navigate('/settings'),
        category: 'Navigation',
      },
      {
        id: 'action-new-chat',
        label: 'New Chat',
        description: 'Start a new conversation',
        icon: <Plus size={16} />,
        action: () => navigate('/chat'),
        category: 'Actions',
      },
      {
        id: 'action-new-automation',
        label: 'New Automation',
        description: 'Create a new workflow',
        icon: <Plus size={16} />,
        action: () => navigate('/automation'),
        category: 'Actions',
      },
      {
        id: 'action-new-agent',
        label: 'New Agent',
        description: 'Deploy a new autonomous agent',
        icon: <Plus size={16} />,
        action: () => navigate('/agent'),
        category: 'Actions',
      },
      {
        id: 'action-new-db',
        label: 'New Database',
        description: 'Create a new knowledge base',
        icon: <Plus size={16} />,
        action: () => navigate('/databases'),
        category: 'Actions',
      },
    ],
    [navigate]
  )

  const filtered = useMemo(() => {
    if (!query) return commands
    const q = query.toLowerCase()
    return commands.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
    )
  }, [query, commands])

  // Group by category
  const grouped = useMemo(() => {
    const map = new Map<string, Command[]>()
    for (const cmd of filtered) {
      const group = map.get(cmd.category) || []
      group.push(cmd)
      map.set(cmd.category, group)
    }
    return map
  }, [filtered])

  // Keyboard shortcut to open
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setOpen((prev) => !prev)
      }
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  // Focus input when opened
  useEffect(() => {
    if (open) {
      setQuery('')
      setSelectedIndex(0)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [open])

  // Reset selection when filtered changes
  useEffect(() => {
    setSelectedIndex(0)
  }, [filtered.length])

  const runCommand = (cmd: Command) => {
    cmd.action()
    setOpen(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex((prev) => Math.min(prev + 1, filtered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex((prev) => Math.max(prev - 1, 0))
    } else if (e.key === 'Enter' && filtered[selectedIndex]) {
      runCommand(filtered[selectedIndex])
    }
  }

  let flatIndex = -1

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-[100] flex items-start justify-center pt-[20vh]"
        >
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            transition={{ type: 'spring', stiffness: 500, damping: 35 }}
            className="relative bg-bg-secondary border border-border-default rounded-[var(--radius-xl)] w-full max-w-lg shadow-2xl overflow-hidden"
          >
            {/* Search input */}
            <div className="flex items-center gap-3 px-4 border-b border-border-subtle">
              <Search size={18} className="text-text-tertiary shrink-0" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type a command or search..."
                className="w-full h-12 bg-transparent text-sm text-text-primary placeholder:text-text-tertiary outline-none"
              />
              <kbd className="text-[10px] text-text-tertiary bg-bg-elevated px-1.5 py-0.5 rounded shrink-0">
                ESC
              </kbd>
            </div>

            {/* Results */}
            <div className="max-h-[300px] overflow-y-auto py-2">
              {filtered.length === 0 && (
                <div className="px-4 py-8 text-center text-sm text-text-tertiary">
                  No results found for "{query}"
                </div>
              )}

              {[...grouped.entries()].map(([category, cmds]) => (
                <div key={category}>
                  <div className="px-4 py-1.5">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-text-tertiary">
                      {category}
                    </span>
                  </div>
                  {cmds.map((cmd) => {
                    flatIndex++
                    const idx = flatIndex
                    return (
                      <button
                        key={cmd.id}
                        onClick={() => runCommand(cmd)}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors cursor-pointer ${
                          selectedIndex === idx
                            ? 'bg-accent-subtle text-text-accent'
                            : 'text-text-primary hover:bg-bg-hover'
                        }`}
                      >
                        <span className={`shrink-0 ${selectedIndex === idx ? 'text-accent-primary' : 'text-text-tertiary'}`}>
                          {cmd.icon}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium">{cmd.label}</div>
                          <div className="text-xs text-text-tertiary truncate">{cmd.description}</div>
                        </div>
                        {selectedIndex === idx && (
                          <ArrowRight size={14} className="text-text-tertiary shrink-0" />
                        )}
                      </button>
                    )
                  })}
                </div>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
