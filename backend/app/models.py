from datetime import date, datetime, time

from sqlalchemy import Date, DateTime, Float, ForeignKey, Integer, String, Text, Time, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from app.database import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(80))
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    avatar_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    goal: Mapped[str] = mapped_column(String(30), default="saude")
    xp: Mapped[int] = mapped_column(Integer, default=0)
    streak: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    diets: Mapped[list["Diet"]] = relationship(back_populates="user", cascade="all, delete-orphan")
    checkins: Mapped[list["MealCheckIn"]] = relationship(back_populates="user", cascade="all, delete-orphan")

    @property
    def level(self) -> int:
        return self.xp // 100 + 1


class Diet(Base):
    __tablename__ = "diets"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(100))
    objective: Mapped[str] = mapped_column(String(40), default="alimentacao_equilibrada")
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    daily_calories: Mapped[int] = mapped_column(Integer, default=2000)
    starts_on: Mapped[date] = mapped_column(Date, default=date.today)
    ends_on: Mapped[date | None] = mapped_column(Date, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    user: Mapped[User] = relationship(back_populates="diets")
    meals: Mapped[list["Meal"]] = relationship(
        back_populates="diet", cascade="all, delete-orphan", order_by="Meal.scheduled_time"
    )


class Meal(Base):
    __tablename__ = "meals"

    id: Mapped[int] = mapped_column(primary_key=True)
    diet_id: Mapped[int] = mapped_column(ForeignKey("diets.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(80))
    scheduled_time: Mapped[time] = mapped_column(Time)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    xp_reward: Mapped[int] = mapped_column(Integer, default=25)

    diet: Mapped[Diet] = relationship(back_populates="meals")
    food_items: Mapped[list["MealFood"]] = relationship(back_populates="meal", cascade="all, delete-orphan")
    checkins: Mapped[list["MealCheckIn"]] = relationship(back_populates="meal", cascade="all, delete-orphan")


class Food(Base):
    __tablename__ = "foods"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120), unique=True, index=True)
    calories: Mapped[float] = mapped_column(Float, default=0)
    protein: Mapped[float] = mapped_column(Float, default=0)
    carbs: Mapped[float] = mapped_column(Float, default=0)
    fat: Mapped[float] = mapped_column(Float, default=0)

    meal_items: Mapped[list["MealFood"]] = relationship(back_populates="food")


class MealFood(Base):
    """Association object that materializes the Meal N:M Food relationship."""

    __tablename__ = "meal_foods"
    __table_args__ = (UniqueConstraint("meal_id", "food_id", name="uq_meal_food"),)

    meal_id: Mapped[int] = mapped_column(ForeignKey("meals.id", ondelete="CASCADE"), primary_key=True)
    food_id: Mapped[int] = mapped_column(ForeignKey("foods.id", ondelete="CASCADE"), primary_key=True)
    quantity: Mapped[float] = mapped_column(Float, default=1)
    unit: Mapped[str] = mapped_column(String(30), default="porcao")

    meal: Mapped[Meal] = relationship(back_populates="food_items")
    food: Mapped[Food] = relationship(back_populates="meal_items")


class MealCheckIn(Base):
    __tablename__ = "meal_checkins"
    __table_args__ = (UniqueConstraint("user_id", "meal_id", "completed_on", name="uq_daily_meal_checkin"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    meal_id: Mapped[int] = mapped_column(ForeignKey("meals.id", ondelete="CASCADE"), index=True)
    completed_on: Mapped[date] = mapped_column(Date, default=date.today)
    completed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    points_earned: Mapped[int] = mapped_column(Integer, default=25)
    status: Mapped[str] = mapped_column(String(20), default="on_time")

    user: Mapped[User] = relationship(back_populates="checkins")
    meal: Mapped[Meal] = relationship(back_populates="checkins")

