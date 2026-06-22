from app.schemas import FitRecipe


def test_fit_recipe_proxy(client, auth_headers, monkeypatch):
    async def fake_search(query: str):
        return (
            [
                FitRecipe(
                    external_id="42",
                    name=f"Receita de {query}",
                    category="Fit",
                    image_url="https://example.com/image.jpg",
                )
            ],
            "teste",
        )

    monkeypatch.setattr("app.api.routes.recipes.search_fit_recipes", fake_search)
    response = client.get("/api/recipes/fit?query=salmon", headers=auth_headers)
    assert response.status_code == 200
    assert response.json()[0]["name"] == "Receita de salmon"

