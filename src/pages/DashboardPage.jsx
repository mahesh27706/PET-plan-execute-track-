import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Code2, BookOpen, GitBranch, Map, TrendingUp, CheckCircle2, Clock, Sparkles, ExternalLink } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { recommendDailyProblem } from '../lib/gemini'
import { PageLoader, StatCard, Badge } from '../components/ui/index'
import PetMascot from '../components/three/PetMascot'

const STAT_COLORS = {
  problems: '#7c5cf2',
  courses:  '#22d3ee',
  projects: '#f59e0b',
  roadmaps: '#22c55e',
}

export default function DashboardPage() {
  const { user, profile } = useAuth()
  const [stats, setStats] = useState({ solved: 0, courses: 0, projects: 0, pendingTasks: 0 })
  const [recentProblems, setRecentProblems] = useState([])
  const [deadlines, setDeadlines] = useState([])
  const [dailyProblem, setDailyProblem] = useState(null)
  const [aiLoading, setAiLoading] = useState(true)
  const [celebrate, setCelebrate] = useState(false)
  const [loading, setLoading] = useState(true)
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  useEffect(() => {
    if (user) {
      fetchDashboardData()
      loadDailyProblem()
    }
  }, [user])

  const fetchDashboardData = async () => {
    try {
      const [
        { count: solved },
        { count: courses },
        { count: projects },
        { data: problems },
        { data: deadlineData },
        { count: pendingTasks },
      ] = await Promise.all([
        supabase.from('coding_problems').select('*', { count: 'exact', head: true }).eq('user_id', user.id).eq('status', 'Solved'),
        supabase.from('courses').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
        supabase.from('projects').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
        supabase.from('coding_problems').select('title, difficulty, status, tags, created_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(5),
        supabase.from('courses').select('title, deadline').eq('user_id', user.id).not('deadline', 'is', null).order('deadline').limit(3),
        supabase.from('project_tasks').select('*', { count: 'exact', head: true }).eq('user_id', user.id).neq('status', 'Done'),
      ])

      setStats({ solved: solved || 0, courses: courses || 0, projects: projects || 0, pendingTasks: pendingTasks || 0 })
      setRecentProblems(problems || [])
      setDeadlines((deadlineData || []).map(d => ({
        ...d,
        daysLeft: Math.ceil((new Date(d.deadline) - new Date()) / (1000 * 60 * 60 * 24)),
      })))
    } catch (err) {
      console.error('Dashboard fetch error:', err)
    } finally {
      setLoading(false)
    }
  }

  const loadDailyProblem = async () => {
    const cached = sessionStorage.getItem('daily_problem')
    if (cached) {
      setDailyProblem(JSON.parse(cached))
      setAiLoading(false)
      return
    }
    try {
      const { data: problems } = await supabase.from('coding_problems').select('title, difficulty, tags').eq('user_id', user.id).eq('status', 'Solved').limit(20)
      const rec = await recommendDailyProblem(problems || [])
      setDailyProblem(rec)
      sessionStorage.setItem('daily_problem', JSON.stringify(rec))
    } catch {
      setDailyProblem({ title: 'Connect Gemini API', difficulty: 'Easy', url: '#', topics: ['Setup'], reason: 'Add your Gemini API key to unlock AI features', hint: 'Check .env.example' })
    } finally {
      setAiLoading(false)
    }
  }

  const triggerCelebrate = () => {
    setCelebrate(true)
    setTimeout(() => setCelebrate(false), 3000)
  }

  if (loading) return <PageLoader />

  const firstName = profile?.full_name?.split(' ')[0] || user?.email?.split('@')[0] || 'there'

  return (
    <div className="space-y-8 max-w-7xl">
      {/* Hero greeting + Mascot */}
      <div className="glass-card p-6 flex items-start justify-between overflow-hidden relative"
        style={{ background: 'linear-gradient(135deg, rgba(124,92,242,0.12) 0%, rgba(59,130,246,0.06) 100%)' }}>
        <div className="z-10">
          <motion.p initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="text-secondary text-sm mb-1">
            {greeting},
          </motion.p>
          <motion.h2 initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="text-3xl font-bold mb-2 gradient-text">
            {firstName} 👋
          </motion.h2>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
            className="text-secondary text-sm max-w-sm">
            You've solved <span className="text-brand-300 font-semibold">{stats.solved} problems</span>. Your AI companion is ready to guide today's session.
          </motion.p>
          <motion.button
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
            onClick={triggerCelebrate}
            className="btn-primary mt-4 text-xs"
          >
            <Sparkles size={13} /> Celebrate Progress
          </motion.button>
        </div>
        <PetMascot celebrate={celebrate} className="w-48 h-48 shrink-0 -mt-4 -mr-4" />
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Problems Solved', value: stats.solved, icon: Code2, color: STAT_COLORS.problems, subtitle: 'LeetCode & CP' },
          { label: 'Active Courses', value: stats.courses, icon: BookOpen, color: STAT_COLORS.courses, subtitle: 'In progress' },
          { label: 'Projects', value: stats.projects, icon: GitBranch, color: STAT_COLORS.projects, subtitle: 'Portfolio' },
          { label: 'Pending Tasks', value: stats.pendingTasks, icon: Map, color: STAT_COLORS.roadmaps, subtitle: 'Kanban tasks' },
        ].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
            <StatCard {...s} />
          </motion.div>
        ))}
      </div>

      {/* Main content grid */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* AI Daily Problem */}
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}>
          <div className="glass-card p-5 h-full">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles size={16} className="text-brand-400" />
              <h3 className="section-title">Today's AI Recommendation</h3>
            </div>
            {aiLoading ? (
              <div className="flex items-center gap-3 py-6">
                <div className="w-6 h-6 border-2 border-brand-400 border-t-transparent rounded-full animate-spin" />
                <span className="text-secondary text-sm">Analyzing your progress...</span>
              </div>
            ) : dailyProblem ? (
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <h4 className="font-semibold text-base leading-tight">{dailyProblem.title}</h4>
                  <Badge variant={dailyProblem.difficulty?.toLowerCase()}>{dailyProblem.difficulty}</Badge>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(dailyProblem.topics || []).map(t => (
                    <Badge key={t} variant="blue">{t}</Badge>
                  ))}
                </div>
                <p className="text-secondary text-sm leading-relaxed">{dailyProblem.reason}</p>
                <div className="rounded-xl p-3 text-sm" style={{ background: 'rgba(124,92,242,0.08)', border: '1px solid rgba(124,92,242,0.15)' }}>
                  <span className="text-brand-300 font-medium">💡 Hint: </span>
                  <span className="text-secondary">{dailyProblem.hint}</span>
                </div>
                {dailyProblem.url && dailyProblem.url !== '#' && (
                  <a href={dailyProblem.url} target="_blank" rel="noopener noreferrer" className="btn-primary inline-flex text-xs">
                    <ExternalLink size={12} /> Solve on LeetCode
                  </a>
                )}
              </div>
            ) : null}
          </div>
        </motion.div>

        {/* Upcoming Deadlines */}
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 }}>
          <div className="glass-card p-5 h-full">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Clock size={16} className="text-yellow-400" />
                <h3 className="section-title">Upcoming Deadlines</h3>
              </div>
              <Link to="/courses" className="text-xs text-brand-400 hover:text-brand-300 transition-colors">View all →</Link>
            </div>
            {deadlines.length === 0 ? (
              <div className="text-center py-8 text-secondary text-sm">
                <BookOpen size={28} className="mx-auto mb-2 opacity-40" />
                No upcoming deadlines. <Link to="/courses" className="text-brand-400">Add a course</Link>
              </div>
            ) : (
              <div className="space-y-3">
                {deadlines.map((d, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-xl"
                    style={{ background: d.daysLeft <= 2 ? 'rgba(239,68,68,0.08)' : 'rgba(255,255,255,0.03)', border: `1px solid ${d.daysLeft <= 2 ? 'rgba(239,68,68,0.2)' : 'rgba(255,255,255,0.06)'}` }}>
                    <div className="w-2 h-2 rounded-full shrink-0" style={{ background: d.daysLeft <= 2 ? '#ef4444' : d.daysLeft <= 7 ? '#f59e0b' : '#22c55e' }} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{d.title}</p>
                      <p className="text-xs text-muted">{new Date(d.deadline).toLocaleDateString()}</p>
                    </div>
                    <span className="text-xs font-medium shrink-0" style={{ color: d.daysLeft <= 2 ? '#ef4444' : d.daysLeft <= 7 ? '#f59e0b' : '#22c55e' }}>
                      {d.daysLeft <= 0 ? 'Overdue' : `${d.daysLeft}d left`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>

        {/* Recent Problems */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="lg:col-span-2">
          <div className="glass-card p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <TrendingUp size={16} className="text-brand-400" />
                <h3 className="section-title">Recent Problems</h3>
              </div>
              <Link to="/problems" className="text-xs text-brand-400 hover:text-brand-300 transition-colors">View all →</Link>
            </div>
            {recentProblems.length === 0 ? (
              <div className="text-center py-8 text-secondary text-sm">
                <Code2 size={28} className="mx-auto mb-2 opacity-40" />
                No problems tracked yet. <Link to="/problems" className="text-brand-400">Add your first problem</Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Problem</th>
                      <th>Difficulty</th>
                      <th>Status</th>
                      <th>Topics</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentProblems.map((p, i) => (
                      <tr key={i}>
                        <td className="font-medium">{p.title}</td>
                        <td><Badge variant={p.difficulty?.toLowerCase()}>{p.difficulty}</Badge></td>
                        <td>
                          <div className="flex items-center gap-1.5">
                            <CheckCircle2 size={12} style={{ color: p.status === 'Solved' ? '#22c55e' : p.status === 'Revise' ? '#f59e0b' : '#6b7280' }} />
                            <span className="text-sm">{p.status}</span>
                          </div>
                        </td>
                        <td>
                          <div className="flex flex-wrap gap-1">
                            {(p.tags || []).slice(0, 2).map(t => <Badge key={t} variant="blue">{t}</Badge>)}
                          </div>
                        </td>
                        <td className="text-muted text-xs">{new Date(p.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  )
}
