import { motion } from 'framer-motion'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { Toggle } from '../components/ui/Toggle'
import { Slider } from '../components/ui/Slider'
import { Button } from '../components/ui/Button'
import { useState } from 'react'
import {
  Key,
  Cpu,
  Thermometer,
  Monitor,
  Bell,
  Shield,
  Palette,
  Save,
} from 'lucide-react'

export function SettingsPage() {
  const [localMode, setLocalMode] = useState(false)
  const [notifications, setNotifications] = useState(true)
  const [autoSave, setAutoSave] = useState(true)
  const [defaultTemp, setDefaultTemp] = useState(0.7)
  const [saved, setSaved] = useState(false)

  const handleSave = () => {
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="max-w-2xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="flex flex-col gap-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-text-primary mb-1">Settings</h2>
              <p className="text-sm text-text-secondary">Configure your AI Hub preferences.</p>
            </div>
            <Button icon={<Save size={16} />} onClick={handleSave}>
              {saved ? 'Saved!' : 'Save Changes'}
            </Button>
          </div>

          <Card>
            <div className="flex items-center gap-2 mb-4">
              <Cpu size={16} className="text-accent-primary" />
              <h3 className="text-sm font-medium text-text-primary">Model Configuration</h3>
            </div>
            <div className="flex flex-col gap-4">
              <Input label="API Key" type="password" placeholder="sk-..." icon={<Key size={14} />} />
              <div className="flex flex-col gap-2">
                <label className="text-sm text-text-secondary">Default Model</label>
                <select className="w-full h-9 bg-bg-elevated border border-border-default rounded-[var(--radius-md)] px-3 text-sm text-text-primary outline-none focus:border-accent-primary transition-colors">
                  <option>Claude 4.5 Sonnet</option>
                  <option>GPT-4o</option>
                  <option>Llama 3 (Local)</option>
                </select>
              </div>
              <div className="flex items-center gap-2 mb-1">
                <Thermometer size={14} className="text-text-tertiary" />
                <span className="text-sm text-text-secondary">Default Temperature</span>
              </div>
              <Slider value={defaultTemp} min={0} max={2} step={0.1} onChange={setDefaultTemp} />
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-2 mb-4">
              <Monitor size={16} className="text-accent-primary" />
              <h3 className="text-sm font-medium text-text-primary">Runtime</h3>
            </div>
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-text-primary">Local mode (Ollama)</p>
                  <p className="text-xs text-text-tertiary">Run models locally on your machine</p>
                </div>
                <Toggle checked={localMode} onChange={setLocalMode} />
              </div>
              {localMode && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="overflow-hidden"
                >
                  <Input label="Ollama Endpoint" placeholder="http://localhost:11434" />
                </motion.div>
              )}
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-2 mb-4">
              <Bell size={16} className="text-accent-primary" />
              <h3 className="text-sm font-medium text-text-primary">Preferences</h3>
            </div>
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-text-primary">Notifications</p>
                  <p className="text-xs text-text-tertiary">Agent alerts and task completions</p>
                </div>
                <Toggle checked={notifications} onChange={setNotifications} />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-text-primary">Auto-save</p>
                  <p className="text-xs text-text-tertiary">Save automations and chats automatically</p>
                </div>
                <Toggle checked={autoSave} onChange={setAutoSave} />
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-2 mb-4">
              <Shield size={16} className="text-accent-primary" />
              <h3 className="text-sm font-medium text-text-primary">API Keys</h3>
            </div>
            <div className="flex flex-col gap-4">
              <Input label="OpenAI API Key" type="password" placeholder="sk-..." icon={<Key size={14} />} />
              <Input label="Anthropic API Key" type="password" placeholder="sk-ant-..." icon={<Key size={14} />} />
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-2 mb-4">
              <Palette size={16} className="text-accent-primary" />
              <h3 className="text-sm font-medium text-text-primary">Appearance</h3>
            </div>
            <div className="flex gap-3">
              <button className="flex-1 p-4 rounded-[var(--radius-md)] border-2 border-accent-primary bg-accent-subtle flex flex-col items-center gap-2 cursor-pointer">
                <div className="w-8 h-8 rounded-[var(--radius-sm)] bg-[#0a0a0f] border border-[#2a2a38]" />
                <span className="text-xs font-medium text-text-accent">Dark</span>
              </button>
              <button className="flex-1 p-4 rounded-[var(--radius-md)] border border-border-default bg-bg-elevated flex flex-col items-center gap-2 cursor-pointer opacity-50">
                <div className="w-8 h-8 rounded-[var(--radius-sm)] bg-white border border-gray-200" />
                <span className="text-xs font-medium text-text-tertiary">Light (soon)</span>
              </button>
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  )
}
