from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.dependencies import get_current_user
from app.models import Diet, Meal, MealCheckIn, MealFood, User
from app.schemas import DashboardMeal, DashboardPublic, UserPublic


router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("", response_model=DashboardPublic)
def dashboard(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    today = date.today()
    meals = db.scalars(
        select(Meal)
        .join(Diet)
        .options(selectinload(Meal.food_items).selectinload(MealFood.food), selectinload(Meal.diet))
        .where(
            Diet.user_id == current_user.id,
            Diet.starts_on <= today,
            (Diet.ends_on.is_(None) | (Diet.ends_on >= today)),
        )
        .order_by(Meal.scheduled_time)
    ).all()
    checkins = db.scalars(
        select(MealCheckIn).where(
            MealCheckIn.user_id == current_user.id,
            MealCheckIn.completed_on == today,
        )
    ).all()
    by_meal = {item.meal_id: item for item in checkins}
    items = []
    for meal in meals:
        checkin = by_meal.get(meal.id)
        calories = sum(item.food.calories * item.quantity for item in meal.food_items)
        items.append(
            DashboardMeal(
                id=meal.id,
                diet_id=meal.diet_id,
                diet_name=meal.diet.name,
                name=meal.name,
                scheduled_time=meal.scheduled_time,
                calories=round(calories, 1),
                completed=bool(checkin),
                points=checkin.points_earned if checkin else meal.xp_reward,
            )
        )
    completed = len(checkins)
    total = len(items)
    return DashboardPublic(
        user=UserPublic.model_validate(current_user),
        date=today,
        completed_meals=completed,
        total_meals=total,
        adherence_percent=round(completed / total * 100) if total else 0,
        daily_xp=sum(item.points_earned for item in checkins),
        meals=items,
    )
