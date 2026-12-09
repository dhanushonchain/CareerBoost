from fastapi.testclient import TestClient
from sqlalchemy import create_engine

from app.core.database import get_engine
from app.main import app


def test_health_does_not_require_database() -> None:
    with TestClient(app) as client:
        response = client.get("/api/v1/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": None}


def test_ready_reports_available_database() -> None:
    engine = create_engine("sqlite+pysqlite:///:memory:")
    app.dependency_overrides[get_engine] = lambda: engine
    try:
        with TestClient(app) as client:
            response = client.get("/api/v1/ready")
        assert response.status_code == 200
        assert response.json() == {"status": "ready", "database": "available"}
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def test_ready_reports_unavailable_database() -> None:
    engine = create_engine("sqlite+pysqlite:////nonexistent-careerboost/invalid.db")
    app.dependency_overrides[get_engine] = lambda: engine
    try:
        with TestClient(app) as client:
            response = client.get("/api/v1/ready")
        assert response.status_code == 503
        assert response.json() == {"status": "unavailable", "database": "unavailable"}
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def test_cors_allows_only_configured_development_origin() -> None:
    with TestClient(app) as client:
        allowed = client.get("/api/v1/health", headers={"Origin": "http://localhost:3000"})
        denied = client.get("/api/v1/health", headers={"Origin": "https://other.example"})
    assert allowed.headers["access-control-allow-origin"] == "http://localhost:3000"
    assert "access-control-allow-origin" not in denied.headers
