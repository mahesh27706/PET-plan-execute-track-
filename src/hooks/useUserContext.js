import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'

export function useUserContext() {
  const { user } = useAuth()
  const [stats, setStats] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    const fetchStats = async () => {
      const [
        { count: total },
        { count: solved },
        { count: easy },
        { count: medium },
        { count: hard },
        { count: toRevise },
        { count: activeCourses },
        { count: activeProjects },
        { count: pendingTasks },
        { count: activeRoadmaps },
      ] = await Promise.all([
        supabase.from('coding_problems').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
        supabase.from('coding_problems').select('*', { count: 'exact', head: true }).eq('user_id', user.id).eq('status', 'Solved'),
        supabase.from('coding_problems').select('*', { count: 'exact', head: true }).eq('user_id', user.id).eq('difficulty', 'Easy').eq('status', 'Solved'),
        supabase.from('coding_problems').select('*', { count: 'exact', head: true }).eq('user_id', user.id).eq('difficulty', 'Medium').eq('status', 'Solved'),
        supabase.from('coding_problems').select('*', { count: 'exact', head: true }).eq('user_id', user.id).eq('difficulty', 'Hard').eq('status', 'Solved'),
        supabase.from('coding_problems').select('*', { count: 'exact', head: true }).eq('user_id', user.id).eq('status', 'Revise'),
        supabase.from('courses').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
        supabase.from('projects').select('*', { count: 'exact', head: true }).eq('user_id', user.id).eq('status', 'Active'),
        supabase.from('project_tasks').select('*', { count: 'exact', head: true }).eq('user_id', user.id).neq('status', 'Done'),
        supabase.from('roadmaps').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
      ])
      setStats({ total, problemsSolved: solved, easy, medium, hard, toRevise, activeCourses, activeProjects, pendingTasks, activeRoadmaps })
      setLoading(false)
    }
    fetchStats()
  }, [user])

  return { stats, loading }
}
