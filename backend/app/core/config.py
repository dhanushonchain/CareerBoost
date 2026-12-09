from functools import lru_cache
from os import getenv

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str = (
        "postgresql+psycopg://careerboost:change-me-for-local-development"
        "@localhost:5432/careerboost"
    )
    cors_origins: list[str] = ["http://localhost:3000", "http://127.0.0.1:3000"]
    db_connect_timeout: int = 3
    llm_api_key: str | None = None
    llm_base_url: str = "https://api.openai.com/v1"
    llm_model: str = "gpt-4o-mini"
    gemini_api_key: str | None = Field(default=None, validation_alias="GEMINI_API_KEY")
    gemini_model: str = Field(default="gemini-2.5-flash", validation_alias="GEMINI_MODEL")
    persist_sessions: bool = Field(default_factory=lambda: bool(getenv("RENDER_SERVICE_ID")))

    model_config = SettingsConfigDict(env_prefix="CAREERBOOST_", env_file=".env", extra="ignore")


@lru_cache
def get_settings() -> Settings:
    return Settings()
