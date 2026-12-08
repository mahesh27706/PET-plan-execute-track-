import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, BookOpen, Clock, AlertTriangle, Pencil, Trash2, ChevronDown, ChevronUp, Check, Calendar } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import Modal from '../components/ui/Modal'
import { EmptyState, PageLoader, ConfirmDialog, ProgressBar } from '../components/ui/index'
import CircularProgress from '../components/ui/CircularProgress'

const PLATFORMS = ['Udemy', 'Coursera', 'YouTube', 'edX', 'Pluralsight', 'Frontend Masters', 'Scrimba', 'Codecademy', 'LinkedIn Learning', 'Other']

function CourseForm({ initial, onSave, onCancel }) {
  const isCustomPlatform = initial && !PLATFORMS.includes(initial.platform)
  const [form, setForm] = useState(initial ? { ...initial, customPlatform: isCustomPlatform ? initial.platform : '', platform: isCustomPlatform ? 'Other' : initial.platform } : { title: '', platform: 'Udemy', customPlatform: '', total_modules: 0, completed_modules: 0, total_hours: '', deadline: '', description: '', url: '' })
  const [saving, setSaving] = useState(false)
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    const payload = { ...form }
    if (payload.platform === 'Other') payload.platform = payload.customPlatform || 'Other'
    delete payload.customPlatform
    await onSave(payload)
    setSaving(false)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2 space-y-1.5">
          <label className="text-sm font-medium text-secondary">Course Title *</label>
          <input className="glass-input" required placeholder="React - The Complete Guide" value={form.title} onChange={e => set('title', e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-secondary">Platform</label>
          {form.platform === 'Other' ? (
            <div className="flex gap-2">
              <input className="glass-input flex-1" autoFocus placeholder="Type platform..." value={form.customPlatform} onChange={e => set('customPlatform', e.target.value)} />
              <button type="button" onClick={() => { set('platform', 'Udemy'); set('customPlatform', '') }} className="btn-secondary px-3">×</button>
            </div>
          ) : (
            <select className="glass-input" value={form.platform} onChange={e => set('platform', e.target.value)}>
              {PLATFORMS.map(p => <option key={p}>{p}</option>)}
            </select>
          )}
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-secondary">Course URL</label>
          <input className="glass-input" placeholder="https://..." value={form.url} onChange={e => set('url', e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-secondary">Total Modules/Sections</label>
          <input className="glass-input" type="number" min="0" value={form.total_modules} onChange={e => set('total_modules', parseInt(e.target.value) || 0)} />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-secondary">Completed Modules</label>
          <input className="glass-input" type="number" min="0" max={form.total_modules} value={form.completed_modules} onChange={e => set('completed_modules', parseInt(e.target.value) || 0)} />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-secondary">Total Hours</label>
          <input className="glass-input" type="number" min="0" step="0.5" placeholder="30" value={form.total_hours} onChange={e => set('total_hours', e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-secondary">Deadline</label>
          <input className="glass-input" type="date" value={form.deadline} onChange={e => set('deadline', e.target.value)} />
        </div>
        <div className="col-span-2 space-y-1.5">
          <label className="text-sm font-medium text-secondary">Description</label>
          <textarea className="glass-input resize-none" rows={2} value={form.description} onChange={e => set('description', e.target.value)} />
        </div>
      </div>
      <div className="flex gap-3 pt-2">
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving && <div className="w-3 h-3 border border-white border-t-transparent rounded-full animate-spin" />}
          {initial ? 'Update Course' : 'Add Course'}
        </button>
        <button type="button" onClick={onCancel} className="btn-secondary">Cancel</button>
      </div>
    </form>
  )
}

function DeadlineForm({ courseId, userId, onSave, onCancel }) {
  const [form, setForm] = useState({ title: '', due_date: '' })
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    await supabase.from('course_deadlines').insert({ ...form, course_id: courseId, user_id: userId })
    onSave()
    setSaving(false)
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2 mt-2">
      <input className="glass-input flex-1 text-sm" required placeholder="Module title..." value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
      <input className="glass-input w-40 text-sm" type="date" required value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} />
      <button type="submit" className="btn-primary text-xs px-3" disabled={saving}>Add</button>
      <button type="button" onClick={onCancel} className="btn-secondary text-xs px-3">Cancel</button>
    </form>
  )
}

function CourseCard({ course, onEdit, onDelete, onUpdate, userId }) {
  const [expanded, setExpanded] = useState(false)
  const [deadlines, setDeadlines] = useState([])
  const [showDeadlineForm, setShowDeadlineForm] = useState(false)

  const pct = course.total_modules ? Math.round((course.completed_modules / course.total_modules) * 100) : 0
  const daysLeft = course.deadline ? Math.ceil((new Date(course.deadline) - new Date()) / (1000 * 60 * 60 * 24)) : null
  const isUrgent = daysLeft !== null && daysLeft <= 2

  const fetchDeadlines = async () => {
    const { data } = await supabase.from('course_deadlines').select('*').eq('course_id', course.id).order('due_date')
    setDeadlines(data || [])
  }

  useEffect(() => { if (expanded) fetchDeadlines() }, [expanded])

  const toggleDeadline = async (d) => {
    await supabase.from('course_deadlines').update({ completed: !d.completed }).eq('id', d.id)
    fetchDeadlines()
  }

  const incrementModule = async () => {
    const next = Math.min(course.completed_modules + 1, course.total_modules)
    await supabase.from('courses').update({ completed_modules: next, updated_at: new Date().toISOString() }).eq('id', course.id)
    onUpdate()
  }

  const progressColor = pct >= 80 ? '#22c55e' : pct >= 50 ? '#5b8af5' : '#7c5cf2'

  return (
    <motion.div layout className={`glass-card overflow-hidden ${isUrgent ? 'border-red-500/30' : ''}`} style={isUrgent ? { borderColor: 'rgba(239,68,68,0.3)' } : {}}>
      <div className="p-5">
        {isUrgent && (
          <div className="flex items-center gap-1.5 text-xs mb-3 text-red-400" style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', padding: '6px 10px', borderRadius: 8 }}>
            <AlertTriangle size={12} /> Deadline in {daysLeft <= 0 ? 'overdue!' : `${daysLeft} day${daysLeft !== 1 ? 's' : ''}!`}
          </div>
        )}

        <div className="flex items-start gap-4">
          <CircularProgress value={pct} size={72} stroke={6} color={progressColor} />
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-semibold leading-tight">{course.title}</h3>
                <p className="text-secondary text-xs mt-0.5">{course.platform}</p>
              </div>
              <div className="flex gap-1.5 shrink-0">
                <button onClick={() => onEdit(course)} className="w-7 h-7 rounded-lg flex items-center justify-center text-muted hover:text-white hover:bg-white/10 transition-all">
                  <Pencil size={12} />
                </button>
                <button onClick={() => onDelete(course)} className="w-7 h-7 rounded-lg flex items-center justify-center text-muted hover:text-red-400 hover:bg-red-500/10 transition-all">
                  <Trash2 size={12} />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 mt-3 text-xs text-secondary">
              <span className="flex items-center gap-1"><BookOpen size={11} /> {course.completed_modules}/{course.total_modules} modules</span>
              {course.total_hours && <span className="flex items-center gap-1"><Clock size={11} /> {course.total_hours}h</span>}
              {course.deadline && (
                <span className="flex items-center gap-1" style={{ color: isUrgent ? '#ef4444' : daysLeft <= 7 ? '#f59e0b' : 'inherit' }}>
                  <Calendar size={11} /> {new Date(course.deadline).toLocaleDateString()}
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 mt-3">
              <ProgressBar value={pct} color={progressColor} className="flex-1" />
              <button onClick={incrementModule} className="text-xs btn-secondary py-1 px-2.5 shrink-0" disabled={course.completed_modules >= course.total_modules}>
                +1 Module
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Expand deadlines */}
      <button onClick={() => setExpanded(v => !v)} className="w-full flex items-center justify-between px-5 py-2.5 text-xs text-muted hover:bg-white/03 transition-all" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
        <span>Sub-deadlines & modules</span>
        {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
            <div className="px-5 pb-4 space-y-2">
              {deadlines.map(d => (
                <div key={d.id} className="flex items-center gap-3 text-sm">
                  <button onClick={() => toggleDeadline(d)} className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-all ${d.completed ? 'bg-green-500/20 text-green-400 border-green-500/40' : 'text-muted hover:bg-white/05'}`}
                    style={{ border: `1px solid ${d.completed ? 'rgba(34,197,94,0.4)' : 'rgba(255,255,255,0.1)'}` }}>
                    {d.completed && <Check size={11} />}
                  </button>
                  <span className={d.completed ? 'line-through text-muted' : ''}>{d.title}</span>
                  <span className="ml-auto text-xs text-muted shrink-0">{new Date(d.due_date).toLocaleDateString()}</span>
                </div>
              ))}
              {showDeadlineForm ? (
                <DeadlineForm courseId={course.id} userId={userId} onSave={() => { setShowDeadlineForm(false); fetchDeadlines() }} onCancel={() => setShowDeadlineForm(false)} />
              ) : (
                <button onClick={() => setShowDeadlineForm(true)} className="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1 transition-colors mt-1">
                  <Plus size={12} /> Add sub-deadline
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export default function CoursesPage() {
  const { user } = useAuth()
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const fetchCourses = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase.from('courses').select('*').eq('user_id', user.id).order('created_at', { ascending: false })
    setCourses(data || [])
    setLoading(false)
  }, [user.id])

  useEffect(() => { fetchCourses() }, [fetchCourses])

  const handleSave = async (form) => {
    const payload = { ...form, total_modules: Number(form.total_modules), completed_modules: Number(form.completed_modules), total_hours: form.total_hours ? Number(form.total_hours) : null, deadline: form.deadline || null }
    if (editing) {
      await supabase.from('courses').update({ ...payload, updated_at: new Date().toISOString() }).eq('id', editing.id)
    } else {
      await supabase.from('courses').insert({ ...payload, user_id: user.id })
    }
    setShowForm(false); setEditing(null); fetchCourses()
  }

  const handleDelete = async () => {
    await supabase.from('courses').delete().eq('id', deleteTarget.id)
    setDeleteTarget(null); fetchCourses()
  }

  if (loading) return <PageLoader />

  const totalProgress = courses.length ? Math.round(courses.reduce((acc, c) => acc + (c.total_modules ? (c.completed_modules / c.total_modules) * 100 : 0), 0) / courses.length) : 0

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Course Tracker</h1>
          <p className="text-secondary text-sm mt-1">{courses.length} courses · {totalProgress}% average progress</p>
        </div>
        <button onClick={() => { setEditing(null); setShowForm(true) }} className="btn-primary">
          <Plus size={15} /> Add Course
        </button>
      </div>

      {courses.length === 0 ? (
        <EmptyState icon={BookOpen} title="No courses yet" description="Track your learning journey by adding courses from Udemy, Coursera, YouTube, and more." action={<button onClick={() => setShowForm(true)} className="btn-primary">Add Your First Course</button>} />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {courses.map(c => (
            <CourseCard key={c.id} course={c} userId={user.id} onEdit={c => { setEditing(c); setShowForm(true) }} onDelete={setDeleteTarget} onUpdate={fetchCourses} />
          ))}
        </div>
      )}

      <Modal isOpen={showForm} onClose={() => { setShowForm(false); setEditing(null) }} title={editing ? 'Edit Course' : 'Add Course'} size="lg">
        <CourseForm initial={editing} onSave={handleSave} onCancel={() => { setShowForm(false); setEditing(null) }} />
      </Modal>

      <ConfirmDialog isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete} title="Delete Course" description={`Delete "${deleteTarget?.title}"? All sub-deadlines will also be removed.`} confirmLabel="Delete" danger />
    </div>
  )
}
