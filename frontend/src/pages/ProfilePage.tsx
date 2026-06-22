import { useEffect, useState, type FormEvent } from 'react'
import { Award, BookOpenText, Check, Flame, Leaf, LoaderCircle, LogOut, Mail, Save, ShieldCheck, Sparkles, UserRound } from 'lucide-react'
import { PageHeader } from '../components/PageHeader'
import { useAuth } from '../context/AuthContext'
import { api } from '../services/api'
import type { Diet, User } from '../types'

const goals: Record<string, string> = { saude: 'Mais saúde', definicao: 'Definição', ganho_massa: 'Ganho de massa', emagrecimento: 'Emagrecimento' }

export function ProfilePage() {
  const { user, logout, refreshUser } = useAuth()
  const [form, setForm] = useState({ name: user?.name || '', goal: user?.goal || 'saude', avatar_url: user?.avatar_url || '' })
  const [dietCount, setDietCount] = useState(0)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => { api<Diet[]>('/diets').then(items => setDietCount(items.length)).catch(() => { }) }, [])

  async function submit(event: FormEvent) {
    event.preventDefault(); setSaving(true); setMessage('')
    try {
      await api<User>('/users/me', { method: 'PUT', body: JSON.stringify({ ...form, avatar_url: form.avatar_url || null }) })
      await refreshUser(); setMessage('Perfil atualizado com sucesso!')
    } catch (err) { setMessage(err instanceof Error ? err.message : 'Não foi possível salvar.') }
    finally { setSaving(false) }
  }

  const xpInLevel = (user?.xp || 0) % 100
  return (
    <div className="page profile-page">
      <PageHeader eyebrow="SUA IDENTIDADE" title="Perfil de aventureiro" description="Acompanhe sua evolução e ajuste seus objetivos." />

      <section className="profile-hero">
        <div className="profile-avatar-large">{user?.avatar_url ? <img src={user.avatar_url} alt="Avatar" /> : user?.name.slice(0, 2).toUpperCase()}<span><Leaf /></span></div>
        <div className="profile-hero__info"><span className="eyebrow">AVENTUREIRO NÍVEL {user?.level}</span><h2>{user?.name}</h2><p><Mail /> {user?.email}</p><span className="goal-badge"><TargetIcon /> {goals[user?.goal || ''] || user?.goal}</span></div>
        <div className="profile-level-progress"><div><span>PROGRESSO DO NÍVEL</span><strong>{xpInLevel} / 100 XP</strong></div><div className="quest-progress"><span style={{ width: `${xpInLevel}%` }} /></div><small>Faltam {100 - xpInLevel} XP para o nível {(user?.level || 1) + 1}</small></div>
      </section>

      <section className="profile-stat-grid">
        <article><span className="orange"><Flame /></span><div><small>SEQUÊNCIA ATUAL</small><strong>{user?.streak} dias</strong></div></article>
        <article><span className="yellow"><Award /></span><div><small>EXPERIÊNCIA TOTAL</small><strong>{user?.xp} XP</strong></div></article>
        <article><span className="green"><BookOpenText /></span><div><small>PLANOS CRIADOS</small><strong>{dietCount}</strong></div></article>
      </section>

      <div className="profile-columns">
        <form className="settings-card" onSubmit={submit}>
          <div className="settings-card__heading"><span><UserRound /></span><div><h2>Informações pessoais</h2><p>Como você aparece no DietQuest.</p></div></div>
          <label>Nome<input required minLength={3} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
          <label>Objetivo principal<select value={form.goal} onChange={e => setForm({ ...form, goal: e.target.value })}><option value="saude">Mais saúde</option><option value="emagrecimento">Emagrecimento</option><option value="definicao">Definição</option><option value="ganho_massa">Ganho de massa</option></select></label>
          <label>URL do avatar (opcional)<input type="url" placeholder="https://..." value={form.avatar_url} onChange={e => setForm({ ...form, avatar_url: e.target.value })} /></label>
          {message && <div className="success-message"><Check /> {message}</div>}
          <button className="primary-button" disabled={saving}>{saving ? <LoaderCircle className="spin" /> : <Save />} Salvar alterações</button>
        </form>

        <aside className="profile-side-stack">
          <div className="principles-card"><span className="eyebrow"><Sparkles /> FILOSOFIA DIETQUEST</span><h3>Progresso, não perfeição.</h3><p>Uma refeição fora do plano não apaga tudo o que você já construiu. Volte na próxima escolha.</p><div><ShieldCheck /><span><strong>Dados protegidos</strong>Sua senha é armazenada com hash seguro.</span></div></div>
          <button className="logout-card" onClick={logout}><span><LogOut /></span><div><strong>Sair da conta</strong><small>Até a próxima conquista</small></div></button>
        </aside>
      </div>
    </div>
  )
}

function TargetIcon() { return <Sparkles size={14} /> }
