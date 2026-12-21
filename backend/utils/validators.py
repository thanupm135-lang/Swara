import re
from fastapi import HTTPException


def validate_password_strength(new_pw: str, old_pw: str = "") -> None:
    if old_pw and new_pw == old_pw:
        raise HTTPException(
            status_code=400,
            detail="New password cannot be the same as your existing password.",
        )
    if len(new_pw) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters long.")
    if not re.search(r"[A-Z]", new_pw):
        raise HTTPException(status_code=400, detail="Password must include at least one uppercase letter.")
    if not re.search(r"[a-z]", new_pw):
        raise HTTPException(status_code=400, detail="Password must include at least one lowercase letter.")
    if not re.search(r"[0-9]", new_pw):
        raise HTTPException(status_code=400, detail="Password must include at least one number.")
    if not re.search(r"[^A-Za-z0-9]", new_pw):
        raise HTTPException(status_code=400, detail="Password must include at least one special character.")


def normalize_role_input(raw_role: str) -> str:
    val = (raw_role or "").strip().lower()
    if val in ("student",):
        return "STUDENT"
    if val in ("staff", "department_staff", "department staff"):
        return "DEPARTMENT_STAFF"
    if val in ("admin", "administrator"):
        return "ADMIN"
    raise HTTPException(status_code=400, detail=f"Invalid role: {raw_role}")


def normalize_dept_lookup(raw: str) -> str:
    val = (raw or "").strip().lower()
    aliases = {
        "cse": "CSE",
        "computer science": "CSE",
        "computer science and engineering": "CSE",
        "cs": "CSE",
        "ise": "ISE",
        "information science": "ISE",
        "information science and engineering": "ISE",
        "ece": "ECE",
        "electronics": "ECE",
        "electronics and communication": "ECE",
        "electronics and communication engineering": "ECE",
        "mech": "ME",
        "mechanical": "ME",
        "mechanical engineering": "ME",
        "me": "ME",
        "civil": "CV",
        "civil engineering": "CV",
        "cv": "CV",
        "exam": "EXAM",
        "exams": "EXAM",
        "examination": "EXAM",
        "examination department": "EXAM",
        "accounts": "ACC",
        "account": "ACC",
        "finance": "ACC",
        "fees": "ACC",
        "library": "LIB",
        "it": "IT",
        "it support": "IT",
        "hostel": "HOSTEL",
        "hostel administration": "HOSTEL",
        "hostel admin": "HOSTEL",
    }
    return aliases.get(val, (raw or "").strip().upper())
