from fastapi import APIRouter

from app.api.routes import auth, dashboard, diets, meals, recipes, users


api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(diets.router)
api_router.include_router(meals.router)
api_router.include_router(dashboard.router)
api_router.include_router(recipes.router)

