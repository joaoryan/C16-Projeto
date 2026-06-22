from datetime import date, datetime


def create_diet(client, headers):
    response = client.post(
        "/api/diets",
        headers=headers,
        json={
            "name": "Plano definição",
            "objective": "definicao",
            "description": "Plano semanal de teste",
            "daily_calories": 2100,
            "starts_on": str(date.today()),
        },
    )
    assert response.status_code == 201
    return response.json()


def test_complete_diet_and_meal_crud(client, auth_headers):
    diet = create_diet(client, auth_headers)
    diet_id = diet["id"]

    listed = client.get("/api/diets", headers=auth_headers)
    assert listed.status_code == 200
    assert len(listed.json()) == 1

    fetched = client.get(f"/api/diets/{diet_id}", headers=auth_headers)
    assert fetched.status_code == 200

    updated = client.put(
        f"/api/diets/{diet_id}",
        headers=auth_headers,
        json={"name": "Plano definição 2", "daily_calories": 2200},
    )
    assert updated.status_code == 200
    assert updated.json()["daily_calories"] == 2200

    meal = client.post(
        f"/api/diets/{diet_id}/meals",
        headers=auth_headers,
        json={
            "name": "Café da manhã",
            "scheduled_time": "08:00:00",
            "notes": "Começar bem o dia",
            "xp_reward": 30,
            "foods": [
                {
                    "name": "Ovos mexidos",
                    "calories": 155,
                    "protein": 13,
                    "carbs": 1.1,
                    "fat": 11,
                    "quantity": 2,
                    "unit": "unidade",
                },
                {
                    "name": "Banana",
                    "calories": 89,
                    "protein": 1.1,
                    "carbs": 23,
                    "fat": 0.3,
                    "quantity": 1,
                    "unit": "unidade",
                },
            ],
        },
    )
    assert meal.status_code == 201
    meal_id = meal.json()["id"]
    assert len(meal.json()["food_items"]) == 2

    meal_updated = client.put(
        f"/api/meals/{meal_id}",
        headers=auth_headers,
        json={"name": "Desjejum", "scheduled_time": "08:30:00"},
    )
    assert meal_updated.status_code == 200
    assert meal_updated.json()["name"] == "Desjejum"

    deleted_meal = client.delete(f"/api/meals/{meal_id}", headers=auth_headers)
    assert deleted_meal.status_code == 204

    deleted_diet = client.delete(f"/api/diets/{diet_id}", headers=auth_headers)
    assert deleted_diet.status_code == 204
    assert client.get("/api/diets", headers=auth_headers).json() == []


def test_checkin_awards_xp_and_can_be_undone(client, auth_headers):
    diet = create_diet(client, auth_headers)
    current_time = datetime.now().strftime("%H:%M:%S")
    meal = client.post(
        f"/api/diets/{diet['id']}/meals",
        headers=auth_headers,
        json={
            "name": "Almoço",
            "scheduled_time": current_time,
            "xp_reward": 25,
            "foods": [{"name": "Frango", "calories": 165, "protein": 31}],
        },
    ).json()

    before = client.get("/api/dashboard", headers=auth_headers)
    assert before.status_code == 200
    assert before.json()["total_meals"] == 1
    assert before.json()["completed_meals"] == 0

    checkin = client.post(
        f"/api/meals/{meal['id']}/checkins",
        headers=auth_headers,
        json={"completed_on": str(date.today())},
    )
    assert checkin.status_code == 201
    assert checkin.json()["points_earned"] == 25
    assert checkin.json()["status"] == "on_time"

    duplicate = client.post(
        f"/api/meals/{meal['id']}/checkins",
        headers=auth_headers,
        json={"completed_on": str(date.today())},
    )
    assert duplicate.status_code == 409

    after = client.get("/api/dashboard", headers=auth_headers).json()
    assert after["adherence_percent"] == 100
    assert after["user"]["xp"] == 25
    assert after["user"]["streak"] == 1

    undo = client.delete(f"/api/meals/{meal['id']}/checkins/today", headers=auth_headers)
    assert undo.status_code == 204
    final = client.get("/api/dashboard", headers=auth_headers).json()
    assert final["user"]["xp"] == 0
    assert final["completed_meals"] == 0

