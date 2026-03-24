import { useState, useRef, useEffect, useCallback, type KeyboardEvent } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus,
  Search,
  Send,
  Paperclip,
  Bot,
  User,
  Globe,
  Database,
  ChevronDown,
  Zap,
  Wifi,
  HardDrive,
  MessageSquare,
  Trash2,
  Settings2,
  Sparkles,
} from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Toggle } from '../components/ui/Toggle'
import { Slider } from '../components/ui/Slider'

// ─── Types ───────────────────────────────────────────────────────────────────

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

interface Conversation {
  id: string
  title: string
  date: string
  preview: string
  messages: Message[]
}

// ─── Mock Data ───────────────────────────────────────────────────────────────

const AI_RESPONSES = [
  "Based on my analysis of the dataset, I can see a clear upward trend in Q3 metrics. The correlation coefficient between user engagement and revenue is approximately 0.87, which suggests a strong positive relationship. Would you like me to generate a detailed regression report?",
  "Here's a Python snippet that should solve your problem:\n\n```python\nimport pandas as pd\n\ndf = pd.read_csv('data.csv')\nresult = df.groupby('category').agg(\n    total=('amount', 'sum'),\n    avg=('amount', 'mean')\n).sort_values('total', ascending=False)\nprint(result)\n```\n\nThis groups by category and calculates both sum and mean. Let me know if you need any modifications.",
  "That's a great question! The key difference between transformers and RNNs lies in how they handle sequential data. Transformers use self-attention mechanisms to process all positions simultaneously, while RNNs process tokens sequentially. This parallelization is what makes transformers significantly faster to train on modern GPU hardware.",
  "I've reviewed your SQL query and found a potential performance bottleneck. The nested subquery on line 12 is causing a full table scan. I'd recommend creating an index on the `created_at` column and rewriting it as a JOIN instead. This should reduce query time from ~4.2s to under 200ms.",
  "Looking at your React component, I notice you're creating a new object reference on every render inside the `useMemo` dependency array. This is causing unnecessary re-renders of child components. Wrap the configuration object in its own `useMemo` or move it outside the component if it's static.",
  "The experiment results are promising! Your fine-tuned model achieved 94.2% accuracy on the validation set, which is a 3.8% improvement over the baseline. The confusion matrix shows the model still struggles with classes 4 and 7 -- you might want to augment training data for those categories.",
  "I can help you set up a CI/CD pipeline for that. For a Next.js app deployed on Vercel, I'd recommend:\n\n1. GitHub Actions for running tests on PR\n2. Automated preview deployments per branch\n3. Lighthouse CI for performance regression checks\n4. Database migrations via a pre-deploy hook\n\nWant me to generate the workflow YAML files?",
  "After analyzing the API logs, the 502 errors correlate with spikes in memory usage on the worker nodes. The root cause appears to be unbounded pagination in the `/api/reports` endpoint -- when users request large date ranges, it tries to load all records into memory. Implementing cursor-based pagination should resolve this.",
]

const makeId = () => Math.random().toString(36).substring(2, 10)

const now = new Date()
const ago = (h: number, m = 0) => new Date(now.getTime() - h * 3600000 - m * 60000)

const INITIAL_CONVERSATIONS: Conversation[] = [
  {
    id: 'conv-1',
    title: 'Data pipeline optimization',
    date: 'Today',
    preview: 'Help me optimize the ETL pipeline for better throughput...',
    messages: [
      {
        id: 'm1',
        role: 'user',
        content: 'Can you help me optimize my data pipeline? It currently takes 45 minutes to process 2GB of CSV files.',
        timestamp: ago(1, 30),
      },
      {
        id: 'm2',
        role: 'assistant',
        content: "Absolutely! There are several strategies we can use to speed up your ETL pipeline. First, let's identify the bottleneck. Are you reading files sequentially or in parallel? For 2GB of CSVs, I'd recommend:\n\n1. **Parallel file reading** with a thread pool\n2. **Chunked processing** using pandas with `chunksize` parameter\n3. **Arrow/Parquet conversion** for intermediate storage\n4. **Connection pooling** for database writes\n\nWhat's your current tech stack for this pipeline?",
        timestamp: ago(1, 28),
      },
      {
        id: 'm3',
        role: 'user',
        content: 'We use Python with pandas and PostgreSQL. The main bottleneck seems to be the database inserts.',
        timestamp: ago(1, 15),
      },
      {
        id: 'm4',
        role: 'assistant',
        content: "That's a common bottleneck! For PostgreSQL bulk inserts, here are the most impactful optimizations:\n\n```python\n# Use COPY instead of INSERT\nfrom io import StringIO\n\nbuffer = StringIO()\ndf.to_csv(buffer, index=False, header=False)\nbuffer.seek(0)\n\nwith conn.cursor() as cur:\n    cur.copy_expert(\n        \"COPY my_table FROM STDIN WITH CSV\",\n        buffer\n    )\nconn.commit()\n```\n\nThis alone can give you a **10-50x speedup** over row-by-row inserts. You should also:\n- Disable indexes during bulk load, rebuild after\n- Increase `work_mem` and `maintenance_work_mem` temporarily\n- Use `UNLOGGED` tables if you can afford it during load\n\nWant me to write a complete optimized pipeline script?",
        timestamp: ago(1, 12),
      },
    ],
  },
  {
    id: 'conv-2',
    title: 'React performance debugging',
    date: 'Today',
    preview: 'My React app re-renders too often, need help profiling...',
    messages: [
      {
        id: 'm5',
        role: 'user',
        content: 'My React app feels sluggish. Components re-render on every keystroke.',
        timestamp: ago(3),
      },
      {
        id: 'm6',
        role: 'assistant',
        content: "Let's debug this step by step. The most common causes of excessive re-renders are:\n\n1. State being lifted too high in the tree\n2. Missing `memo()` on expensive child components\n3. Creating new object/array references in render\n\nCan you share the component that's re-rendering?",
        timestamp: ago(2, 58),
      },
    ],
  },
  {
    id: 'conv-3',
    title: 'ML model comparison',
    date: 'Yesterday',
    preview: 'Compare transformer architectures for text classification...',
    messages: [],
  },
  {
    id: 'conv-4',
    title: 'API rate limiting strategy',
    date: 'Yesterday',
    preview: 'Best practices for implementing rate limiting in Express...',
    messages: [],
  },
  {
    id: 'conv-5',
    title: 'Database schema design',
    date: 'Mar 21',
    preview: 'Help design a schema for a multi-tenant SaaS platform...',
    messages: [],
  },
  {
    id: 'conv-6',
    title: 'Docker compose setup',
    date: 'Mar 20',
    preview: 'Setting up a dev environment with Docker Compose for...',
    messages: [],
  },
]

const MODELS = ['Claude 4.5 Sonnet', 'GPT-4o', 'Llama 3 Local'] as const
const DATABASES = ['PostgreSQL - Production', 'MySQL - Analytics', 'MongoDB - Logs', 'SQLite - Local'] as const

// ─── Typing Indicator ────────────────────────────────────────────────────────

function TypingIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -5 }}
      className="flex items-start gap-3 px-6"
    >
      <div className="w-8 h-8 rounded-[var(--radius-md)] bg-accent-subtle flex items-center justify-center shrink-0 mt-0.5">
        <Bot size={16} className="text-accent-primary" />
      </div>
      <div className="bg-bg-elevated border border-border-subtle rounded-[var(--radius-lg)] rounded-tl-[var(--radius-sm)] px-4 py-3 flex items-center gap-1.5">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="w-2 h-2 bg-text-tertiary rounded-full"
            animate={{ y: [0, -6, 0] }}
            transition={{
              duration: 0.6,
              repeat: Infinity,
              delay: i * 0.15,
              ease: 'easeInOut',
            }}
          />
        ))}
      </div>
    </motion.div>
  )
}

// ─── Message Bubble ──────────────────────────────────────────────────────────

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === 'user'
  const time = message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className={`flex items-start gap-3 px-6 ${isUser ? 'flex-row-reverse' : ''}`}
    >
      {/* Avatar */}
      <div
        className={`w-8 h-8 rounded-[var(--radius-md)] flex items-center justify-center shrink-0 mt-0.5 ${
          isUser ? 'bg-accent-primary' : 'bg-accent-subtle'
        }`}
      >
        {isUser ? (
          <User size={16} className="text-white" />
        ) : (
          <Bot size={16} className="text-accent-primary" />
        )}
      </div>

      {/* Bubble */}
      <div className={`max-w-[75%] flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
        <div
          className={`px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
            isUser
              ? 'bg-accent-primary text-white rounded-[var(--radius-lg)] rounded-tr-[var(--radius-sm)]'
              : 'bg-bg-elevated border border-border-subtle text-text-primary rounded-[var(--radius-lg)] rounded-tl-[var(--radius-sm)]'
          }`}
        >
          {message.content}
        </div>
        <span className="text-[10px] text-text-tertiary mt-1 px-1">{time}</span>
      </div>
    </motion.div>
  )
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export function ChatPage() {
  // Conversation state
  const [conversations, setConversations] = useState<Conversation[]>(INITIAL_CONVERSATIONS)
  const [activeConvId, setActiveConvId] = useState('conv-1')
  const [searchQuery, setSearchQuery] = useState('')

  // Input state
  const [inputValue, setInputValue] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Config state
  const [temperature, setTemperature] = useState(0.7)
  const [selectedModel, setSelectedModel] = useState<string>(MODELS[0])
  const [internetAccess, setInternetAccess] = useState(true)
  const [dbConnection, setDbConnection] = useState(false)
  const [selectedDb, setSelectedDb] = useState<string>(DATABASES[0])
  const [modelDropdownOpen, setModelDropdownOpen] = useState(false)

  const activeConversation = conversations.find((c) => c.id === activeConvId)
  const messages = activeConversation?.messages ?? []

  const filteredConversations = conversations.filter(
    (c) =>
      c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.preview.toLowerCase().includes(searchQuery.toLowerCase())
  )

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length, isTyping])

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 160) + 'px'
    }
  }, [inputValue])

  // Send message
  const sendMessage = useCallback(() => {
    const text = inputValue.trim()
    if (!text || isTyping) return

    const userMsg: Message = {
      id: makeId(),
      role: 'user',
      content: text,
      timestamp: new Date(),
    }

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConvId
          ? { ...c, messages: [...c.messages, userMsg], preview: text.slice(0, 60) + '...' }
          : c
      )
    )
    setInputValue('')
    setIsTyping(true)

    // Simulate AI response
    const delay = 1200 + Math.random() * 1200
    setTimeout(() => {
      const aiMsg: Message = {
        id: makeId(),
        role: 'assistant',
        content: AI_RESPONSES[Math.floor(Math.random() * AI_RESPONSES.length)],
        timestamp: new Date(),
      }
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConvId ? { ...c, messages: [...c.messages, aiMsg] } : c
        )
      )
      setIsTyping(false)
    }, delay)
  }, [inputValue, isTyping, activeConvId])

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  // New chat
  const createNewChat = () => {
    const newConv: Conversation = {
      id: makeId(),
      title: 'New conversation',
      date: 'Today',
      preview: 'Start typing to begin...',
      messages: [],
    }
    setConversations((prev) => [newConv, ...prev])
    setActiveConvId(newConv.id)
  }

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="h-full flex overflow-hidden">
      {/* ── LEFT SIDEBAR ── */}
      <div className="w-[240px] shrink-0 bg-bg-secondary border-r border-border-subtle flex flex-col">
        {/* New Chat Button */}
        <div className="p-3">
          <Button
            icon={<Plus size={16} />}
            className="w-full"
            onClick={createNewChat}
          >
            New Chat
          </Button>
        </div>

        {/* Search */}
        <div className="px-3 pb-3">
          <Input
            placeholder="Search conversations..."
            icon={<Search size={14} />}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto px-1.5 pb-3">
          <AnimatePresence>
            {filteredConversations.map((conv) => {
              const isActive = conv.id === activeConvId
              return (
                <motion.button
                  key={conv.id}
                  layout
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  onClick={() => setActiveConvId(conv.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-[var(--radius-md)] mb-0.5 transition-colors cursor-pointer group ${
                    isActive
                      ? 'bg-accent-subtle border border-border-accent'
                      : 'hover:bg-bg-hover border border-transparent'
                  }`}
                >
                  <div className="flex items-center justify-between mb-0.5">
                    <span
                      className={`text-sm font-medium truncate ${
                        isActive ? 'text-text-accent' : 'text-text-primary'
                      }`}
                    >
                      {conv.title}
                    </span>
                    <span className="text-[10px] text-text-tertiary shrink-0 ml-2">
                      {conv.date}
                    </span>
                  </div>
                  <p className="text-xs text-text-tertiary truncate">{conv.preview}</p>
                </motion.button>
              )
            })}
          </AnimatePresence>
        </div>
      </div>

      {/* ── CENTER CHAT AREA ── */}
      <div className="flex-1 flex flex-col min-w-0 bg-bg-primary">
        {/* Header */}
        <div className="h-13 shrink-0 border-b border-border-subtle flex items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <MessageSquare size={18} className="text-text-tertiary" />
            <h2 className="text-sm font-semibold text-text-primary truncate">
              {activeConversation?.title ?? 'Select a conversation'}
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-text-tertiary bg-bg-elevated px-2.5 py-1 rounded-full">
              {selectedModel}
            </span>
            <span className="text-[11px] text-text-tertiary bg-bg-elevated px-2.5 py-1 rounded-full">
              {messages.length} messages
            </span>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto py-6 space-y-5">
          {messages.length === 0 && !isTyping && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center justify-center h-full gap-3 text-center px-4"
            >
              <div className="w-14 h-14 rounded-[var(--radius-xl)] bg-accent-subtle flex items-center justify-center">
                <Sparkles size={26} className="text-accent-primary" />
              </div>
              <h3 className="text-lg font-semibold text-text-primary">How can I help you?</h3>
              <p className="text-sm text-text-secondary max-w-md">
                Ask me anything about data analysis, coding, debugging, architecture, or general knowledge.
              </p>
            </motion.div>
          )}

          <AnimatePresence>
            {messages.map((msg) => (
              <MessageBubble key={msg.id} message={msg} />
            ))}
          </AnimatePresence>

          <AnimatePresence>{isTyping && <TypingIndicator />}</AnimatePresence>

          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="shrink-0 border-t border-border-subtle p-4">
          <div className="flex items-end gap-3 bg-bg-secondary border border-border-default rounded-[var(--radius-lg)] px-4 py-3 focus-within:border-accent-primary transition-colors">
            {/* Attach */}
            <button className="text-text-tertiary hover:text-text-secondary transition-colors shrink-0 mb-0.5 cursor-pointer">
              <Paperclip size={18} />
            </button>

            {/* Textarea */}
            <textarea
              ref={textareaRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type your message... (Shift+Enter for new line)"
              rows={1}
              className="flex-1 bg-transparent text-sm text-text-primary placeholder:text-text-tertiary outline-none resize-none max-h-[160px] leading-relaxed"
            />

            {/* Send */}
            <motion.button
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.95 }}
              onClick={sendMessage}
              disabled={!inputValue.trim() || isTyping}
              className={`shrink-0 w-8 h-8 rounded-[var(--radius-md)] flex items-center justify-center transition-colors cursor-pointer ${
                inputValue.trim() && !isTyping
                  ? 'bg-accent-primary text-white hover:bg-accent-hover'
                  : 'bg-bg-elevated text-text-tertiary'
              }`}
            >
              <Send size={16} />
            </motion.button>
          </div>
          <p className="text-[10px] text-text-tertiary text-center mt-2">
            AI responses are simulated for demo purposes
          </p>
        </div>
      </div>

      {/* ── RIGHT SIDEBAR - CONFIG ── */}
      <div className="w-[260px] shrink-0 bg-bg-secondary border-l border-border-subtle flex flex-col overflow-y-auto">
        {/* Header */}
        <div className="h-13 shrink-0 border-b border-border-subtle flex items-center gap-2 px-4">
          <Settings2 size={16} className="text-text-tertiary" />
          <span className="text-sm font-semibold text-text-primary">Configuration</span>
        </div>

        <div className="p-4 space-y-6">
          {/* Model Selector */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-text-secondary uppercase tracking-wider">
              Model
            </label>
            <div className="relative">
              <button
                onClick={() => setModelDropdownOpen(!modelDropdownOpen)}
                className="w-full flex items-center justify-between h-9 px-3 bg-bg-elevated border border-border-default rounded-[var(--radius-md)] text-sm text-text-primary hover:border-border-accent transition-colors cursor-pointer"
              >
                <span className="truncate">{selectedModel}</span>
                <ChevronDown
                  size={14}
                  className={`text-text-tertiary transition-transform ${
                    modelDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              <AnimatePresence>
                {modelDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.15 }}
                    className="absolute top-full left-0 right-0 mt-1 bg-bg-elevated border border-border-default rounded-[var(--radius-md)] overflow-hidden z-20 shadow-lg"
                  >
                    {MODELS.map((model) => (
                      <button
                        key={model}
                        onClick={() => {
                          setSelectedModel(model)
                          setModelDropdownOpen(false)
                        }}
                        className={`w-full text-left px-3 py-2 text-sm transition-colors cursor-pointer ${
                          model === selectedModel
                            ? 'text-text-accent bg-accent-subtle'
                            : 'text-text-primary hover:bg-bg-hover'
                        }`}
                      >
                        {model}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Temperature */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-text-secondary uppercase tracking-wider">
              Temperature
            </label>
            <Slider
              value={temperature}
              min={0}
              max={2}
              step={0.1}
              onChange={setTemperature}
              label="Creativity"
            />
          </div>

          {/* Divider */}
          <div className="border-t border-border-subtle" />

          {/* Connections */}
          <div className="space-y-4">
            <label className="text-xs font-medium text-text-secondary uppercase tracking-wider">
              Connections
            </label>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Globe size={14} className="text-info" />
                <span className="text-sm text-text-primary">Internet access</span>
              </div>
              <Toggle checked={internetAccess} onChange={setInternetAccess} />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Database size={14} className="text-warning" />
                  <span className="text-sm text-text-primary">Database</span>
                </div>
                <Toggle checked={dbConnection} onChange={setDbConnection} />
              </div>

              {/* Database selector */}
              <AnimatePresence>
                {dbConnection && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <select
                      value={selectedDb}
                      onChange={(e) => setSelectedDb(e.target.value)}
                      className="w-full h-9 px-3 bg-bg-elevated border border-border-default rounded-[var(--radius-md)] text-sm text-text-primary outline-none focus:border-accent-primary transition-colors cursor-pointer appearance-none"
                      style={{
                        backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b6b80' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`,
                        backgroundPosition: 'right 0.5rem center',
                        backgroundRepeat: 'no-repeat',
                        backgroundSize: '1.25rem',
                      }}
                    >
                      {DATABASES.map((db) => (
                        <option key={db} value={db}>
                          {db}
                        </option>
                      ))}
                    </select>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Divider */}
          <div className="border-t border-border-subtle" />

          {/* Active Connections */}
          <div className="space-y-3">
            <label className="text-xs font-medium text-text-secondary uppercase tracking-wider">
              Active connections
            </label>
            <div className="flex flex-wrap gap-2">
              <motion.span
                layout
                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-accent-subtle text-text-accent text-[11px] font-medium rounded-full"
              >
                <Zap size={10} />
                {selectedModel.split(' ')[0]}
              </motion.span>

              {internetAccess && (
                <motion.span
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-info/15 text-info text-[11px] font-medium rounded-full"
                >
                  <Wifi size={10} />
                  Internet
                </motion.span>
              )}

              {dbConnection && (
                <motion.span
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-warning/15 text-warning text-[11px] font-medium rounded-full"
                >
                  <HardDrive size={10} />
                  {selectedDb.split(' - ')[0]}
                </motion.span>
              )}
            </div>
          </div>

          {/* Divider */}
          <div className="border-t border-border-subtle" />

          {/* Clear Chat */}
          <Button
            variant="ghost"
            size="sm"
            icon={<Trash2 size={14} />}
            className="w-full text-error hover:text-error"
            onClick={() =>
              setConversations((prev) =>
                prev.map((c) => (c.id === activeConvId ? { ...c, messages: [] } : c))
              )
            }
          >
            Clear conversation
          </Button>
        </div>
      </div>
    </div>
  )
}
