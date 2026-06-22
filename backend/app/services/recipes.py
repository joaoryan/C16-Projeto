import httpx

from app.core.config import settings
from app.schemas import FitRecipe


FALLBACK_RECIPES = [
    FitRecipe(
        external_id="fallback-1",
        name="Bowl proteico de frango",
        category="Alta proteína",
        area="DietQuest",
        image_url="https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=80",
        ingredients=["Peito de frango", "Arroz integral", "Brócolis", "Tomate", "Azeite"],
        instructions="Grelhe o frango, cozinhe os acompanhamentos e monte o bowl.",
    ),
    FitRecipe(
        external_id="fallback-2",
        name="Omelete verde",
        category="Low carb",
        area="DietQuest",
        image_url="https://images.unsplash.com/photo-1510693206972-df098062cb71?auto=format&fit=crop&w=900&q=80",
        ingredients=["Ovos", "Espinafre", "Tomate", "Queijo branco"],
        instructions="Bata os ovos, junte os vegetais e doure em frigideira antiaderente.",
    ),
    FitRecipe(
        external_id="fallback-3",
        name="Salada mediterrânea",
        category="Vegetariana",
        area="DietQuest",
        image_url="https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=900&q=80",
        ingredients=["Folhas", "Grão-de-bico", "Pepino", "Tomate", "Limão"],
        instructions="Misture os ingredientes e tempere com limão, ervas e pouco azeite.",
    ),
]


def _map_meal(item: dict) -> FitRecipe:
    ingredients = []
    for index in range(1, 21):
        ingredient = (item.get(f"strIngredient{index}") or "").strip()
        measure = (item.get(f"strMeasure{index}") or "").strip()
        if ingredient:
            ingredients.append(f"{measure} {ingredient}".strip())
    return FitRecipe(
        external_id=item["idMeal"],
        name=item["strMeal"],
        category=item.get("strCategory") or "Receita saudável",
        area=item.get("strArea"),
        image_url=item.get("strMealThumb") or "",
        source_url=item.get("strSource"),
        youtube_url=item.get("strYoutube"),
        ingredients=ingredients,
        instructions=item.get("strInstructions"),
    )


async def search_fit_recipes(query: str) -> tuple[list[FitRecipe], str]:
    search_term = query.strip() or "chicken"
    try:
        async with httpx.AsyncClient(timeout=8) as client:
            response = await client.get(f"{settings.mealdb_base_url}/search.php", params={"s": search_term})
            response.raise_for_status()
            meals = response.json().get("meals") or []
        if meals:
            return [_map_meal(item) for item in meals[:12]], "TheMealDB"
    except (httpx.HTTPError, ValueError, KeyError):
        pass
    return FALLBACK_RECIPES, "catálogo local de contingência"

