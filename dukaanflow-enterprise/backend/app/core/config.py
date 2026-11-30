import os
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict
from functools import lru_cache


class Settings(BaseSettings):
    PROJECT_NAME: str = "DukaanFlow Enterprise"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    
    # Database
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        "mysql+pymysql://root:password@localhost:3306/dukaanflow"
    )
    
    # Security
    SECRET_KEY: str = os.getenv("SECRET_KEY", "your-secret-key-change-in-production")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    
    # CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
    ]
    
    # AI/LLM
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    OPENAI_MODEL: str = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
    AI_TIMEOUT_SECONDS: int = 30
    
    # App
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")
    DEBUG: bool = True  # Default to True, will be overridden by env if valid
    
    model_config = SettingsConfigDict(
        case_sensitive=True,
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    def __init__(self, **kwargs):
        # Handle DEBUG env var that might be "release" or other invalid values
        debug_val = os.getenv("DEBUG", "true").lower()
        if debug_val in ("true", "1", "yes", "on"):
            kwargs["DEBUG"] = True
        elif debug_val in ("false", "0", "no", "off"):
            kwargs["DEBUG"] = False
        else:
            # Invalid value like "release" - default to True for development
            kwargs["DEBUG"] = True
        super().__init__(**kwargs)


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()