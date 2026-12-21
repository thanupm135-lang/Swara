import os
import secrets
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")


class Settings:
    PROJECT_NAME: str = "Swara - SVCE Smart Multilingual Complaint Management System"
    VERSION: str = "2.0.0"

    DATABASE_URL: str = os.getenv("DATABASE_URL", "")
    if not DATABASE_URL:
        raise ValueError("DATABASE_URL not found in environment or .env file!")

    # JWT Configuration — generate a runtime secret only if omitted (warned in production)
    JWT_SECRET_KEY: str = os.getenv("JWT_SECRET_KEY") or secrets.token_urlsafe(48)
    JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "120"))
    REMEMBER_ME_EXPIRE_DAYS: int = int(os.getenv("REMEMBER_ME_EXPIRE_DAYS", "7"))

    # CORS Origins
    _raw_origins = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    )
    CORS_ORIGINS: list[str] = [o.strip() for o in _raw_origins.split(",") if o.strip()]

    # File Upload Configuration
    UPLOAD_DIR: Path = Path(os.getenv("UPLOAD_DIR", str(BASE_DIR / "uploads")))
    AUDIO_UPLOAD_DIR: Path = UPLOAD_DIR / "audio"
    MAX_AUDIO_SIZE_MB: int = int(os.getenv("MAX_AUDIO_SIZE_MB", "15"))
    MAX_AUDIO_SIZE_BYTES: int = MAX_AUDIO_SIZE_MB * 1024 * 1024
    ALLOWED_AUDIO_EXTENSIONS: set[str] = {".webm", ".wav", ".mp3", ".ogg", ".m4a", ".mp4"}

    # Free Open-Source AI Configuration (ZERO paid APIs)
    ROUTING_CONFIDENCE_THRESHOLD: float = float(os.getenv("ROUTING_CONFIDENCE_THRESHOLD", "0.55"))
    LIBRETRANSLATE_URL: str = os.getenv("LIBRETRANSLATE_URL", "").strip()
    STT_PROVIDER: str = os.getenv("STT_PROVIDER", "auto").strip().lower()
    _medium_whisper_dir = BASE_DIR / "models" / "faster-whisper-medium"
    _small_whisper_dir = BASE_DIR / "models" / "faster-whisper-small"
    _local_whisper_dir = (
        _small_whisper_dir if (_small_whisper_dir / "model.bin").is_file()
        else _medium_whisper_dir
    )
    WHISPER_MODEL_SIZE: str = os.getenv(
        "WHISPER_MODEL_SIZE", str(_local_whisper_dir) if (_local_whisper_dir / "model.bin").is_file() else "base"
    ).strip()
    VOSK_MODEL_DIR: str = os.getenv("VOSK_MODEL_DIR", "").strip()

    # Password reset token TTL (minutes)
    RESET_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("RESET_TOKEN_EXPIRE_MINUTES", "30"))
    EXPOSE_DEV_RESET_TOKEN: bool = os.getenv("EXPOSE_DEV_RESET_TOKEN", "false").lower() == "true"

    # Initial Admin seed defaults (set real values in .env!)
    INITIAL_ADMIN_NAME: str = os.getenv("INITIAL_ADMIN_NAME", "")
    INITIAL_ADMIN_EMAIL: str = os.getenv("INITIAL_ADMIN_EMAIL", "")
    INITIAL_ADMIN_EMP_ID: str = os.getenv("INITIAL_ADMIN_EMP_ID", "")
    INITIAL_ADMIN_PASSWORD: str = os.getenv("INITIAL_ADMIN_PASSWORD", "")


settings = Settings()
settings.AUDIO_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
