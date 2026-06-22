import { useState, type FormEvent } from 'react'
import { ArrowRight, Check, Eye, EyeOff, Leaf, LoaderCircle, Sparkles, Trophy } from 'lucide-react'
import { Brand } from '../components/Brand'
import { useAuth } from '../context/AuthContext'

export function LoginPage() {
  const { login, register } = useAuth()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ name: '', email: '', password: '', goal: 'saude' })

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (mode === 'login') await login(form.email, form.password)
      else await register(form)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Algo deu errado. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-story">
        <div className="auth-story__glow" />
        <Brand />
        <div className="auth-story__copy">
          <span className="auth-pill"><Sparkles size={15} /> Alimentação que evolui com você</span>
          <h1>Transforme cada refeição em uma <em>conquista.</em></h1>
          <p>Planeje sua dieta, valide sua rotina e avance um nível por vez — sem culpa, sem complicação.</p>
          <div className="auth-benefits">
            <div><span><Check /></span><p><strong>Rotina organizada</strong>Dietas e horários em um só lugar</p></div>
            <div><span><Trophy /></span><p><strong>Progresso que motiva</strong>XP, níveis e sequências diárias</p></div>
            <div><span><Leaf /></span><p><strong>Novas ideias</strong>Receitas saudáveis para explorar</p></div>
          </div>
        </div>
        <p className="auth-story__footer">Consistência vence intensidade.</p>
      </section>

      <section className="auth-form-wrap">
        <div className="auth-form-mobile-brand"><Brand /></div>
        <form className="auth-card" onSubmit={submit}>
          <div className="auth-card__heading">
            <span>{mode === 'login' ? 'BEM-VINDO DE VOLTA' : 'COMECE SUA JORNADA'}</span>
            <h2>{mode === 'login' ? 'Continue evoluindo.' : 'Crie sua conta.'}</h2>
            <p>{mode === 'login' ? 'Sua próxima conquista está te esperando.' : 'Um passo simples hoje, um hábito forte amanhã.'}</p>
          </div>

          <div className="auth-tabs">
            <button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>Entrar</button>
            <button type="button" className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>Criar conta</button>
          </div>

          {mode === 'register' && (
            <label>Nome
              <input value={form.name} minLength={3} required placeholder="Como podemos te chamar?" onChange={e => setForm({ ...form, name: e.target.value })} />
            </label>
          )}
          <label>E-mail
            <input type="email" value={form.email} required placeholder="voce@email.com" onChange={e => setForm({ ...form, email: e.target.value })} />
          </label>
          <label>Senha
            <div className="password-input">
              <input type={showPassword ? 'text' : 'password'} value={form.password} minLength={8} required placeholder="Mínimo de 8 caracteres" onChange={e => setForm({ ...form, password: e.target.value })} />
              <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label="Mostrar senha">{showPassword ? <EyeOff /> : <Eye />}</button>
            </div>
          </label>
          {mode === 'register' && (
            <label>Meu objetivo
              <select value={form.goal} onChange={e => setForm({ ...form, goal: e.target.value })}>
                <option value="saude">Mais saúde</option>
                <option value="definicao">Definição</option>
                <option value="ganho_massa">Ganho de massa</option>
                <option value="emagrecimento">Emagrecimento</option>
              </select>
            </label>
          )}
          {error && <div className="form-error">{error}</div>}
          <button className="primary-button auth-submit" disabled={loading}>
            {loading ? <LoaderCircle className="spin" /> : <>{mode === 'login' ? 'Entrar na jornada' : 'Criar minha jornada'} <ArrowRight /></>}
          </button>
          <p className="terms">Ao continuar, você concorda em usar o app com responsabilidade. DietQuest não substitui orientação nutricional.</p>
        </form>
      </section>
    </div>
  )
}
