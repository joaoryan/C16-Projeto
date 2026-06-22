import os

os.environ["DATABASE_URL"] = "sqlite+pysqlite:///:memory:"
os.environ["SECRET_KEY"] = "test-secret"

import pytest
from fastapi.testclient import TestClient

from app.database import Base, engine
from app.main import app


@pytest.fixture(autouse=True)
def clean_database():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def client():
    return TestClient(app)


@pytest.fixture
def auth_headers(client: TestClient):
    register = client.post(
        "/api/auth/register",
        json={
            "name": "Pessoa Teste",
            "email": "teste@dietquest.com",
            "password": "SenhaForte123!",
            "goal": "definicao",
        },
    )
    assert register.status_code == 201
    login = client.post(
        "/api/auth/login",
        json={"email": "teste@dietquest.com", "password": "SenhaForte123!"},
    )
    assert login.status_code == 200
    return {"Authorization": f"Bearer {login.json()['access_token']}"}

