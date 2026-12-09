import pytest

from app.core.config import get_settings


@pytest.fixture(autouse=True)
def disable_live_ai_for_unit_tests(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setenv("GEMINI_API_KEY", "")
    monkeypatch.setenv("CAREERBOOST_LLM_API_KEY", "")
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()
