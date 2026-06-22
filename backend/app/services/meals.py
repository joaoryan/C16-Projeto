from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Food, Meal, MealFood
from app.schemas import FoodInput


def replace_foods(db: Session, meal: Meal, foods: list[FoodInput]) -> None:
    meal.food_items.clear()
    db.flush()
    for item in foods:
        normalized_name = " ".join(item.name.strip().split()).title()
        food = db.scalar(select(Food).where(Food.name == normalized_name))
        if not food:
            food = Food(
                name=normalized_name,
                calories=item.calories,
                protein=item.protein,
                carbs=item.carbs,
                fat=item.fat,
            )
            db.add(food)
            db.flush()
        meal.food_items.append(
            MealFood(food=food, quantity=item.quantity, unit=item.unit.strip().lower())
        )

