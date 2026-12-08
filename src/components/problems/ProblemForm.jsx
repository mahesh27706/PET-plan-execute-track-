import { useState } from 'react'
import { X, Plus, Tag } from 'lucide-react'

const PLATFORMS   = ['LeetCode', 'Codeforces', 'HackerRank', 'AtCoder', 'CodeChef', 'GFG', 'Other']
const DIFFICULTIES = ['Easy', 'Medium', 'Hard']
const STATUSES     = ['Unsolved', 'Solved', 'Revise']
const COMMON_TAGS  = ['Array', 'String', 'Hash Table', 'Dynamic Programming', 'Math', 'Sorting', 'Greedy',
  'Depth-First Search', 'Binary Search', 'Tree', 'Graph', 'Backtracking', 'Stack', 'Queue',
  'Linked List', 'Two Pointers', 'Sliding Window', 'Recursion', 'Bit Manipulation']

const INIT = { title: '', url: '', platform: 'LeetCode', difficulty: 'Medium', status: 'Unsolved', tags: [], solution: '', notes: '' }

const Field = ({ label, children }) => (
  <div className="space-y-1.5">
    <label className="text-sm font-medium text-secondary">{label}</label>
    {children}
  </div>
)

export default function ProblemForm({ initial = null, onSave, onCancel }) {
  const isCustomPlatform = initial && !PLATFORMS.includes(initial.platform)
  const [form, setForm] = useState(initial ? { ...initial, customPlatform: isCustomPlatform ? initial.platform : '', platform: isCustomPlatform ? 'Other' : initial.platform } : { ...INIT, customPlatform: '' })
  const [tagInput, setTagInput] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }))

  const addTag = (tag) => {
    const t = tag.trim()
    if (t && !form.tags.includes(t)) set('tags', [...form.tags, t])
    setTagInput('')
  }

  const removeTag = (tag) => set('tags', form.tags.filter(t => t !== tag))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) { setError('Title is required'); return }
    setSaving(true)
    setError('')
    
    const payload = { ...form }
    if (payload.platform === 'Other') payload.platform = payload.customPlatform || 'Other'
    delete payload.customPlatform

    try {
      await onSave(payload)
    } catch (err) {
      setError(err.message || 'Failed to save problem')
    } finally {
      setSaving(false)
    }
  }


  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <div className="rounded-xl p-3 text-sm" style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5' }}>{error}</div>}

      <div className="grid grid-cols-2 gap-4">
        <Field label="Title *">
          <input className="glass-input" placeholder="Two Sum" value={form.title} onChange={e => set('title', e.target.value)} required />
        </Field>
        <Field label="URL">
          <input className="glass-input" placeholder="https://leetcode.com/problems/..." value={form.url} onChange={e => set('url', e.target.value)} />
        </Field>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Field label="Platform">
          {form.platform === 'Other' ? (
            <div className="flex gap-2">
              <input className="glass-input flex-1" autoFocus placeholder="Type platform..." value={form.customPlatform} onChange={e => set('customPlatform', e.target.value)} />
              <button type="button" onClick={() => { set('platform', 'LeetCode'); set('customPlatform', '') }} className="btn-secondary px-3">×</button>
            </div>
          ) : (
            <select className="glass-input" value={form.platform} onChange={e => set('platform', e.target.value)}>
              {PLATFORMS.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          )}
        </Field>
        <Field label="Difficulty">
          <select className="glass-input" value={form.difficulty} onChange={e => set('difficulty', e.target.value)}>
            {DIFFICULTIES.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </Field>
        <Field label="Status">
          <select className="glass-input" value={form.status} onChange={e => set('status', e.target.value)}>
            {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </Field>
      </div>

      <Field label="Tags">
        <div className="space-y-2">
          <div className="flex gap-2">
            <input
              className="glass-input flex-1"
              placeholder="Type a tag and press Enter"
              value={tagInput}
              onChange={e => setTagInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTag(tagInput) } }}
            />
            <button type="button" onClick={() => addTag(tagInput)} className="btn-secondary px-3">
              <Plus size={14} />
            </button>
          </div>
          {/* Quick tag chips */}
          <div className="flex flex-wrap gap-1.5">
            {COMMON_TAGS.filter(t => !form.tags.includes(t)).slice(0, 10).map(t => (
              <button key={t} type="button" onClick={() => addTag(t)}
                className="text-xs px-2 py-0.5 rounded-full transition-all hover:bg-white/10"
                style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--text-muted)' }}>
                + {t}
              </button>
            ))}
          </div>
          {/* Selected tags */}
          {form.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {form.tags.map(t => (
                <span key={t} className="badge badge-brand flex items-center gap-1">
                  <Tag size={10} />{t}
                  <button type="button" onClick={() => removeTag(t)} className="ml-0.5 hover:text-red-400 transition-colors">
                    <X size={10} />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </Field>

      <Field label="Solution Code">
        <textarea
          className="glass-input font-mono text-xs resize-none"
          rows={5}
          placeholder="// Paste your solution here..."
          value={form.solution}
          onChange={e => set('solution', e.target.value)}
        />
      </Field>

      <Field label="Notes">
        <textarea
          className="glass-input resize-none"
          rows={3}
          placeholder="Approach, edge cases, time complexity..."
          value={form.notes}
          onChange={e => set('notes', e.target.value)}
        />
      </Field>

      <div className="flex gap-3 pt-2">
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving && <div className="w-3 h-3 border border-white border-t-transparent rounded-full animate-spin" />}
          {initial ? 'Update Problem' : 'Add Problem'}
        </button>
        <button type="button" onClick={onCancel} className="btn-secondary">Cancel</button>
      </div>
    </form>
  )
}
