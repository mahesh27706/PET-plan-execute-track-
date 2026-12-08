import { useState, useEffect, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, Plus, Github, ExternalLink, Pencil, Trash2, GripVertical } from 'lucide-react'
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy, useSortable, arrayMove } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { PageLoader, ConfirmDialog } from '../components/ui/index'
import Modal from '../components/ui/Modal'

const COLUMNS = ['Todo', 'In Progress', 'Done']
const COL_COLORS = { 'Todo': '#5b8af5', 'In Progress': '#f59e0b', 'Done': '#22c55e' }

// ─── Sortable Task Card ───────────────────────────────────────
function TaskCard({ task, onEdit, onDelete }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id })
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 }

  return (
    <div ref={setNodeRef} style={style} className="glass-card p-3 group">
      <div className="flex items-start gap-2">
        <div {...attributes} {...listeners} className="mt-0.5 cursor-grab active:cursor-grabbing text-muted hover:text-secondary transition-colors">
          <GripVertical size={13} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium leading-tight">{task.title}</p>
          {task.notes && <p className="text-xs text-muted mt-1 line-clamp-2">{task.notes}</p>}
          {task.priority && (
            <span className="inline-block mt-1.5 text-xs px-1.5 py-0.5 rounded-full"
              style={{ background: task.priority === 'High' ? 'rgba(239,68,68,0.15)' : task.priority === 'Medium' ? 'rgba(245,158,11,0.15)' : 'rgba(107,114,128,0.15)', color: task.priority === 'High' ? '#fca5a5' : task.priority === 'Medium' ? '#fcd34d' : '#9ca3af' }}>
              {task.priority}
            </span>
          )}
        </div>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={() => onEdit(task)} className="w-6 h-6 rounded flex items-center justify-center text-muted hover:text-white hover:bg-white/10 transition-all"><Pencil size={11} /></button>
          <button onClick={() => onDelete(task)} className="w-6 h-6 rounded flex items-center justify-center text-muted hover:text-red-400 hover:bg-red-500/10 transition-all"><Trash2 size={11} /></button>
        </div>
      </div>
    </div>
  )
}

// ─── Kanban Column ────────────────────────────────────────────
function KanbanColumn({ status, tasks, onAddTask, onEdit, onDelete }) {
  const color = COL_COLORS[status]
  const items = tasks.filter(t => t.status === status)

  return (
    <div className="kanban-col flex-1 min-w-64">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full" style={{ background: color }} />
          <span className="text-sm font-semibold">{status}</span>
          <span className="text-xs text-muted bg-white/05 px-1.5 py-0.5 rounded-full">{items.length}</span>
        </div>
        <button onClick={() => onAddTask(status)} className="w-6 h-6 rounded-lg flex items-center justify-center text-muted hover:text-white hover:bg-white/10 transition-all">
          <Plus size={13} />
        </button>
      </div>
      <SortableContext items={items.map(t => t.id)} strategy={verticalListSortingStrategy}>
        <div className="space-y-2 min-h-12">
          {items.map(t => <TaskCard key={t.id} task={t} onEdit={onEdit} onDelete={onDelete} />)}
        </div>
      </SortableContext>
    </div>
  )
}

// ─── Rich Text Editor ─────────────────────────────────────────
function RichEditor({ content, onChange }) {
  const editor = useEditor({
    extensions: [StarterKit],
    content,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
    editorProps: { attributes: { class: 'ProseMirror focus:outline-none min-h-32' } },
  })

  return (
    <div className="rounded-xl overflow-hidden" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
      {/* Toolbar */}
      <div className="flex items-center gap-1 px-3 py-2 flex-wrap" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        {[
          ['Bold', () => editor?.chain().focus().toggleBold().run(), editor?.isActive('bold')],
          ['Italic', () => editor?.chain().focus().toggleItalic().run(), editor?.isActive('italic')],
          ['Code', () => editor?.chain().focus().toggleCode().run(), editor?.isActive('code')],
          ['H2', () => editor?.chain().focus().toggleHeading({ level: 2 }).run(), editor?.isActive('heading', { level: 2 })],
          ['UL', () => editor?.chain().focus().toggleBulletList().run(), editor?.isActive('bulletList')],
          ['OL', () => editor?.chain().focus().toggleOrderedList().run(), editor?.isActive('orderedList')],
        ].map(([label, action, active]) => (
          <button key={label} onMouseDown={e => { e.preventDefault(); action() }}
            className={`px-2 py-0.5 rounded text-xs font-medium transition-all ${active ? 'bg-brand-700/40 text-brand-200' : 'text-muted hover:text-white hover:bg-white/08'}`}>
            {label}
          </button>
        ))}
      </div>
      <div className="px-4 py-3">
        <EditorContent editor={editor} />
      </div>
    </div>
  )
}

// ─── Task Form Modal ──────────────────────────────────────────
function TaskForm({ initial, defaultStatus, onSave, onCancel }) {
  const [form, setForm] = useState(initial || { title: '', status: defaultStatus || 'Todo', notes: '', priority: 'Medium' })
  const [saving, setSaving] = useState(false)
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async (e) => {
    e.preventDefault(); setSaving(true)
    await onSave(form); setSaving(false)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <label className="text-sm font-medium text-secondary">Task Title *</label>
        <input className="glass-input" required placeholder="Task description..." value={form.title} onChange={e => set('title', e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-secondary">Status</label>
          <select className="glass-input" value={form.status} onChange={e => set('status', e.target.value)}>
            {COLUMNS.map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-secondary">Priority</label>
          <select className="glass-input" value={form.priority} onChange={e => set('priority', e.target.value)}>
            {['Low', 'Medium', 'High'].map(p => <option key={p}>{p}</option>)}
          </select>
        </div>
      </div>
      <div className="space-y-1.5">
        <label className="text-sm font-medium text-secondary">Notes</label>
        <textarea className="glass-input resize-none" rows={3} value={form.notes} onChange={e => set('notes', e.target.value)} />
      </div>
      <div className="flex gap-3">
        <button type="submit" className="btn-primary" disabled={saving}>{initial ? 'Update' : 'Add Task'}</button>
        <button type="button" onClick={onCancel} className="btn-secondary">Cancel</button>
      </div>
    </form>
  )
}

// ─── Project Detail Page ──────────────────────────────────────
export default function ProjectDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const [project, setProject] = useState(null)
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [taskModal, setTaskModal] = useState(null) // { defaultStatus } | task object
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [notes, setNotes] = useState('')
  const [notesSaving, setNotesSaving] = useState(false)

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  const fetch = useCallback(async () => {
    setLoading(true)
    const [{ data: proj }, { data: taskData }] = await Promise.all([
      supabase.from('projects').select('*').eq('id', id).single(),
      supabase.from('project_tasks').select('*').eq('project_id', id).order('position'),
    ])
    setProject(proj)
    setNotes(proj?.notes || '')
    setTasks(taskData || [])
    setLoading(false)
  }, [id])

  useEffect(() => { fetch() }, [fetch])

  const handleSaveTask = async (form) => {
    if (form.id) {
      await supabase.from('project_tasks').update({ ...form, updated_at: new Date().toISOString() }).eq('id', form.id)
    } else {
      await supabase.from('project_tasks').insert({ ...form, project_id: id, user_id: user.id })
    }
    setTaskModal(null); fetch()
  }

  const handleDeleteTask = async () => {
    await supabase.from('project_tasks').delete().eq('id', deleteTarget.id)
    setDeleteTarget(null); fetch()
  }

  const handleDragEnd = async ({ active, over }) => {
    if (!over || active.id === over.id) return
    const oldIdx = tasks.findIndex(t => t.id === active.id)
    const newIdx = tasks.findIndex(t => t.id === over.id)
    const activeTask = tasks[oldIdx]
    const overTask   = tasks[newIdx]

    // Move to different column
    if (activeTask.status !== overTask.status) {
      await supabase.from('project_tasks').update({ status: overTask.status }).eq('id', active.id)
    }
    const reordered = arrayMove(tasks, oldIdx, newIdx)
    setTasks(reordered)
    // Update positions
    await Promise.all(reordered.map((t, i) => supabase.from('project_tasks').update({ position: i }).eq('id', t.id)))
    fetch()
  }

  const saveNotes = async () => {
    setNotesSaving(true)
    await supabase.from('projects').update({ notes, updated_at: new Date().toISOString() }).eq('id', id)
    setNotesSaving(false)
  }

  // Auto-save notes
  useEffect(() => {
    if (!project) return
    const timer = setTimeout(() => { if (notes !== project.notes) saveNotes() }, 1500)
    return () => clearTimeout(timer)
  }, [notes])

  // Compute progress from tasks
  useEffect(() => {
    if (tasks.length === 0) return
    const done = tasks.filter(t => t.status === 'Done').length
    const pct  = Math.round((done / tasks.length) * 100)
    if (project && pct !== project.progress) {
      supabase.from('projects').update({ progress: pct }).eq('id', id)
    }
  }, [tasks])

  if (loading) return <PageLoader />
  if (!project) return <div className="text-center py-16 text-secondary">Project not found</div>

  const done = tasks.filter(t => t.status === 'Done').length

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header */}
      <div className="flex items-start gap-4">
        <Link to="/projects" className="w-9 h-9 rounded-xl flex items-center justify-center transition-all hover:bg-white/10 text-muted hover:text-white mt-0.5">
          <ArrowLeft size={17} />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="page-title">{project.title}</h1>
            <span className="badge badge-brand">{project.status}</span>
          </div>
          {project.description && <p className="text-secondary text-sm mt-1">{project.description}</p>}
          <div className="flex flex-wrap items-center gap-3 mt-2 text-sm">
            {project.repo_url && <a href={project.repo_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-muted hover:text-brand-400 transition-colors"><Github size={13} /> Repository</a>}
            {project.live_url && <a href={project.live_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-muted hover:text-brand-400 transition-colors"><ExternalLink size={13} /> Live</a>}
            <span className="text-muted">{done}/{tasks.length} tasks done</span>
          </div>
        </div>
      </div>

      {/* Kanban */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="section-title">Task Board</h2>
          <button onClick={() => setTaskModal({ defaultStatus: 'Todo' })} className="btn-primary text-sm">
            <Plus size={14} /> Add Task
          </button>
        </div>

        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <div className="flex gap-4 overflow-x-auto pb-2">
            {COLUMNS.map(col => (
              <KanbanColumn key={col} status={col} tasks={tasks} onAddTask={(s) => setTaskModal({ defaultStatus: s })} onEdit={(t) => setTaskModal(t)} onDelete={setDeleteTarget} />
            ))}
          </div>
        </DndContext>
      </div>

      {/* Notes */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="section-title">Project Notes</h2>
          {notesSaving && <span className="text-xs text-muted animate-pulse">Saving...</span>}
        </div>
        <RichEditor content={notes} onChange={setNotes} />
      </div>

      {/* Task Modal */}
      <Modal
        isOpen={!!taskModal}
        onClose={() => setTaskModal(null)}
        title={taskModal?.id ? 'Edit Task' : 'Add Task'}
        size="md"
      >
        <TaskForm
          initial={taskModal?.id ? taskModal : null}
          defaultStatus={taskModal?.defaultStatus}
          onSave={handleSaveTask}
          onCancel={() => setTaskModal(null)}
        />
      </Modal>

      <ConfirmDialog isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleDeleteTask} title="Delete Task" description={`Delete "${deleteTarget?.title}"?`} confirmLabel="Delete" danger />
    </div>
  )
}
