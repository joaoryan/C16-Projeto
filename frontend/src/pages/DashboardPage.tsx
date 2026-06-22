import { useEffect, useState } from 'react'
import { Award, CalendarDays, Check, ChevronRight, Flame, Leaf, LoaderCircle, Plus, Sparkles, Target, Trophy, Undo2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { useAuth } from '../context/AuthContext'
import { api } from '../services/api'
import type { Dashboard } from '../types'

function localDate() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

export function DashboardPage() {
  const { user, refreshUser } = useAuth()
  const [data, setData] = useState<Dashboard | null>(null)
  const [loading, setLoading] = useState(true)
  const [actionId, setActionId] = useState<number | null>(null)
  const [error, setError] = useState('')

  async function load() {
    try {
      setData(await api<Dashboard>('/dashboard'))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível carregar sua jornada.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  async function toggleMeal(mealId: number, completed: boolean) {
    setActionId(mealId)
    setError('')
    try {
      if (completed) await api(`/meals/${mealId}/checkins/today`, { method: 'DELETE' })
      else await api(`/meals/${mealId}/checkins`, { method: 'POST', body: JSON.stringify({ completed_on: localDate() }) })
      await Promise.all([load(), refreshUser()])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível validar a refeição.')
    } finally {
      setActionId(null)
    }
  }

  if (loading) return <div className="page-loader"><LoaderCircle className="spin" /> Preparando sua jornada...</div>
  const firstName = user?.name.split(' ')[0]
  const today = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' }).format(new Date())
  const xpInLevel = (data?.user.xp || 0) % 100

  return (
    <div className="page dashboard-page">
      <PageHeader
        eyebrow={today}
        title={`Bom dia, ${firstName}!`}
        description="Pequenas escolhas. Grandes resultados."
        action={<Link to="/dietas" className="secondary-button"><Plus size={18} /> Nova dieta</Link>}
      />

      {error && <div className="alert error">{error}</div>}

      <section className="hero-quest-card">
        <div className="hero-quest-card__copy">
          <span className="quest-kicker"><Sparkles size={16} /> MISSÃO DE HOJE</span>
          <h2>{data?.total_meals ? 'Complete sua jornada alimentar' : 'Crie sua primeira dieta'}</h2>
          <p>{data?.total_meals ? `Você já concluiu ${data.completed_meals} de ${data.total_meals} refeições. Continue assim!` : 'Adicione refeições com horário e comece a ganhar XP pela sua consistência.'}</p>
          <div className="quest-progress"><span style={{ width: `${data?.adherence_percent || 0}%` }} /></div>
          <strong>{data?.adherence_percent || 0}% concluído</strong>
        </div>
        <div className="adherence-ring" style={{ '--progress': `${data?.adherence_percent || 0}%` } as React.CSSProperties}>
          <div><Leaf /><strong>{data?.completed_meals || 0}/{data?.total_meals || 0}</strong><span>refeições</span></div>
        </div>
      </section>

      <section className="stat-grid">
        <article className="stat-card stat-card--flame"><span><Flame /></span><div><small>SEQUÊNCIA</small><strong>{data?.user.streak || 0} dias</strong><p>Volte amanhã para manter</p></div></article>
        <article className="stat-card stat-card--xp"><span><Trophy /></span><div><small>XP DE HOJE</small><strong>+{data?.daily_xp || 0} XP</strong><p>{100 - xpInLevel} XP até o próximo nível</p></div></article>
        <article className="stat-card stat-card--level"><span><Award /></span><div><small>NÍVEL ATUAL</small><strong>Nível {data?.user.level || 1}</strong><div className="mini-progress"><i style={{ width: `${xpInLevel}%` }} /></div></div></article>
      </section>

      <section className="content-section">
        <div className="section-heading">
          <div><span className="eyebrow">ROTEIRO DO DIA</span><h2>Próximas refeições</h2></div>
          <Link to="/dietas">Editar plano <ChevronRight size={16} /></Link>
        </div>

        {!data?.meals.length ? (
          <div className="empty-state">
            <div><CalendarDays /></div><h3>Seu roteiro ainda está vazio</h3>
            <p>Crie uma dieta e organize suas refeições para começar a jornada.</p>
            <Link to="/dietas" className="primary-button"><Plus /> Criar primeira dieta</Link>
          </div>
        ) : (
          <div className="meal-timeline">
            {data.meals.map((meal, index) => (
              <article key={meal.id} className={`timeline-meal ${meal.completed ? 'completed' : ''}`}>
                <div className="timeline-line"><span>{meal.completed ? <Check /> : index + 1}</span></div>
                <time>{meal.scheduled_time.slice(0, 5)}</time>
                <div className="timeline-meal__body">
                  <small>{meal.diet_name}</small><h3>{meal.name}</h3>
                  <div><span><Target size={14} /> {Math.round(meal.calories)} kcal</span><span className="xp-chip">+{meal.points} XP</span></div>
                </div>
                <button
                  className={meal.completed ? 'check-button checked' : 'check-button'}
                  onClick={() => toggleMeal(meal.id, meal.completed)}
                  disabled={actionId === meal.id}
                  title={meal.completed ? 'Desfazer validação' : 'Validar refeição'}
                >
                  {actionId === meal.id ? <LoaderCircle className="spin" /> : meal.completed ? <><Undo2 /> <span>Concluída</span></> : <><Check /> <span>Validar</span></>}
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
