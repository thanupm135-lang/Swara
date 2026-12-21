"""Expand SVCE complaint management schema (data-preserving)

Revision ID: b8d2f4a9c101
Revises: 21ff036b0577
Create Date: 2026-12-20 20:25:00.000000

Preserves existing rows from the legacy `users` table (migrating email -> gmail,
password -> password_hash, dept -> department_id FK, role normalized to uppercase,
usn retained as unique nullable column, new serial user_id PK).
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "b8d2f4a9c101"
down_revision: Union[str, Sequence[str], None] = "21ff036b0577"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


CORE_DEPARTMENTS = [
    ("CSE", "CSE", True, "Computer Science and Engineering"),
    ("ISE", "ISE", True, "Information Science and Engineering"),
    ("ECE", "ECE", True, "Electronics and Communication Engineering"),
    ("Mechanical", "ME", True, "Mechanical Engineering"),
    ("Civil", "CV", True, "Civil Engineering"),
    ("Examination", "EXAM", False, "Examination and Evaluation Section"),
    ("Accounts", "ACC", False, "Accounts, Fees, and Finance Section"),
    ("Library", "LIB", False, "Central Library and Digital Resources"),
    ("IT", "IT", False, "IT Infrastructure, Network, Wi-Fi and AV Support"),
    ("Hostel Administration", "HOSTEL", False, "Hostel, Mess, Water and Residential Services"),
]


def _normalize_dept_code(raw: str | None) -> str:
    if not raw:
        return "CSE"
    val = raw.strip().lower()
    mapping = {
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
        "mechanical": "ME",
        "mech": "ME",
        "me": "ME",
        "civil": "CV",
        "cv": "CV",
        "examination": "EXAM",
        "exam": "EXAM",
        "exams": "EXAM",
        "accounts": "ACC",
        "finance": "ACC",
        "library": "LIB",
        "it": "IT",
        "hostel": "HOSTEL",
        "hostel administration": "HOSTEL",
    }
    return mapping.get(val, raw.strip().upper()[:20])


def upgrade() -> None:
    # 1. Create departments table
    op.create_table(
        "departments",
        sa.Column("department_id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("department_name", sa.String(length=120), nullable=False),
        sa.Column("department_code", sa.String(length=20), nullable=False),
        sa.Column("is_academic", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("description", sa.String(length=255), nullable=True),
        sa.Column("hod_id", sa.Integer(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.PrimaryKeyConstraint("department_id"),
        sa.UniqueConstraint("department_name"),
        sa.UniqueConstraint("department_code"),
    )
    op.create_index("ix_departments_department_id", "departments", ["department_id"])
    op.create_index("ix_departments_department_name", "departments", ["department_name"], unique=True)
    op.create_index("ix_departments_department_code", "departments", ["department_code"], unique=True)

    # Seed core SVCE departments
    conn = op.get_bind()
    for name, code, is_academic, desc in CORE_DEPARTMENTS:
        conn.execute(
            sa.text(
                """
                INSERT INTO departments (department_name, department_code, is_academic, description)
                VALUES (:name, :code, :is_academic, :desc)
                ON CONFLICT (department_code) DO NOTHING
                """
            ),
            {"name": name, "code": code, "is_academic": is_academic, "desc": desc},
        )

    # 2. Rebuild/upgrade legacy users table while preserving every existing row
    existing_users = conn.execute(
        sa.text("SELECT role, name, email, usn, dept, password FROM users")
    ).fetchall()

    # Drop legacy indexes & rename PK constraint so new users table can reuse clean names
    op.drop_index("ix_users_usn", table_name="users")
    op.drop_index("ix_users_email", table_name="users")
    op.execute("ALTER TABLE users RENAME CONSTRAINT users_pkey TO users_legacy_backup_pkey")

    # Rename old users table temporarily so we can migrate cleanly with integer PK
    op.rename_table("users", "users_legacy_backup")

    op.create_table(
        "users",
        sa.Column("user_id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("usn", sa.String(length=30), nullable=True),
        sa.Column("emp_id", sa.String(length=30), nullable=True),
        sa.Column("gmail", sa.String(length=160), nullable=False),
        sa.Column("password_hash", sa.String(length=255), nullable=False),
        sa.Column("department_id", sa.Integer(), nullable=True),
        sa.Column("role", sa.String(length=30), nullable=False, server_default="STUDENT"),
        sa.Column("account_status", sa.String(length=20), nullable=False, server_default="ACTIVE"),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.ForeignKeyConstraint(["department_id"], ["departments.department_id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("user_id"),
        sa.UniqueConstraint("usn"),
        sa.UniqueConstraint("emp_id"),
        sa.UniqueConstraint("gmail"),
    )
    op.create_index("ix_users_user_id", "users", ["user_id"])
    op.create_index("ix_users_usn", "users", ["usn"], unique=True)
    op.create_index("ix_users_emp_id", "users", ["emp_id"], unique=True)
    op.create_index("ix_users_gmail", "users", ["gmail"], unique=True)
    op.create_index("ix_users_department_id", "users", ["department_id"])
    op.create_index("ix_users_role", "users", ["role"])
    op.create_index("ix_users_account_status", "users", ["account_status"])

    # Migrate legacy rows into new users table
    for role, name, email, legacy_id, dept, pw_hash in existing_users:
        raw_role = (role or "STUDENT").strip().lower()
        if raw_role in ("staff", "department_staff"):
            norm_role = "DEPARTMENT_STAFF"
            usn_val = None
            emp_val = (legacy_id or "").strip().upper() or None
        elif raw_role == "admin":
            norm_role = "ADMIN"
            usn_val = None
            emp_val = (legacy_id or "").strip().upper() or None
        else:
            norm_role = "STUDENT"
            usn_val = (legacy_id or "").strip().upper() or None
            emp_val = None

        dept_code = _normalize_dept_code(dept)
        dept_row = conn.execute(
            sa.text("SELECT department_id FROM departments WHERE UPPER(department_code) = :c OR LOWER(department_name) = :n LIMIT 1"),
            {"c": dept_code.upper(), "n": (dept or "").strip().lower()},
        ).fetchone()

        if dept_row:
            dept_id = dept_row[0]
        else:
            # Create custom department if legacy user referenced one
            res = conn.execute(
                sa.text(
                    """
                    INSERT INTO departments (department_name, department_code, is_academic, description)
                    VALUES (:name, :code, true, :desc)
                    ON CONFLICT (department_code) DO UPDATE SET department_name = EXCLUDED.department_name
                    RETURNING department_id
                    """
                ),
                {"name": (dept or "General").strip(), "code": dept_code, "desc": f"Migrated department: {dept}"},
            )
            dept_id = res.scalar()

        conn.execute(
            sa.text(
                """
                INSERT INTO users (name, usn, emp_id, gmail, password_hash, department_id, role, account_status)
                VALUES (:name, :usn, :emp_id, :gmail, :password_hash, :department_id, :role, 'ACTIVE')
                """
            ),
            {
                "name": name,
                "usn": usn_val,
                "emp_id": emp_val,
                "gmail": (email or "").strip().lower(),
                "password_hash": pw_hash,
                "department_id": dept_id,
                "role": norm_role,
            },
        )

    op.drop_table("users_legacy_backup")

    # Add circular FK from departments.hod_id -> users.user_id
    op.create_foreign_key(
        "fk_departments_hod_id",
        "departments",
        "users",
        ["hod_id"],
        ["user_id"],
        ondelete="SET NULL",
    )

    # 3. Create complaints table
    op.create_table(
        "complaints",
        sa.Column("complaint_id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("complaint_audio", sa.String(length=500), nullable=True),
        sa.Column("original_text", sa.Text(), nullable=False),
        sa.Column("formatted_complaint", sa.Text(), nullable=False),
        sa.Column("original_language", sa.String(length=40), nullable=False, server_default="English"),
        sa.Column("complaint_category", sa.String(length=100), nullable=False),
        sa.Column("urgency", sa.String(length=20), nullable=False, server_default="MEDIUM"),
        sa.Column("sentiment", sa.String(length=20), nullable=False, server_default="NEGATIVE"),
        sa.Column("student_user_id", sa.Integer(), nullable=False),
        sa.Column("assigned_department_id", sa.Integer(), nullable=True),
        sa.Column("suggested_department_id", sa.Integer(), nullable=True),
        sa.Column("ai_confidence", sa.Float(), nullable=False, server_default="0.0"),
        sa.Column("routing_review_required", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("manually_reassigned", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("is_sensitive", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("ai_reasoning", sa.Text(), nullable=True),
        sa.Column("translation_method", sa.String(length=80), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.ForeignKeyConstraint(["student_user_id"], ["users.user_id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["assigned_department_id"], ["departments.department_id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["suggested_department_id"], ["departments.department_id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("complaint_id"),
    )
    op.create_index("ix_complaints_complaint_id", "complaints", ["complaint_id"])
    op.create_index("ix_complaints_original_language", "complaints", ["original_language"])
    op.create_index("ix_complaints_complaint_category", "complaints", ["complaint_category"])
    op.create_index("ix_complaints_urgency", "complaints", ["urgency"])
    op.create_index("ix_complaints_student_user_id", "complaints", ["student_user_id"])
    op.create_index("ix_complaints_assigned_department_id", "complaints", ["assigned_department_id"])
    op.create_index("ix_complaints_routing_review_required", "complaints", ["routing_review_required"])
    op.create_index("ix_complaints_is_sensitive", "complaints", ["is_sensitive"])
    op.create_index("ix_complaints_created_at", "complaints", ["created_at"])

    # 4. Create tickets table
    op.create_table(
        "tickets",
        sa.Column("ticket_id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("ticket_number", sa.String(length=40), nullable=False),
        sa.Column("complaint_id", sa.Integer(), nullable=False),
        sa.Column("ticket_status", sa.String(length=30), nullable=False, server_default="SUBMITTED"),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.ForeignKeyConstraint(["complaint_id"], ["complaints.complaint_id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("ticket_id"),
        sa.UniqueConstraint("ticket_number"),
        sa.UniqueConstraint("complaint_id"),
    )
    op.create_index("ix_tickets_ticket_id", "tickets", ["ticket_id"])
    op.create_index("ix_tickets_ticket_number", "tickets", ["ticket_number"], unique=True)
    op.create_index("ix_tickets_complaint_id", "tickets", ["complaint_id"], unique=True)
    op.create_index("ix_tickets_ticket_status", "tickets", ["ticket_status"])

    # 5. Create complaint_assignments table
    op.create_table(
        "complaint_assignments",
        sa.Column("assignment_id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("complaint_id", sa.Integer(), nullable=False),
        sa.Column("department_id", sa.Integer(), nullable=True),
        sa.Column("staff_id", sa.Integer(), nullable=True),
        sa.Column(
            "assigned_date",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.Column("assignment_status", sa.String(length=30), nullable=False, server_default="ASSIGNED"),
        sa.ForeignKeyConstraint(["complaint_id"], ["complaints.complaint_id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["department_id"], ["departments.department_id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["staff_id"], ["users.user_id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("assignment_id"),
    )
    op.create_index("ix_complaint_assignments_assignment_id", "complaint_assignments", ["assignment_id"])
    op.create_index("ix_complaint_assignments_complaint_id", "complaint_assignments", ["complaint_id"])
    op.create_index("ix_complaint_assignments_department_id", "complaint_assignments", ["department_id"])
    op.create_index("ix_complaint_assignments_staff_id", "complaint_assignments", ["staff_id"])

    # 6. Create complaint_history table
    op.create_table(
        "complaint_history",
        sa.Column("history_id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("ticket_id", sa.Integer(), nullable=False),
        sa.Column("previous_status", sa.String(length=30), nullable=True),
        sa.Column("new_status", sa.String(length=30), nullable=False),
        sa.Column("updated_by", sa.Integer(), nullable=True),
        sa.Column("remarks", sa.Text(), nullable=True),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.ForeignKeyConstraint(["ticket_id"], ["tickets.ticket_id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["updated_by"], ["users.user_id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("history_id"),
    )
    op.create_index("ix_complaint_history_history_id", "complaint_history", ["history_id"])
    op.create_index("ix_complaint_history_ticket_id", "complaint_history", ["ticket_id"])

    # 7. Create notifications table
    op.create_table(
        "notifications",
        sa.Column("notification_id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("ticket_id", sa.Integer(), nullable=True),
        sa.Column("notification_message", sa.Text(), nullable=False),
        sa.Column("notification_type", sa.String(length=40), nullable=False, server_default="SYSTEM"),
        sa.Column("is_read", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.user_id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["ticket_id"], ["tickets.ticket_id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("notification_id"),
    )
    op.create_index("ix_notifications_notification_id", "notifications", ["notification_id"])
    op.create_index("ix_notifications_user_id", "notifications", ["user_id"])
    op.create_index("ix_notifications_ticket_id", "notifications", ["ticket_id"])
    op.create_index("ix_notifications_is_read", "notifications", ["is_read"])
    op.create_index("ix_notifications_created_at", "notifications", ["created_at"])

    # 8. Create complaint_responses table
    op.create_table(
        "complaint_responses",
        sa.Column("response_id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("complaint_id", sa.Integer(), nullable=False),
        sa.Column("staff_id", sa.Integer(), nullable=True),
        sa.Column("response_remarks", sa.Text(), nullable=False),
        sa.Column("resolution_details", sa.Text(), nullable=True),
        sa.Column(
            "response_date",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.ForeignKeyConstraint(["complaint_id"], ["complaints.complaint_id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["staff_id"], ["users.user_id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("response_id"),
    )
    op.create_index("ix_complaint_responses_response_id", "complaint_responses", ["response_id"])
    op.create_index("ix_complaint_responses_complaint_id", "complaint_responses", ["complaint_id"])

    # 9. Create password_reset_tokens table
    op.create_table(
        "password_reset_tokens",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("token_hash", sa.String(length=255), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("is_used", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.user_id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("token_hash"),
    )
    op.create_index("ix_password_reset_tokens_id", "password_reset_tokens", ["id"])
    op.create_index("ix_password_reset_tokens_user_id", "password_reset_tokens", ["user_id"])
    op.create_index("ix_password_reset_tokens_token_hash", "password_reset_tokens", ["token_hash"], unique=True)


def downgrade() -> None:
    op.drop_table("password_reset_tokens")
    op.drop_table("complaint_responses")
    op.drop_table("notifications")
    op.drop_table("complaint_history")
    op.drop_table("complaint_assignments")
    op.drop_table("tickets")
    op.drop_table("complaints")
    op.drop_constraint("fk_departments_hod_id", "departments", type_="foreignkey")

    conn = op.get_bind()
    rows = conn.execute(
        sa.text(
            """
            SELECT u.role, u.name, u.gmail, COALESCE(u.usn, u.emp_id, u.gmail) AS legacy_usn,
                   COALESCE(d.department_name, 'CSE') AS dept, u.password_hash
            FROM users u
            LEFT JOIN departments d ON d.department_id = u.department_id
            """
        )
    ).fetchall()

    op.drop_table("users")
    op.create_table(
        "users",
        sa.Column("role", sa.String(length=20), nullable=False),
        sa.Column("name", sa.String(length=100), nullable=False),
        sa.Column("email", sa.String(length=150), nullable=False),
        sa.Column("usn", sa.String(length=20), nullable=False),
        sa.Column("dept", sa.String(length=100), nullable=False),
        sa.Column("password", sa.String(length=255), nullable=False),
        sa.PrimaryKeyConstraint("usn"),
    )
    op.create_index("ix_users_email", "users", ["email"], unique=True)
    op.create_index("ix_users_usn", "users", ["usn"], unique=False)

    for role, name, gmail, legacy_usn, dept, pw in rows:
        legacy_role = "Student" if role == "STUDENT" else ("Staff" if role == "DEPARTMENT_STAFF" else "Admin")
        conn.execute(
            sa.text(
                "INSERT INTO users (role, name, email, usn, dept, password) VALUES (:r, :n, :e, :u, :d, :p)"
            ),
            {"r": legacy_role, "n": name, "e": gmail, "u": legacy_usn[:20], "d": dept[:100], "p": pw},
        )

    op.drop_table("departments")
