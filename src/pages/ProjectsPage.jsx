import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Plus, GitBranch, ExternalLink, Star, Pencil, Trash2, Github } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { Link } from 'react-router-dom'
import Modal from '../components/ui/Modal'
import { EmptyState, PageLoader, ConfirmDialog, Badge, ProgressBar } from '../components/ui/index'

const STATUSES = ['Planning', 'Active', 'Paused', 'Completed']
const STATUS_COLORS = { Planning: '#5b8af5', Active: '#22c55e', Paused: '#f59e0b', Completed: '#a78bfa' }

function ProjectForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState(initial || { title: '', description: '', repo_url: '', live_url: '', tech_stack: [], status: 'Active', is_github_linked: false, github_repo_name: '' })
  const [techInput, setTechInput] = useState('')
  const [saving, setSaving] = useState(false)
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const addTech = (t) => { const s = t.trim(); if (s && !form.tech_stack.includes(s)) set('tech_stack', [...form.tech_stack, s]); setTechInput('') }

  const handleSubmit = async (e) => {
    e.preventDefault(); setSaving(true)
    await onSave(form); setSaving(false)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2 space-y-1.5">
          <label className="text-sm font-medium text-secondary">Project Title *</label>
          <input className="glass-input" required placeholder="My Awesome Project" value={form.title} onChange={e => set('title', e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-secondary">GitHub / Repo URL</label>
          <input className="glass-input" placeholder="https://github.com/..." value={form.repo_url} onChange={e => set('repo_url', e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-secondary">Live URL</label>
          <input className="glass-input" placeholder="https://myapp.vercel.app" value={form.live_url} onChange={e => set('live_url', e.target.value)} />
        </div>
        <div className="col-span-2 space-y-1.5">
          <label className="text-sm font-medium text-secondary">Description</label>
          <textarea className="glass-input resize-none" rows={2} placeholder="Brief project description..." value={form.description} onChange={e => set('description', e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-secondary">Status</label>
          <select className="glass-input" value={form.status} onChange={e => set('status', e.target.value)}>
            {STATUSES.map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-secondary">Tech Stack</label>
          <div className="flex gap-2">
            <input className="glass-input flex-1 text-sm" placeholder="React, Node..." value={techInput} onChange={e => setTechInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTech(techInput) } }} />
            <button type="button" className="btn-secondary px-3 text-xs" onClick={() => addTech(techInput)}>+</button>
          </div>
          {form.tech_stack.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-1">
              {form.tech_stack.map(t => (
                <span key={t} className="badge badge-blue cursor-pointer hover:bg-red-500/10" onClick={() => set('tech_stack', form.tech_stack.filter(s => s !== t))}>{t} ×</span>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="flex gap-3 pt-2">
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving && <div className="w-3 h-3 border border-white border-t-transparent rounded-full animate-spin" />}
          {initial ? 'Update Project' : 'Add Project'}
        </button>
        <button type="button" onClick={onCancel} className="btn-secondary">Cancel</button>
      </div>
    </form>
  )
}

function GitHubImport({ onImport }) {
  const { profile } = useAuth()
  const [username, setUsername] = useState(profile?.github_username || '')
  const [repos, setRepos] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const fetchRepos = async () => {
    if (!username.trim()) return
    setLoading(true); setError(''); setRepos([])
    try {
      const token = import.meta.env.VITE_GITHUB_TOKEN
      const headers = token ? { Authorization: `Bearer ${token}` } : {}
      const res = await fetch(`https://api.github.com/users/${username}/repos?sort=updated&per_page=30`, { headers })
      if (!res.ok) throw new Error('GitHub user not found')
      const data = await res.json()
      setRepos(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <input className="glass-input flex-1" placeholder="GitHub username" value={username} onChange={e => setUsername(e.target.value)} onKeyDown={e => e.key === 'Enter' && fetchRepos()} />
        <button onClick={fetchRepos} className="btn-primary" disabled={loading}>
          {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Github size={15} />}
          Fetch
        </button>
      </div>
      {error && <p className="text-red-400 text-sm">{error}</p>}
      <div className="max-h-96 overflow-y-auto space-y-2">
        {repos.map(r => (
          <div key={r.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/04 transition-all" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-medium text-sm truncate">{r.name}</p>
                {r.language && <span className="badge badge-blue text-xs">{r.language}</span>}
              </div>
              {r.description && <p className="text-xs text-muted truncate mt-0.5">{r.description}</p>}
              <div className="flex gap-3 text-xs text-muted mt-1">
                <span>⭐ {r.stargazers_count}</span>
                <span>🍴 {r.forks_count}</span>
              </div>
            </div>
            <button onClick={() => onImport({
              title: r.name,
              description: r.description || '',
              repo_url: r.html_url,
              tech_stack: r.language ? [r.language] : [],
              status: 'Active',
              is_github_linked: true,
              github_repo_name: r.full_name,
            })} className="btn-primary text-xs px-3">Import</button>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function ProjectsPage() {
  const { user } = useAuth()
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [showGitHub, setShowGitHub] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const fetchProjects = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase.from('projects').select('*').eq('user_id', user.id).order('created_at', { ascending: false })
    setProjects(data || [])
    setLoading(false)
  }, [user.id])

  useEffect(() => { fetchProjects() }, [fetchProjects])

  const handleSave = async (form) => {
    if (editing) {
      await supabase.from('projects').update({ ...form, updated_at: new Date().toISOString() }).eq('id', editing.id)
    } else {
      await supabase.from('projects').insert({ ...form, user_id: user.id })
    }
    setShowForm(false); setEditing(null); fetchProjects()
  }

  const handleGitHubImport = async (repo) => {
    await supabase.from('projects').insert({ ...repo, user_id: user.id })
    setShowGitHub(false); fetchProjects()
  }

  const handleDelete = async () => {
    await supabase.from('projects').delete().eq('id', deleteTarget.id)
    setDeleteTarget(null); fetchProjects()
  }

  if (loading) return <PageLoader />

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Projects Portfolio</h1>
          <p className="text-secondary text-sm mt-1">{projects.length} projects</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowGitHub(true)} className="btn-secondary">
            <Github size={15} /> Import from GitHub
          </button>
          <button onClick={() => { setEditing(null); setShowForm(true) }} className="btn-primary">
            <Plus size={15} /> Add Project
          </button>
        </div>
      </div>

      {projects.length === 0 ? (
        <EmptyState icon={GitBranch} title="No projects yet" description="Add your projects or import from GitHub to track progress with Kanban boards and rich notes." action={<div className="flex gap-3"><button onClick={() => setShowGitHub(true)} className="btn-secondary">Import GitHub</button><button onClick={() => setShowForm(true)} className="btn-primary">Add Project</button></div>} />
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {projects.map((p, i) => (
            <motion.div key={p.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
              <Link to={`/projects/${p.id}`} className="block glass-card-hover p-5 group h-full">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    {p.is_github_linked && <Github size={14} className="text-muted" />}
                    <h3 className="font-semibold group-hover:text-brand-300 transition-colors">{p.title}</h3>
                  </div>
                  <span className="badge text-xs" style={{ background: `${STATUS_COLORS[p.status]}20`, color: STATUS_COLORS[p.status], border: `1px solid ${STATUS_COLORS[p.status]}30` }}>{p.status}</span>
                </div>
                {p.description && <p className="text-secondary text-sm line-clamp-2 mb-3">{p.description}</p>}
                {p.tech_stack?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {p.tech_stack.slice(0, 4).map(t => <Badge key={t} variant="blue">{t}</Badge>)}
                    {p.tech_stack.length > 4 && <span className="text-xs text-muted">+{p.tech_stack.length - 4}</span>}
                  </div>
                )}
                {p.progress !== undefined && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs text-muted">
                      <span>Progress</span><span>{p.progress}%</span>
                    </div>
                    <ProgressBar value={p.progress} color={STATUS_COLORS[p.status]} />
                  </div>
                )}
                <div className="flex items-center gap-2 mt-3 pt-3" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                  {p.repo_url && (
                    <a href={p.repo_url} target="_blank" rel="noopener noreferrer" onClick={e => e.preventDefault() || window.open(p.repo_url, '_blank')} className="text-xs text-muted hover:text-brand-400 flex items-center gap-1 transition-colors">
                      <Github size={11} /> Repo
                    </a>
                  )}
                  {p.live_url && (
                    <a href={p.live_url} target="_blank" rel="noopener noreferrer" onClick={e => e.preventDefault() || window.open(p.live_url, '_blank')} className="text-xs text-muted hover:text-brand-400 flex items-center gap-1 transition-colors">
                      <ExternalLink size={11} /> Live
                    </a>
                  )}
                  <span className="ml-auto text-xs text-muted">View details →</span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      )}

      <Modal isOpen={showForm} onClose={() => { setShowForm(false); setEditing(null) }} title={editing ? 'Edit Project' : 'Add Project'} size="lg">
        <ProjectForm initial={editing} onSave={handleSave} onCancel={() => { setShowForm(false); setEditing(null) }} />
      </Modal>

      <Modal isOpen={showGitHub} onClose={() => setShowGitHub(false)} title="Import from GitHub" size="lg">
        <GitHubImport onImport={handleGitHubImport} />
      </Modal>

      <ConfirmDialog isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete} title="Delete Project" description={`Delete "${deleteTarget?.title}"? All tasks and notes will be removed.`} confirmLabel="Delete" danger />
    </div>
  )
}
