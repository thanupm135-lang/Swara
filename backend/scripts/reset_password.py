"""Local operator password reset. Requires access to the backend database."""
import argparse
import getpass

from fastapi import HTTPException
from sqlalchemy import func

from authentication.security import hash_password
from database import SessionLocal
from models import PasswordResetToken, User
from utils.validators import validate_password_strength


def reset_password_for_email(db, email: str, password: str) -> None:
    """Reset one existing account and invalidate its outstanding reset codes."""
    validate_password_strength(password)
    if len(password.encode("utf-8")) > 72:
        raise ValueError("Password must be at most 72 UTF-8 bytes.")
    users = db.query(User).filter(func.lower(func.trim(User.gmail)) == email.strip().lower()).all()
    if len(users) != 1:
        raise ValueError("Expected exactly one matching account. No changes made.")
    user = users[0]
    user.password_hash = hash_password(password)
    db.query(PasswordResetToken).filter(
        PasswordResetToken.user_id == user.user_id,
        PasswordResetToken.is_used == False,  # noqa: E712
    ).update({"is_used": True})
    db.commit()


def main() -> None:
    parser = argparse.ArgumentParser(description="Reset an existing account using local database access.")
    parser.add_argument("--email", required=True, help="Email of the account to reset")
    args = parser.parse_args()
    password = getpass.getpass("New password: ")
    if password != getpass.getpass("Confirm new password: "):
        raise SystemExit("Passwords do not match. No changes made.")
    try:
        with SessionLocal() as db:
            reset_password_for_email(db, args.email, password)
    except (ValueError, HTTPException) as exc:
        raise SystemExit(str(exc.detail if isinstance(exc, HTTPException) else exc)) from None
    print("Password updated for the requested account.")


if __name__ == "__main__":
    main()
