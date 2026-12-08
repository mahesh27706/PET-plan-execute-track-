import { NavLink, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, Code2, BookOpen, GitBranch, Map,
  Zap, ChevronLeft, LogOut, User, ChevronRight,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { signOut } from '../../lib/supabase'

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/problems',  icon: Code2,           label: 'Problems' },
  { to: '/courses',   icon: BookOpen,         label: 'Courses' },
  { to: '/projects',  icon: GitBranch,        label: 'Projects' },
  { to: '/roadmaps',  icon: Map,              label: 'Roadmaps' },
]

export default function Sidebar({ collapsed, onToggle }) {
  const { user, profile } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await signOut()
    navigate('/login')
  }

  return (
    <div
      className="h-screen sticky top-0 flex flex-col py-5 transition-all duration-300 overflow-hidden"
      style={{
        background: 'linear-gradient(180deg, #0d0d22 0%, #111128 100%)',
        borderRight: '1px solid rgba(255,255,255,0.06)',
        width: collapsed ? 64 : 240,
      }}
    >
      {/* Logo */}
      <div className={`flex items-center mb-8 px-3 ${collapsed ? 'justify-center' : 'justify-between'}`}>
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'linear-gradient(135deg,#7c5cf2,#5b8af5)', boxShadow: '0 0 20px rgba(124,92,242,0.4)' }}
          >
            <Zap size={18} className="text-white" />
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="overflow-hidden"
              >
                <div className="text-base font-bold gradient-text whitespace-nowrap">PET</div>
                <div className="text-xs text-muted whitespace-nowrap -mt-0.5">Plan · Execute · Track</div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {!collapsed && (
          <button
            onClick={onToggle}
            className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors"
            style={{ color: 'var(--text-muted)' }}
            title="Collapse sidebar"
          >
            <ChevronLeft size={15} />
          </button>
        )}
      </div>

      {/* Expand button (collapsed state) */}
      {collapsed && (
        <button
          onClick={onToggle}
          className="w-9 h-9 rounded-lg flex items-center justify-center mx-auto mb-2 transition-all"
          style={{ color: 'var(--text-muted)', background: 'rgba(255,255,255,0.04)' }}
          title="Expand sidebar"
        >
          <ChevronRight size={15} />
        </button>
      )}

      {/* Navigation */}
      <nav className="flex-1 px-2 space-y-1 overflow-y-auto">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            id={`nav-${label.toLowerCase()}`}
            className={({ isActive }) =>
              `nav-item ${isActive ? 'active' : ''} ${collapsed ? 'justify-center' : ''}`
            }
            title={collapsed ? label : undefined}
          >
            <Icon size={18} className="shrink-0" />
            <AnimatePresence>
              {!collapsed && (
                <motion.span
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="whitespace-nowrap overflow-hidden"
                >
                  {label}
                </motion.span>
              )}
            </AnimatePresence>
          </NavLink>
        ))}
      </nav>

      {/* User section */}
      <div className="px-2 pt-4 space-y-2" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        <div className={`flex items-center gap-2.5 px-2 py-2 rounded-xl overflow-hidden ${collapsed ? 'justify-center' : ''}`}>
          {profile?.avatar_url ? (
            <img src={profile.avatar_url} alt="avatar" referrerPolicy="no-referrer" className="w-8 h-8 rounded-full shrink-0 object-cover" />
          ) : (
            <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
              style={{ background: 'rgba(124,92,242,0.25)', border: '1px solid rgba(124,92,242,0.3)' }}>
              <User size={14} className="text-brand-300" />
            </div>
          )}
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium truncate">{profile?.full_name || user?.email?.split('@')[0]}</div>
              <div className="text-xs text-muted truncate">{user?.email}</div>
            </div>
          )}
        </div>

        <button
          id="signout-btn"
          onClick={handleSignOut}
          className={`nav-item w-full text-sm ${collapsed ? 'justify-center' : ''}`}
          title={collapsed ? 'Sign out' : undefined}
        >
          <LogOut size={16} className="shrink-0 text-red-400" />
          {!collapsed && <span className="text-red-400">Sign out</span>}
        </button>
      </div>
    </div>
  )
}
