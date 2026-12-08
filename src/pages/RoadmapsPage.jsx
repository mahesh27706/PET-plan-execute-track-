import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Map, Sparkles, Check, ChevronRight, Trash2, Loader2, Clock, Target } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { generateRoadmapSchedule } from '../lib/gemini'
import Modal from '../components/ui/Modal'
import { EmptyState, PageLoader, ConfirmDialog, ProgressBar } from '../components/ui/index'

// ─── Interactive Node Tree ────────────────────────────────────
function RoadmapTree({ schedule, completedNodes, onToggle }) {
  return (
    <div className="relative space-y-0">
      {schedule.map((day, i) => {
        const nodeId = `day-${day.day}`
        const allDone = day.tasks.every((_, ti) => completedNodes.has(`${nodeId}-task-${ti}`))
        const someDone = day.tasks.some((_, ti) => completedNodes.has(`${nodeId}-task-${ti}`))

        return (
          <div key={day.day} className="relative flex gap-4 pb-6">
            {/* Vertical line */}
            {i < schedule.length - 1 && (
              <div className="absolute left-5 top-10 bottom-0 w-0.5" style={{ background: allDone ? 'rgba(34,197,94,0.4)' : 'rgba(255,255,255,0.06)' }} />
            )}

            {/* Node dot */}
            <div className="shrink-0 relative z-10 mt-1">
              <motion.div
                animate={{ scale: allDone ? [1, 1.2, 1] : 1 }}
                className="w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300"
                style={{
                  background: allDone ? 'rgba(34,197,94,0.2)' : someDone ? 'rgba(124,92,242,0.15)' : 'rgba(255,255,255,0.04)',
                  borderColor: allDone ? '#22c55e' : someDone ? '#7c5cf2' : 'rgba(255,255,255,0.12)',
                  boxShadow: allDone ? '0 0 12px rgba(34,197,94,0.4)' : someDone ? '0 0 8px rgba(124,92,242,0.3)' : 'none',
                }}
              >
                {allDone ? (
                  <Check size={16} className="text-green-400" />
                ) : (
                  <span className="text-xs font-bold" style={{ color: someDone ? '#c4b5fd' : 'var(--text-muted)' }}>{day.day}</span>
                )}
              </motion.div>
            </div>

            {/* Day card */}
            <div className="flex-1 min-w-0">
              <div className={`glass-card p-4 transition-all duration-300 ${allDone ? 'opacity-70' : ''}`}
                style={{ borderColor: allDone ? 'rgba(34,197,94,0.2)' : undefined }}>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <h4 className={`font-semibold text-sm ${allDone ? 'line-through text-muted' : ''}`}>{day.title}</h4>
                    <div className="flex items-center gap-3 mt-1">
                      {day.estimatedHours && (
                        <span className="flex items-center gap-1 text-xs text-muted">
                          <Clock size={10} /> {day.estimatedHours}h
                        </span>
                      )}
                      {day.category && (
                        <span className="badge badge-brand text-xs">{day.category}</span>
                      )}
                    </div>
                  </div>
                  <div className="text-xs text-muted shrink-0">Day {day.day}</div>
                </div>

                <div className="space-y-2">
                  {day.tasks.map((task, ti) => {
                    const taskId = `${nodeId}-task-${ti}`
                    const done   = completedNodes.has(taskId)
                    return (
                      <label key={ti} className="flex items-start gap-2.5 cursor-pointer group">
                        <button
                          onClick={() => onToggle(taskId, done)}
                          className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-all ${done ? 'bg-green-500/20 border-green-500/50' : 'border-white/15 group-hover:border-brand-400/50'}`}
                        >
                          {done && <Check size={10} className="text-green-400" />}
                        </button>
                        <span className={`text-sm leading-tight ${done ? 'line-through text-muted' : 'text-secondary'}`}>{task}</span>
                      </label>
                    )
                  })}
                </div>

                {day.resources?.length > 0 && (
                  <div className="mt-3 pt-3 flex flex-wrap gap-1.5" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                    {day.resources.map((r, ri) => (
                      <span key={ri} className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)', color: '#93c5fd' }}>
                        📎 {r}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ─── Roadmap Card ─────────────────────────────────────────────
function RoadmapCard({ roadmap, onOpen, onDelete }) {
  const schedule = roadmap.generated_schedule || []
  return (
    <div className="glass-card-hover p-5 cursor-pointer" onClick={() => onOpen(roadmap)}>
      <div className="flex items-start justify-between mb-3">
        <h3 className="font-semibold">{roadmap.title}</h3>
        <button onClick={e => { e.stopPropagation(); onDelete(roadmap) }} className="w-7 h-7 rounded-lg flex items-center justify-center text-muted hover:text-red-400 hover:bg-red-500/10 transition-all">
          <Trash2 size={13} />
        </button>
      </div>
      <div className="flex items-center gap-4 text-xs text-muted mb-3">
        <span><Target size={10} className="inline mr-1" />{schedule.length} days</span>
        <span><Clock size={10} className="inline mr-1" />{roadmap.hours_per_day}h/day</span>
      </div>
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs">
          <span className="text-muted">Progress</span>
          <span className="font-medium gradient-text">{roadmap.progress}%</span>
        </div>
        <ProgressBar value={roadmap.progress} />
      </div>
    </div>
  )
}

// ─── Create Roadmap Form ──────────────────────────────────────
function CreateRoadmapForm({ onSave, onCancel }) {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [hours, setHours] = useState(2)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')

  const handleGenerate = async (e) => {
    e.preventDefault()
    if (!title.trim() || !content.trim()) { setError('Please fill in all fields'); return }
    setGenerating(true); setError('')
    try {
      const schedule = await generateRoadmapSchedule(content, hours)
      if (!schedule.length) throw new Error('AI returned empty schedule. Try a more detailed roadmap.')
      await onSave({ title, raw_content: content, hours_per_day: hours, generated_schedule: schedule })
    } catch (err) {
      setError(err.message || 'Generation failed. Check your Gemini API key.')
    } finally {
      setGenerating(false)
    }
  }

  return (
    <form onSubmit={handleGenerate} className="space-y-4">
      {error && <div className="rounded-xl p-3 text-sm" style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5' }}>{error}</div>}

      <div className="space-y-1.5">
        <label className="text-sm font-medium text-secondary">Roadmap Title</label>
        <input className="glass-input" required placeholder="Full Stack Dev Roadmap" value={title} onChange={e => setTitle(e.target.value)} />
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium text-secondary">Hours per day</label>
        <input className="glass-input" type="number" min="0.5" max="12" step="0.5" value={hours} onChange={e => setHours(parseFloat(e.target.value))} />
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium text-secondary">Roadmap Content</label>
        <p className="text-xs text-muted">Paste a roadmap URL, text outline, or JSON. The AI will parse and schedule it.</p>
        <textarea
          className="glass-input resize-none font-mono text-xs"
          rows={10}
          required
          placeholder={`Paste roadmap.sh content, or describe your roadmap:\n\n1. HTML & CSS basics\n2. JavaScript fundamentals\n3. React framework\n4. Node.js backend\n5. Databases (SQL & NoSQL)\n6. REST APIs\n7. Authentication & Security\n8. Deployment & CI/CD`}
          value={content}
          onChange={e => setContent(e.target.value)}
        />
      </div>

      <div className="flex gap-3 pt-2">
        <button type="submit" className="btn-primary" disabled={generating}>
          {generating ? (
            <><Loader2 size={14} className="animate-spin" /> Generating with AI...</>
          ) : (
            <><Sparkles size={14} /> Generate Schedule</>
          )}
        </button>
        <button type="button" onClick={onCancel} className="btn-secondary">Cancel</button>
      </div>
    </form>
  )
}

// ─── Main Roadmaps Page ───────────────────────────────────────
export default function RoadmapsPage() {
  const { user } = useAuth()
  const [roadmaps, setRoadmaps] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [activeRoadmap, setActiveRoadmap] = useState(null)
  const [completedNodes, setCompletedNodes] = useState(new Set())
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [nodesLoading, setNodesLoading] = useState(false)

  const fetchRoadmaps = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase.from('roadmaps').select('*').eq('user_id', user.id).order('created_at', { ascending: false })
    setRoadmaps(data || [])
    setLoading(false)
  }, [user.id])

  useEffect(() => { fetchRoadmaps() }, [fetchRoadmaps])

  const openRoadmap = async (roadmap) => {
    setActiveRoadmap(roadmap)
    setNodesLoading(true)
    const { data } = await supabase.from('roadmap_nodes').select('node_id').eq('roadmap_id', roadmap.id).eq('completed', true)
    setCompletedNodes(new Set((data || []).map(n => n.node_id)))
    setNodesLoading(false)
  }

  const handleToggleNode = async (nodeId, currentlyDone) => {
    const next = new Set(completedNodes)
    if (currentlyDone) next.delete(nodeId)
    else next.add(nodeId)
    setCompletedNodes(next)

    if (currentlyDone) {
      await supabase.from('roadmap_nodes').update({ completed: false }).eq('roadmap_id', activeRoadmap.id).eq('node_id', nodeId)
    } else {
      await supabase.from('roadmap_nodes').upsert({ roadmap_id: activeRoadmap.id, user_id: user.id, node_id: nodeId, completed: true, completed_at: new Date().toISOString() }, { onConflict: 'roadmap_id,node_id' })
    }

    // Compute overall progress
    const schedule = activeRoadmap.generated_schedule || []
    const totalTasks = schedule.reduce((acc, d) => acc + d.tasks.length, 0)
    const pct = totalTasks ? Math.round((next.size / totalTasks) * 100) : 0
    await supabase.from('roadmaps').update({ progress: pct }).eq('id', activeRoadmap.id)
    setRoadmaps(prev => prev.map(r => r.id === activeRoadmap.id ? { ...r, progress: pct } : r))
  }

  const handleCreate = async (form) => {
    await supabase.from('roadmaps').insert({ ...form, user_id: user.id, progress: 0 })
    setShowCreate(false)
    fetchRoadmaps()
  }

  const handleDelete = async () => {
    await supabase.from('roadmaps').delete().eq('id', deleteTarget.id)
    if (activeRoadmap?.id === deleteTarget.id) setActiveRoadmap(null)
    setDeleteTarget(null); fetchRoadmaps()
  }

  if (loading) return <PageLoader />

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Roadmap Manager</h1>
          <p className="text-secondary text-sm mt-1">AI-powered daily study scheduling</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn-primary">
          <Plus size={15} /> New Roadmap
        </button>
      </div>

      {roadmaps.length === 0 && !activeRoadmap ? (
        <EmptyState
          icon={Map}
          title="No roadmaps yet"
          description="Paste any learning roadmap and the AI will break it into daily study chunks tailored to your schedule."
          action={<button onClick={() => setShowCreate(true)} className="btn-primary"><Sparkles size={14} /> Create with AI</button>}
        />
      ) : (
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Roadmap list */}
          <div className="space-y-3">
            {roadmaps.map(r => (
              <RoadmapCard key={r.id} roadmap={r} onOpen={openRoadmap} onDelete={setDeleteTarget} />
            ))}
          </div>

          {/* Active roadmap tree */}
          <div className="lg:col-span-2">
            {activeRoadmap ? (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="section-title">{activeRoadmap.title}</h2>
                    <p className="text-secondary text-sm mt-0.5">{completedNodes.size} tasks completed · {activeRoadmap.progress}% done</p>
                  </div>
                  <ProgressBar value={activeRoadmap.progress} className="w-32" />
                </div>
                {nodesLoading ? (
                  <div className="flex items-center gap-3 py-8 text-secondary text-sm">
                    <Loader2 size={16} className="animate-spin" /> Loading progress...
                  </div>
                ) : (
                  <RoadmapTree schedule={activeRoadmap.generated_schedule || []} completedNodes={completedNodes} onToggle={handleToggleNode} />
                )}
              </div>
            ) : (
              <div className="flex items-center justify-center h-64 text-secondary text-sm glass-card">
                <div className="text-center">
                  <Map size={32} className="mx-auto mb-3 text-brand-400 opacity-50" />
                  Select a roadmap to view your daily schedule
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Create AI Roadmap" size="lg">
        <CreateRoadmapForm onSave={handleCreate} onCancel={() => setShowCreate(false)} />
      </Modal>

      <ConfirmDialog isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete} title="Delete Roadmap" description={`Delete "${deleteTarget?.title}"? All progress will be lost.`} confirmLabel="Delete" danger />
    </div>
  )
}
