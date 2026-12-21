"""Secure CLI script to create the initial Admin account once.

Usage:
  python -m scripts.seed_admin
Reads INITIAL_ADMIN_NAME, INITIAL_ADMIN_EMAIL, INITIAL_ADMIN_EMP_ID, INITIAL_ADMIN_PASSWORD
from environment/.env (or prompts interactively if omitted).
"""
import getpass
import os
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from authentication.security import hash_password
from config import settings
from database import SessionLocal
from models import AccountStatus, Department, User, UserRole
from utils.validators import validate_password_strength


def main() -> None:
    name = settings.INITIAL_ADMIN_NAME or os.getenv("INITIAL_ADMIN_NAME") or input("Admin Full Name: ").strip()
    email = (settings.INITIAL_ADMIN_EMAIL or os.getenv("INITIAL_ADMIN_EMAIL") or input("Admin College Email: ").strip()).lower()
    emp_id = (settings.INITIAL_ADMIN_EMP_ID or os.getenv("INITIAL_ADMIN_EMP_ID") or input("Admin Employee ID: ").strip()).upper()
    password = settings.INITIAL_ADMIN_PASSWORD or os.getenv("INITIAL_ADMIN_PASSWORD") or getpass.getpass("Admin Password: ")

    validate_password_strength(password)

    db = SessionLocal()
    try:
        it_dept = db.query(Department).filter(Department.department_code == "IT").first()
        existing = (
            db.query(User)
            .filter((User.gmail == email) | (User.emp_id == emp_id))
            .first()
        )
        if existing:
            if existing.role != UserRole.ADMIN.value or existing.gmail != email or existing.emp_id != emp_id:
                raise ValueError("Admin email or employee ID conflicts with an existing account. No changes made.")
            print(f"[OK] Admin account already exists: {email}. No changes made.")
        else:
            admin = User(
                name=name,
                gmail=email,
                emp_id=emp_id,
                usn=None,
                password_hash=hash_password(password),
                department_id=it_dept.department_id if it_dept else None,
                role=UserRole.ADMIN.value,
                account_status=AccountStatus.ACTIVE.value,
            )
            db.add(admin)
            db.commit()
            print(f"[OK] Created Admin account: {email} ({emp_id})")
    finally:
        db.close()


if __name__ == "__main__":
    main()
