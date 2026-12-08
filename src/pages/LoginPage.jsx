import { motion } from 'framer-motion'
import { signInWithGoogle } from '../lib/supabase'
import { useState } from 'react'
import { Zap, Code2, BookOpen, GitBranch, Map, Bot } from 'lucide-react'

const features = [
  { icon: Code2,    label: 'LeetCode Tracker',    desc: 'Track solved problems with AI recommendations' },
  { icon: BookOpen, label: 'Course Manager',       desc: 'Monitor progress across all your courses' },
  { icon: GitBranch,label: 'Project Portfolio',   desc: 'Kanban boards + GitHub integration' },
  { icon: Map,      label: 'Roadmap Planner',      desc: 'AI-generated daily study schedules' },
  { icon: Bot,      label: 'AI Companion',         desc: 'Context-aware coaching and debugging' },
  { icon: Zap,      label: 'Smart Dashboard',      desc: 'Your personalized daily study command center' },
]

const orbs = [
  { size: 400, x: -150, y: -100, color: 'rgba(124,92,242,0.12)' },
  { size: 300, x: '60%', y: '30%', color: 'rgba(59,130,246,0.10)' },
  { size: 200, x: '20%', y: '70%', color: 'rgba(167,139,250,0.08)' },
]

export default function LoginPage() {
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState(null)

  const handleGoogleLogin = async () => {
    setLoading(true)
    setError(null)
    const { error } = await signInWithGoogle()
    if (error) {
      setError(error.message)
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-mesh flex overflow-hidden">
      {/* Floating orbs */}
      {orbs.map((orb, i) => (
        <div
          key={i}
          className="absolute rounded-full blur-3xl pointer-events-none"
          style={{
            width: orb.size,
            height: orb.size,
            left: orb.x,
            top: orb.y,
            background: orb.color,
          }}
        />
      ))}

      {/* Left panel — hero */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 p-12 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-2xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg,#7c5cf2,#5b8af5)' }}>
            <Zap size={20} className="text-white" />
          </div>
          <span className="text-xl font-bold gradient-text">PET</span>
          <span className="text-sm text-muted ml-1">Plan · Execute · Track</span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="space-y-8"
        >
          <div>
            <h1 className="text-5xl font-black leading-tight mb-4">
              Your AI-powered<br />
              <span className="gradient-text">dev productivity</span><br />
              companion.
            </h1>
            <p className="text-secondary text-lg max-w-md">
              Track problems, manage courses, ship projects, and follow roadmaps — all guided by a context-aware AI assistant that knows exactly where you are.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {features.map((f, i) => (
              <motion.div
                key={f.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 + i * 0.08 }}
                className="glass-card p-4 flex items-start gap-3"
              >
                <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                  style={{ background: 'rgba(124,92,242,0.2)' }}>
                  <f.icon size={15} className="text-brand-300" />
                </div>
                <div>
                  <div className="text-sm font-semibold">{f.label}</div>
                  <div className="text-xs text-muted leading-tight mt-0.5">{f.desc}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="text-muted text-sm"
        >
          Built for engineers who take learning seriously.
        </motion.p>
      </div>

      {/* Right panel — login form */}
      <div className="flex-1 flex items-center justify-center p-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="w-full max-w-md"
        >
          {/* Mobile logo */}
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            <div className="w-10 h-10 rounded-2xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg,#7c5cf2,#5b8af5)' }}>
              <Zap size={20} className="text-white" />
            </div>
            <span className="text-xl font-bold gradient-text">PET</span>
          </div>

          <div className="glass-card p-8 space-y-6">
            <div>
              <h2 className="text-2xl font-bold mb-1">Welcome back</h2>
              <p className="text-secondary text-sm">Sign in to continue your learning journey</p>
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl p-3 text-sm"
                style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5' }}
              >
                {error}
              </motion.div>
            )}

            <motion.button
              id="google-signin-btn"
              onClick={handleGoogleLogin}
              disabled={loading}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full flex items-center justify-center gap-3 py-3.5 rounded-xl font-semibold text-sm transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
              style={{
                background: 'rgba(255,255,255,0.07)',
                border: '1px solid rgba(255,255,255,0.15)',
                color: 'var(--text-primary)',
              }}
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-brand-400 border-t-transparent rounded-full animate-spin" />
              ) : (
                <svg width="20" height="20" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
              )}
              {loading ? 'Signing in...' : 'Continue with Google'}
            </motion.button>

            <div className="relative">
              <div className="divider" />
              <span className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 px-3 text-xs text-muted"
                style={{ background: 'var(--bg-secondary)' }}>
                secure sign-in
              </span>
            </div>

            <div className="space-y-2 text-xs text-muted text-center">
              <p>🔒 Your data is securely stored with Supabase</p>
              <p>🤖 AI features powered by Google Gemini</p>
              <p>✨ Free to use, no credit card required</p>
            </div>
          </div>

          <p className="text-center text-xs text-muted mt-6">
            By signing in, you agree to our Terms of Service and Privacy Policy
          </p>
        </motion.div>
      </div>
    </div>
  )
}
