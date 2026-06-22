from datetime import date, datetime, time

from pydantic import BaseModel, ConfigDict, EmailStr, Field, model_validator


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class UserRegister(BaseModel):
    name: str = Field(min_length=3, max_length=80)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)
    goal: str = Field(default="saude", max_length=30)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=3, max_length=80)
    goal: str | None = Field(default=None, max_length=30)
    avatar_url: str | None = Field(default=None, max_length=500)


class UserPublic(ORMModel):
    id: int
    name: str
    email: EmailStr
    avatar_url: str | None
    goal: str
    xp: int
    streak: int
    level: int
    created_at: datetime


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserPublic


class FoodInput(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    calories: float = Field(default=0, ge=0, le=5000)
    protein: float = Field(default=0, ge=0, le=1000)
    carbs: float = Field(default=0, ge=0, le=1000)
    fat: float = Field(default=0, ge=0, le=1000)
    quantity: float = Field(default=1, gt=0, le=10000)
    unit: str = Field(default="porcao", min_length=1, max_length=30)


class FoodPublic(ORMModel):
    id: int
    name: str
    calories: float
    protein: float
    carbs: float
    fat: float


class MealFoodPublic(ORMModel):
    quantity: float
    unit: str
    food: FoodPublic


class MealCreate(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    scheduled_time: time
    notes: str | None = Field(default=None, max_length=500)
    xp_reward: int = Field(default=25, ge=5, le=100)
    foods: list[FoodInput] = Field(default_factory=list, max_length=20)


class MealUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=80)
    scheduled_time: time | None = None
    notes: str | None = Field(default=None, max_length=500)
    xp_reward: int | None = Field(default=None, ge=5, le=100)
    foods: list[FoodInput] | None = Field(default=None, max_length=20)


class MealPublic(ORMModel):
    id: int
    diet_id: int
    name: str
    scheduled_time: time
    notes: str | None
    xp_reward: int
    food_items: list[MealFoodPublic]


class DietCreate(BaseModel):
    name: str = Field(min_length=3, max_length=100)
    objective: str = Field(default="alimentacao_equilibrada", max_length=40)
    description: str | None = Field(default=None, max_length=1000)
    daily_calories: int = Field(default=2000, ge=500, le=10000)
    starts_on: date = Field(default_factory=date.today)
    ends_on: date | None = None

    @model_validator(mode="after")
    def validate_dates(self):
        if self.ends_on and self.ends_on < self.starts_on:
            raise ValueError("A data final deve ser posterior à data inicial")
        return self


class DietUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=3, max_length=100)
    objective: str | None = Field(default=None, max_length=40)
    description: str | None = Field(default=None, max_length=1000)
    daily_calories: int | None = Field(default=None, ge=500, le=10000)
    starts_on: date | None = None
    ends_on: date | None = None


class DietPublic(ORMModel):
    id: int
    user_id: int
    name: str
    objective: str
    description: str | None
    daily_calories: int
    starts_on: date
    ends_on: date | None
    created_at: datetime
    meals: list[MealPublic]


class CheckInCreate(BaseModel):
    completed_on: date = Field(default_factory=date.today)


class CheckInPublic(ORMModel):
    id: int
    meal_id: int
    completed_on: date
    completed_at: datetime
    points_earned: int
    status: str


class DashboardMeal(BaseModel):
    id: int
    diet_id: int
    diet_name: str
    name: str
    scheduled_time: time
    calories: float
    completed: bool
    points: int


class DashboardPublic(BaseModel):
    user: UserPublic
    date: date
    completed_meals: int
    total_meals: int
    adherence_percent: int
    daily_xp: int
    meals: list[DashboardMeal]


class FitRecipe(BaseModel):
    external_id: str
    name: str
    category: str
    area: str | None = None
    image_url: str
    source_url: str | None = None
    youtube_url: str | None = None
    ingredients: list[str] = Field(default_factory=list)
    instructions: str | None = None

