import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Search, Filter, BarChart2, Code2, ExternalLink, Pencil, Trash2, Send, Bot } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { recommendDailyProblem, generateContent } from '../lib/gemini'
import Modal from '../components/ui/Modal'
import { Badge, EmptyState, PageLoader, ConfirmDialog } from '../components/ui/index'
import ProblemForm from '../components/problems/ProblemForm'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'

const DIFF_COLORS = { Easy: '#22c55e', Medium: '#f59e0b', Hard: '#ef4444' }
const STATUS_FILTER = ['All', 'Solved', 'Unsolved', 'Revise']
const DIFF_FILTER   = ['All', 'Easy', 'Medium', 'Hard']

// ─── Stat Ring ────────────────────────────────────────────────
function StatRing({ label, count, total, color }) {
  const pct = total ? Math.round((count / total) * 100) : 0
  const r = 28, circ = 2 * Math.PI * r
  const offset = circ - (pct / 100) * circ
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative w-20 h-20">
        <svg viewBox="0 0 70 70" className="w-full h-full -rotate-90">
          <circle cx="35" cy="35" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="7" />
          <circle cx="35" cy="35" r={r} fill="none" stroke={color} strokeWidth="7"
            strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 0.8s ease', filter: `drop-shadow(0 0 5px ${color}80)` }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-bold" style={{ color }}>{count}</span>
        </div>
      </div>
      <span className="text-xs text-muted">{label}</span>
    </div>
  )
}

export default function ProblemsPage() {
  const { user } = useAuth()
  const [problems, setProblems] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [diffFilter, setDiffFilter]   = useState('All')
  const [tab, setTab] = useState('list')
  const [aiChat, setAiChat] = useState([])
  const [aiInput, setAiInput] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [expandedRow, setExpandedRow] = useState(null)

  const fetchProblems = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase.from('coding_problems').select('*').eq('user_id', user.id).order('created_at', { ascending: false })
    setProblems(data || [])
    setLoading(false)
  }, [user.id])

  useEffect(() => { fetchProblems() }, [fetchProblems])

  const handleSave = async (form) => {
    if (editing) {
      await supabase.from('coding_problems').update({ ...form, updated_at: new Date().toISOString() }).eq('id', editing.id)
    } else {
      await supabase.from('coding_problems').insert({ ...form, user_id: user.id })
    }
    setShowForm(false)
    setEditing(null)
    fetchProblems()
  }

  const handleDelete = async () => {
    await supabase.from('coding_problems').delete().eq('id', deleteTarget.id)
    setDeleteTarget(null)
    fetchProblems()
  }

  const handleAiSend = async () => {
    if (!aiInput.trim() || aiLoading) return
    const msg = aiInput.trim()
    setAiInput('')
    setAiChat(c => [...c, { role: 'user', text: msg }])
    setAiLoading(true)
    try {
      const solvedList = problems.filter(p => p.status === 'Solved')
      const prompt = `
        You are a competitive programming coach. The user has solved these problems:
        ${solvedList.map(p => `${p.title} (${p.difficulty}, ${p.tags?.join(', ')})`).join('\n')}
        
        User request: ${msg}
        
        Provide a specific, actionable recommendation with:
        - Problem name, difficulty, platform URL
        - Why this problem fits their skill level
        - Brief hint
        Keep response under 150 words.
      `
      const resp = await generateContent(prompt)
      setAiChat(c => [...c, { role: 'ai', text: resp }])
    } catch {
      setAiChat(c => [...c, { role: 'ai', text: 'API error. Make sure your Gemini key is set in .env' }])
    } finally {
      setAiLoading(false)
    }
  }

  // Filtered problems
  const filtered = problems.filter(p => {
    const matchSearch = !search || p.title.toLowerCase().includes(search.toLowerCase()) || (p.tags || []).some(t => t.toLowerCase().includes(search.toLowerCase()))
    const matchStatus = statusFilter === 'All' || p.status === statusFilter
    const matchDiff   = diffFilter === 'All' || p.difficulty === diffFilter
    return matchSearch && matchStatus && matchDiff
  })

  // Analytics
  const total  = problems.length
  const solved = problems.filter(p => p.status === 'Solved').length
  const easy   = problems.filter(p => p.difficulty === 'Easy' && p.status === 'Solved').length
  const medium = problems.filter(p => p.difficulty === 'Medium' && p.status === 'Solved').length
  const hard   = problems.filter(p => p.difficulty === 'Hard' && p.status === 'Solved').length

  const tagCounts = {}
  problems.forEach(p => (p.tags || []).forEach(t => { tagCounts[t] = (tagCounts[t] || 0) + 1 }))
  const topicData = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, value]) => ({ name, value }))
  const PIE_COLORS = ['#7c5cf2','#5b8af5','#22d3ee','#22c55e','#f59e0b','#ef4444','#a78bfa','#f0abfc']

  if (loading) return <PageLoader />

  return (
    <div className="space-y-6 max-w-7xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Coding Problems</h1>
          <p className="text-secondary text-sm mt-1">{total} tracked · {solved} solved</p>
        </div>
        <button id="add-problem-btn" onClick={() => { setEditing(null); setShowForm(true) }} className="btn-primary">
          <Plus size={15} /> Add Problem
        </button>
      </div>

      {/* Stats Bar */}
      <div className="glass-card p-5">
        <div className="flex flex-wrap items-center gap-8">
          <div className="flex items-center gap-6">
            <StatRing label="Easy"   count={easy}   total={solved} color="#22c55e" />
            <StatRing label="Medium" count={medium} total={solved} color="#f59e0b" />
            <StatRing label="Hard"   count={hard}   total={solved} color="#ef4444" />
          </div>
          <div className="flex-1 min-w-48">
            <div className="flex justify-between text-sm mb-1.5">
              <span className="text-secondary">Total Solved</span>
              <span className="font-bold gradient-text">{solved} / {total}</span>
            </div>
            <div className="h-2 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
              <div className="h-full rounded-full transition-all duration-700" style={{ width: `${total ? (solved / total) * 100 : 0}%`, background: 'linear-gradient(90deg,#7c5cf2,#5b8af5)' }} />
            </div>
            <div className="flex gap-4 mt-3 text-xs text-muted">
              <span>🔄 Revise: {problems.filter(p => p.status === 'Revise').length}</span>
              <span>⏳ Unsolved: {problems.filter(p => p.status === 'Unsolved').length}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-xl w-fit" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
        {[['list', 'Problem List'], ['analytics', 'Analytics'], ['ai', 'AI Coach']].map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${tab === id ? 'btn-primary' : 'text-secondary hover:text-white'}`}>
            {label}
          </button>
        ))}
      </div>

      {/* Problem List Tab */}
      {tab === 'list' && (
        <div className="glass-card overflow-hidden">
          {/* Filters */}
          <div className="p-4 flex flex-wrap gap-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
            <div className="flex-1 min-w-48 relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                className="glass-input pl-9 py-2 text-sm"
                placeholder="Search problems or tags..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              {STATUS_FILTER.map(s => (
                <button key={s} onClick={() => setStatusFilter(s)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${statusFilter === s ? 'bg-brand-700 text-brand-200 border border-brand-600' : 'text-secondary hover:text-white'}`}
                  style={statusFilter !== s ? { background: 'rgba(255,255,255,0.04)', border: '1px solid transparent' } : {}}>
                  {s}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              {DIFF_FILTER.map(d => (
                <button key={d} onClick={() => setDiffFilter(d)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${diffFilter === d ? 'bg-brand-700 text-brand-200 border border-brand-600' : 'text-secondary hover:text-white'}`}
                  style={diffFilter !== d ? { background: 'rgba(255,255,255,0.04)', border: '1px solid transparent' } : {}}>
                  {d}
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState icon={Code2} title="No problems found" description="Add your first problem or adjust your filters" action={<button onClick={() => setShowForm(true)} className="btn-primary text-sm">Add Problem</button>} />
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Title</th>
                    <th>Platform</th>
                    <th>Difficulty</th>
                    <th>Status</th>
                    <th>Tags</th>
                    <th>Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p, i) => (
                    <>
                      <tr key={p.id} className="cursor-pointer" onClick={() => setExpandedRow(expandedRow === p.id ? null : p.id)}>
                        <td className="text-muted text-xs">{i + 1}</td>
                        <td>
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{p.title}</span>
                            {p.url && <a href={p.url} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()} className="text-muted hover:text-brand-400"><ExternalLink size={12} /></a>}
                          </div>
                        </td>
                        <td className="text-secondary text-sm">{p.platform}</td>
                        <td><Badge variant={p.difficulty?.toLowerCase()}>{p.difficulty}</Badge></td>
                        <td><Badge variant={p.status?.toLowerCase()}>{p.status}</Badge></td>
                        <td>
                          <div className="flex flex-wrap gap-1">
                            {(p.tags || []).slice(0, 2).map(t => <Badge key={t} variant="blue">{t}</Badge>)}
                            {p.tags?.length > 2 && <span className="text-xs text-muted">+{p.tags.length - 2}</span>}
                          </div>
                        </td>
                        <td className="text-muted text-xs">{new Date(p.created_at).toLocaleDateString()}</td>
                        <td>
                          <div className="flex gap-2" onClick={e => e.stopPropagation()}>
                            <button id={`edit-problem-${p.id}`} onClick={() => { setEditing(p); setShowForm(true) }} className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors hover:bg-white/10 text-muted hover:text-white">
                              <Pencil size={13} />
                            </button>
                            <button id={`delete-problem-${p.id}`} onClick={() => setDeleteTarget(p)} className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors hover:bg-red-500/10 text-muted hover:text-red-400">
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                      <AnimatePresence>
                        {expandedRow === p.id && (
                          <tr key={`${p.id}-detail`}>
                            <td colSpan={8} className="px-4 pb-4">
                              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                                <div className="grid grid-cols-2 gap-4 pt-2">
                                  {p.solution && (
                                    <div>
                                      <p className="text-xs text-muted mb-2 font-medium uppercase tracking-wide">Solution</p>
                                      <pre className="code-block text-xs overflow-auto max-h-48">{p.solution}</pre>
                                    </div>
                                  )}
                                  {p.notes && (
                                    <div>
                                      <p className="text-xs text-muted mb-2 font-medium uppercase tracking-wide">Notes</p>
                                      <div className="rounded-xl p-3 text-sm text-secondary" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>{p.notes}</div>
                                    </div>
                                  )}
                                </div>
                              </motion.div>
                            </td>
                          </tr>
                        )}
                      </AnimatePresence>
                    </>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Analytics Tab */}
      {tab === 'analytics' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="glass-card p-5">
            <h3 className="section-title mb-4">Topic Distribution</h3>
            {topicData.length === 0 ? (
              <EmptyState icon={BarChart2} title="No data yet" description="Add problems with tags to see analytics" />
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={topicData} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`} labelLine={false}>
                    {topicData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: 'rgba(18,18,42,0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, color: '#f0f0ff' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="glass-card p-5">
            <h3 className="section-title mb-4">Tag Breakdown</h3>
            <div className="space-y-3 overflow-y-auto max-h-72">
              {Object.entries(tagCounts).sort((a, b) => b[1] - a[1]).map(([tag, count]) => (
                <div key={tag} className="flex items-center gap-3">
                  <span className="text-sm w-36 truncate">{tag}</span>
                  <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
                    <div className="h-full rounded-full" style={{ width: `${(count / Math.max(...Object.values(tagCounts))) * 100}%`, background: 'linear-gradient(90deg,#7c5cf2,#5b8af5)' }} />
                  </div>
                  <span className="text-xs text-muted w-6 text-right">{count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* AI Coach Tab */}
      {tab === 'ai' && (
        <div className="glass-card p-5 flex flex-col h-[500px]">
          <div className="flex items-center gap-2 mb-4">
            <Bot size={16} className="text-brand-400" />
            <h3 className="section-title">AI Problem Coach</h3>
          </div>
          <div className="flex-1 overflow-y-auto space-y-3 mb-4">
            {aiChat.length === 0 && (
              <div className="text-center py-8 text-secondary text-sm">
                <Bot size={28} className="mx-auto mb-3 text-brand-400 opacity-70" />
                Ask me to recommend a problem! Try:<br />
                <span className="text-brand-300">"Recommend a Hard DP problem"</span><br />
                <span className="text-brand-300">"What graph problems should I practice?"</span>
              </div>
            )}
            {aiChat.map((m, i) => (
              <div key={i} className={`${m.role === 'ai' ? 'ai-bubble' : 'user-bubble self-end ml-8'}`}>
                {m.text}
              </div>
            ))}
            {aiLoading && (
              <div className="ai-bubble flex items-center gap-2">
                <div className="flex gap-1">{[0,1,2].map(i => <div key={i} className="w-1.5 h-1.5 rounded-full bg-brand-400 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />)}</div>
                Thinking...
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <input
              className="glass-input flex-1 text-sm"
              placeholder='e.g. "Recommend a Hard dynamic programming problem"'
              value={aiInput}
              onChange={e => setAiInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleAiSend() }}
            />
            <button onClick={handleAiSend} disabled={aiLoading} className="btn-primary px-3">
              <Send size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Modals */}
      <Modal isOpen={showForm} onClose={() => { setShowForm(false); setEditing(null) }} title={editing ? 'Edit Problem' : 'Add Problem'} size="lg">
        <ProblemForm initial={editing} onSave={handleSave} onCancel={() => { setShowForm(false); setEditing(null) }} />
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Problem"
        description={`Are you sure you want to delete "${deleteTarget?.title}"? This cannot be undone.`}
        confirmLabel="Delete"
        danger
      />
    </div>
  )
}
