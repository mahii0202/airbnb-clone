"""Application settings, read from environment variables (and backend/.env locally)."""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # The product name lives here (and in the frontend's APP_NAME) and nowhere else.
    app_name: str = "Staybnb"

    database_url: str = "sqlite:///./app.db"
    upload_dir: str = "./uploads"

    # Local development default only; production sets JWT_SECRET as a secret.
    jwt_secret: str = "dev-only-secret-change-me-in-production-0000"
    jwt_expire_days: int = 7
    cookie_name: str = "session"
    # Secure cookies need HTTPS; local http development turns this off via .env.
    cookie_secure: bool = True

    run_migrations_on_startup: bool = True
    seed_on_startup: bool = True


@lru_cache
def get_settings() -> Settings:
    return Settings()
