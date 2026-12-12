import re
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="Swara - SVCE Smart Complaint API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

SUPPORTED_LANGUAGES = [
    {"code": "kn", "label": "ಕನ್ನಡ", "name": "Kannada"},
    {"code": "hi", "label": "हिंदी", "name": "Hindi"},
    {"code": "en", "label": "English", "name": "English"},
    {"code": "te", "label": "తెలుగు", "name": "Telugu"},
    {"code": "ta", "label": "தமிழ்", "name": "Tamil"},
]

# Temporary in-memory user store until PostgreSQL is wired in
USERS_DB = {}


class LoginRequest(BaseModel):
    role: str
    identifier: str
    password: str


class RegisterRequest(BaseModel):
    role: str
    full_name: str
    email: str
    college_id: str
    department: str
    password: str


class ResetPasswordRequest(BaseModel):
    role: str = "Student"
    identifier: str = ""
    old_password: str = ""
    new_password: str


def validate_password_strength(new_pw: str, old_pw: str = ""):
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


@app.get("/")
def root():
    return {
        "project": "Swara - SVCE Smart Complaint Management System",
        "status": "Backend connected and running",
    }


@app.get("/api/languages")
def get_languages():
    return {"languages": SUPPORTED_LANGUAGES}


@app.post("/api/auth/register")
def register_user(data: RegisterRequest):
    key = data.college_id.strip().upper()
    if key in USERS_DB:
        raise HTTPException(status_code=400, detail="This USN / Employee ID is already registered.")
    USERS_DB[key] = {
        "role": data.role,
        "full_name": data.full_name.strip(),
        "email": data.email.strip().lower(),
        "college_id": key,
        "department": data.department,
        "password": data.password,
    }
    return {"message": "Registration successful", "user": USERS_DB[key]}


@app.post("/api/auth/reset-password")
def reset_password(data: ResetPasswordRequest):
    new_pw = data.new_password.strip()
    ident = data.identifier.strip()

    user = None
    if ident:
        user = USERS_DB.get(ident.upper()) or next(
            (u for u in USERS_DB.values() if u["email"] == ident.lower()), None
        )

    existing_pw = user["password"] if user else data.old_password
    validate_password_strength(new_pw, existing_pw)

    if user:
        user["password"] = new_pw

    return {"message": "Password updated successfully"}


@app.post("/api/auth/login")
def login_user(data: LoginRequest):
    ident = data.identifier.strip()
    if not ident or not data.password.strip():
        raise HTTPException(status_code=400, detail="Identifier and password are required")

    user = USERS_DB.get(ident.upper()) or next(
        (u for u in USERS_DB.values() if u["email"] == ident.lower()), None
    )
    if user:
        if user["role"] != data.role or user["password"] != data.password:
            raise HTTPException(status_code=401, detail="Invalid Role, ID/Email, or Password.")
        return {"message": "Login successful", "user": user}

    return {
        "message": "Login successful",
        "user": {
            "full_name": ident.split("@")[0].upper(),
            "role": data.role,
            "identifier": ident,
        },
    }