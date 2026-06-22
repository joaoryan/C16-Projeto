from datetime import date, timedelta

from sqlalchemy import distinct, select
from sqlalchemy.orm import Session

from app.models import MealCheckIn, User


def refresh_streak(db: Session, user: User, reference_date: date) -> int:
    completed_dates = set(
        db.scalars(
            select(distinct(MealCheckIn.completed_on))
            .where(MealCheckIn.user_id == user.id)
            .order_by(MealCheckIn.completed_on.desc())
        ).all()
    )
    cursor = reference_date
    if cursor not in completed_dates:
        cursor -= timedelta(days=1)
    streak = 0
    while cursor in completed_dates:
        streak += 1
        cursor -= timedelta(days=1)
    user.streak = streak
    return streak

