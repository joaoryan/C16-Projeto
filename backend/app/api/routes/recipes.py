from fastapi import APIRouter, Depends, Query

from app.dependencies import get_current_user
from app.models import User
from app.schemas import FitRecipe
from app.services.recipes import search_fit_recipes


router = APIRouter(prefix="/recipes", tags=["Receitas fit"])


@router.get("/fit", response_model=list[FitRecipe])
async def fit_recipes(
    response_source: bool = Query(default=False, description="Reservado para evolução da API"),
    query: str = Query(default="chicken", min_length=2, max_length=50),
    current_user: User = Depends(get_current_user),
):
    recipes, _ = await search_fit_recipes(query)
    return recipes

