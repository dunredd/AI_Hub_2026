import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Sparkles, Send, X, Bot, User, Wand2 } from 'lucide-react'

export interface AIMessage {
  role: 'user' | 'assistant'
  content: string
  action?: React.ReactNode
}

interface AIBuilderProps {
  title: string
  placeholder: string
  suggestions: string[]
  messages: AIMessage[]
  isThinking: boolean
  onSend: (message: string) => void
  onClose: () => void
  className?: string
}

function TypingDots() {
  return (
    <div className="flex items-center gap-1 px-4 py-3">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="w-1.5 h-1.5 rounded-full bg-accent-primary"
          animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1.1, 0.8] }}
          transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15 }}
        />
      ))}
    </div>
  )
}

export function AIBuilder({
  title,
  placeholder,
  suggestions,
  messages,
  isThinking,
  onSend,
  onClose,
  className = '',
}: AIBuilderProps) {
  const [input, setInput] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length, isThinking])

  const handleSend = () => {
    const text = input.trim()
    if (!text || isThinking) return
    setInput('')
    onSend(text)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <motion.div
      initial={{ x: 320, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 320, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
      className={`w-[320px] shrink-0 bg-bg-secondary border-l border-border-default flex flex-col h-full ${className}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border-subtle">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-accent-subtle flex items-center justify-center">
            <Wand2 size={14} className="text-accent-primary" />
          </div>
          <div>
            <div className="text-sm font-semibold text-text-primary">{title}</div>
            <div className="text-[10px] text-text-tertiary">Describe what you want to build</div>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-md text-text-tertiary hover:text-text-primary hover:bg-bg-hover transition-colors cursor-pointer"
        >
          <X size={15} />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center pt-4"
          >
            <div className="w-12 h-12 rounded-full bg-accent-subtle flex items-center justify-center mx-auto mb-3">
              <Sparkles size={22} className="text-accent-primary" />
            </div>
            <p className="text-sm text-text-secondary mb-1">AI Assistant</p>
            <p className="text-xs text-text-tertiary mb-5">
              Describe your automation in natural language and I'll generate the flow for you.
            </p>

            {/* Quick suggestions */}
            <div className="space-y-2 text-left">
              <p className="text-[10px] text-text-tertiary uppercase tracking-wider font-semibold mb-2">Try these</p>
              {suggestions.map((s) => (
                <button
                  key={s}
                  onClick={() => onSend(s)}
                  className="w-full text-left text-xs text-text-secondary bg-bg-elevated border border-border-default hover:border-accent-primary hover:text-text-primary hover:bg-accent-subtle rounded-md px-3 py-2 transition-all cursor-pointer"
                >
                  {s}
                </button>
              ))}
            </div>
          </motion.div>
        )}

        <AnimatePresence>
          {messages.map((msg, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className={`flex gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
            >
              <div
                className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 mt-0.5 ${
                  msg.role === 'user' ? 'bg-accent-primary' : 'bg-accent-subtle'
                }`}
              >
                {msg.role === 'user' ? (
                  <User size={14} className="text-white" />
                ) : (
                  <Bot size={14} className="text-accent-primary" />
                )}
              </div>
              <div className={`flex flex-col gap-2 max-w-[85%] ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div
                  className={`text-sm leading-relaxed px-3 py-2.5 rounded-lg ${
                    msg.role === 'user'
                      ? 'bg-accent-primary text-white rounded-tr-sm'
                      : 'bg-bg-elevated border border-border-subtle text-text-primary rounded-tl-sm'
                  }`}
                >
                  {msg.content}
                </div>
                {msg.action && (
                  <div className="w-full">{msg.action}</div>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {isThinking && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex gap-2.5"
          >
            <div className="w-7 h-7 rounded-md bg-accent-subtle flex items-center justify-center shrink-0">
              <Bot size={14} className="text-accent-primary" />
            </div>
            <div className="bg-bg-elevated border border-border-subtle rounded-lg rounded-tl-sm">
              <TypingDots />
            </div>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-3 border-t border-border-subtle">
        <div className="flex items-end gap-2 bg-bg-elevated border border-border-default rounded-lg px-3 py-2 focus-within:border-accent-primary transition-colors">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            rows={1}
            className="flex-1 bg-transparent text-sm text-text-primary placeholder:text-text-tertiary outline-none resize-none max-h-[100px] leading-relaxed"
            style={{ minHeight: '22px' }}
          />
          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={handleSend}
            disabled={!input.trim() || isThinking}
            className={`shrink-0 w-7 h-7 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
              input.trim() && !isThinking
                ? 'bg-accent-primary text-white hover:bg-accent-hover'
                : 'bg-bg-hover text-text-tertiary'
            }`}
          >
            <Send size={13} />
          </motion.button>
        </div>
        <p className="text-[10px] text-text-tertiary text-center mt-1.5">Enter to send · Shift+Enter for new line</p>
      </div>
    </motion.div>
  )
}
