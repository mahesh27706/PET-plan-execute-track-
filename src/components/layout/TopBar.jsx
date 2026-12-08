import { useLocation } from 'react-router-dom'
import { Menu, Bell } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'

const routeLabels = {
  '/dashboard': 'Dashboard',
  '/problems':  'Coding Problems',
  '/courses':   'Course Tracker',
  '/projects':  'Projects',
  '/roadmaps':  'Roadmap Manager',
}

export default function TopBar({ onMobileMenuToggle }) {
  const { pathname } = useLocation()
  const { profile }  = useAuth()
  const label = routeLabels[pathname] || 'PET'

  return (
    <header
      className="h-16 flex items-center justify-between px-6 shrink-0"
      style={{
        background: 'rgba(10,10,26,0.8)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
      }}
    >
      <div className="flex items-center gap-4">
        <button
          id="mobile-menu-btn"
          onClick={onMobileMenuToggle}
          className="lg:hidden w-9 h-9 rounded-xl flex items-center justify-center transition-colors"
          style={{ color: 'var(--text-secondary)', background: 'rgba(255,255,255,0.05)' }}
        >
          <Menu size={18} />
        </button>
        <h1 className="text-lg font-semibold">{label}</h1>
      </div>

      <div className="flex items-center gap-3">
        <button
          id="notifications-btn"
          className="w-9 h-9 rounded-xl flex items-center justify-center transition-all relative"
          style={{ color: 'var(--text-secondary)', background: 'rgba(255,255,255,0.05)' }}
          title="Notifications"
        >
          <Bell size={17} />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-brand-400" />
        </button>
        {profile?.avatar_url && (
          <img src={profile.avatar_url} alt="avatar" referrerPolicy="no-referrer" className="w-8 h-8 rounded-full object-cover" />
        )}
      </div>
    </header>
  )
}
