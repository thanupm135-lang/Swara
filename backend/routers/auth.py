from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session, joinedload

from authentication import (
    create_access_token,
    generate_reset_token,
    get_current_user,
    hash_password,
    hash_reset_token,
    verify_password,
)
from config import settings
from database import get_db
from models import (
    AccountStatus,
    Department,
    NotificationType,
    PasswordResetToken,
    User,
    UserRole,
)
from schemas.auth import (
    AuthResponse,
    ForgotPasswordRequest,
    LoginRequest,
    ProfileUpdateRequest,
    RegisterRequest,
    ResetPasswordRequest,
)
from services.notification_service import notify_admins
from services.serializers import serialize_user
from utils import (
    normalize_dept_lookup,
    normalize_role_input,
    validate_password_strength,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def _find_account(db: Session, identifier: str, role: str | None = None) -> User | None:
    """Resolve email independently of the UI role. Use role only for ambiguous IDs."""
    ident = identifier.strip()
    if not ident:
        return None
    email_user = db.query(User).filter(func.lower(func.trim(User.gmail)) == ident.lower()).first()
    if email_user:
        return email_user
    matches = db.query(User).filter(or_(
        func.upper(func.trim(User.usn)) == ident.upper(),
        func.upper(func.trim(User.emp_id)) == ident.upper(),
    )).all()
    if len(matches) == 1:
        return matches[0]
    if role:
        requested_role = normalize_role_input(role)
        matching_role = [user for user in matches if user.role == requested_role]
        if len(matching_role) == 1:
            return matching_role[0]
    return None


def _resolve_or_fail_department(db: Session, raw_dept: str) -> Department:
    code = normalize_dept_lookup(raw_dept)
    dept = (
        db.query(Department)
        .filter(
            or_(
                Department.department_code.ilike(code),
                Department.department_name.ilike(raw_dept.strip()),
            )
        )
        .first()
    )
    if not dept:
        available = ", ".join(d.department_name for d in db.query(Department).order_by(Department.department_name).all())
        raise HTTPException(
            status_code=400,
            detail=f"Department '{raw_dept}' not recognized. Please use one of: {available}",
        )
    return dept


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register_user(data: RegisterRequest, db: Session = Depends(get_db)):
    role = normalize_role_input(data.role)

    # STRICT SECURITY: Public Admin registration is forbidden!
    if role == UserRole.ADMIN.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Public Administrator registration is not allowed.",
        )

    if data.confirm_password is not None and data.password != data.confirm_password:
        raise HTTPException(status_code=400, detail="Password and Confirm Password do not match.")

    validate_password_strength(data.password)

    clean_email = str(data.email).strip().lower()
    clean_id = data.college_id.strip().upper()
    if db.query(User).filter(func.lower(func.trim(User.gmail)) == clean_email).first():
        raise HTTPException(
            status_code=409,
            detail="This email is already registered. Sign in to the existing account or reset its password.",
        )
    if db.query(User).filter(or_(
        func.upper(func.trim(User.usn)) == clean_id,
        func.upper(func.trim(User.emp_id)) == clean_id,
    )).first():
        raise HTTPException(status_code=409, detail="This USN / Employee ID is already registered. Sign in with the original account or use your own ID.")

    dept = _resolve_or_fail_department(db, data.department)

    if role == UserRole.DEPARTMENT_STAFF.value:
        account_status = AccountStatus.PENDING.value
        usn_val = None
        emp_val = clean_id
    else:
        account_status = AccountStatus.ACTIVE.value
        usn_val = clean_id
        emp_val = None

    new_user = User(
        name=data.full_name.strip(),
        gmail=clean_email,
        usn=usn_val,
        emp_id=emp_val,
        password_hash=hash_password(data.password),
        department_id=dept.department_id,
        role=role,
        account_status=account_status,
    )
    db.add(new_user)
    db.flush()

    if role == UserRole.DEPARTMENT_STAFF.value:
        notify_admins(
            db,
            f"New staff approval request: {new_user.name} ({emp_val}) for {dept.department_name}.",
            NotificationType.STAFF_APPROVAL_REQUEST,
        )

    db.commit()
    db.refresh(new_user)

    user_with_dept = (
        db.query(User)
        .options(joinedload(User.department))
        .filter(User.user_id == new_user.user_id)
        .first()
    )

    if role == UserRole.DEPARTMENT_STAFF.value:
        return {
            "message": "Staff registration submitted! Your account is pending Admin approval before you can sign in.",
            "approval_required": True,
            "user": serialize_user(user_with_dept),
        }

    token, expires_in = create_access_token(
        user_id=user_with_dept.user_id,
        role=user_with_dept.role,
        department_id=user_with_dept.department_id,
        remember_me=False,
    )
    return {
        "message": "Registration successful! Welcome to Swara.",
        "approval_required": False,
        "access_token": token,
        "token_type": "bearer",
        "expires_in": expires_in,
        "user": serialize_user(user_with_dept),
    }


@router.post("/login", response_model=AuthResponse)
def login_user(data: LoginRequest, db: Session = Depends(get_db)):
    ident = data.identifier.strip()
    if not ident or not data.password:
        raise HTTPException(status_code=400, detail="Identifier and password are required.")

    user = _find_account(db, ident, data.role)

    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email/ID or password is incorrect. Use the password for the existing account.",
        )

    # Strict account status enforcement
    if user.account_status == AccountStatus.PENDING.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Approval Pending: Your staff account is waiting for Administrator approval.",
        )
    if user.account_status == AccountStatus.REJECTED.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access Denied: Your staff registration request was rejected by the Administrator.",
        )
    if user.account_status == AccountStatus.BLOCKED.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access Denied: Your account has been blocked by the Administrator.",
        )

    token, expires_in = create_access_token(
        user_id=user.user_id,
        role=user.role,
        department_id=user.department_id,
        remember_me=data.remember_me,
    )

    return {
        "message": "Login successful",
        "access_token": token,
        "token_type": "bearer",
        "expires_in": expires_in,
        "user": serialize_user(user),
    }


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    return {"user": serialize_user(current_user)}


@router.put("/me")
def update_profile(
    data: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    current_user.name = data.full_name.strip()
    if data.email:
        new_email = str(data.email).strip().lower()
        if new_email != current_user.gmail:
            dup = db.query(User).filter(User.gmail == new_email, User.user_id != current_user.user_id).first()
            if dup:
                raise HTTPException(status_code=409, detail="This email is already in use by another account.")
            current_user.gmail = new_email
    db.commit()
    db.refresh(current_user)
    return {"message": "Profile updated successfully.", "user": serialize_user(current_user)}


@router.post("/logout")
def logout_user(current_user: User = Depends(get_current_user)):
    # Stateless JWT logout; client clears token securely
    return {"message": "Logged out successfully."}


@router.post("/forgot-password")
def forgot_password(data: ForgotPasswordRequest, db: Session = Depends(get_db)):
    if not settings.EXPOSE_DEV_RESET_TOKEN:
        return {"message": "Reset code delivery is not configured. Enter your current password to change it, or contact the system administrator for a reset."}
    user = _find_account(db, data.identifier, data.role)
    if not user:
        # Don't leak account existence
        return {
            "message": "If a matching account exists, a password reset code has been generated.",
        }

    # Invalidate previous unused tokens for this user
    db.query(PasswordResetToken).filter(
        PasswordResetToken.user_id == user.user_id,
        PasswordResetToken.is_used == False,  # noqa: E712
    ).update({"is_used": True})

    raw_token, token_hash = generate_reset_token()
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=settings.RESET_TOKEN_EXPIRE_MINUTES)
    db.add(
        PasswordResetToken(
            user_id=user.user_id,
            token_hash=token_hash,
            expires_at=expires_at,
            is_used=False,
        )
    )
    db.commit()

    response = {
        "message": (
            "Password reset code generated. (Local college mini-project mode — no paid email API is configured.)"
        ),
        "expires_in_minutes": settings.RESET_TOKEN_EXPIRE_MINUTES,
    }
    if settings.EXPOSE_DEV_RESET_TOKEN:
        response["dev_reset_token"] = raw_token
    return response


@router.post("/reset-password")
def reset_password(data: ResetPasswordRequest, db: Session = Depends(get_db)):
    new_pw = data.new_password
    if data.confirm_password is not None and new_pw != data.confirm_password:
        raise HTTPException(status_code=400, detail="New password and confirmation do not match.")
    ident = data.identifier.strip()
    if not ident:
        raise HTTPException(
            status_code=400,
            detail="Please enter your College ID / Email on the Sign In form first.",
        )

    user = _find_account(db, ident, data.role)
    if not user:
        raise HTTPException(status_code=404, detail="No matching account found.")

    # Require either a valid reset token OR verified current password
    if data.reset_token.strip():
        token_hash = hash_reset_token(data.reset_token)
        rec = (
            db.query(PasswordResetToken)
            .filter(
                PasswordResetToken.user_id == user.user_id,
                PasswordResetToken.token_hash == token_hash,
                PasswordResetToken.is_used == False,  # noqa: E712
            )
            .first()
        )
        if not rec or rec.expires_at < datetime.now(timezone.utc):
            raise HTTPException(status_code=400, detail="Invalid or expired password reset code.")
        rec.is_used = True
    elif data.old_password:
        if not verify_password(data.old_password, user.password_hash):
            raise HTTPException(status_code=401, detail="Current password is incorrect.")
    else:
        raise HTTPException(
            status_code=400,
            detail="Please request a reset code first or provide your current password to verify ownership.",
        )

    if verify_password(new_pw, user.password_hash):
        raise HTTPException(
            status_code=400,
            detail="New password cannot be the same as your existing password.",
        )

    validate_password_strength(new_pw, data.old_password)
    user.password_hash = hash_password(new_pw)
    db.query(PasswordResetToken).filter(
        PasswordResetToken.user_id == user.user_id,
        PasswordResetToken.is_used == False,  # noqa: E712
    ).update({"is_used": True})
    db.commit()

    return {"message": "Password updated successfully. Please sign in with your new password."}
