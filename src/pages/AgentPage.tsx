import { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Bot, Plus, ArrowLeft, Play, Pause, Square, Globe, Database,
  FileText, Mail, Monitor, ListTodo, CheckCircle, AlertTriangle,
  Trash2, Clock, FolderOpen, Zap, ShieldCheck,
  Send, XCircle, Terminal, Activity, Wand2
} from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Modal } from '../components/ui/Modal'
import { Input } from '../components/ui/Input'
import { Toggle } from '../components/ui/Toggle'
import { AIBuilder, type AIMessage } from '../components/AIBuilder'

// ─── Types ───

type AgentStatus = 'running' | 'paused' | 'stopped' | 'waiting'

type LogType = 'INFO' | 'ACTION' | 'THINKING' | 'WARNING' | 'ERROR' | 'SUCCESS'

interface LogEntry {
  id: number
  type: LogType
  message: string
  timestamp: string
}

interface ActivityEntry {
  id: number
  icon: 'database' | 'globe' | 'file' | 'check' | 'warning' | 'mail' | 'zap'
  title: string
  description: string
  timestamp: string
  status: 'completed' | 'in-progress' | 'warning'
}

interface AgentTool {
  id: string
  name: string
  icon: React.ReactNode
  enabled: boolean
}

interface Agent {
  id: string
  name: string
  description: string
  objective: string
  status: AgentStatus
  tools: AgentTool[]
  lastActive: string
  logs: LogEntry[]
  activities: ActivityEntry[]
}

// ─── Data ───

const toolTemplates: AgentTool[] = [
  { id: 'computer', name: 'Computer Access', icon: <Monitor size={14} />, enabled: false },
  { id: 'internet', name: 'Internet', icon: <Globe size={14} />, enabled: false },
  { id: 'email', name: 'Email', icon: <Mail size={14} />, enabled: false },
  { id: 'taskmanager', name: 'Task Manager', icon: <ListTodo size={14} />, enabled: false },
  { id: 'filesystem', name: 'File System', icon: <FolderOpen size={14} />, enabled: false },
  { id: 'database', name: 'Database', icon: <Database size={14} />, enabled: false },
]

const databaseOptions = [
  { id: 'research', name: 'Research Papers' },
  { id: 'customers', name: 'Customer Data' },
  { id: 'analytics', name: 'Analytics DB' },
  { id: 'internal', name: 'Internal Wiki' },
  { id: 'logs', name: 'System Logs' },
]

const researchLogs: Omit<LogEntry, 'id' | 'timestamp'>[] = [
  { type: 'INFO', message: 'Agent initialized. Objective: Research latest ML papers' },
  { type: 'THINKING', message: 'Analyzing research parameters and scope...' },
  { type: 'ACTION', message: 'Connecting to arXiv API...' },
  { type: 'INFO', message: 'Connection established. Querying for recent publications.' },
  { type: 'ACTION', message: 'Searching: "attention mechanisms" AND "vision transformers" (2025-2026)' },
  { type: 'INFO', message: 'Found 47 papers matching criteria' },
  { type: 'THINKING', message: 'Prioritizing papers by citation count and relevance score...' },
  { type: 'ACTION', message: 'Downloading paper: "Attention Mechanisms in Vision Transformers v3"' },
  { type: 'SUCCESS', message: 'Paper downloaded successfully (2.3 MB)' },
  { type: 'THINKING', message: 'Extracting key findings from abstract and methodology section...' },
  { type: 'ACTION', message: 'Running NLP extraction pipeline on paper content' },
  { type: 'INFO', message: 'Extracted 8 key findings, 3 novel contributions' },
  { type: 'ACTION', message: 'Downloading paper: "Sparse Mixture of Experts for Efficient Inference"' },
  { type: 'SUCCESS', message: 'Summary generated for 2/47 papers' },
  { type: 'WARNING', message: 'Rate limit approaching for arXiv API (82/100 requests)' },
  { type: 'THINKING', message: 'Adjusting request frequency to avoid rate limiting...' },
  { type: 'ACTION', message: 'Downloading paper: "Scaling Laws for Neural Language Models (Revised)"' },
  { type: 'SUCCESS', message: 'Summary generated for 3/47 papers' },
  { type: 'ACTION', message: 'Cross-referencing findings across papers...' },
  { type: 'INFO', message: 'Identified 5 common themes across analyzed papers' },
  { type: 'ACTION', message: 'Storing results in Research Papers database...' },
  { type: 'SUCCESS', message: 'Database updated: 3 new entries, 12 cross-references added' },
  { type: 'THINKING', message: 'Preparing email summary of findings...' },
  { type: 'ACTION', message: 'Generating structured report with key insights...' },
  { type: 'SUCCESS', message: 'Report generated. 12 pages, 3 figures, 47 references.' },
  { type: 'INFO', message: 'Awaiting human approval to send email summary...' },
]

const codeReviewLogs: Omit<LogEntry, 'id' | 'timestamp'>[] = [
  { type: 'INFO', message: 'Agent initialized. Objective: Review pending pull requests' },
  { type: 'ACTION', message: 'Scanning repository for open PRs...' },
  { type: 'INFO', message: 'Found 5 open pull requests requiring review' },
  { type: 'THINKING', message: 'Prioritizing by size and complexity...' },
  { type: 'ACTION', message: 'Analyzing PR #142: "Refactor auth middleware"' },
  { type: 'WARNING', message: 'Detected potential security issue in token validation' },
  { type: 'ACTION', message: 'Writing review comment on line 47...' },
  { type: 'SUCCESS', message: 'Review submitted for PR #142 with 3 comments' },
]

const dataAnalystLogs: Omit<LogEntry, 'id' | 'timestamp'>[] = [
  { type: 'INFO', message: 'Agent initialized. Objective: Generate weekly analytics report' },
  { type: 'ACTION', message: 'Connecting to Analytics DB...' },
  { type: 'ERROR', message: 'Connection timeout. Retrying in 5 seconds...' },
  { type: 'ACTION', message: 'Retry connection to Analytics DB...' },
  { type: 'SUCCESS', message: 'Connected to Analytics DB successfully' },
  { type: 'THINKING', message: 'Querying user engagement metrics for last 7 days...' },
]

const meetingLogs: Omit<LogEntry, 'id' | 'timestamp'>[] = [
  { type: 'INFO', message: 'Agent initialized. Objective: Summarize recent meetings' },
  { type: 'ACTION', message: 'Checking calendar for recent meetings...' },
  { type: 'INFO', message: 'Found 3 meetings with available transcripts' },
  { type: 'INFO', message: 'Waiting for new meeting transcript input...' },
]

const researchActivities: Omit<ActivityEntry, 'id' | 'timestamp'>[] = [
  { icon: 'database', title: 'Connected to Research Papers DB', description: 'Established connection to primary research database', status: 'completed' },
  { icon: 'globe', title: 'Searching arXiv for ML papers', description: 'Querying for attention mechanisms and vision transformers', status: 'completed' },
  { icon: 'file', title: 'Analyzing: Attention Is All You Need v3', description: 'Extracting key findings and novel contributions', status: 'completed' },
  { icon: 'check', title: 'Generated summary #1', description: 'Vision Transformer paper summarized with 8 key findings', status: 'completed' },
  { icon: 'check', title: 'Generated summary #2', description: 'Sparse MoE paper summarized with efficiency metrics', status: 'completed' },
  { icon: 'warning', title: 'Rate limit warning', description: 'arXiv API rate limit at 82%. Reducing request frequency.', status: 'warning' },
  { icon: 'check', title: 'Generated summary #3', description: 'Scaling Laws paper summarized with updated predictions', status: 'completed' },
  { icon: 'database', title: 'Database updated', description: '3 new entries, 12 cross-references added', status: 'completed' },
  { icon: 'zap', title: 'Report generated', description: '12 pages covering 3 papers with cross-analysis', status: 'in-progress' },
  { icon: 'mail', title: 'Pending: Send email summary', description: 'Awaiting human approval to send to team@company.com', status: 'in-progress' },
]

const codeReviewActivities: Omit<ActivityEntry, 'id' | 'timestamp'>[] = [
  { icon: 'file', title: 'Scanning repository', description: 'Found 5 open pull requests', status: 'completed' },
  { icon: 'warning', title: 'Security issue detected', description: 'Token validation concern in PR #142', status: 'warning' },
  { icon: 'check', title: 'Review submitted', description: 'PR #142 reviewed with 3 comments', status: 'completed' },
]

const dataAnalystActivities: Omit<ActivityEntry, 'id' | 'timestamp'>[] = [
  { icon: 'database', title: 'Database connection failed', description: 'Initial connection timed out', status: 'warning' },
  { icon: 'database', title: 'Connected to Analytics DB', description: 'Retry successful on second attempt', status: 'completed' },
]

const meetingActivities: Omit<ActivityEntry, 'id' | 'timestamp'>[] = [
  { icon: 'file', title: 'Calendar scanned', description: 'Found 3 meetings with transcripts', status: 'completed' },
  { icon: 'zap', title: 'Waiting for input', description: 'No new transcripts available', status: 'in-progress' },
]

function makeTime(minutesAgo: number): string {
  const d = new Date(Date.now() - minutesAgo * 60000)
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
}

function buildLogs(templates: Omit<LogEntry, 'id' | 'timestamp'>[]): LogEntry[] {
  return templates.map((t, i) => ({
    ...t,
    id: i,
    timestamp: makeTime(templates.length - i),
  }))
}

function buildActivities(templates: Omit<ActivityEntry, 'id' | 'timestamp'>[]): ActivityEntry[] {
  return templates.map((t, i) => ({
    ...t,
    id: i,
    timestamp: makeTime(templates.length - i),
  }))
}

const initialAgents: Agent[] = [
  {
    id: 'research',
    name: 'Research Assistant',
    description: 'Autonomously searches and summarizes the latest ML research papers from arXiv and other sources.',
    objective: 'Research latest ML papers on attention mechanisms and vision transformers, generate summaries, and store findings in the database.',
    status: 'running',
    tools: toolTemplates.map(t => ({ ...t, enabled: ['internet', 'database'].includes(t.id) })),
    lastActive: '2 min ago',
    logs: buildLogs(researchLogs),
    activities: buildActivities(researchActivities),
  },
  {
    id: 'codereviewer',
    name: 'Code Reviewer',
    description: 'Reviews pull requests, identifies potential issues, and provides actionable feedback on code quality.',
    objective: 'Review all open pull requests in the main repository, check for security issues, code style, and provide constructive feedback.',
    status: 'paused',
    tools: toolTemplates.map(t => ({ ...t, enabled: ['filesystem', 'email'].includes(t.id) })),
    lastActive: '15 min ago',
    logs: buildLogs(codeReviewLogs),
    activities: buildActivities(codeReviewActivities),
  },
  {
    id: 'dataanalyst',
    name: 'Data Analyst',
    description: 'Connects to databases, runs analytics queries, and generates weekly reports with visualizations.',
    objective: 'Generate comprehensive weekly analytics report covering user engagement, retention, and growth metrics.',
    status: 'stopped',
    tools: toolTemplates.map(t => ({ ...t, enabled: ['database', 'internet'].includes(t.id) })),
    lastActive: '2 hours ago',
    logs: buildLogs(dataAnalystLogs),
    activities: buildActivities(dataAnalystActivities),
  },
  {
    id: 'meeting',
    name: 'Meeting Summarizer',
    description: 'Processes meeting transcripts and generates structured summaries with action items and key decisions.',
    objective: 'Summarize all recent meetings, extract action items, and send digest emails to participants.',
    status: 'waiting',
    tools: toolTemplates.map(t => ({ ...t, enabled: ['email', 'taskmanager'].includes(t.id) })),
    lastActive: '30 min ago',
    logs: buildLogs(meetingLogs),
    activities: buildActivities(meetingActivities),
  },
]

// ─── Helpers ───

const statusConfig: Record<AgentStatus, { color: string; label: string; dotClass: string }> = {
  running: { color: 'text-success', label: 'Running', dotClass: 'bg-success' },
  paused: { color: 'text-warning', label: 'Paused', dotClass: 'bg-warning' },
  stopped: { color: 'text-text-tertiary', label: 'Stopped', dotClass: 'bg-text-tertiary' },
  waiting: { color: 'text-info', label: 'Waiting for Input', dotClass: 'bg-info' },
}

const logColors: Record<LogType, string> = {
  INFO: 'text-success',
  ACTION: 'text-info',
  THINKING: 'text-text-accent',
  WARNING: 'text-warning',
  ERROR: 'text-error',
  SUCCESS: 'text-success font-bold',
}

const activityIcons: Record<ActivityEntry['icon'], React.ReactNode> = {
  database: <Database size={16} />,
  globe: <Globe size={16} />,
  file: <FileText size={16} />,
  check: <CheckCircle size={16} />,
  warning: <AlertTriangle size={16} />,
  mail: <Mail size={16} />,
  zap: <Zap size={16} />,
}

const activityIconColors: Record<ActivityEntry['status'], string> = {
  completed: 'text-success',
  'in-progress': 'text-info',
  warning: 'text-warning',
}

const runningLogPool: Omit<LogEntry, 'id' | 'timestamp'>[] = [
  { type: 'THINKING', message: 'Evaluating relevance of next paper in queue...' },
  { type: 'ACTION', message: 'Downloading paper: "Multi-Modal Learning with Unified Embeddings"' },
  { type: 'INFO', message: 'Paper downloaded. Size: 1.8 MB, 24 pages.' },
  { type: 'THINKING', message: 'Extracting methodology section for detailed analysis...' },
  { type: 'ACTION', message: 'Running citation graph analysis...' },
  { type: 'SUCCESS', message: 'Summary generated for next paper in queue' },
  { type: 'INFO', message: 'Cross-referencing with existing database entries...' },
  { type: 'ACTION', message: 'Updating knowledge graph with new connections...' },
  { type: 'WARNING', message: 'Memory usage at 78%. Consider clearing cache.' },
  { type: 'SUCCESS', message: 'Knowledge graph updated: 4 new nodes, 7 new edges' },
  { type: 'THINKING', message: 'Identifying gaps in current research coverage...' },
  { type: 'ACTION', message: 'Querying Semantic Scholar for supplementary papers...' },
  { type: 'INFO', message: 'Found 12 additional related papers' },
  { type: 'THINKING', message: 'Comparing findings with previous analysis batch...' },
  { type: 'ACTION', message: 'Generating comparative analysis table...' },
  { type: 'SUCCESS', message: 'Comparative analysis complete. 5 key differentiators found.' },
  { type: 'INFO', message: 'Processing next batch of papers...' },
  { type: 'ACTION', message: 'Downloading paper: "Efficient Fine-Tuning for Large Language Models"' },
  { type: 'THINKING', message: 'Analyzing training efficiency claims against benchmarks...' },
  { type: 'SUCCESS', message: 'Verified claims: 3 of 4 benchmarks confirmed' },
]

const runningActivityPool: Omit<ActivityEntry, 'id' | 'timestamp'>[] = [
  { icon: 'file', title: 'Analyzing new paper', description: 'Multi-Modal Learning with Unified Embeddings', status: 'in-progress' },
  { icon: 'check', title: 'Summary generated', description: 'Another paper successfully summarized', status: 'completed' },
  { icon: 'database', title: 'Knowledge graph updated', description: '4 new nodes and 7 edges added', status: 'completed' },
  { icon: 'globe', title: 'Querying Semantic Scholar', description: 'Searching for supplementary papers', status: 'in-progress' },
  { icon: 'check', title: 'Comparative analysis done', description: '5 key differentiators identified', status: 'completed' },
  { icon: 'zap', title: 'Batch processing', description: 'Processing next set of papers', status: 'in-progress' },
]

// ─── StatusDot Component ───

function StatusDot({ status, size = 8 }: { status: AgentStatus; size?: number }) {
  const cfg = statusConfig[status]
  const pulse = status === 'running' || status === 'waiting'
  return (
    <span className="relative inline-flex" style={{ width: size, height: size }}>
      {pulse && (
        <span
          className={`absolute inset-0 rounded-full ${cfg.dotClass} opacity-40`}
          style={{
            animation: 'ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite',
          }}
        />
      )}
      <span className={`relative inline-flex rounded-full w-full h-full ${cfg.dotClass}`} />
    </span>
  )
}

// ─── StatusBadge Component ───

function StatusBadge({ status }: { status: AgentStatus }) {
  const cfg = statusConfig[status]
  return (
    <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium ${cfg.color} bg-bg-elevated border border-border-subtle`}>
      <StatusDot status={status} size={6} />
      {cfg.label}
    </span>
  )
}

// ─── AI Agent Generation ───

interface AgentConfig {
  name: string
  objective: string
  tools: Record<string, boolean>
  databases: Record<string, boolean>
}

function generateAgentFromPrompt(prompt: string): { config: AgentConfig; reply: string } {
  const p = prompt.toLowerCase()
  const allToolsFalse = Object.fromEntries(toolTemplates.map(t => [t.id, false]))
  const allDbFalse = Object.fromEntries(databaseOptions.map(d => [d.id, false]))

  if (p.includes('research') || p.includes('paper') || p.includes('article') || p.includes('arxiv') || p.includes('veille')) {
    return {
      reply: "J'ai configuré un agent Research Assistant avec accès à internet et à la base Research Papers. Il peut chercher, télécharger et résumer des articles académiques.",
      config: {
        name: 'Research Assistant',
        objective: 'Recherche automatiquement les derniers articles et papiers académiques sur les sujets définis, en extrait les points clés et produit des résumés structurés.',
        tools: { ...allToolsFalse, internet: true, database: true },
        databases: { ...allDbFalse, research: true },
      },
    }
  }

  if (p.includes('code') || p.includes('review') || p.includes('pull request') || p.includes('github') || p.includes('bug') || p.includes('debug')) {
    return {
      reply: "Agent Code Reviewer configuré avec accès au système de fichiers et email. Il analyse les PRs, détecte les problèmes et envoie des rapports de review.",
      config: {
        name: 'Code Reviewer',
        objective: 'Analyse automatiquement les pull requests en attente, détecte les bugs potentiels, problèmes de sécurité et mauvaises pratiques, puis soumet des reviews détaillées.',
        tools: { ...allToolsFalse, filesystem: true, email: true, internet: true },
        databases: { ...allDbFalse },
      },
    }
  }

  if (p.includes('support') || p.includes('customer') || p.includes('ticket') || p.includes('client') || p.includes('help') || p.includes('assist')) {
    return {
      reply: "Agent Support Client configuré avec accès email et à la base de connaissances. Il traite les tickets, rédige des réponses et escalade si nécessaire.",
      config: {
        name: 'Support Agent',
        objective: 'Gère automatiquement les tickets de support entrants, rédige des réponses personnalisées en s\'appuyant sur la base de connaissances, et escalade les cas complexes.',
        tools: { ...allToolsFalse, email: true, database: true },
        databases: { ...allDbFalse, customers: true },
      },
    }
  }

  if (p.includes('data') || p.includes('analytics') || p.includes('report') || p.includes('rapport') || p.includes('metric') || p.includes('dashboard')) {
    return {
      reply: "Agent Data Analyst configuré avec accès à la base Analytics et email. Il génère des rapports, détecte les anomalies et alerte l'équipe.",
      config: {
        name: 'Data Analyst',
        objective: 'Analyse les métriques business en temps réel, génère des rapports hebdomadaires, détecte les anomalies et envoie des alertes à l\'équipe quand les KPIs dépassent les seuils.',
        tools: { ...allToolsFalse, database: true, email: true },
        databases: { ...allDbFalse, analytics: true },
      },
    }
  }

  if (p.includes('meeting') || p.includes('réunion') || p.includes('summary') || p.includes('résumé') || p.includes('transcript') || p.includes('notes') || p.includes('calendar')) {
    return {
      reply: "Agent Meeting Summarizer configuré avec accès email et système de fichiers. Il récupère les transcriptions, génère des résumés et identifie les actions à faire.",
      config: {
        name: 'Meeting Summarizer',
        objective: 'Traite automatiquement les transcriptions de réunions, génère des résumés structurés avec les décisions prises et les actions identifiées, puis les distribue aux participants.',
        tools: { ...allToolsFalse, email: true, filesystem: true },
        databases: { ...allDbFalse, internal: true },
      },
    }
  }

  if (p.includes('social') || p.includes('content') || p.includes('post') || p.includes('linkedin') || p.includes('twitter') || p.includes('publication')) {
    return {
      reply: "Agent Content Creator configuré avec accès internet et email. Il génère du contenu social, planifie et publie selon ton calendrier éditorial.",
      config: {
        name: 'Content Creator',
        objective: 'Génère du contenu engageant pour les réseaux sociaux, surveille les tendances, planifie les publications et rapporte les métriques d\'engagement.',
        tools: { ...allToolsFalse, internet: true, email: true, taskmanager: true },
        databases: { ...allDbFalse },
      },
    }
  }

  // Generic fallback
  return {
    reply: `Agent configuré selon ta description. J'ai activé les outils les plus pertinents. Tu peux affiner la configuration avant de déployer.`,
    config: {
      name: 'Custom Agent',
      objective: prompt.charAt(0).toUpperCase() + prompt.slice(1),
      tools: { ...allToolsFalse, internet: true, email: true },
      databases: { ...allDbFalse },
    },
  }
}

const AGENT_SUGGESTIONS = [
  'Un agent qui fait de la veille sur les papers IA',
  'Un agent pour reviewer mes pull requests GitHub',
  'Un agent de support client automatique',
  'Un agent qui génère mes rapports analytics',
  'Un agent pour résumer mes réunions',
]

// ─── Main Page ───

export function AgentPage() {
  const [agents, setAgents] = useState<Agent[]>(initialAgents)
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showVerificationModal, setShowVerificationModal] = useState(false)
  const [verificationShown, setVerificationShown] = useState(false)

  // Create agent form state
  const [newName, setNewName] = useState('')
  const [newObjective, setNewObjective] = useState('')
  const [newTools, setNewTools] = useState<Record<string, boolean>>(
    Object.fromEntries(toolTemplates.map(t => [t.id, false]))
  )
  const [newDatabases, setNewDatabases] = useState<Record<string, boolean>>(
    Object.fromEntries(databaseOptions.map(d => [d.id, false]))
  )

  // AI Builder state (for new agent modal)
  const [aiModalOpen, setAiModalOpen] = useState(false)
  const [aiMessages, setAiMessages] = useState<AIMessage[]>([])
  const [aiThinking, setAiThinking] = useState(false)

  const handleAgentAISend = useCallback((message: string) => {
    setAiMessages(prev => [...prev, { role: 'user', content: message }])
    setAiThinking(true)
    setTimeout(() => {
      const { config, reply } = generateAgentFromPrompt(message)
      setAiThinking(false)
      setAiMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          content: reply,
          action: (
            <button
              onClick={() => {
                setNewName(config.name)
                setNewObjective(config.objective)
                setNewTools(config.tools)
                setNewDatabases(config.databases)
                setAiModalOpen(false)
                setShowCreateModal(true)
              }}
              className="w-full mt-1 h-9 flex items-center justify-center gap-2 text-sm font-semibold bg-accent-primary hover:bg-accent-hover text-white rounded-lg transition-colors cursor-pointer"
            >
              <Wand2 size={14} />
              Pré-remplir le formulaire
            </button>
          ),
        },
      ])
    }, 1600 + Math.random() * 600)
  }, [])

  // Console ref for auto-scroll
  const consoleRef = useRef<HTMLDivElement>(null)
  const logCounterRef = useRef(1000)
  const activityCounterRef = useRef(1000)
  const logPoolIndexRef = useRef(0)
  const activityPoolIndexRef = useRef(0)

  const selectedAgent = agents.find(a => a.id === selectedAgentId) || null

  // Auto-scroll console
  useEffect(() => {
    if (consoleRef.current) {
      consoleRef.current.scrollTop = consoleRef.current.scrollHeight
    }
  }, [selectedAgent?.logs.length])

  // Auto-generate logs for running agents in detail view
  useEffect(() => {
    if (!selectedAgent || selectedAgent.status !== 'running') return

    const logInterval = setInterval(() => {
      const poolEntry = runningLogPool[logPoolIndexRef.current % runningLogPool.length]
      logPoolIndexRef.current++
      const newLog: LogEntry = {
        ...poolEntry,
        id: logCounterRef.current++,
        timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }),
      }
      setAgents(prev => prev.map(a =>
        a.id === selectedAgent.id ? { ...a, logs: [...a.logs, newLog] } : a
      ))
    }, 2000 + Math.random() * 1500)

    const activityInterval = setInterval(() => {
      const poolEntry = runningActivityPool[activityPoolIndexRef.current % runningActivityPool.length]
      activityPoolIndexRef.current++
      const newActivity: ActivityEntry = {
        ...poolEntry,
        id: activityCounterRef.current++,
        timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }),
      }
      setAgents(prev => prev.map(a =>
        a.id === selectedAgent.id ? { ...a, activities: [...a.activities, newActivity] } : a
      ))
    }, 5000 + Math.random() * 3000)

    return () => {
      clearInterval(logInterval)
      clearInterval(activityInterval)
    }
  }, [selectedAgent?.id, selectedAgent?.status])

  // Human verification modal trigger
  useEffect(() => {
    if (!selectedAgent || selectedAgent.status !== 'running' || verificationShown) return

    const timer = setTimeout(() => {
      setShowVerificationModal(true)
      setVerificationShown(true)
    }, 10000)

    return () => clearTimeout(timer)
  }, [selectedAgent?.id, selectedAgent?.status, verificationShown])

  // Reset verification flag when switching agents
  useEffect(() => {
    setVerificationShown(false)
  }, [selectedAgentId])

  const updateAgentStatus = useCallback((agentId: string, status: AgentStatus) => {
    setAgents(prev => prev.map(a =>
      a.id === agentId ? { ...a, status } : a
    ))
  }, [])

  const clearLogs = useCallback((agentId: string) => {
    setAgents(prev => prev.map(a =>
      a.id === agentId ? { ...a, logs: [] } : a
    ))
  }, [])

  const addLog = useCallback((agentId: string, type: LogType, message: string) => {
    const newLog: LogEntry = {
      id: logCounterRef.current++,
      type,
      message,
      timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }),
    }
    setAgents(prev => prev.map(a =>
      a.id === agentId ? { ...a, logs: [...a.logs, newLog] } : a
    ))
  }, [])

  const handleDeploy = () => {
    if (!newName.trim()) return
    const agent: Agent = {
      id: `custom-${Date.now()}`,
      name: newName,
      description: newObjective || 'Custom agent',
      objective: newObjective || 'Custom objective',
      status: 'stopped',
      tools: toolTemplates.map(t => ({ ...t, enabled: newTools[t.id] || false })),
      lastActive: 'Just now',
      logs: [],
      activities: [],
    }
    setAgents(prev => [...prev, agent])
    setShowCreateModal(false)
    setNewName('')
    setNewObjective('')
    setNewTools(Object.fromEntries(toolTemplates.map(t => [t.id, false])))
    setNewDatabases(Object.fromEntries(databaseOptions.map(d => [d.id, false])))
  }

  const handleVerification = (approved: boolean) => {
    if (selectedAgent) {
      if (approved) {
        addLog(selectedAgent.id, 'SUCCESS', 'Human approved: Email summary will be sent to team@company.com')
      } else {
        addLog(selectedAgent.id, 'WARNING', 'Human denied: Email sending cancelled. Agent will continue without sending.')
      }
    }
    setShowVerificationModal(false)
  }

  // ─── Render ───

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Ping animation keyframes */}
      <style>{`
        @keyframes ping {
          75%, 100% { transform: scale(2); opacity: 0; }
        }
      `}</style>

      <AnimatePresence mode="wait">
        {selectedAgent ? (
          // ─── DETAIL VIEW ───
          <motion.div
            key="detail"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            transition={{ duration: 0.3 }}
            className="h-full flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex-shrink-0 p-6 pb-4 border-b border-border-subtle">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4">
                  <button
                    onClick={() => setSelectedAgentId(null)}
                    className="mt-1 p-1.5 rounded-[var(--radius-sm)] text-text-secondary hover:text-text-primary hover:bg-bg-hover transition-colors cursor-pointer"
                  >
                    <ArrowLeft size={18} />
                  </button>
                  <div>
                    <div className="flex items-center gap-3 mb-1.5">
                      <h1 className="text-xl font-semibold text-text-primary">{selectedAgent.name}</h1>
                      <StatusBadge status={selectedAgent.status} />
                    </div>
                    <p className="text-sm text-text-secondary max-w-2xl">{selectedAgent.objective}</p>
                  </div>
                </div>

                {/* Control buttons */}
                <div className="flex items-center gap-2">
                  {(selectedAgent.status === 'stopped' || selectedAgent.status === 'paused' || selectedAgent.status === 'waiting') && (
                    <Button
                      size="sm"
                      className="!bg-success/20 !text-success hover:!bg-success/30"
                      icon={<Play size={14} />}
                      onClick={() => updateAgentStatus(selectedAgent.id, 'running')}
                    >
                      {selectedAgent.status === 'paused' ? 'Resume' : 'Start'}
                    </Button>
                  )}
                  {selectedAgent.status === 'running' && (
                    <Button
                      size="sm"
                      className="!bg-warning/20 !text-warning hover:!bg-warning/30"
                      icon={<Pause size={14} />}
                      onClick={() => updateAgentStatus(selectedAgent.id, 'paused')}
                    >
                      Pause
                    </Button>
                  )}
                  {selectedAgent.status !== 'stopped' && (
                    <Button
                      size="sm"
                      className="!bg-error/20 !text-error hover:!bg-error/30"
                      icon={<Square size={14} />}
                      onClick={() => updateAgentStatus(selectedAgent.id, 'stopped')}
                    >
                      Stop
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {/* Panels */}
            <div className="flex-1 flex gap-4 p-6 pt-4 overflow-hidden min-h-0">
              {/* LEFT: Console */}
              <div className="w-[60%] flex flex-col min-h-0">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 text-sm text-text-secondary">
                    <Terminal size={14} />
                    <span className="font-medium">Console</span>
                    <span className="text-text-tertiary text-xs">({selectedAgent.logs.length} entries)</span>
                  </div>
                  <button
                    onClick={() => clearLogs(selectedAgent.id)}
                    className="flex items-center gap-1 text-xs text-text-tertiary hover:text-text-secondary transition-colors cursor-pointer"
                  >
                    <Trash2 size={12} />
                    Clear
                  </button>
                </div>
                <div
                  ref={consoleRef}
                  className="flex-1 bg-[#08080d] border border-border-subtle rounded-[var(--radius-lg)] p-4 overflow-y-auto font-mono text-xs leading-relaxed min-h-0"
                >
                  <AnimatePresence initial={false}>
                    {selectedAgent.logs.map(log => (
                      <motion.div
                        key={log.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3 }}
                        className="flex gap-2 py-0.5"
                      >
                        <span className="text-text-tertiary shrink-0 select-none">{log.timestamp}</span>
                        <span className={`shrink-0 select-none ${logColors[log.type]}`}>[{log.type}]</span>
                        <span className="text-text-secondary">{log.message}</span>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  {selectedAgent.logs.length === 0 && (
                    <div className="text-text-tertiary text-center py-8">No log entries. Start the agent to see output.</div>
                  )}
                  {selectedAgent.status === 'running' && (
                    <motion.div
                      animate={{ opacity: [0.3, 1, 0.3] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                      className="flex gap-1 mt-1 text-text-tertiary"
                    >
                      <span>{'>'}</span>
                      <span className="inline-block w-2 h-3.5 bg-text-accent" />
                    </motion.div>
                  )}
                </div>
              </div>

              {/* RIGHT: Activity Feed */}
              <div className="w-[40%] flex flex-col min-h-0">
                <div className="flex items-center gap-2 text-sm text-text-secondary mb-2">
                  <Activity size={14} />
                  <span className="font-medium">Activity Feed</span>
                </div>
                <div className="flex-1 bg-bg-secondary border border-border-subtle rounded-[var(--radius-lg)] p-4 overflow-y-auto min-h-0">
                  <div className="space-y-3">
                    <AnimatePresence initial={false}>
                      {selectedAgent.activities.map(activity => (
                        <motion.div
                          key={activity.id}
                          initial={{ opacity: 0, x: 30 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.4 }}
                          className="flex gap-3 relative"
                        >
                          {/* Timeline line */}
                          <div className="flex flex-col items-center">
                            <div className={`w-8 h-8 rounded-full bg-bg-elevated border border-border-subtle flex items-center justify-center shrink-0 ${activityIconColors[activity.status]}`}>
                              {activityIcons[activity.icon]}
                            </div>
                            <div className="w-px flex-1 bg-border-subtle mt-1" />
                          </div>
                          <div className="pb-3 flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-medium text-text-primary truncate">{activity.title}</span>
                              <span className="text-[10px] text-text-tertiary shrink-0">{activity.timestamp}</span>
                            </div>
                            <p className="text-xs text-text-secondary mt-0.5">{activity.description}</p>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                    {selectedAgent.activities.length === 0 && (
                      <div className="text-text-tertiary text-center py-8 text-sm">No activity yet.</div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          // ─── LIST VIEW ───
          <motion.div
            key="list"
            initial={{ opacity: 0, x: -40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 40 }}
            transition={{ duration: 0.3 }}
            className="h-full overflow-y-auto p-6"
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-2xl font-semibold text-text-primary mb-1">My Agents</h1>
                <p className="text-sm text-text-secondary">Deploy and monitor autonomous agents.</p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  icon={<Wand2 size={16} />}
                  onClick={() => { setAiMessages([]); setAiModalOpen(true) }}
                >
                  AI Build
                </Button>
                <Button icon={<Plus size={16} />} onClick={() => setShowCreateModal(true)}>
                  New Agent
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {agents.map((agent, i) => (
                <motion.div
                  key={agent.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.08, duration: 0.3 }}
                >
                  <Card
                    hover
                    className="cursor-pointer hover:border-border-accent/50 transition-colors group"
                    onClick={() => setSelectedAgentId(agent.id)}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-[var(--radius-md)] bg-accent-subtle flex items-center justify-center">
                          <Bot size={20} className="text-accent-primary" />
                        </div>
                        <div>
                          <h3 className="text-sm font-semibold text-text-primary group-hover:text-text-accent transition-colors">{agent.name}</h3>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <StatusDot status={agent.status} size={6} />
                            <span className={`text-xs ${statusConfig[agent.status].color}`}>{statusConfig[agent.status].label}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-text-secondary mb-3 line-clamp-2 leading-relaxed">{agent.description}</p>

                    {/* Tools */}
                    <div className="flex items-center gap-1.5 mb-3">
                      {agent.tools.filter(t => t.enabled).map(tool => (
                        <span
                          key={tool.id}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-bg-elevated text-text-secondary text-[10px] border border-border-subtle"
                          title={tool.name}
                        >
                          {tool.icon}
                          {tool.name}
                        </span>
                      ))}
                    </div>

                    {/* Last active */}
                    <div className="flex items-center gap-1.5 text-[10px] text-text-tertiary">
                      <Clock size={10} />
                      Last active: {agent.lastActive}
                    </div>
                  </Card>
                </motion.div>
              ))}

              {/* New Agent Card */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: agents.length * 0.08, duration: 0.3 }}
              >
                <Card
                  hover
                  className="cursor-pointer hover:border-accent-primary/50 transition-colors border-dashed flex flex-col items-center justify-center min-h-[180px] group"
                  onClick={() => setShowCreateModal(true)}
                >
                  <div className="w-12 h-12 rounded-full bg-accent-subtle flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                    <Plus size={24} className="text-accent-primary" />
                  </div>
                  <span className="text-sm font-medium text-text-secondary group-hover:text-text-primary transition-colors">New Agent</span>
                  <span className="text-xs text-text-tertiary mt-1">Deploy a custom autonomous agent</span>
                </Card>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── AI Builder Modal ─── */}
      <AnimatePresence>
        {aiModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center"
          >
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setAiModalOpen(false)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              className="relative w-[400px] h-[560px] flex flex-col bg-bg-secondary border border-border-default rounded-[20px] shadow-2xl overflow-hidden"
            >
              <AIBuilder
                title="AI Agent Builder"
                placeholder="Décris l'agent que tu veux créer..."
                suggestions={AGENT_SUGGESTIONS}
                messages={aiMessages}
                isThinking={aiThinking}
                onSend={handleAgentAISend}
                onClose={() => setAiModalOpen(false)}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── Create Agent Modal ─── */}
      <Modal open={showCreateModal} onClose={() => setShowCreateModal(false)} title="Deploy New Agent">
        <div className="space-y-4">
          <Input
            label="Agent Name"
            placeholder="e.g. Research Assistant"
            value={newName}
            onChange={e => setNewName(e.target.value)}
          />

          <div className="flex flex-col gap-1.5">
            <label className="text-sm text-text-secondary">Objective / Description</label>
            <textarea
              placeholder="Describe what this agent should do autonomously..."
              value={newObjective}
              onChange={e => setNewObjective(e.target.value)}
              rows={3}
              className="w-full bg-bg-elevated border border-border-default rounded-[var(--radius-md)] px-3 py-2 text-sm text-text-primary placeholder:text-text-tertiary outline-none focus:border-accent-primary transition-colors resize-none"
            />
          </div>

          <div>
            <label className="text-sm text-text-secondary block mb-2">Tools</label>
            <div className="grid grid-cols-2 gap-2">
              {toolTemplates.map(tool => (
                <Toggle
                  key={tool.id}
                  checked={newTools[tool.id]}
                  onChange={v => setNewTools(prev => ({ ...prev, [tool.id]: v }))}
                  label={tool.name}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm text-text-secondary block mb-2">Databases</label>
            <div className="space-y-1.5">
              {databaseOptions.map(db => (
                <label key={db.id} className="flex items-center gap-2 cursor-pointer select-none group">
                  <span
                    onClick={() => setNewDatabases(prev => ({ ...prev, [db.id]: !prev[db.id] }))}
                    className={`w-4 h-4 rounded-[3px] border flex items-center justify-center transition-colors cursor-pointer ${
                      newDatabases[db.id]
                        ? 'bg-accent-primary border-accent-primary'
                        : 'bg-bg-elevated border-border-default group-hover:border-text-tertiary'
                    }`}
                  >
                    {newDatabases[db.id] && (
                      <CheckCircle size={10} className="text-white" />
                    )}
                  </span>
                  <span className="text-sm text-text-secondary group-hover:text-text-primary transition-colors">{db.name}</span>
                </label>
              ))}
            </div>
          </div>

          <Button className="w-full" icon={<Zap size={16} />} onClick={handleDeploy}>
            Deploy Agent
          </Button>
        </div>
      </Modal>

      {/* ─── Human Verification Modal ─── */}
      <Modal open={showVerificationModal} onClose={() => setShowVerificationModal(false)} title="Agent Needs Your Approval">
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-3 bg-warning/10 border border-warning/20 rounded-[var(--radius-md)]">
            <ShieldCheck size={20} className="text-warning shrink-0" />
            <span className="text-sm text-text-secondary">
              The agent is requesting permission to perform a sensitive action.
            </span>
          </div>

          <div className="p-3 bg-bg-elevated rounded-[var(--radius-md)] border border-border-subtle">
            <div className="text-xs text-text-tertiary mb-1">Requested Action</div>
            <div className="flex items-center gap-2 text-sm text-text-primary">
              <Send size={14} className="text-info" />
              Send email summary to <span className="font-mono text-text-accent">team@company.com</span>
            </div>
            <div className="mt-2 text-xs text-text-secondary">
              The Research Assistant wants to email a summary of 3 analyzed ML papers including key findings, comparative analysis, and recommended follow-up research to the team distribution list.
            </div>
          </div>

          <div className="flex gap-3">
            <Button
              className="flex-1 !bg-success hover:!bg-success/80"
              icon={<CheckCircle size={16} />}
              onClick={() => handleVerification(true)}
            >
              Approve
            </Button>
            <Button
              className="flex-1 !bg-error hover:!bg-error/80"
              icon={<XCircle size={16} />}
              onClick={() => handleVerification(false)}
            >
              Deny
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
