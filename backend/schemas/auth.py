from pydantic import BaseModel, EmailStr, Field


class LoginRequest(BaseModel):
    role: str | None = None
    identifier: str
    password: str
    remember_me: bool = False


class RegisterRequest(BaseModel):
    role: str
    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    college_id: str = Field(..., min_length=2, max_length=30)
    department: str = Field(..., min_length=2, max_length=120)
    password: str
    confirm_password: str | None = None


class ForgotPasswordRequest(BaseModel):
    role: str | None = None
    identifier: str = Field(..., min_length=2)


class ResetPasswordRequest(BaseModel):
    role: str | None = None
    identifier: str = ""
    reset_token: str = ""
    old_password: str = ""
    new_password: str
    confirm_password: str | None = None


class UserSummary(BaseModel):
    user_id: int
    role: str
    full_name: str
    email: str
    college_id: str
    usn: str | None = None
    emp_id: str | None = None
    department_id: int | None = None
    department: str
    account_status: str
    created_at: str | None = None


class AuthResponse(BaseModel):
    message: str
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserSummary


class ProfileUpdateRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr | None = None
