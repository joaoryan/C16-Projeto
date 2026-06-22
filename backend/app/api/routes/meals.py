from datetime import date, datetime

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.dependencies import get_current_user
from app.models import Diet, Meal, MealCheckIn, MealFood, User
from app.schemas import CheckInCreate, CheckInPublic, MealPublic, MealUpdate
from app.services.gamification import refresh_streak
from app.services.meals import replace_foods


router = APIRouter(prefix="/meals", tags=["Refeições e check-ins"])


def get_owned_meal(db: Session, meal_id: int, user_id: int) -> Meal:
    meal = db.scalar(
        select(Meal)
        .join(Diet)
        .options(selectinload(Meal.food_items).selectinload(MealFood.food))
        .where(Meal.id == meal_id, Diet.user_id == user_id)
    )
    if not meal:
        raise HTTPException(status_code=404, detail="Refeição não encontrada")
    return meal


@router.put("/{meal_id}", response_model=MealPublic)
def update_meal(
    meal_id: int,
    payload: MealUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    meal = get_owned_meal(db, meal_id, current_user.id)
    data = payload.model_dump(exclude_unset=True, exclude={"foods"})
    for field, value in data.items():
        setattr(meal, field, value)
    if payload.foods is not None:
        replace_foods(db, meal, payload.foods)
    db.commit()
    return get_owned_meal(db, meal_id, current_user.id)


@router.delete("/{meal_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_meal(
    meal_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    meal = get_owned_meal(db, meal_id, current_user.id)
    db.delete(meal)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{meal_id}/checkins", response_model=CheckInPublic, status_code=status.HTTP_201_CREATED)
def check_in(
    meal_id: int,
    payload: CheckInCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    meal = get_owned_meal(db, meal_id, current_user.id)
    today = date.today()
    if payload.completed_on != today:
        raise HTTPException(status_code=422, detail="A validação só pode ser feita para o dia atual")

    now = datetime.now()
    scheduled = datetime.combine(today, meal.scheduled_time)
    difference_minutes = (now - scheduled).total_seconds() / 60
    on_time = -30 <= difference_minutes <= 120
    points = meal.xp_reward if on_time else max(5, int(meal.xp_reward * 0.6))
    checkin = MealCheckIn(
        user_id=current_user.id,
        meal_id=meal.id,
        completed_on=today,
        points_earned=points,
        status="on_time" if on_time else "late",
    )
    db.add(checkin)
    current_user.xp += points
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Esta refeição já foi validada hoje")
    refresh_streak(db, current_user, today)
    db.commit()
    db.refresh(checkin)
    return checkin


@router.delete("/{meal_id}/checkins/today", status_code=status.HTTP_204_NO_CONTENT)
def undo_check_in(
    meal_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    get_owned_meal(db, meal_id, current_user.id)
    checkin = db.scalar(
        select(MealCheckIn).where(
            MealCheckIn.meal_id == meal_id,
            MealCheckIn.user_id == current_user.id,
            MealCheckIn.completed_on == date.today(),
        )
    )
    if not checkin:
        raise HTTPException(status_code=404, detail="Nenhuma validação encontrada hoje")
    current_user.xp = max(0, current_user.xp - checkin.points_earned)
    db.delete(checkin)
    db.flush()
    refresh_streak(db, current_user, date.today())
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
