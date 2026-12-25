import os
import tempfile

# Ensure isolated test environment before importing app modules
_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp_db_path = _tmp_db.name
_tmp_db.close()

os.environ["APP_ENV"] = "test"
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_db_path}"
os.environ["JWT_SECRET_KEY"] = "test-secret-key-for-ziv-backend-pytest-only-123456"

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import inspect

from app.database.base import Base
from app.database.connection import engine
from app.main import app


@pytest.fixture(autouse=True)
def reset_database():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield


@pytest.fixture()
def client():
    with TestClient(app) as test_client:
        yield test_client


def _register(client: TestClient, email: str, password: str = "StrongPass123!", name: str = "Test User"):
    return client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": password, "display_name": name},
    )


def _login(client: TestClient, email: str, password: str = "StrongPass123!"):
    return client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )


def test_health_endpoint(client: TestClient):
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"


def test_database_initialization():
    tables = set(inspect(engine).get_table_names())
    expected = {
        "users",
        "user_preferences",
        "refresh_tokens",
        "documents",
        "document_chunks",
        "conversations",
        "messages",
        "notes",
        "note_tags",
        "tasks",
        "reminders",
        "user_memories",
        "memory_sources",
    }
    assert expected.issubset(tables)


def test_user_registration(client: TestClient):
    res = _register(client, "alice@example.com", name="Alice")
    assert res.status_code == 201
    data = res.json()
    assert data["email"] == "alice@example.com"
    assert data["display_name"] == "Alice"
    assert "password_hash" not in data
    assert "password" not in data


def test_duplicate_registration_rejected(client: TestClient):
    assert _register(client, "dup@example.com").status_code == 201
    res = _register(client, "dup@example.com")
    assert res.status_code == 409


def test_login_success(client: TestClient):
    _register(client, "bob@example.com")
    res = _login(client, "bob@example.com")
    assert res.status_code == 200
    tokens = res.json()
    assert tokens["token_type"] == "bearer"
    assert tokens["access_token"]
    assert tokens["refresh_token"]


def test_incorrect_password_rejected(client: TestClient):
    _register(client, "bob2@example.com")
    res = _login(client, "bob2@example.com", password="WrongPassword!")
    assert res.status_code == 401


def test_protected_user_profile_and_access_token_validation(client: TestClient):
    _register(client, "carol@example.com", name="Carol")
    tokens = _login(client, "carol@example.com").json()
    res = client.get("/api/v1/users/me", headers={"Authorization": f"Bearer {tokens['access_token']}"})
    assert res.status_code == 200
    assert res.json()["email"] == "carol@example.com"


def test_invalid_token_rejected(client: TestClient):
    res = client.get("/api/v1/users/me", headers={"Authorization": "Bearer not-a-real-jwt"})
    assert res.status_code == 401


def test_missing_token_rejected(client: TestClient):
    res = client.get("/api/v1/users/me")
    assert res.status_code == 401


def test_refresh_token_rotation(client: TestClient):
    _register(client, "dave@example.com")
    first = _login(client, "dave@example.com").json()

    rotated = client.post("/api/v1/auth/refresh", json={"refresh_token": first["refresh_token"]})
    assert rotated.status_code == 200
    second = rotated.json()
    assert second["refresh_token"] != first["refresh_token"]

    # Old refresh token must be rejected after rotation
    reused = client.post("/api/v1/auth/refresh", json={"refresh_token": first["refresh_token"]})
    assert reused.status_code == 401


def test_logout_revokes_refresh_token(client: TestClient):
    _register(client, "eve@example.com")
    tokens = _login(client, "eve@example.com").json()

    logout_res = client.post("/api/v1/auth/logout", json={"refresh_token": tokens["refresh_token"]})
    assert logout_res.status_code == 200

    refresh_after_logout = client.post("/api/v1/auth/refresh", json={"refresh_token": tokens["refresh_token"]})
    assert refresh_after_logout.status_code == 401


def test_user_data_isolation_uses_token_subject(client: TestClient):
    _register(client, "user1@example.com", name="User One")
    _register(client, "user2@example.com", name="User Two")
    tokens1 = _login(client, "user1@example.com").json()

    # Passing another user's email/id as query params must be ignored; identity comes from JWT
    res = client.get(
        "/api/v1/users/me?user_id=00000000-0000-0000-0000-000000000000&email=user2@example.com",
        headers={"Authorization": f"Bearer {tokens1['access_token']}"},
    )
    assert res.status_code == 200
    assert res.json()["email"] == "user1@example.com"
