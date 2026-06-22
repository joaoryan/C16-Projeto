import { useEffect, useState, type FormEvent } from 'react'
import { ArrowUpRight, Beef, Clock3, Compass, Egg, ExternalLink, Leaf, LoaderCircle, Search, Sparkles, Utensils, X } from 'lucide-react'
import { PageHeader } from '../components/PageHeader'
import { api } from '../services/api'
import type { FitRecipe } from '../types'

const quickFilters = [
  { label: 'Proteicas', query: 'chicken', icon: Beef },
  { label: 'Vegetarianas', query: 'vegetarian', icon: Leaf },
  { label: 'Com ovos', query: 'egg', icon: Egg },
  { label: 'Peixes', query: 'salmon', icon: Utensils },
]

export function FitRecipesPage() {
  const [query, setQuery] = useState('chicken')
  const [recipes, setRecipes] = useState<FitRecipe[]>([])
  const [selected, setSelected] = useState<FitRecipe | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function search(term = query) {
    setLoading(true); setError('')
    try {
      setRecipes(await api<FitRecipe[]>(`/recipes/fit?query=${encodeURIComponent(term)}`))
      setQuery(term)
    } catch (err) { setError(err instanceof Error ? err.message : 'Não foi possível buscar receitas.') }
    finally { setLoading(false) }
  }

  useEffect(() => { search('chicken') }, [])

  function submit(event: FormEvent) { event.preventDefault(); search() }

  return (
    <div className="page recipes-page">
      <PageHeader eyebrow="INSPIRAÇÃO" title="Descubra receitas fit" description="Novas ideias para deixar seu plano mais gostoso e variado." />

      <section className="recipe-search-hero">
        <div><span><Sparkles /></span><div><h2>O que combina com sua jornada hoje?</h2><p>Busque em inglês para obter mais resultados da API internacional.</p></div></div>
        <form onSubmit={submit}><Search /><input value={query} minLength={2} placeholder="Ex.: chicken, salmon, rice..." onChange={e => setQuery(e.target.value)} /><button>Buscar</button></form>
        <div className="quick-filters">
          {quickFilters.map(({ label, query: value, icon: Icon }) => <button key={value} className={query === value ? 'active' : ''} onClick={() => search(value)}><Icon /> {label}</button>)}
        </div>
      </section>

      {error && <div className="alert error">{error}</div>}
      <div className="section-heading"><div><span className="eyebrow">CATÁLOGO SAUDÁVEL</span><h2>Ideias para você</h2></div><span className="result-count">{recipes.length} receitas</span></div>

      {loading ? <div className="page-loader inline"><LoaderCircle className="spin" /> Consultando o catálogo...</div> : (
        <section className="recipe-grid">
          {recipes.map(recipe => (
            <article className="recipe-card" key={recipe.external_id} onClick={() => setSelected(recipe)}>
              <div className="recipe-card__image"><img src={recipe.image_url} alt={recipe.name} loading="lazy" /><span>{recipe.category}</span><button aria-label="Ver receita"><ArrowUpRight /></button></div>
              <div className="recipe-card__body"><span className="recipe-area"><Compass /> {recipe.area || 'Cozinha internacional'}</span><h3>{recipe.name}</h3><div><span><Utensils /> {recipe.ingredients.length || 'Vários'} ingredientes</span><span><Clock3 /> inspiração rápida</span></div></div>
            </article>
          ))}
        </section>
      )}

      <p className="api-credit"><Leaf /> Receitas fornecidas pela API gratuita TheMealDB. Informações nutricionais devem ser validadas com um profissional.</p>

      {selected && (
        <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setSelected(null)}>
          <article className="modal-card recipe-detail">
            <button className="recipe-detail__close" onClick={() => setSelected(null)}><X /></button>
            <img src={selected.image_url} alt={selected.name} />
            <div className="recipe-detail__content">
              <span className="eyebrow">{selected.category} · {selected.area}</span><h2>{selected.name}</h2>
              <h3>Ingredientes</h3><ul>{selected.ingredients.map((item, index) => <li key={`${item}-${index}`}><span>{index + 1}</span>{item}</li>)}</ul>
              {selected.instructions && <><h3>Modo de preparo</h3><p>{selected.instructions}</p></>}
              <div className="recipe-detail__links">
                {selected.source_url && <a className="primary-button" href={selected.source_url} target="_blank" rel="noreferrer">Ver fonte original <ExternalLink /></a>}
                {selected.youtube_url && <a className="secondary-button" href={selected.youtube_url} target="_blank" rel="noreferrer">Assistir preparo <ExternalLink /></a>}
              </div>
            </div>
          </article>
        </div>
      )}
    </div>
  )
}
