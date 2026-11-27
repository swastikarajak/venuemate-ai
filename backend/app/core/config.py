import os
from pathlib import Path
from typing import List, Union
from pydantic import AnyHttpUrl, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "VenueMate AI"
    APP_ENV: str = "development"
    DEBUG: bool = True
    PORT: int = 8000
    HOST: str = "0.0.0.0"

    # Security & CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
    ]
    SECRET_KEY: str = "super-secret-development-key-change-in-production"

    # Databases
    DATABASE_URL: str = "postgresql+asyncpg://venuemate:venuemate_secret@localhost:5432/venuemate_db"
    DATABASE_SYNC_URL: str = "postgresql://venuemate:venuemate_secret@localhost:5432/venuemate_db"

    # ChromaDB
    CHROMA_HOST: str = "localhost"
    CHROMA_PORT: int = 8001
    CHROMA_PERSIST_DIR: str = "./chroma_data"

    # Gemini AI
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-2.0-flash"

    @field_validator("CHROMA_PERSIST_DIR")
    @classmethod
    def resolve_chroma_dir(cls, v: str) -> str:
        path = Path(v)
        if not path.is_absolute():
            # Resolve relative to project root
            root_dir = Path(__file__).resolve().parent.parent.parent.parent
            return str(root_dir / path)
        return str(path)

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )


settings = Settings()
