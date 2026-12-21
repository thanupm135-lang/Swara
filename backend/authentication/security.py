"""Password hashing (direct bcrypt for Python 3.14 compatibility) and JWT utilities."""
from datetime import datetime, timedelta, timezone
import hashlib
import secrets

import bcrypt
import jwt

from config import settings


def hash_password(plain_password: str) -> str:
    """Hash password with bcrypt (cost factor 12)."""
    salt = bcrypt.gensalt(rounds=12)
    return bcrypt.hashpw(plain_password.encode("utf-8"), salt).decode("utf-8")


def verify_password(plain_password: str, password_hash: str) -> bool:
    """Safely verify plain password against stored bcrypt hash."""
    if not plain_password or not password_hash:
        return False
    try:
        return bcrypt.checkpw(
            plain_password.encode("utf-8"),
            password_hash.encode("utf-8"),
        )
    except (ValueError, TypeError):
        return False


def create_access_token(
    user_id: int,
    role: str,
    department_id: int | None,
    remember_me: bool = False,
) -> tuple[str, int]:
    """Create signed JWT access token. Returns (token, expires_in_seconds)."""
    now = datetime.now(timezone.utc)
    if remember_me:
        delta = timedelta(days=settings.REMEMBER_ME_EXPIRE_DAYS)
    else:
        delta = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)

    expires_at = now + delta
    payload = {
        "sub": str(user_id),
        "role": role,
        "dept_id": department_id,
        "iat": int(now.timestamp()),
        "exp": int(expires_at.timestamp()),
    }
    token = jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)
    return token, int(delta.total_seconds())


def decode_access_token(token: str) -> dict:
    """Decode and validate JWT access token."""
    return jwt.decode(
        token,
        settings.JWT_SECRET_KEY,
        algorithms=[settings.JWT_ALGORITHM],
    )


def generate_reset_token() -> tuple[str, str]:
    """Generate a high-entropy reset token and its SHA-256 hash for storage."""
    raw_token = secrets.token_urlsafe(24)
    token_hash = hashlib.sha256(raw_token.encode("utf-8")).hexdigest()
    return raw_token, token_hash


def hash_reset_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.strip().encode("utf-8")).hexdigest()
