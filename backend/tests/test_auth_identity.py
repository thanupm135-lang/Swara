"""Authentication regression tests using an isolated in-memory database."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from database import Base, get_db
from main import app
from models import Department, User
from scripts.reset_password import reset_password_for_email


@pytest.fixture
def auth_client():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    sessions = sessionmaker(bind=engine)
    with sessions() as db:
        db.add(Department(department_name="Information Technology", department_code="IT"))
        db.commit()

    def override_db():
        with sessions() as db:
            yield db

    app.dependency_overrides[get_db] = override_db
    try:
        with TestClient(app) as client:
            yield client, sessions
    finally:
        app.dependency_overrides.pop(get_db, None)
        engine.dispose()


def registration(**overrides):
    return {
        "role": "Student", "full_name": "Test Student", "email": "student@example.com",
        "college_id": "TEST001", "department": "IT", "password": "ExamplePass@123",
        "confirm_password": "ExamplePass@123", **overrides,
    }


def test_duplicate_does_not_change_password_and_email_resolves_role(auth_client):
    client, _ = auth_client
    assert client.post("/api/auth/register", json=registration()).status_code == 201
    duplicate = client.post("/api/auth/register", json=registration(
        email="STUDENT@example.com", password="DifferentPass@123", confirm_password="DifferentPass@123",
    ))
    assert duplicate.status_code == 409
    assert "email" in duplicate.json()["detail"]
    login = client.post("/api/auth/login", json={
        "role": "Admin", "identifier": " STUDENT@example.com ", "password": "ExamplePass@123",
    })
    assert login.status_code == 200
    assert login.json()["user"]["role"] == "STUDENT"
    token = login.json()["access_token"]
    assert client.get("/api/admin/dashboard", headers={"Authorization": f"Bearer {token}"}).status_code == 403
    assert client.post("/api/auth/login", json={
        "identifier": "student@example.com", "password": "WrongPass@123",
    }).status_code == 401


def test_duplicate_id_and_pending_staff(auth_client):
    client, sessions = auth_client
    assert client.post("/api/auth/register", json=registration()).status_code == 201
    duplicate = client.post("/api/auth/register", json=registration(email="other@example.com"))
    assert duplicate.status_code == 409
    assert "Employee ID" in duplicate.json()["detail"]
    staff = registration(role="Staff", email="staff@example.com", college_id="STAFF001")
    assert client.post("/api/auth/register", json=staff).status_code == 201
    payload = {"role": "Student", "identifier": "staff@example.com", "password": "ExamplePass@123"}
    assert client.post("/api/auth/login", json=payload).status_code == 403
    with sessions() as db:
        db.query(User).filter(User.gmail == "staff@example.com").one().account_status = "ACTIVE"
        db.commit()
    login = client.post("/api/auth/login", json=payload)
    assert login.status_code == 200
    assert login.json()["user"]["role"] == "DEPARTMENT_STAFF"


def test_local_reset_and_current_password_change(auth_client):
    client, sessions = auth_client
    assert client.post("/api/auth/register", json=registration()).status_code == 201
    with sessions() as db:
        reset_password_for_email(db, "STUDENT@example.com", "NewPassword@123")
    assert client.post("/api/auth/login", json={
        "identifier": "student@example.com", "password": "ExamplePass@123",
    }).status_code == 401
    assert client.post("/api/auth/login", json={
        "identifier": "student@example.com", "password": "NewPassword@123",
    }).status_code == 200
    assert client.post("/api/auth/reset-password", json={
        "identifier": "student@example.com", "old_password": "NewPassword@123",
        "new_password": "AnotherPassword@123", "confirm_password": "Mismatch@123",
    }).status_code == 400
    assert client.post("/api/auth/reset-password", json={
        "identifier": "student@example.com", "old_password": "NewPassword@123",
        "new_password": "AnotherPassword@123", "confirm_password": "AnotherPassword@123",
    }).status_code == 200
    assert client.post("/api/auth/login", json={
        "identifier": "student@example.com", "password": "AnotherPassword@123",
    }).status_code == 200
    assert client.post("/api/auth/login", json={
        "identifier": "student@example.com", "password": "NewPassword@123",
    }).status_code == 401
