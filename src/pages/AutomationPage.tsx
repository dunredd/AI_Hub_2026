import { useState, useCallback, useEffect, useMemo, useRef, type DragEvent } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ReactFlow,
  Background,
  Controls,
  Handle,
  Position,
  useNodesState,
  useEdgesState,
  addEdge,
  type Node,
  type Edge,
  type NodeProps,
  type OnConnect,
  type NodeTypes,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import {
  Play,
  Square,
  Sparkles,
  GitBranch,
  Globe,
  Wrench,
  ShieldCheck,
  Plus,
  Save,
  StopCircle,
  Trash2,
  Zap,
  Clock,
  GripVertical,
  X,
  Settings2,
  Copy,
  Wand2,
} from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Slider } from '../components/ui/Slider'
import { AIBuilder, type AIMessage } from '../components/AIBuilder'

/* ================================================================
   TYPES & CONSTANTS
   ================================================================ */

type NodeCategory = 'start' | 'ai-model' | 'condition' | 'api-call' | 'tool' | 'human-verification' | 'end'

interface NodeData extends Record<string, unknown> {
  label: string
  subtitle: string
  category: NodeCategory
  config: Record<string, unknown>
  running?: boolean
}

interface AutomationDef {
  id: string
  name: string
  status: 'running' | 'stopped' | 'draft'
  lastRun: string
  nodes: Node<NodeData>[]
  edges: Edge[]
}

const NODE_PALETTE: { category: NodeCategory; label: string; subtitle: string; icon: typeof Play; color: string }[] = [
  { category: 'start', label: 'Start', subtitle: 'Entry point', icon: Play, color: '#22c55e' },
  { category: 'ai-model', label: 'AI Model', subtitle: 'LLM processing', icon: Sparkles, color: '#818cf8' },
  { category: 'condition', label: 'Condition', subtitle: 'If / else branch', icon: GitBranch, color: '#f59e0b' },
  { category: 'api-call', label: 'API Call', subtitle: 'HTTP request', icon: Globe, color: '#3b82f6' },
  { category: 'tool', label: 'Tool', subtitle: 'Email, tasks, files', icon: Wrench, color: '#f97316' },
  { category: 'human-verification', label: 'Human Check', subtitle: 'Manual approval', icon: ShieldCheck, color: '#ef4444' },
  { category: 'end', label: 'End', subtitle: 'Exit point', icon: Square, color: '#6b6b80' },
]

const categoryColorMap: Record<NodeCategory, string> = {
  start: '#22c55e',
  'ai-model': '#818cf8',
  condition: '#f59e0b',
  'api-call': '#3b82f6',
  tool: '#f97316',
  'human-verification': '#ef4444',
  end: '#6b6b80',
}

const categoryIconMap: Record<NodeCategory, typeof Play> = {
  start: Play,
  'ai-model': Sparkles,
  condition: GitBranch,
  'api-call': Globe,
  tool: Wrench,
  'human-verification': ShieldCheck,
  end: Square,
}

const statusColors: Record<string, { bg: string; text: string; dot: string }> = {
  running: { bg: 'bg-success/15', text: 'text-success', dot: 'bg-success' },
  stopped: { bg: 'bg-error/15', text: 'text-error', dot: 'bg-error' },
  draft: { bg: 'bg-text-tertiary/15', text: 'text-text-tertiary', dot: 'bg-text-tertiary' },
}

/* ================================================================
   MOCK AUTOMATIONS — each with its own distinct flow
   ================================================================ */

const AUTOMATIONS_DATA: AutomationDef[] = [
  {
    id: 'a1',
    name: 'Customer Support Bot',
    status: 'running',
    lastRun: '2 min ago',
    nodes: [
      { id: 'n1', type: 'custom', position: { x: 250, y: 0 }, data: { label: 'Incoming Ticket', subtitle: 'Webhook trigger', category: 'start', config: {} } },
      { id: 'n2', type: 'custom', position: { x: 250, y: 150 }, data: { label: 'Classify Intent', subtitle: 'Claude Sonnet 4', category: 'ai-model', config: { model: 'claude-sonnet-4', temperature: 0.3, systemPrompt: 'Classify the support ticket intent.' } } },
      { id: 'n3', type: 'custom', position: { x: 250, y: 310 }, data: { label: 'Is Urgent?', subtitle: 'priority == high', category: 'condition', config: { expression: 'priority == "high"', trueLabel: 'Urgent', falseLabel: 'Normal' } } },
      { id: 'n4', type: 'custom', position: { x: 50, y: 470 }, data: { label: 'Escalate to Human', subtitle: 'Needs manager approval', category: 'human-verification', config: { message: 'Urgent ticket needs review', timeout: '15m' } } },
      { id: 'n5', type: 'custom', position: { x: 450, y: 470 }, data: { label: 'Auto-Reply', subtitle: 'Generate & send response', category: 'ai-model', config: { model: 'claude-sonnet-4', temperature: 0.5, systemPrompt: 'Draft a helpful support reply.' } } },
      { id: 'n6', type: 'custom', position: { x: 450, y: 630 }, data: { label: 'Send Email', subtitle: 'Reply to customer', category: 'tool', config: { toolType: 'email', toolConfig: 'to: {{customer_email}}' } } },
      { id: 'n7', type: 'custom', position: { x: 250, y: 780 }, data: { label: 'Done', subtitle: 'Ticket processed', category: 'end', config: {} } },
    ],
    edges: [
      { id: 'e1-2', source: 'n1', target: 'n2', type: 'smoothstep', animated: true, style: { stroke: '#6366f1', strokeWidth: 2 } },
      { id: 'e2-3', source: 'n2', target: 'n3', type: 'smoothstep', animated: true, style: { stroke: '#6366f1', strokeWidth: 2 } },
      { id: 'e3-4', source: 'n3', target: 'n4', type: 'smoothstep', animated: true, label: 'Urgent', labelStyle: { fill: '#ef4444', fontWeight: 600, fontSize: 11 }, labelBgStyle: { fill: 'var(--color-bg-secondary)', fillOpacity: 0.9 }, style: { stroke: '#ef4444', strokeWidth: 2 } },
      { id: 'e3-5', source: 'n3', target: 'n5', type: 'smoothstep', animated: true, label: 'Normal', labelStyle: { fill: '#22c55e', fontWeight: 600, fontSize: 11 }, labelBgStyle: { fill: 'var(--color-bg-secondary)', fillOpacity: 0.9 }, style: { stroke: '#22c55e', strokeWidth: 2 } },
      { id: 'e4-7', source: 'n4', target: 'n7', type: 'smoothstep', animated: true, style: { stroke: '#6366f1', strokeWidth: 2 } },
      { id: 'e5-6', source: 'n5', target: 'n6', type: 'smoothstep', animated: true, style: { stroke: '#6366f1', strokeWidth: 2 } },
      { id: 'e6-7', source: 'n6', target: 'n7', type: 'smoothstep', animated: true, style: { stroke: '#6366f1', strokeWidth: 2 } },
    ],
  },
  {
    id: 'a2',
    name: 'Lead Scoring Pipeline',
    status: 'stopped',
    lastRun: '1 hour ago',
    nodes: [
      { id: 'n1', type: 'custom', position: { x: 250, y: 0 }, data: { label: 'New Lead', subtitle: 'CRM webhook', category: 'start', config: {} } },
      { id: 'n2', type: 'custom', position: { x: 250, y: 150 }, data: { label: 'Fetch Company Data', subtitle: 'GET /api/enrichment', category: 'api-call', config: { url: 'https://api.clearbit.com/v2/companies', method: 'GET', headers: 'Authorization: Bearer {{key}}' } } },
      { id: 'n3', type: 'custom', position: { x: 250, y: 310 }, data: { label: 'Score Lead', subtitle: 'GPT-4o analysis', category: 'ai-model', config: { model: 'gpt-4o', temperature: 0.2, systemPrompt: 'Score this lead 0-100 based on company data.' } } },
      { id: 'n4', type: 'custom', position: { x: 250, y: 470 }, data: { label: 'Score > 70?', subtitle: 'High value check', category: 'condition', config: { expression: 'score > 70', trueLabel: 'Hot', falseLabel: 'Cold' } } },
      { id: 'n5', type: 'custom', position: { x: 50, y: 630 }, data: { label: 'Assign to Sales', subtitle: 'Create task in CRM', category: 'tool', config: { toolType: 'task-manager', toolConfig: 'assignee: sales-team' } } },
      { id: 'n6', type: 'custom', position: { x: 450, y: 630 }, data: { label: 'Add to Nurture', subtitle: 'Email drip campaign', category: 'tool', config: { toolType: 'email', toolConfig: 'sequence: nurture-30d' } } },
      { id: 'n7', type: 'custom', position: { x: 250, y: 780 }, data: { label: 'End', subtitle: 'Lead processed', category: 'end', config: {} } },
    ],
    edges: [
      { id: 'e1-2', source: 'n1', target: 'n2', type: 'smoothstep', animated: true, style: { stroke: '#6366f1', strokeWidth: 2 } },
      { id: 'e2-3', source: 'n2', target: 'n3', type: 'smoothstep', animated: true, style: { stroke: '#6366f1', strokeWidth: 2 } },
      { id: 'e3-4', source: 'n3', target: 'n4', type: 'smoothstep', animated: true, style: { stroke: '#6366f1', strokeWidth: 2 } },
      { id: 'e4-5', source: 'n4', target: 'n5', type: 'smoothstep', animated: true, label: 'Hot', labelStyle: { fill: '#22c55e', fontWeight: 600, fontSize: 11 }, labelBgStyle: { fill: 'var(--color-bg-secondary)', fillOpacity: 0.9 }, style: { stroke: '#22c55e', strokeWidth: 2 } },
      { id: 'e4-6', source: 'n4', target: 'n6', type: 'smoothstep', animated: true, label: 'Cold', labelStyle: { fill: '#f59e0b', fontWeight: 600, fontSize: 11 }, labelBgStyle: { fill: 'var(--color-bg-secondary)', fillOpacity: 0.9 }, style: { stroke: '#f59e0b', strokeWidth: 2 } },
      { id: 'e5-7', source: 'n5', target: 'n7', type: 'smoothstep', animated: true, style: { stroke: '#6366f1', strokeWidth: 2 } },
      { id: 'e6-7', source: 'n6', target: 'n7', type: 'smoothstep', animated: true, style: { stroke: '#6366f1', strokeWidth: 2 } },
    ],
  },
  {
    id: 'a3',
    name: 'Content Moderation',
    status: 'running',
    lastRun: '30 sec ago',
    nodes: [
      { id: 'n1', type: 'custom', position: { x: 250, y: 0 }, data: { label: 'New Post', subtitle: 'Content webhook', category: 'start', config: {} } },
      { id: 'n2', type: 'custom', position: { x: 250, y: 150 }, data: { label: 'Analyze Content', subtitle: 'Claude safety check', category: 'ai-model', config: { model: 'claude-sonnet-4', temperature: 0.1, systemPrompt: 'Analyze content for policy violations. Return safe/unsafe.' } } },
      { id: 'n3', type: 'custom', position: { x: 250, y: 310 }, data: { label: 'Safe?', subtitle: 'violation == false', category: 'condition', config: { expression: 'violation == false', trueLabel: 'Safe', falseLabel: 'Flagged' } } },
      { id: 'n4', type: 'custom', position: { x: 50, y: 470 }, data: { label: 'Publish', subtitle: 'POST /api/publish', category: 'api-call', config: { url: 'https://api.platform.com/publish', method: 'POST', headers: '' } } },
      { id: 'n5', type: 'custom', position: { x: 450, y: 470 }, data: { label: 'Manual Review', subtitle: 'Content flagged', category: 'human-verification', config: { message: 'Content flagged for policy review', timeout: '4h' } } },
      { id: 'n6', type: 'custom', position: { x: 250, y: 630 }, data: { label: 'Done', subtitle: 'Post handled', category: 'end', config: {} } },
    ],
    edges: [
      { id: 'e1-2', source: 'n1', target: 'n2', type: 'smoothstep', animated: true, style: { stroke: '#6366f1', strokeWidth: 2 } },
      { id: 'e2-3', source: 'n2', target: 'n3', type: 'smoothstep', animated: true, style: { stroke: '#6366f1', strokeWidth: 2 } },
      { id: 'e3-4', source: 'n3', target: 'n4', type: 'smoothstep', animated: true, label: 'Safe', labelStyle: { fill: '#22c55e', fontWeight: 600, fontSize: 11 }, labelBgStyle: { fill: 'var(--color-bg-secondary)', fillOpacity: 0.9 }, style: { stroke: '#22c55e', strokeWidth: 2 } },
      { id: 'e3-5', source: 'n3', target: 'n5', type: 'smoothstep', animated: true, label: 'Flagged', labelStyle: { fill: '#ef4444', fontWeight: 600, fontSize: 11 }, labelBgStyle: { fill: 'var(--color-bg-secondary)', fillOpacity: 0.9 }, style: { stroke: '#ef4444', strokeWidth: 2 } },
      { id: 'e4-6', source: 'n4', target: 'n6', type: 'smoothstep', animated: true, style: { stroke: '#6366f1', strokeWidth: 2 } },
      { id: 'e5-6', source: 'n5', target: 'n6', type: 'smoothstep', animated: true, style: { stroke: '#6366f1', strokeWidth: 2 } },
    ],
  },
  {
    id: 'a4',
    name: 'Data Enrichment Flow',
    status: 'draft',
    lastRun: 'Never',
    nodes: [],
    edges: [],
  },
]

/* ================================================================
   CUSTOM NODE COMPONENT
   ================================================================ */

function CustomNode({ data, selected }: NodeProps<Node<NodeData>>) {
  const color = categoryColorMap[data.category]
  const Icon = categoryIconMap[data.category]
  const isRunning = data.running

  return (
    <div className="relative group" style={{ minWidth: 200 }}>
      {(selected || isRunning) && (
        <div
          className="absolute -inset-[2px] rounded-[14px] opacity-60"
          style={{
            background: color,
            filter: 'blur(8px)',
            animation: isRunning ? 'pulse-glow 1.2s ease-in-out infinite' : undefined,
          }}
        />
      )}

      <div
        className={`relative bg-bg-secondary border rounded-[14px] overflow-hidden transition-all duration-200 ${
          selected ? 'border-transparent' : 'border-border-default hover:border-border-accent/50'
        }`}
        style={{
          borderColor: selected || isRunning ? color : undefined,
          boxShadow: selected ? `0 0 20px ${color}30` : isRunning ? `0 0 30px ${color}50` : undefined,
        }}
      >
        <div className="h-[3px] w-full" style={{ background: color }} />
        <div className="px-4 py-3 flex items-start gap-3">
          <div
            className="w-8 h-8 rounded-[6px] flex items-center justify-center shrink-0 mt-0.5"
            style={{ background: `${color}20` }}
          >
            <Icon size={16} style={{ color }} />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-medium text-text-primary truncate">{data.label}</div>
            <div className="text-xs text-text-tertiary truncate mt-0.5">{data.subtitle}</div>
          </div>
        </div>

        {isRunning && (
          <div className="absolute top-2 right-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ background: color }} />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5" style={{ background: color }} />
            </span>
          </div>
        )}
      </div>

      {data.category !== 'start' && (
        <Handle type="target" position={Position.Top} className="!w-3 !h-3 !border-2 !border-bg-secondary !rounded-full" style={{ background: color }} />
      )}
      {data.category !== 'end' && (
        <Handle type="source" position={Position.Bottom} className="!w-3 !h-3 !border-2 !border-bg-secondary !rounded-full" style={{ background: color }} />
      )}
    </div>
  )
}

const nodeTypes: NodeTypes = { custom: CustomNode }

/* ================================================================
   STATUS BADGE
   ================================================================ */

function StatusBadge({ status }: { status: string }) {
  const s = statusColors[status] || statusColors.draft
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium uppercase tracking-wider ${s.bg} ${s.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot} ${status === 'running' ? 'animate-pulse' : ''}`} />
      {status}
    </span>
  )
}

/* ================================================================
   NODE CONFIG PANEL
   ================================================================ */

function NodeConfigPanel({
  node,
  onUpdateNode,
  onDeleteNode,
  onClose,
}: {
  node: Node<NodeData>
  onUpdateNode: (id: string, data: Partial<NodeData>) => void
  onDeleteNode: (id: string) => void
  onClose: () => void
}) {
  const d = node.data
  const color = categoryColorMap[d.category]
  const Icon = categoryIconMap[d.category]

  const updateConfig = (key: string, value: unknown) => {
    onUpdateNode(node.id, { config: { ...d.config, [key]: value } })
  }

  return (
    <motion.div
      initial={{ x: 20, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 20, opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="h-full flex flex-col"
    >
      <div className="px-4 py-3 border-b border-border-subtle flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-[6px] flex items-center justify-center" style={{ background: `${color}20` }}>
            <Icon size={14} style={{ color }} />
          </div>
          <div>
            <div className="text-sm font-medium text-text-primary">{d.label}</div>
            <div className="text-[10px] text-text-tertiary uppercase tracking-wider">{d.category.replace(/-/g, ' ')}</div>
          </div>
        </div>
        <button onClick={onClose} className="p-1 rounded-[6px] text-text-tertiary hover:text-text-primary hover:bg-bg-hover transition-colors cursor-pointer">
          <X size={16} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <Input label="Node Label" value={d.label} onChange={(e) => onUpdateNode(node.id, { label: e.target.value })} />
        <Input label="Subtitle" value={d.subtitle} onChange={(e) => onUpdateNode(node.id, { subtitle: e.target.value })} />
        <div className="h-px bg-border-subtle" />

        {d.category === 'ai-model' && (
          <>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm text-text-secondary">Model</label>
              <select
                className="w-full h-9 bg-bg-elevated border border-border-default rounded-[10px] px-3 text-sm text-text-primary outline-none focus:border-accent-primary transition-colors"
                value={(d.config.model as string) || 'gpt-4o'}
                onChange={(e) => updateConfig('model', e.target.value)}
              >
                <option value="gpt-4o">GPT-4o</option>
                <option value="gpt-4o-mini">GPT-4o Mini</option>
                <option value="claude-opus-4">Claude Opus 4</option>
                <option value="claude-sonnet-4">Claude Sonnet 4</option>
                <option value="gemini-2.0">Gemini 2.0 Pro</option>
              </select>
            </div>
            <Slider label="Temperature" value={(d.config.temperature as number) || 0.7} min={0} max={2} step={0.1} onChange={(v) => updateConfig('temperature', v)} />
            <div className="flex flex-col gap-1.5">
              <label className="text-sm text-text-secondary">System Prompt</label>
              <textarea
                className="w-full bg-bg-elevated border border-border-default rounded-[10px] px-3 py-2 text-sm text-text-primary placeholder:text-text-tertiary outline-none focus:border-accent-primary transition-colors resize-none h-24"
                value={(d.config.systemPrompt as string) || ''}
                onChange={(e) => updateConfig('systemPrompt', e.target.value)}
                placeholder="Enter system prompt..."
              />
            </div>
          </>
        )}

        {d.category === 'condition' && (
          <>
            <Input label="Condition Expression" value={(d.config.expression as string) || ''} onChange={(e) => updateConfig('expression', e.target.value)} placeholder='e.g. score > 70' />
            <div className="grid grid-cols-2 gap-3">
              <Input label="True Label" value={(d.config.trueLabel as string) || 'Yes'} onChange={(e) => updateConfig('trueLabel', e.target.value)} />
              <Input label="False Label" value={(d.config.falseLabel as string) || 'No'} onChange={(e) => updateConfig('falseLabel', e.target.value)} />
            </div>
          </>
        )}

        {d.category === 'api-call' && (
          <>
            <Input label="URL" value={(d.config.url as string) || ''} onChange={(e) => updateConfig('url', e.target.value)} placeholder="https://api.example.com/..." />
            <div className="flex flex-col gap-1.5">
              <label className="text-sm text-text-secondary">Method</label>
              <div className="flex gap-1.5">
                {['GET', 'POST', 'PUT', 'DELETE'].map((m) => (
                  <button
                    key={m}
                    onClick={() => updateConfig('method', m)}
                    className={`flex-1 h-8 text-xs font-medium rounded-[6px] transition-colors cursor-pointer ${
                      (d.config.method || 'GET') === m
                        ? 'bg-accent-primary text-white'
                        : 'bg-bg-elevated text-text-secondary border border-border-default hover:bg-bg-hover'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm text-text-secondary">Headers</label>
              <textarea
                className="w-full bg-bg-elevated border border-border-default rounded-[10px] px-3 py-2 text-sm text-text-primary placeholder:text-text-tertiary outline-none focus:border-accent-primary transition-colors resize-none h-20 font-mono text-xs"
                value={(d.config.headers as string) || ''}
                onChange={(e) => updateConfig('headers', e.target.value)}
                placeholder="Authorization: Bearer ..."
              />
            </div>
          </>
        )}

        {d.category === 'tool' && (
          <>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm text-text-secondary">Tool Type</label>
              <div className="flex gap-1.5">
                {[
                  { value: 'email', label: 'Email' },
                  { value: 'task-manager', label: 'Tasks' },
                  { value: 'file-system', label: 'Files' },
                ].map((t) => (
                  <button
                    key={t.value}
                    onClick={() => updateConfig('toolType', t.value)}
                    className={`flex-1 h-8 text-xs font-medium rounded-[6px] transition-colors cursor-pointer ${
                      (d.config.toolType || 'email') === t.value
                        ? 'bg-[#f97316] text-white'
                        : 'bg-bg-elevated text-text-secondary border border-border-default hover:bg-bg-hover'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
            <Input label="Configuration" value={(d.config.toolConfig as string) || ''} onChange={(e) => updateConfig('toolConfig', e.target.value)} placeholder="Tool-specific config..." />
          </>
        )}

        {d.category === 'human-verification' && (
          <>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm text-text-secondary">Approval Message</label>
              <textarea
                className="w-full bg-bg-elevated border border-border-default rounded-[10px] px-3 py-2 text-sm text-text-primary placeholder:text-text-tertiary outline-none focus:border-accent-primary transition-colors resize-none h-20"
                value={(d.config.message as string) || ''}
                onChange={(e) => updateConfig('message', e.target.value)}
                placeholder="Message shown to approver..."
              />
            </div>
            <Input label="Timeout" value={(d.config.timeout as string) || '24h'} onChange={(e) => updateConfig('timeout', e.target.value)} placeholder="e.g. 24h, 30m" />
          </>
        )}
      </div>

      {d.category !== 'start' && (
        <div className="p-4 border-t border-border-subtle">
          <button
            onClick={() => onDeleteNode(node.id)}
            className="w-full h-9 flex items-center justify-center gap-2 text-sm font-medium text-error bg-error/10 hover:bg-error/20 rounded-[10px] transition-colors cursor-pointer"
          >
            <Trash2 size={14} />
            Delete Node
          </button>
        </div>
      )}
    </motion.div>
  )
}

/* ================================================================
   AI FLOW GENERATION
   ================================================================ */

interface GeneratedFlow { nodes: Node<NodeData>[]; edges: Edge[] }

function makeNode(id: string, x: number, y: number, category: NodeCategory, label: string, subtitle: string, config: Record<string, unknown> = {}): Node<NodeData> {
  return { id, type: 'custom', position: { x, y }, data: { label, subtitle, category, config } }
}
function makeEdge(id: string, source: string, target: string, label?: string, color = '#6366f1'): Edge {
  return {
    id, source, target, type: 'smoothstep', animated: true,
    ...(label ? { label, labelStyle: { fill: color, fontWeight: 600, fontSize: 11 }, labelBgStyle: { fill: 'var(--color-bg-secondary)', fillOpacity: 0.9 } } : {}),
    style: { stroke: color, strokeWidth: 2 },
  }
}

function generateFlowFromPrompt(prompt: string): { flow: GeneratedFlow; reply: string } {
  const p = prompt.toLowerCase()

  if (p.includes('email') || p.includes('newsletter') || p.includes('campagne') || p.includes('campaign')) {
    return {
      reply: "J'ai généré un flow d'emailing en 5 étapes : déclencheur → rédaction IA → condition de personnalisation → envoi → fin. Cliquez **Appliquer** pour l'ajouter au canvas.",
      flow: {
        nodes: [
          makeNode('n1', 250, 0, 'start', 'Nouveau contact', 'Formulaire ou import CSV'),
          makeNode('n2', 250, 160, 'ai-model', 'Rédiger l\'email', 'Claude Sonnet – personnalisation', { model: 'claude-sonnet-4', temperature: 0.8, systemPrompt: 'Rédige un email personnalisé pour ce contact.' }),
          makeNode('n3', 250, 320, 'condition', 'VIP ?', 'tier == "premium"', { expression: 'tier == "premium"', trueLabel: 'VIP', falseLabel: 'Standard' }),
          makeNode('n4', 80, 480, 'tool', 'Envoyer VIP', 'Séquence premium', { toolType: 'email', toolConfig: 'template: premium-sequence' }),
          makeNode('n5', 420, 480, 'tool', 'Envoyer Standard', 'Séquence standard', { toolType: 'email', toolConfig: 'template: standard-sequence' }),
          makeNode('n6', 250, 640, 'end', 'Fin', 'Email envoyé'),
        ],
        edges: [
          makeEdge('e1', 'n1', 'n2'),
          makeEdge('e2', 'n2', 'n3'),
          makeEdge('e3', 'n3', 'n4', 'VIP', '#22c55e'),
          makeEdge('e4', 'n3', 'n5', 'Standard', '#6366f1'),
          makeEdge('e5', 'n4', 'n6'),
          makeEdge('e6', 'n5', 'n6'),
        ],
      },
    }
  }

  if (p.includes('rapport') || p.includes('report') || p.includes('analytics') || p.includes('données') || p.includes('data')) {
    return {
      reply: "Flow de génération de rapport en 6 étapes : collecte des données → analyse IA → condition de seuil → rapport détaillé → envoi email → fin.",
      flow: {
        nodes: [
          makeNode('n1', 250, 0, 'start', 'Déclencheur hebdo', 'Cron – chaque lundi 9h'),
          makeNode('n2', 250, 160, 'api-call', 'Récupérer données', 'GET /api/analytics/weekly', { url: 'https://api.internal.com/analytics/weekly', method: 'GET', headers: '' }),
          makeNode('n3', 250, 320, 'ai-model', 'Analyser les métriques', 'GPT-4o – synthèse', { model: 'gpt-4o', temperature: 0.2, systemPrompt: 'Analyse ces métriques et génère un rapport exécutif avec recommandations.' }),
          makeNode('n4', 250, 480, 'condition', 'Anomalie détectée ?', 'variance > 20%', { expression: 'variance > 20%', trueLabel: 'Alerte', falseLabel: 'Normal' }),
          makeNode('n5', 80, 640, 'human-verification', 'Valider l\'alerte', 'Approbation manuelle requise', { message: 'Anomalie détectée dans les métriques. Valider avant envoi.', timeout: '2h' }),
          makeNode('n6', 420, 640, 'tool', 'Envoyer rapport', 'Email à l\'équipe', { toolType: 'email', toolConfig: 'to: team@company.com' }),
          makeNode('n7', 250, 800, 'end', 'Fin', 'Rapport envoyé'),
        ],
        edges: [
          makeEdge('e1', 'n1', 'n2'),
          makeEdge('e2', 'n2', 'n3'),
          makeEdge('e3', 'n3', 'n4'),
          makeEdge('e4', 'n4', 'n5', 'Alerte', '#ef4444'),
          makeEdge('e5', 'n4', 'n6', 'Normal', '#22c55e'),
          makeEdge('e6', 'n5', 'n7'),
          makeEdge('e7', 'n6', 'n7'),
        ],
      },
    }
  }

  if (p.includes('social') || p.includes('post') || p.includes('publish') || p.includes('content') || p.includes('contenu')) {
    return {
      reply: "Pipeline de publication de contenu généré : idée → rédaction IA → validation humaine → publication → tracking. Le flow inclut une étape de relecture obligatoire.",
      flow: {
        nodes: [
          makeNode('n1', 250, 0, 'start', 'Nouveau sujet', 'Brief ou topic entrant'),
          makeNode('n2', 250, 160, 'ai-model', 'Rédiger le post', 'Claude – tone of voice', { model: 'claude-sonnet-4', temperature: 0.9, systemPrompt: 'Rédige un post engageant pour LinkedIn sur ce sujet.' }),
          makeNode('n3', 250, 320, 'ai-model', 'Vérifier la qualité', 'Score de lisibilité', { model: 'gpt-4o-mini', temperature: 0.1, systemPrompt: 'Évalue la qualité du post. Score 0-100.' }),
          makeNode('n4', 250, 480, 'condition', 'Score > 80 ?', 'quality_score > 80', { expression: 'quality_score > 80', trueLabel: 'OK', falseLabel: 'Revoir' }),
          makeNode('n5', 420, 640, 'human-verification', 'Relecture finale', 'Approbation avant publication', { message: 'Post prêt à publier. Approbation requise.', timeout: '4h' }),
          makeNode('n6', 80, 640, 'ai-model', 'Améliorer le post', 'Réécriture ciblée', { model: 'claude-sonnet-4', temperature: 0.7, systemPrompt: 'Améliore ce post selon les critères de qualité.' }),
          makeNode('n7', 250, 820, 'api-call', 'Publier', 'POST /api/social/publish', { url: 'https://api.buffer.com/1/updates/create', method: 'POST', headers: 'Authorization: Bearer {{token}}' }),
          makeNode('n8', 250, 980, 'end', 'Publié', 'Post en ligne'),
        ],
        edges: [
          makeEdge('e1', 'n1', 'n2'),
          makeEdge('e2', 'n2', 'n3'),
          makeEdge('e3', 'n3', 'n4'),
          makeEdge('e4', 'n4', 'n5', 'OK', '#22c55e'),
          makeEdge('e5', 'n4', 'n6', 'Revoir', '#f59e0b'),
          makeEdge('e6', 'n6', 'n3'),
          makeEdge('e7', 'n5', 'n7'),
          makeEdge('e8', 'n7', 'n8'),
        ],
      },
    }
  }

  if (p.includes('onboard') || p.includes('welcome') || p.includes('inscription') || p.includes('signup') || p.includes('new user') || p.includes('nouvel utilisateur')) {
    return {
      reply: "Flow d'onboarding généré en 7 étapes : inscription → enrichissement → segmentation → email de bienvenue personnalisé → création de tâches → suivi.",
      flow: {
        nodes: [
          makeNode('n1', 250, 0, 'start', 'Nouvelle inscription', 'Webhook depuis le formulaire'),
          makeNode('n2', 250, 160, 'api-call', 'Enrichir le profil', 'GET /api/enrich', { url: 'https://api.clearbit.com/v2/people', method: 'GET', headers: 'Authorization: Bearer {{key}}' }),
          makeNode('n3', 250, 320, 'ai-model', 'Segmenter l\'utilisateur', 'GPT-4o – profiling', { model: 'gpt-4o', temperature: 0.2, systemPrompt: 'Analyse ce profil et attribue un segment: Developer, Manager, ou Executive.' }),
          makeNode('n4', 250, 480, 'ai-model', 'Personnaliser le welcome', 'Message sur mesure', { model: 'claude-sonnet-4', temperature: 0.8, systemPrompt: 'Rédige un email de bienvenue personnalisé selon le segment.' }),
          makeNode('n5', 250, 640, 'tool', 'Envoyer welcome email', 'Email personnalisé', { toolType: 'email', toolConfig: 'template: onboarding-welcome' }),
          makeNode('n6', 250, 800, 'tool', 'Créer tâches d\'onboarding', 'Tasks dans le CRM', { toolType: 'task-manager', toolConfig: 'workflow: onboarding-checklist' }),
          makeNode('n7', 250, 960, 'end', 'Onboarding lancé', 'Utilisateur activé'),
        ],
        edges: [
          makeEdge('e1', 'n1', 'n2'),
          makeEdge('e2', 'n2', 'n3'),
          makeEdge('e3', 'n3', 'n4'),
          makeEdge('e4', 'n4', 'n5'),
          makeEdge('e5', 'n5', 'n6'),
          makeEdge('e6', 'n6', 'n7'),
        ],
      },
    }
  }

  if (p.includes('monitor') || p.includes('alerte') || p.includes('alert') || p.includes('surveillance') || p.includes('erreur') || p.includes('error') || p.includes('log')) {
    return {
      reply: "Flow de monitoring généré : polling des métriques → détection d'anomalie IA → seuil critique → alerte équipe / log automatique.",
      flow: {
        nodes: [
          makeNode('n1', 250, 0, 'start', 'Polling métriques', 'Cron – toutes les 5 min'),
          makeNode('n2', 250, 160, 'api-call', 'Récupérer les logs', 'GET /api/metrics/live', { url: 'https://api.internal.com/metrics/live', method: 'GET', headers: '' }),
          makeNode('n3', 250, 320, 'ai-model', 'Détecter les anomalies', 'Analyse en temps réel', { model: 'gpt-4o', temperature: 0.1, systemPrompt: 'Analyse ces métriques et détecte tout comportement anormal. Réponds "anomalie" ou "normal".' }),
          makeNode('n4', 250, 480, 'condition', 'Anomalie ?', 'result == "anomalie"', { expression: 'result == "anomalie"', trueLabel: 'Alerte', falseLabel: 'Normal' }),
          makeNode('n5', 80, 640, 'tool', 'Notifier l\'équipe', 'Email + Slack', { toolType: 'email', toolConfig: 'to: oncall@company.com\ncc: slack:#alerts' }),
          makeNode('n6', 420, 640, 'tool', 'Logger silencieusement', 'Écriture en base', { toolType: 'file-system', toolConfig: 'path: /logs/metrics.jsonl' }),
          makeNode('n7', 250, 800, 'end', 'Fin du cycle', 'Prochain poll dans 5 min'),
        ],
        edges: [
          makeEdge('e1', 'n1', 'n2'),
          makeEdge('e2', 'n2', 'n3'),
          makeEdge('e3', 'n3', 'n4'),
          makeEdge('e4', 'n4', 'n5', 'Alerte', '#ef4444'),
          makeEdge('e5', 'n4', 'n6', 'Normal', '#22c55e'),
          makeEdge('e6', 'n5', 'n7'),
          makeEdge('e7', 'n6', 'n7'),
        ],
      },
    }
  }

  // Generic fallback
  const verb = p.includes('analys') ? 'Analyser' : p.includes('genere') || p.includes('crée') || p.includes('créer') ? 'Générer' : 'Traiter'
  return {
    reply: `Flow généré avec un pipeline IA générique basé sur votre description. ${verb} les données entrantes avec un modèle IA, vérifier le résultat, puis router vers la bonne sortie. Personnalisez chaque noeud selon vos besoins.`,
    flow: {
      nodes: [
        makeNode('n1', 250, 0, 'start', 'Déclencheur', 'Webhook ou cron'),
        makeNode('n2', 250, 160, 'ai-model', verb, 'Claude Sonnet 4', { model: 'claude-sonnet-4', temperature: 0.7, systemPrompt: `Tu es un assistant expert. ${prompt}` }),
        makeNode('n3', 250, 320, 'condition', 'Résultat OK ?', 'confidence > 0.8', { expression: 'confidence > 0.8', trueLabel: 'Succès', falseLabel: 'Échec' }),
        makeNode('n4', 80, 480, 'tool', 'Action principale', 'Exécuter le résultat', { toolType: 'email', toolConfig: '' }),
        makeNode('n5', 420, 480, 'human-verification', 'Vérification manuelle', 'Cas limite – approbation', { message: 'Résultat incertain. Veuillez vérifier.', timeout: '1h' }),
        makeNode('n6', 250, 640, 'end', 'Fin', 'Traitement terminé'),
      ],
      edges: [
        makeEdge('e1', 'n1', 'n2'),
        makeEdge('e2', 'n2', 'n3'),
        makeEdge('e3', 'n3', 'n4', 'Succès', '#22c55e'),
        makeEdge('e4', 'n3', 'n5', 'Échec', '#ef4444'),
        makeEdge('e5', 'n4', 'n6'),
        makeEdge('e6', 'n5', 'n6'),
      ],
    },
  }
}

const AI_SUGGESTIONS = [
  'Créer une automatisation d\'emailing personnalisé',
  'Générer un rapport analytics hebdomadaire',
  'Pipeline de publication sur les réseaux sociaux',
  'Onboarding automatique des nouveaux utilisateurs',
  'Monitoring et alertes en temps réel',
]

/* ================================================================
   MAIN PAGE
   ================================================================ */

export function AutomationPage() {
  const [automations, setAutomations] = useState<AutomationDef[]>(AUTOMATIONS_DATA)
  const [activeId, setActiveId] = useState('a1')
  const active = automations.find((a) => a.id === activeId)!

  const [nodes, setNodes, onNodesChange] = useNodesState<Node<NodeData>>(active.nodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(active.edges)
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState(false)
  const [isRunning, setIsRunning] = useState(false)
  const runTimeoutRef = useRef<ReturnType<typeof setTimeout>[]>([])
  const reactFlowWrapper = useRef<HTMLDivElement>(null)
  const [reactFlowInstance, setReactFlowInstance] = useState<any>(null)

  // AI Builder state
  const [aiPanelOpen, setAiPanelOpen] = useState(false)
  const [aiMessages, setAiMessages] = useState<AIMessage[]>([])
  const [aiThinking, setAiThinking] = useState(false)

  const handleAISend = useCallback(
    (message: string) => {
      setAiMessages((prev) => [...prev, { role: 'user', content: message }])
      setAiThinking(true)

      setTimeout(() => {
        const { flow, reply } = generateFlowFromPrompt(message)
        setAiThinking(false)
        setAiMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: reply,
            action: (
              <button
                onClick={() => {
                  // Create a new automation with this flow
                  const newId = `a_ai_${Date.now()}`
                  const newAuto = {
                    id: newId,
                    name: message.slice(0, 40) + (message.length > 40 ? '…' : ''),
                    status: 'draft' as const,
                    lastRun: 'Never',
                    nodes: flow.nodes,
                    edges: flow.edges,
                  }
                  setAutomations((prev) => [...prev, newAuto])
                  setActiveId(newId)
                  setNodes(flow.nodes)
                  setEdges(flow.edges)
                  setSelectedNodeId(null)
                  setAiPanelOpen(false)
                }}
                className="w-full mt-1 h-9 flex items-center justify-center gap-2 text-sm font-semibold bg-accent-primary hover:bg-accent-hover text-white rounded-lg transition-colors cursor-pointer"
              >
                <Wand2 size={14} />
                Appliquer sur le canvas
              </button>
            ),
          },
        ])
      }, 1800 + Math.random() * 600)
    },
    [setNodes, setEdges]
  )

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId]
  )

  // Save current automation state back
  const saveCurrentState = useCallback(() => {
    setAutomations((prev) =>
      prev.map((a) => (a.id === activeId ? { ...a, nodes: [...nodes], edges: [...edges] } : a))
    )
  }, [activeId, nodes, edges])

  // Switch automation
  const switchAutomation = useCallback(
    (id: string) => {
      if (id === activeId) return
      // save current
      saveCurrentState()
      setActiveId(id)
      const target = automations.find((a) => a.id === id)!
      setNodes(target.nodes)
      setEdges(target.edges)
      setSelectedNodeId(null)
      if (isRunning) {
        runTimeoutRef.current.forEach(clearTimeout)
        runTimeoutRef.current = []
        setIsRunning(false)
      }
    },
    [activeId, automations, saveCurrentState, setNodes, setEdges, isRunning]
  )

  // Create new automation
  const createAutomation = useCallback(() => {
    saveCurrentState()
    const newId = `a_${Date.now()}`
    const startNode: Node<NodeData> = {
      id: 'n1',
      type: 'custom',
      position: { x: 250, y: 100 },
      data: { label: 'Start', subtitle: 'Entry point', category: 'start', config: {} },
    }
    const newAuto: AutomationDef = {
      id: newId,
      name: 'New Automation',
      status: 'draft',
      lastRun: 'Never',
      nodes: [startNode],
      edges: [],
    }
    setAutomations((prev) => [...prev, newAuto])
    setActiveId(newId)
    setNodes([startNode])
    setEdges([])
    setSelectedNodeId(null)
    setEditingName(true)
  }, [saveCurrentState, setNodes, setEdges])

  // Rename
  const renameAutomation = useCallback(
    (name: string) => {
      setAutomations((prev) =>
        prev.map((a) => (a.id === activeId ? { ...a, name } : a))
      )
    },
    [activeId]
  )

  // Connect
  const onConnect: OnConnect = useCallback(
    (params) => {
      setEdges((eds) =>
        addEdge(
          { ...params, type: 'smoothstep', animated: true, style: { stroke: '#6366f1', strokeWidth: 2 } },
          eds
        )
      )
    },
    [setEdges]
  )

  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    setSelectedNodeId(node.id)
  }, [])

  const onPaneClick = useCallback(() => {
    setSelectedNodeId(null)
  }, [])

  // Update / Delete
  const handleUpdateNode = useCallback(
    (id: string, partialData: Partial<NodeData>) => {
      setNodes((nds) => nds.map((n) => (n.id === id ? { ...n, data: { ...n.data, ...partialData } } : n)))
    },
    [setNodes]
  )

  const handleDeleteNode = useCallback(
    (id: string) => {
      setNodes((nds) => nds.filter((n) => n.id !== id))
      setEdges((eds) => eds.filter((e) => e.source !== id && e.target !== id))
      setSelectedNodeId(null)
    },
    [setNodes, setEdges]
  )

  // Duplicate node
  const handleDuplicateNode = useCallback(
    (id: string) => {
      const original = nodes.find((n) => n.id === id)
      if (!original) return
      const newNode: Node<NodeData> = {
        ...original,
        id: `n_${Date.now()}`,
        position: { x: original.position.x + 50, y: original.position.y + 80 },
        data: { ...original.data, label: `${original.data.label} (copy)` },
        selected: false,
      }
      setNodes((nds) => [...nds, newNode])
    },
    [nodes, setNodes]
  )

  // Run simulation
  const runSimulation = useCallback(() => {
    if (isRunning) return
    setIsRunning(true)
    setAutomations((prev) => prev.map((a) => (a.id === activeId ? { ...a, status: 'running' as const } : a)))

    const order: string[] = []
    const visited = new Set<string>()
    const startNode = nodes.find((n) => n.data.category === 'start')
    if (!startNode) { setIsRunning(false); return }

    const queue = [startNode.id]
    visited.add(startNode.id)
    while (queue.length) {
      const current = queue.shift()!
      order.push(current)
      for (const e of edges.filter((e) => e.source === current)) {
        if (!visited.has(e.target)) {
          visited.add(e.target)
          queue.push(e.target)
        }
      }
    }

    order.forEach((nodeId, i) => {
      const t = setTimeout(() => {
        setNodes((nds) => nds.map((n) => ({ ...n, data: { ...n.data, running: n.id === nodeId } })))
      }, i * 1200)
      runTimeoutRef.current.push(t)
    })

    const tEnd = setTimeout(() => {
      setNodes((nds) => nds.map((n) => ({ ...n, data: { ...n.data, running: false } })))
      setIsRunning(false)
      setAutomations((prev) => prev.map((a) => (a.id === activeId ? { ...a, status: 'stopped' as const, lastRun: 'Just now' } : a)))
    }, order.length * 1200)
    runTimeoutRef.current.push(tEnd)
  }, [isRunning, nodes, edges, setNodes, activeId])

  const stopSimulation = useCallback(() => {
    runTimeoutRef.current.forEach(clearTimeout)
    runTimeoutRef.current = []
    setNodes((nds) => nds.map((n) => ({ ...n, data: { ...n.data, running: false } })))
    setIsRunning(false)
    setAutomations((prev) => prev.map((a) => (a.id === activeId ? { ...a, status: 'stopped' as const } : a)))
  }, [setNodes, activeId])

  // Drag & drop from palette
  const onDragOver = useCallback((event: DragEvent) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
  }, [])

  const onDrop = useCallback(
    (event: DragEvent) => {
      event.preventDefault()
      const category = event.dataTransfer.getData('application/reactflow') as NodeCategory
      if (!category || !reactFlowInstance) return

      const position = reactFlowInstance.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      })

      const paletteItem = NODE_PALETTE.find((p) => p.category === category)
      const newNode: Node<NodeData> = {
        id: `n_${Date.now()}`,
        type: 'custom',
        position,
        data: {
          label: paletteItem?.label || 'New Node',
          subtitle: paletteItem?.subtitle || 'Configure this node',
          category,
          config: category === 'ai-model' ? { model: 'claude-sonnet-4', temperature: 0.7, systemPrompt: '' } : {},
        },
      }
      setNodes((nds) => [...nds, newNode])
      setSelectedNodeId(newNode.id)
    },
    [reactFlowInstance, setNodes]
  )

  // Add node via click (alternative to drag)
  const addNodeFromPalette = useCallback(
    (category: NodeCategory) => {
      const paletteItem = NODE_PALETTE.find((p) => p.category === category)
      // Find a good position: center of viewport or offset from last node
      const lastNode = nodes[nodes.length - 1]
      const position = lastNode
        ? { x: lastNode.position.x, y: lastNode.position.y + 170 }
        : { x: 250, y: 100 }

      const newNode: Node<NodeData> = {
        id: `n_${Date.now()}`,
        type: 'custom',
        position,
        data: {
          label: paletteItem?.label || 'New Node',
          subtitle: paletteItem?.subtitle || 'Configure this node',
          category,
          config: category === 'ai-model' ? { model: 'claude-sonnet-4', temperature: 0.7, systemPrompt: '' } : {},
        },
      }
      setNodes((nds) => [...nds, newNode])
      setSelectedNodeId(newNode.id)
    },
    [nodes, setNodes]
  )

  useEffect(() => {
    return () => { runTimeoutRef.current.forEach(clearTimeout) }
  }, [])

  return (
    <div className="h-full flex flex-col bg-bg-primary">
      {/* TOP TOOLBAR */}
      <div className="h-12 border-b border-border-subtle bg-bg-secondary/80 backdrop-blur-sm flex items-center justify-between px-4 shrink-0 z-10">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-[6px] bg-accent-subtle flex items-center justify-center">
            <Zap size={14} className="text-accent-primary" />
          </div>
          {editingName ? (
            <input
              autoFocus
              value={active.name}
              onChange={(e) => renameAutomation(e.target.value)}
              onBlur={() => setEditingName(false)}
              onKeyDown={(e) => e.key === 'Enter' && setEditingName(false)}
              className="bg-bg-elevated border border-border-accent rounded-[6px] px-2 py-0.5 text-sm text-text-primary outline-none w-56"
            />
          ) : (
            <button onClick={() => setEditingName(true)} className="text-sm font-semibold text-text-primary hover:text-text-accent transition-colors cursor-pointer">
              {active.name}
            </button>
          )}
          <StatusBadge status={active.status} />
          <span className="text-[10px] text-text-tertiary ml-2">{nodes.length} nodes / {edges.length} connections</span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            icon={<Wand2 size={14} />}
            onClick={() => setAiPanelOpen((v) => !v)}
            className={aiPanelOpen ? 'text-text-accent bg-accent-subtle' : ''}
          >
            AI Build
          </Button>
          <Button variant="secondary" size="sm" icon={<Save size={14} />} onClick={saveCurrentState}>
            Save
          </Button>
          {isRunning ? (
            <Button size="sm" icon={<StopCircle size={14} />} className="!bg-error hover:!bg-error/80" onClick={stopSimulation}>
              Stop
            </Button>
          ) : (
            <Button size="sm" icon={<Play size={14} />} className="!bg-success hover:!bg-success/80" onClick={runSimulation}>
              Run
            </Button>
          )}
        </div>
      </div>

      <div className="flex-1 flex min-h-0">
        {/* LEFT SIDEBAR */}
        <div className="w-[260px] bg-bg-secondary border-r border-border-subtle flex flex-col shrink-0">
          {/* Automations list */}
          <div className="p-3 border-b border-border-subtle">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-[10px] font-semibold text-text-tertiary uppercase tracking-widest">Automations</span>
              <button onClick={createAutomation} className="p-1 rounded-[6px] text-text-tertiary hover:text-accent-primary hover:bg-accent-subtle transition-colors cursor-pointer" title="New automation">
                <Plus size={14} />
              </button>
            </div>
            <div className="space-y-1 max-h-[200px] overflow-y-auto">
              {automations.map((a) => (
                <button
                  key={a.id}
                  onClick={() => switchAutomation(a.id)}
                  className={`w-full text-left px-2.5 py-2 rounded-[10px] transition-all cursor-pointer ${
                    activeId === a.id
                      ? 'bg-accent-subtle border border-border-accent/30'
                      : 'hover:bg-bg-hover border border-transparent'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-sm truncate ${activeId === a.id ? 'text-text-primary font-medium' : 'text-text-secondary'}`}>
                      {a.name}
                    </span>
                    <StatusBadge status={a.status} />
                  </div>
                  <div className="flex items-center gap-1 mt-1">
                    <Clock size={10} className="text-text-tertiary" />
                    <span className="text-[10px] text-text-tertiary">{a.lastRun}</span>
                    <span className="text-[10px] text-text-tertiary ml-auto">{a.nodes.length} nodes</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Node Palette */}
          <div className="flex-1 overflow-y-auto p-3">
            <div className="flex items-center gap-1.5 mb-3">
              <Settings2 size={12} className="text-text-tertiary" />
              <span className="text-[10px] font-semibold text-text-tertiary uppercase tracking-widest">Add Node</span>
            </div>
            <p className="text-[10px] text-text-tertiary mb-3">Drag onto canvas or click to add</p>
            <div className="grid grid-cols-2 gap-2">
              {NODE_PALETTE.map((item) => {
                const PaletteIcon = item.icon
                return (
                  <div
                    key={item.category}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('application/reactflow', item.category)
                      e.dataTransfer.effectAllowed = 'move'
                    }}
                    onClick={() => addNodeFromPalette(item.category)}
                    className="flex flex-col items-center gap-1.5 p-3 rounded-[10px] bg-bg-tertiary border border-border-subtle hover:border-border-default hover:bg-bg-elevated cursor-grab active:cursor-grabbing transition-all group"
                  >
                    <div
                      className="w-8 h-8 rounded-[6px] flex items-center justify-center transition-transform group-hover:scale-110"
                      style={{ background: `${item.color}18` }}
                    >
                      <PaletteIcon size={16} style={{ color: item.color }} />
                    </div>
                    <span className="text-[11px] text-text-secondary group-hover:text-text-primary font-medium transition-colors">
                      {item.label}
                    </span>
                    <GripVertical size={10} className="text-text-tertiary/40 group-hover:text-text-tertiary transition-colors" />
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* CENTER CANVAS */}
        <div className="flex-1 relative" ref={reactFlowWrapper}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={onNodeClick}
            onPaneClick={onPaneClick}
            onInit={setReactFlowInstance}
            onDragOver={onDragOver}
            onDrop={onDrop}
            nodeTypes={nodeTypes}
            fitView
            fitViewOptions={{ padding: 0.3 }}
            proOptions={{ hideAttribution: true }}
            defaultEdgeOptions={{
              type: 'smoothstep',
              animated: true,
              style: { stroke: '#6366f1', strokeWidth: 2 },
            }}
            style={{ background: 'var(--color-bg-primary)' }}
          >
            <Background color="var(--color-border-default)" gap={20} size={1} />
            <Controls showInteractive={false} />
          </ReactFlow>

          {nodes.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center">
                <div className="w-12 h-12 rounded-full bg-accent-subtle flex items-center justify-center mx-auto mb-3">
                  <Plus size={20} className="text-accent-primary" />
                </div>
                <p className="text-sm text-text-tertiary">Drag nodes from the left panel to get started</p>
                <p className="text-xs text-text-tertiary mt-1">or click a node type to add it</p>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT SIDEBAR */}
        <AnimatePresence mode="wait">
          {selectedNode ? (
            <motion.div
              key={selectedNodeId}
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 280, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="bg-bg-secondary border-l border-border-subtle overflow-hidden shrink-0"
            >
              <NodeConfigPanel
                node={selectedNode as Node<NodeData>}
                onUpdateNode={handleUpdateNode}
                onDeleteNode={handleDeleteNode}
                onClose={() => setSelectedNodeId(null)}
              />
            </motion.div>
          ) : (
            <motion.div
              key="empty"
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 280, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="bg-bg-secondary border-l border-border-subtle overflow-hidden shrink-0 flex items-center justify-center"
            >
              <div className="text-center px-6">
                <div className="w-10 h-10 rounded-full bg-bg-tertiary flex items-center justify-center mx-auto mb-3">
                  <Settings2 size={18} className="text-text-tertiary" />
                </div>
                <p className="text-sm text-text-tertiary">Select a node to configure</p>
                <p className="text-xs text-text-tertiary mt-1">Click on any node in the canvas</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        {/* AI BUILDER PANEL */}
        <AnimatePresence>
          {aiPanelOpen && (
            <AIBuilder
              title="AI Automation Builder"
              placeholder="Décris ton automatisation..."
              suggestions={AI_SUGGESTIONS}
              messages={aiMessages}
              isThinking={aiThinking}
              onSend={handleAISend}
              onClose={() => setAiPanelOpen(false)}
            />
          )}
        </AnimatePresence>
      </div>

      <style>{`
        @keyframes pulse-glow {
          0%, 100% { opacity: 0.4; }
          50% { opacity: 0.8; }
        }
      `}</style>
    </div>
  )
}
