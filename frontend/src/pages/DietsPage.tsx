import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Apple, CalendarRange, ChevronRight, Clock3, Flame, LoaderCircle, Plus, Salad, Target, Trash2, Utensils, X } from 'lucide-react'
import { PageHeader } from '../components/PageHeader'
import { api } from '../services/api'
import type { Diet } from '../types'

type FoodDraft = { name: string; quantity: number; unit: string; calories: number; protein: number; carbs: number; fat: number }
const emptyFood = (): FoodDraft => ({ name: '', quantity: 1, unit: 'porção', calories: 0, protein: 0, carbs: 0, fat: 0 })
const localDate = () => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

const objectiveNames: Record<string, string> = {
  alimentacao_equilibrada: 'Alimentação equilibrada',
  emagrecimento: 'Emagrecimento',
  definicao: 'Definição',
  ganho_massa: 'Ganho de massa',
  saude: 'Mais saúde',
}

export function DietsPage() {
  const [diets, setDiets] = useState<Diet[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [dietModal, setDietModal] = useState(false)
  const [mealModal, setMealModal] = useState(false)
  const [dietForm, setDietForm] = useState({ name: '', objective: 'alimentacao_equilibrada', description: '', daily_calories: 2000, starts_on: localDate(), ends_on: '' })
  const [mealForm, setMealForm] = useState({ name: '', scheduled_time: '08:00', notes: '', xp_reward: 25, foods: [emptyFood()] })

  async function load(preferredId?: number) {
    try {
      const result = await api<Diet[]>('/diets')
      setDiets(result)
      if (preferredId) setSelectedId(preferredId)
      else if (!selectedId && result.length) setSelectedId(result[0].id)
      else if (selectedId && !result.some(d => d.id === selectedId)) setSelectedId(result[0]?.id ?? null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível carregar suas dietas.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])
  const selected = diets.find(diet => diet.id === selectedId) || null
  const selectedCalories = useMemo(() => selected?.meals.reduce((total, meal) => total + meal.food_items.reduce((sum, item) => sum + item.food.calories * item.quantity, 0), 0) || 0, [selected])

  async function createDiet(event: FormEvent) {
    event.preventDefault(); setSaving(true); setError('')
    try {
      const created = await api<Diet>('/diets', {
        method: 'POST',
        body: JSON.stringify({ ...dietForm, ends_on: dietForm.ends_on || null }),
      })
      await load(created.id)
      setDietModal(false)
      setDietForm({ name: '', objective: 'alimentacao_equilibrada', description: '', daily_calories: 2000, starts_on: localDate(), ends_on: '' })
    } catch (err) { setError(err instanceof Error ? err.message : 'Erro ao criar dieta.') }
    finally { setSaving(false) }
  }

  async function createMeal(event: FormEvent) {
    event.preventDefault()
    if (!selected) return
    const validFoods = mealForm.foods.filter(food => food.name.trim())
    if (!validFoods.length) { setError('Adicione ao menos um alimento à refeição.'); return }
    setSaving(true); setError('')
    try {
      await api(`/diets/${selected.id}/meals`, {
        method: 'POST',
        body: JSON.stringify({ ...mealForm, scheduled_time: `${mealForm.scheduled_time}:00`, foods: validFoods }),
      })
      await load(selected.id)
      setMealModal(false)
      setMealForm({ name: '', scheduled_time: '08:00', notes: '', xp_reward: 25, foods: [emptyFood()] })
    } catch (err) { setError(err instanceof Error ? err.message : 'Erro ao adicionar refeição.') }
    finally { setSaving(false) }
  }

  async function deleteDiet(id: number) {
    if (!window.confirm('Excluir esta dieta e todas as suas refeições?')) return
    await api(`/diets/${id}`, { method: 'DELETE' })
    await load()
  }

  async function deleteMeal(id: number) {
    if (!window.confirm('Excluir esta refeição?')) return
    await api(`/meals/${id}`, { method: 'DELETE' })
    await load(selectedId || undefined)
  }

  function changeFood(index: number, field: keyof FoodDraft, value: string | number) {
    setMealForm(current => ({ ...current, foods: current.foods.map((food, i) => i === index ? { ...food, [field]: value } : food) }))
  }

  if (loading) return <div className="page-loader"><LoaderCircle className="spin" /> Carregando seus planos...</div>

  return (
    <div className="page diets-page">
      <PageHeader eyebrow="PLANEJAMENTO" title="Minhas dietas" description="Construa uma rotina que cabe na sua vida." action={<button className="primary-button" onClick={() => setDietModal(true)}><Plus /> Nova dieta</button>} />
      {error && <div className="alert error">{error}<button onClick={() => setError('')}><X /></button></div>}

      {!diets.length ? (
        <section className="empty-state empty-state--large">
          <div><Salad /></div><span className="eyebrow">PÁGINA EM BRANCO, POSSIBILIDADES INFINITAS</span>
          <h2>Vamos montar seu primeiro plano?</h2><p>Dê um nome à sua dieta, defina o objetivo e depois adicione cada refeição.</p>
          <button className="primary-button" onClick={() => setDietModal(true)}><Plus /> Criar minha dieta</button>
        </section>
      ) : (
        <div className="diet-workspace">
          <aside className="diet-list-panel">
            <div className="panel-title"><span>SEUS PLANOS</span><small>{diets.length}</small></div>
            {diets.map(diet => (
              <button key={diet.id} className={`diet-selector ${selectedId === diet.id ? 'active' : ''}`} onClick={() => setSelectedId(diet.id)}>
                <span className="diet-selector__icon"><Salad /></span>
                <span><strong>{diet.name}</strong><small>{diet.meals.length} refeições · {diet.daily_calories} kcal</small></span>
                <ChevronRight />
              </button>
            ))}
            <button className="add-plan-link" onClick={() => setDietModal(true)}><Plus /> Adicionar outro plano</button>
          </aside>

          {selected && (
            <section className="diet-detail">
              <div className="diet-detail__hero">
                <div><span className="eyebrow">PLANO ATIVO</span><h2>{selected.name}</h2><p>{selected.description || 'Sua estratégia alimentar personalizada.'}</p></div>
                <div className="diet-hero-actions"><button className="danger-icon" onClick={() => deleteDiet(selected.id)} title="Excluir dieta"><Trash2 /></button><button className="primary-button" onClick={() => setMealModal(true)}><Plus /> Refeição</button></div>
              </div>
              <div className="diet-meta-grid">
                <div><Target /><span><small>OBJETIVO</small><strong>{objectiveNames[selected.objective] || selected.objective}</strong></span></div>
                <div><Flame /><span><small>META DIÁRIA</small><strong>{selected.daily_calories} kcal</strong></span></div>
                <div><CalendarRange /><span><small>INÍCIO</small><strong>{new Date(`${selected.starts_on}T12:00:00`).toLocaleDateString('pt-BR')}</strong></span></div>
              </div>
              <div className="diet-summary-line"><span>{selected.meals.length} refeições planejadas</span><span>{Math.round(selectedCalories)} kcal cadastradas</span></div>

              <div className="section-heading compact"><div><span className="eyebrow">ROTINA</span><h2>Refeições do plano</h2></div><button className="text-button" onClick={() => setMealModal(true)}><Plus /> Adicionar refeição</button></div>
              {!selected.meals.length ? (
                <div className="inline-empty"><Utensils /><div><h3>Nenhuma refeição ainda</h3><p>Comece pelo café da manhã ou pela refeição mais importante do seu dia.</p></div><button className="secondary-button" onClick={() => setMealModal(true)}>Adicionar</button></div>
              ) : (
                <div className="planned-meals">
                  {selected.meals.map(meal => {
                    const calories = meal.food_items.reduce((sum, item) => sum + item.food.calories * item.quantity, 0)
                    return (
                      <article key={meal.id} className="planned-meal-card">
                        <div className="planned-meal-card__time"><Clock3 /><strong>{meal.scheduled_time.slice(0, 5)}</strong></div>
                        <div className="planned-meal-card__body"><h3>{meal.name}</h3><p>{meal.food_items.map(item => `${item.quantity} ${item.unit} de ${item.food.name}`).join(' · ')}</p><div><span>{Math.round(calories)} kcal</span><span>{meal.food_items.length} alimentos</span><span className="xp-chip">+{meal.xp_reward} XP</span></div></div>
                        <button className="danger-icon subtle" onClick={() => deleteMeal(meal.id)} title="Excluir refeição"><Trash2 /></button>
                      </article>
                    )
                  })}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {dietModal && (
        <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setDietModal(false)}>
          <form className="modal-card" onSubmit={createDiet}>
            <div className="modal-heading"><div><span className="modal-icon"><Salad /></span><div><span className="eyebrow">NOVO PLANO</span><h2>Crie sua dieta</h2></div></div><button type="button" className="icon-button" onClick={() => setDietModal(false)}><X /></button></div>
            <p className="modal-intro">Comece com o essencial. Você poderá montar as refeições no próximo passo.</p>
            <label>Nome da dieta<input required minLength={3} placeholder="Ex.: Plano foco e energia" value={dietForm.name} onChange={e => setDietForm({ ...dietForm, name: e.target.value })} /></label>
            <div className="form-row"><label>Objetivo<select value={dietForm.objective} onChange={e => setDietForm({ ...dietForm, objective: e.target.value })}><option value="alimentacao_equilibrada">Alimentação equilibrada</option><option value="emagrecimento">Emagrecimento</option><option value="definicao">Definição</option><option value="ganho_massa">Ganho de massa</option></select></label><label>Meta de calorias<input type="number" min={500} max={10000} value={dietForm.daily_calories} onChange={e => setDietForm({ ...dietForm, daily_calories: Number(e.target.value) })} /></label></div>
            <label>Descrição<textarea placeholder="Qual é a estratégia deste plano?" value={dietForm.description} onChange={e => setDietForm({ ...dietForm, description: e.target.value })} /></label>
            <div className="form-row"><label>Data inicial<input type="date" required value={dietForm.starts_on} onChange={e => setDietForm({ ...dietForm, starts_on: e.target.value })} /></label><label>Data final (opcional)<input type="date" value={dietForm.ends_on} onChange={e => setDietForm({ ...dietForm, ends_on: e.target.value })} /></label></div>
            <div className="modal-actions"><button type="button" className="ghost-button" onClick={() => setDietModal(false)}>Cancelar</button><button className="primary-button" disabled={saving}>{saving ? <LoaderCircle className="spin" /> : 'Criar dieta'} <ChevronRight /></button></div>
          </form>
        </div>
      )}

      {mealModal && selected && (
        <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setMealModal(false)}>
          <form className="modal-card modal-card--wide" onSubmit={createMeal}>
            <div className="modal-heading"><div><span className="modal-icon"><Utensils /></span><div><span className="eyebrow">{selected.name}</span><h2>Nova refeição</h2></div></div><button type="button" className="icon-button" onClick={() => setMealModal(false)}><X /></button></div>
            <div className="form-row"><label>Nome da refeição<input required placeholder="Ex.: Café da manhã" value={mealForm.name} onChange={e => setMealForm({ ...mealForm, name: e.target.value })} /></label><label>Horário<input type="time" required value={mealForm.scheduled_time} onChange={e => setMealForm({ ...mealForm, scheduled_time: e.target.value })} /></label><label>Recompensa XP<input type="number" min={5} max={100} value={mealForm.xp_reward} onChange={e => setMealForm({ ...mealForm, xp_reward: Number(e.target.value) })} /></label></div>
            <label>Observações<input placeholder="Ex.: Beber 300 ml de água junto" value={mealForm.notes} onChange={e => setMealForm({ ...mealForm, notes: e.target.value })} /></label>
            <div className="food-builder-heading"><div><span className="eyebrow">ALIMENTOS</span><p>Valores nutricionais por porção cadastrada.</p></div><button type="button" className="text-button" onClick={() => setMealForm({ ...mealForm, foods: [...mealForm.foods, emptyFood()] })}><Plus /> Outro alimento</button></div>
            <div className="food-builder">
              {mealForm.foods.map((food, index) => (
                <div className="food-row" key={index}>
                  <span className="food-row__number">{index + 1}</span>
                  <label className="food-name">Alimento<input required placeholder="Ex.: Ovo cozido" value={food.name} onChange={e => changeFood(index, 'name', e.target.value)} /></label>
                  <label>Qtd.<input type="number" min="0.1" step="0.1" value={food.quantity} onChange={e => changeFood(index, 'quantity', Number(e.target.value))} /></label>
                  <label>Unidade<input value={food.unit} onChange={e => changeFood(index, 'unit', e.target.value)} /></label>
                  <label>kcal<input type="number" min="0" step="0.1" value={food.calories} onChange={e => changeFood(index, 'calories', Number(e.target.value))} /></label>
                  <label>Proteína<input type="number" min="0" step="0.1" value={food.protein} onChange={e => changeFood(index, 'protein', Number(e.target.value))} /></label>
                  {mealForm.foods.length > 1 && <button type="button" className="danger-icon subtle" onClick={() => setMealForm({ ...mealForm, foods: mealForm.foods.filter((_, i) => i !== index) })}><X /></button>}
                </div>
              ))}
            </div>
            <div className="modal-actions"><button type="button" className="ghost-button" onClick={() => setMealModal(false)}>Cancelar</button><button className="primary-button" disabled={saving}>{saving ? <LoaderCircle className="spin" /> : <><Apple /> Salvar refeição</>}</button></div>
          </form>
        </div>
      )}
    </div>
  )
}
