from pydantic_settings import BaseSettings
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent


class Settings(BaseSettings):
    google_places_api_key: str = ""
    database_url: str = f"sqlite+aiosqlite:///{BASE_DIR}/data.db"

    class Config:
        env_file = BASE_DIR.parent / ".env"
        env_file_encoding = "utf-8"


settings = Settings()
