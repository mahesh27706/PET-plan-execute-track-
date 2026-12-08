import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Bot, X, Send, Minimize2, Maximize2, ChevronDown } from 'lucide-react'
import { generateContentStream, buildSystemPrompt } from '../../lib/gemini'
import { useUserContext } from '../../hooks/useUserContext'

function TypingDots() {
  return (
    <div className="ai-bubble flex items-center gap-1.5 w-fit">
      {[0, 1, 2].map(i => (
        <div key={i} className="w-1.5 h-1.5 rounded-full bg-brand-400 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
      ))}
    </div>
  )
}

function MessageBubble({ msg }) {
  const isAi = msg.role === 'ai'
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex ${isAi ? 'justify-start' : 'justify-end'}`}
    >
      <div className={`max-w-[85%] ${isAi ? 'ai-bubble' : 'user-bubble'}`}>
        {/* Render markdown-ish: code blocks */}
        {msg.text.split('```').map((part, i) =>
          i % 2 === 1 ? (
            <pre key={i} className="code-block mt-2 mb-2 text-xs overflow-x-auto">{part.replace(/^\w+\n/, '')}</pre>
          ) : (
            <span key={i} className="whitespace-pre-wrap">{part}</span>
          )
        )}
      </div>
    </motion.div>
  )
}

const QUICK_PROMPTS = [
  'What should I study today?',
  'Recommend a medium DP problem',
  'Review my weak topics',
  'Help me debug some code',
]

export default function GlobalChatbot() {
  const [open, setOpen] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [messages, setMessages] = useState([{
    role: 'ai',
    text: "Hey! I'm PET, your AI study companion 🤖\n\nI know your current progress — ask me anything! What should you study today, code help, or career advice?",
  }])
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const bottomRef = useRef(null)
  const inputRef  = useRef(null)
  const { stats } = useUserContext()

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, streaming])

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 200)
  }, [open])

  const handleSend = async () => {
    if (!input.trim() || streaming) return
    const userMsg = input.trim()
    setInput('')
    setMessages(m => [...m, { role: 'user', text: userMsg }])
    setStreaming(true)

    // Add empty AI message to stream into
    setMessages(m => [...m, { role: 'ai', text: '' }])

    try {
      const systemInstruction = buildSystemPrompt(stats)
      let fullText = ''

      for await (const chunk of generateContentStream(userMsg, systemInstruction)) {
        fullText += chunk
        setMessages(m => {
          const copy = [...m]
          copy[copy.length - 1] = { role: 'ai', text: fullText }
          return copy
        })
      }
    } catch (err) {
      setMessages(m => {
        const copy = [...m]
        copy[copy.length - 1] = { role: 'ai', text: '⚠️ AI error. Check your Gemini API key in .env' }
        return copy
      })
    } finally {
      setStreaming(false)
    }
  }

  const chatH = expanded ? 'h-[70vh]' : 'h-96'
  const chatW = expanded ? 'w-[480px]' : 'w-80'

  return (
    <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-3">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className={`${chatW} ${chatH} flex flex-col glass-card overflow-hidden`}
            style={{ boxShadow: '0 16px 48px rgba(0,0,0,0.6), 0 0 0 1px rgba(124,92,242,0.2)' }}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 shrink-0"
              style={{ background: 'linear-gradient(135deg,rgba(124,92,242,0.2),rgba(91,138,245,0.1))', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#7c5cf2,#5b8af5)', boxShadow: '0 0 12px rgba(124,92,242,0.5)' }}>
                  <Bot size={15} className="text-white" />
                </div>
                <div>
                  <p className="text-sm font-semibold">PET Assistant</p>
                  <div className="flex items-center gap-1 text-xs text-green-400">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                    {streaming ? 'Thinking...' : 'Online'}
                  </div>
                </div>
              </div>
              <div className="flex gap-1.5">
                <button onClick={() => setExpanded(v => !v)} className="w-7 h-7 rounded-lg flex items-center justify-center text-muted hover:text-white hover:bg-white/10 transition-all">
                  {expanded ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
                </button>
                <button onClick={() => setOpen(false)} className="w-7 h-7 rounded-lg flex items-center justify-center text-muted hover:text-white hover:bg-white/10 transition-all">
                  <X size={13} />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
              {messages.map((msg, i) => (
                <MessageBubble key={i} msg={msg} />
              ))}
              {streaming && messages[messages.length - 1]?.text === '' && <TypingDots />}
              <div ref={bottomRef} />
            </div>

            {/* Quick prompts */}
            {messages.length <= 1 && (
              <div className="px-4 pb-2 flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map(q => (
                  <button key={q} onClick={() => { setInput(q); setTimeout(handleSend, 50) }}
                    className="text-xs px-2.5 py-1 rounded-full transition-all"
                    style={{ background: 'rgba(124,92,242,0.1)', border: '1px solid rgba(124,92,242,0.25)', color: '#c4b5fd' }}>
                    {q}
                  </button>
                ))}
              </div>
            )}

            {/* Input */}
            <div className="px-3 pb-3 pt-2 shrink-0" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
              <div className="flex gap-2 items-end">
                <textarea
                  ref={inputRef}
                  className="glass-input flex-1 text-sm resize-none py-2.5"
                  rows={1}
                  placeholder="Ask me anything..."
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() }
                  }}
                  style={{ maxHeight: 100, minHeight: 40 }}
                />
                <button
                  id="chatbot-send-btn"
                  onClick={handleSend}
                  disabled={!input.trim() || streaming}
                  className="w-9 h-9 rounded-xl flex items-center justify-center transition-all disabled:opacity-40 shrink-0"
                  style={{ background: 'linear-gradient(135deg,#7c5cf2,#5b8af5)', boxShadow: '0 4px 12px rgba(124,92,242,0.4)' }}
                >
                  <Send size={14} className="text-white" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toggle Button */}
      <motion.button
        id="chatbot-toggle-btn"
        onClick={() => setOpen(v => !v)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        animate={{ boxShadow: open ? '0 0 30px rgba(124,92,242,0.5)' : '0 0 20px rgba(124,92,242,0.3)' }}
        className="w-14 h-14 rounded-2xl flex items-center justify-center relative"
        style={{ background: 'linear-gradient(135deg,#7c5cf2,#5b8af5)' }}
      >
        <AnimatePresence mode="wait">
          {open ? (
            <motion.div key="close" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}>
              <ChevronDown size={22} className="text-white" />
            </motion.div>
          ) : (
            <motion.div key="open" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }}>
              <Bot size={22} className="text-white" />
            </motion.div>
          )}
        </AnimatePresence>
        {/* Notification pulse */}
        {!open && (
          <span className="absolute top-1 right-1 w-3 h-3 rounded-full bg-green-400 border-2"
            style={{ borderColor: 'var(--bg-primary)', animation: 'pulse 2s cubic-bezier(0.4,0,0.6,1) infinite' }}
          />
        )}
      </motion.button>
    </div>
  )
}
