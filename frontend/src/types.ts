export type User = {
  id: number
  name: string
  email: string
  avatar_url: string | null
  goal: string
  xp: number
  streak: number
  level: number
  created_at: string
}

export type MealFood = {
  quantity: number
  unit: string
  food: {
    id: number
    name: string
    calories: number
    protein: number
    carbs: number
    fat: number
  }
}

export type Meal = {
  id: number
  diet_id: number
  name: string
  scheduled_time: string
  notes: string | null
  xp_reward: number
  food_items: MealFood[]
}

export type Diet = {
  id: number
  user_id: number
  name: string
  objective: string
  description: string | null
  daily_calories: number
  starts_on: string
  ends_on: string | null
  created_at: string
  meals: Meal[]
}

export type Dashboard = {
  user: User
  date: string
  completed_meals: number
  total_meals: number
  adherence_percent: number
  daily_xp: number
  meals: Array<{
    id: number
    diet_id: number
    diet_name: string
    name: string
    scheduled_time: string
    calories: number
    completed: boolean
    points: number
  }>
}

export type FitRecipe = {
  external_id: string
  name: string
  category: string
  area: string | null
  image_url: string
  source_url: string | null
  youtube_url: string | null
  ingredients: string[]
  instructions: string | null
}
