def test_register_login_and_profile(client):
    payload = {
        "name": "Ana Silva",
        "email": "ana@example.com",
        "password": "Segura123!",
        "goal": "ganho_massa",
    }
    created = client.post("/api/auth/register", json=payload)
    assert created.status_code == 201
    assert created.json()["email"] == "ana@example.com"
    assert "password_hash" not in created.json()

    duplicate = client.post("/api/auth/register", json=payload)
    assert duplicate.status_code == 409

    invalid_login = client.post(
        "/api/auth/login", json={"email": "ana@example.com", "password": "senha-errada"}
    )
    assert invalid_login.status_code == 401

    login = client.post(
        "/api/auth/login", json={"email": "ANA@example.com", "password": "Segura123!"}
    )
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    profile = client.get("/api/users/me", headers=headers)
    assert profile.status_code == 200
    assert profile.json()["level"] == 1

    updated = client.put(
        "/api/users/me",
        headers=headers,
        json={"name": "Ana Fit", "goal": "saude"},
    )
    assert updated.status_code == 200
    assert updated.json()["name"] == "Ana Fit"


def test_protected_route_requires_token(client):
    assert client.get("/api/diets").status_code == 401

