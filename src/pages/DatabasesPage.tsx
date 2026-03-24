import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Database,
  Plus,
  FileText,
  Table2,
  Box,
  ArrowLeft,
  Upload,
  Trash2,
  PlusCircle,
  Clock,
  HardDrive,
  Hash,
  Search,
  Tag,
  Bot,
  MessageSquare,
} from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Modal } from '../components/ui/Modal'
import { Input } from '../components/ui/Input'

// ── Types ──

type DbType = 'document' | 'table' | 'vector'
type DbStatus = 'active' | 'syncing' | 'offline'

interface DatabaseEntry {
  id: string
  name: string
  type: DbType
  description: string
  entries: number
  size: string
  createdAt: string
  lastUpdated: string
  status: DbStatus
  associatedWith: { label: string; kind: 'chat' | 'agent' }[]
  sampleData: { columns: string[]; rows: string[][] }
}

// ── Helpers ──

const typeIcon = (type: DbType, size = 20) => {
  switch (type) {
    case 'document':
      return <FileText size={size} />
    case 'table':
      return <Table2 size={size} />
    case 'vector':
      return <Box size={size} />
  }
}

const typeLabel: Record<DbType, string> = {
  document: 'Document',
  table: 'Table',
  vector: 'Vector',
}

const statusColor: Record<DbStatus, string> = {
  active: 'bg-success/15 text-success',
  syncing: 'bg-warning/15 text-warning',
  offline: 'bg-text-tertiary/15 text-text-tertiary',
}

const statusDot: Record<DbStatus, string> = {
  active: 'bg-success',
  syncing: 'bg-warning',
  offline: 'bg-text-tertiary',
}

// ── Mock Data ──

const initialDatabases: DatabaseEntry[] = [
  {
    id: '1',
    name: 'Product Catalog',
    type: 'table',
    description: 'Complete product inventory with pricing, categories, and stock levels for the e-commerce platform.',
    entries: 2847,
    size: '14.2 MB',
    createdAt: '2026-01-15',
    lastUpdated: '2026-03-23',
    status: 'active',
    associatedWith: [
      { label: 'Sales Assistant', kind: 'agent' },
      { label: 'Product Q&A', kind: 'chat' },
    ],
    sampleData: {
      columns: ['ID', 'Product', 'Category', 'Price', 'Stock', 'Status'],
      rows: [
        ['P-001', 'Wireless Headphones Pro', 'Electronics', '$129.99', '342', 'In Stock'],
        ['P-002', 'Ergonomic Desk Chair', 'Furniture', '$449.00', '87', 'In Stock'],
        ['P-003', 'Organic Green Tea (50 bags)', 'Food & Drink', '$12.50', '1,204', 'In Stock'],
        ['P-004', 'USB-C Hub 7-in-1', 'Electronics', '$59.99', '0', 'Out of Stock'],
        ['P-005', 'Running Shoes Ultra', 'Sportswear', '$189.00', '156', 'In Stock'],
        ['P-006', 'Bamboo Cutting Board Set', 'Kitchen', '$34.99', '423', 'In Stock'],
      ],
    },
  },
  {
    id: '2',
    name: 'Customer Support KB',
    type: 'document',
    description: 'Knowledge base of FAQs, troubleshooting guides, and support articles for the customer service team.',
    entries: 534,
    size: '8.7 MB',
    createdAt: '2025-11-08',
    lastUpdated: '2026-03-22',
    status: 'syncing',
    associatedWith: [
      { label: 'Support Bot', kind: 'agent' },
      { label: 'Help Desk Chat', kind: 'chat' },
      { label: 'Escalation Agent', kind: 'agent' },
    ],
    sampleData: {
      columns: ['Article ID', 'Title', 'Category', 'Views', 'Helpful %', 'Updated'],
      rows: [
        ['KB-101', 'How to reset your password', 'Account', '12,340', '94%', '2026-03-20'],
        ['KB-102', 'Shipping & delivery times', 'Orders', '8,921', '87%', '2026-03-18'],
        ['KB-103', 'Return policy explained', 'Orders', '7,456', '91%', '2026-03-15'],
        ['KB-104', 'Setting up two-factor auth', 'Security', '5,102', '96%', '2026-03-10'],
        ['KB-105', 'Billing FAQ', 'Payments', '4,890', '82%', '2026-03-08'],
      ],
    },
  },
  {
    id: '3',
    name: 'Research Papers',
    type: 'vector',
    description: 'Embedded collection of ML/AI research papers for semantic search and citation assistance.',
    entries: 1203,
    size: '156.4 MB',
    createdAt: '2025-09-22',
    lastUpdated: '2026-03-21',
    status: 'active',
    associatedWith: [
      { label: 'Research Assistant', kind: 'agent' },
    ],
    sampleData: {
      columns: ['Paper ID', 'Title', 'Authors', 'Year', 'Citations', 'Similarity'],
      rows: [
        ['AR-001', 'Attention Is All You Need', 'Vaswani et al.', '2017', '98,421', '0.97'],
        ['AR-002', 'BERT: Pre-training of Deep Bidir...', 'Devlin et al.', '2018', '72,105', '0.94'],
        ['AR-003', 'Language Models are Few-Shot...', 'Brown et al.', '2020', '31,540', '0.91'],
        ['AR-004', 'Scaling Laws for Neural LMs', 'Kaplan et al.', '2020', '4,320', '0.88'],
        ['AR-005', 'Constitutional AI: Harmlessness...', 'Bai et al.', '2022', '1,287', '0.85'],
        ['AR-006', 'Chain-of-Thought Prompting...', 'Wei et al.', '2022', '3,610', '0.83'],
      ],
    },
  },
  {
    id: '4',
    name: 'Code Snippets',
    type: 'document',
    description: 'Curated library of reusable code snippets, utilities, and boilerplate across multiple languages.',
    entries: 891,
    size: '3.1 MB',
    createdAt: '2026-02-01',
    lastUpdated: '2026-03-24',
    status: 'active',
    associatedWith: [
      { label: 'Code Copilot', kind: 'agent' },
      { label: 'Dev Chat', kind: 'chat' },
    ],
    sampleData: {
      columns: ['Snippet', 'Language', 'Category', 'Uses', 'Rating', 'Author'],
      rows: [
        ['debounce()', 'TypeScript', 'Utilities', '284', '4.9', 'tanguy'],
        ['useLocalStorage hook', 'React/TS', 'Hooks', '197', '4.8', 'tanguy'],
        ['JWT auth middleware', 'Node.js', 'Auth', '156', '4.7', 'team'],
        ['SQL query builder', 'Python', 'Database', '143', '4.6', 'team'],
        ['Docker compose template', 'YAML', 'DevOps', '128', '4.5', 'tanguy'],
      ],
    },
  },
  {
    id: '5',
    name: 'Meeting Notes',
    type: 'document',
    description: 'Transcriptions and summaries of team meetings, stand-ups, and planning sessions.',
    entries: 267,
    size: '5.8 MB',
    createdAt: '2025-12-10',
    lastUpdated: '2026-03-23',
    status: 'offline',
    associatedWith: [
      { label: 'Meeting Summarizer', kind: 'agent' },
    ],
    sampleData: {
      columns: ['Date', 'Meeting', 'Participants', 'Duration', 'Action Items', 'Status'],
      rows: [
        ['2026-03-23', 'Sprint Planning #42', '8', '45 min', '12', 'Completed'],
        ['2026-03-21', 'Design Review', '5', '30 min', '7', 'Completed'],
        ['2026-03-20', 'Standup', '6', '15 min', '3', 'Completed'],
        ['2026-03-19', 'Retrospective', '8', '60 min', '9', 'Completed'],
        ['2026-03-18', 'Client Sync', '4', '30 min', '5', 'Pending'],
      ],
    },
  },
]

// ── Stagger animation variants ──

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.07 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' as const } },
}

// ── Main Component ──

export function DatabasesPage() {
  const [databases, setDatabases] = useState<DatabaseEntry[]>(initialDatabases)
  const [selectedDb, setSelectedDb] = useState<DatabaseEntry | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  // Create form state
  const [newName, setNewName] = useState('')
  const [newType, setNewType] = useState<DbType>('document')
  const [newDesc, setNewDesc] = useState('')

  const filteredDatabases = databases.filter((db) =>
    db.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const handleCreate = () => {
    if (!newName.trim()) return
    const db: DatabaseEntry = {
      id: Date.now().toString(),
      name: newName.trim(),
      type: newType,
      description: newDesc.trim() || 'No description provided.',
      entries: 0,
      size: '0 KB',
      createdAt: '2026-03-24',
      lastUpdated: '2026-03-24',
      status: 'active',
      associatedWith: [],
      sampleData: { columns: ['Column 1', 'Column 2', 'Column 3'], rows: [['--', '--', '--']] },
    }
    setDatabases((prev) => [...prev, db])
    setNewName('')
    setNewType('document')
    setNewDesc('')
    setCreateOpen(false)
  }

  // ── Detail View ──

  if (selectedDb) {
    return (
      <AnimatePresence mode="wait">
        <motion.div
          key="detail"
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -40 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className="h-full overflow-y-auto p-6"
        >
          {/* Back button + header */}
          <button
            onClick={() => setSelectedDb(null)}
            className="flex items-center gap-2 text-text-secondary hover:text-text-primary transition-colors mb-6 cursor-pointer"
          >
            <ArrowLeft size={18} />
            <span className="text-sm font-medium">Back to databases</span>
          </button>

          <div className="flex items-start justify-between mb-8">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-[var(--radius-xl)] bg-accent-subtle flex items-center justify-center text-accent-primary">
                {typeIcon(selectedDb.type, 28)}
              </div>
              <div>
                <div className="flex items-center gap-3">
                  <h1 className="text-2xl font-bold text-text-primary">{selectedDb.name}</h1>
                  <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${statusColor[selectedDb.status]}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${statusDot[selectedDb.status]}`} />
                    {selectedDb.status.charAt(0).toUpperCase() + selectedDb.status.slice(1)}
                  </span>
                </div>
                <p className="text-sm text-text-secondary mt-1 max-w-xl">{selectedDb.description}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" icon={<PlusCircle size={16} />}>Add Entry</Button>
              <Button variant="secondary" icon={<Upload size={16} />}>Import</Button>
              <Button variant="ghost" icon={<Trash2 size={16} />} className="text-error hover:text-error">Delete</Button>
            </div>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-4 gap-4 mb-8">
            {[
              { icon: <Hash size={18} />, label: 'Entries', value: selectedDb.entries.toLocaleString() },
              { icon: <HardDrive size={18} />, label: 'Size', value: selectedDb.size },
              { icon: <Clock size={18} />, label: 'Last Updated', value: selectedDb.lastUpdated },
              { icon: <Database size={18} />, label: 'Type', value: typeLabel[selectedDb.type] },
            ].map((stat) => (
              <Card key={stat.label} className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[var(--radius-md)] bg-bg-elevated flex items-center justify-center text-text-tertiary">
                  {stat.icon}
                </div>
                <div>
                  <p className="text-xs text-text-tertiary">{stat.label}</p>
                  <p className="text-sm font-semibold text-text-primary">{stat.value}</p>
                </div>
              </Card>
            ))}
          </div>

          {/* Data table */}
          <div className="mb-8">
            <h2 className="text-sm font-semibold text-text-primary mb-3">Sample Data</h2>
            <div className="border border-border-default rounded-[var(--radius-lg)] overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-bg-elevated border-b border-border-default">
                    {selectedDb.sampleData.columns.map((col) => (
                      <th key={col} className="text-left px-4 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {selectedDb.sampleData.rows.map((row, i) => (
                    <tr
                      key={i}
                      className={`border-b border-border-subtle last:border-0 ${i % 2 === 0 ? 'bg-bg-secondary' : 'bg-bg-tertiary/40'} hover:bg-bg-hover/50 transition-colors`}
                    >
                      {row.map((cell, j) => (
                        <td key={j} className="px-4 py-3 text-text-primary whitespace-nowrap">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Associated with */}
          <div>
            <h2 className="text-sm font-semibold text-text-primary mb-3">Associated With</h2>
            {selectedDb.associatedWith.length === 0 ? (
              <p className="text-sm text-text-tertiary">No associations yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {selectedDb.associatedWith.map((assoc) => (
                  <span
                    key={assoc.label}
                    className="inline-flex items-center gap-1.5 bg-bg-elevated border border-border-default rounded-full px-3 py-1.5 text-xs font-medium text-text-secondary"
                  >
                    {assoc.kind === 'agent' ? <Bot size={13} className="text-accent-primary" /> : <MessageSquare size={13} className="text-info" />}
                    {assoc.label}
                    <Tag size={11} className="text-text-tertiary ml-0.5" />
                  </span>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    )
  }

  // ── List View ──

  return (
    <div className="h-full overflow-y-auto p-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex items-center justify-between mb-6"
      >
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Databases</h1>
          <p className="text-sm text-text-secondary mt-1">
            Manage your knowledge bases, datasets, and vector stores.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Input
            placeholder="Search databases..."
            icon={<Search size={15} />}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-56"
          />
          <Button icon={<Plus size={16} />} onClick={() => setCreateOpen(true)}>
            New Database
          </Button>
        </div>
      </motion.div>

      {/* Grid */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-3 gap-4"
      >
        {filteredDatabases.map((db) => (
          <motion.div key={db.id} variants={itemVariants}>
            <Card
              hover
              className="cursor-pointer group relative"
              onClick={() => setSelectedDb(db)}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 rounded-[var(--radius-md)] bg-accent-subtle flex items-center justify-center text-accent-primary">
                  {typeIcon(db.type)}
                </div>
                <span className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-full ${statusColor[db.status]}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${statusDot[db.status]}`} />
                  {db.status.charAt(0).toUpperCase() + db.status.slice(1)}
                </span>
              </div>
              <h3 className="text-sm font-semibold text-text-primary mb-1 group-hover:text-accent-primary transition-colors">
                {db.name}
              </h3>
              <p className="text-xs text-text-tertiary mb-4 line-clamp-2">{db.description}</p>
              <div className="flex items-center justify-between text-xs text-text-secondary border-t border-border-subtle pt-3">
                <span className="flex items-center gap-1">
                  <Hash size={12} />
                  {db.entries.toLocaleString()} entries
                </span>
                <span className="flex items-center gap-1">
                  <HardDrive size={12} />
                  {db.size}
                </span>
                <span className="flex items-center gap-1">
                  <Clock size={12} />
                  {db.createdAt}
                </span>
              </div>
            </Card>
          </motion.div>
        ))}

        {/* Create new card */}
        <motion.div variants={itemVariants}>
          <Card
            hover
            className="cursor-pointer border-dashed flex flex-col items-center justify-center min-h-[180px] group"
            onClick={() => setCreateOpen(true)}
          >
            <div className="w-12 h-12 rounded-full bg-bg-elevated flex items-center justify-center mb-3 group-hover:bg-accent-subtle transition-colors">
              <Plus size={22} className="text-text-tertiary group-hover:text-accent-primary transition-colors" />
            </div>
            <p className="text-sm font-medium text-text-secondary group-hover:text-text-primary transition-colors">
              Create Database
            </p>
          </Card>
        </motion.div>
      </motion.div>

      {/* Create Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create New Database">
        <div className="flex flex-col gap-4">
          <Input
            label="Name"
            placeholder="e.g., Product Catalog"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />

          <div className="flex flex-col gap-1.5">
            <label className="text-sm text-text-secondary">Type</label>
            <div className="grid grid-cols-3 gap-2">
              {(['document', 'table', 'vector'] as DbType[]).map((t) => (
                <button
                  key={t}
                  onClick={() => setNewType(t)}
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-[var(--radius-md)] border cursor-pointer transition-all ${
                    newType === t
                      ? 'border-accent-primary bg-accent-subtle text-accent-primary'
                      : 'border-border-default bg-bg-elevated text-text-secondary hover:border-border-accent hover:text-text-primary'
                  }`}
                >
                  {typeIcon(t, 20)}
                  <span className="text-xs font-medium">{typeLabel[t]}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm text-text-secondary">Description</label>
            <textarea
              placeholder="Describe the purpose of this database..."
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              rows={3}
              className="w-full bg-bg-elevated border border-border-default rounded-[var(--radius-md)] px-3 py-2 text-sm text-text-primary placeholder:text-text-tertiary outline-none focus:border-accent-primary transition-colors resize-none"
            />
          </div>

          <div className="flex justify-end gap-2 mt-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreate} icon={<Plus size={16} />}>
              Create
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
