from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.dependencies import get_current_user
from app.models import Diet, Meal, MealFood, User
from app.schemas import DietCreate, DietPublic, DietUpdate, MealCreate, MealPublic
from app.services.meals import replace_foods


router = APIRouter(prefix="/diets", tags=["Dietas"])


def diet_query():
    return select(Diet).options(
        selectinload(Diet.meals).selectinload(Meal.food_items).selectinload(MealFood.food)
    )


def get_owned_diet(db: Session, diet_id: int, user_id: int) -> Diet:
    diet = db.scalar(diet_query().where(Diet.id == diet_id, Diet.user_id == user_id))
    if not diet:
        raise HTTPException(status_code=404, detail="Dieta não encontrada")
    return diet


@router.get("", response_model=list[DietPublic])
def list_diets(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return db.scalars(diet_query().where(Diet.user_id == current_user.id).order_by(Diet.created_at.desc())).all()


@router.get("/{diet_id}", response_model=DietPublic)
def get_diet(diet_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return get_owned_diet(db, diet_id, current_user.id)


@router.post("", response_model=DietPublic, status_code=status.HTTP_201_CREATED)
def create_diet(
    payload: DietCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    diet = Diet(user_id=current_user.id, **payload.model_dump())
    db.add(diet)
    db.commit()
    return get_owned_diet(db, diet.id, current_user.id)


@router.put("/{diet_id}", response_model=DietPublic)
def update_diet(
    diet_id: int,
    payload: DietUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    diet = get_owned_diet(db, diet_id, current_user.id)
    data = payload.model_dump(exclude_unset=True)
    starts_on = data.get("starts_on", diet.starts_on)
    ends_on = data.get("ends_on", diet.ends_on)
    if ends_on and ends_on < starts_on:
        raise HTTPException(status_code=422, detail="A data final deve ser posterior à data inicial")
    for field, value in data.items():
        setattr(diet, field, value)
    db.commit()
    return get_owned_diet(db, diet_id, current_user.id)


@router.delete("/{diet_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_diet(
    diet_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    diet = get_owned_diet(db, diet_id, current_user.id)
    db.delete(diet)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{diet_id}/meals", response_model=MealPublic, status_code=status.HTTP_201_CREATED)
def create_meal(
    diet_id: int,
    payload: MealCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    diet = get_owned_diet(db, diet_id, current_user.id)
    data = payload.model_dump(exclude={"foods"})
    meal = Meal(diet=diet, **data)
    db.add(meal)
    db.flush()
    replace_foods(db, meal, payload.foods)
    db.commit()
    return db.scalar(
        select(Meal)
        .options(selectinload(Meal.food_items).selectinload(MealFood.food))
        .where(Meal.id == meal.id)
    )
