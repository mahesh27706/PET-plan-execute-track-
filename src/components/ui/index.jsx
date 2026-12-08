// LoadingSpinner.jsx
export function LoadingSpinner({ size = 'md', className = '' }) {
  const s = { sm: 'w-4 h-4 border', md: 'w-8 h-8 border-2', lg: 'w-12 h-12 border-2' }[size]
  return (
    <div className={`${s} border-brand-400 border-t-transparent rounded-full animate-spin ${className}`} />
  )
}

// PageLoader.jsx
export function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-64">
      <div className="flex flex-col items-center gap-4">
        <LoadingSpinner size="lg" />
        <p className="text-secondary text-sm">Loading...</p>
      </div>
    </div>
  )
}

// EmptyState.jsx
export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-16 px-6 text-center">
      {Icon && (
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
          style={{ background: 'rgba(124,92,242,0.1)', border: '1px solid rgba(124,92,242,0.2)' }}>
          <Icon size={28} className="text-brand-400" />
        </div>
      )}
      <div>
        <p className="text-lg font-semibold mb-1">{title}</p>
        {description && <p className="text-secondary text-sm max-w-sm">{description}</p>}
      </div>
      {action}
    </div>
  )
}

// Badge.jsx
export function Badge({ children, variant = 'default', className = '' }) {
  const variants = {
    default: 'badge-brand',
    easy:    'badge-easy',
    medium:  'badge-medium',
    hard:    'badge-hard',
    solved:  'badge-solved',
    unsolved:'badge-unsolved',
    revise:  'badge-revise',
    blue:    'badge-blue',
  }
  return (
    <span className={`badge ${variants[variant] || 'badge-brand'} ${className}`}>
      {children}
    </span>
  )
}

// ProgressBar.jsx
export function ProgressBar({ value = 0, color = '#7c5cf2', className = '' }) {
  return (
    <div className={`h-1.5 rounded-full overflow-hidden ${className}`} style={{ background: 'rgba(255,255,255,0.06)' }}>
      <div
        className="h-full rounded-full transition-all duration-700"
        style={{
          width: `${Math.min(value, 100)}%`,
          background: `linear-gradient(90deg, ${color}, ${color}cc)`,
          boxShadow: `0 0 8px ${color}60`,
        }}
      />
    </div>
  )
}

// StatCard.jsx
export function StatCard({ label, value, icon: Icon, color = '#7c5cf2', subtitle }) {
  return (
    <div className="glass-card p-5 flex items-start gap-4">
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
        style={{ background: `${color}20`, border: `1px solid ${color}30` }}
      >
        {Icon && <Icon size={18} style={{ color }} />}
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-bold">{value}</p>
        <p className="text-sm font-medium">{label}</p>
        {subtitle && <p className="text-xs text-muted mt-0.5">{subtitle}</p>}
      </div>
    </div>
  )
}

// ConfirmDialog.jsx
export function ConfirmDialog({ isOpen, onClose, onConfirm, title, description, confirmLabel = 'Confirm', danger = false }) {
  if (!isOpen) return null
  return (
    <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="glass-card p-6 max-w-sm w-full space-y-4">
        <h3 className="text-lg font-semibold">{title}</h3>
        {description && <p className="text-secondary text-sm">{description}</p>}
        <div className="flex gap-3 justify-end pt-2">
          <button onClick={onClose} className="btn-secondary">{`Cancel`}</button>
          <button onClick={onConfirm} className={danger ? 'btn-danger' : 'btn-primary'}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  )
}
